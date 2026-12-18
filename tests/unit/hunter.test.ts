import { beforeEach, describe, expect, it } from "vitest";
import type { Db } from "@/lib/auth/db";
import { createApplication, deleteApplication, getApplication, moveApplication, updateApplication } from "@/lib/hunter/applications";
import { createEvent, deleteEvent, listEvents, updateEvent } from "@/lib/hunter/events";
import { createFact, deleteFact, listFacts, updateFact } from "@/lib/hunter/facts";
import { addRequirement, createJob, deleteJob, getJob, getJobDetail, importRequirements, listJobs, requirementLines, updateJob, updateRequirement } from "@/lib/hunter/jobs";
import { companies, overview } from "@/lib/hunter/overview";
import { memoryDb } from "../helpers";

let db: Db;
let me: number;
let them: number;

beforeEach(async () => {
  db = await memoryDb();
  me = Number((await db.execute("INSERT INTO users (name, email) VALUES ('Me', 'me@example.com')")).lastInsertRowid);
  them = Number((await db.execute("INSERT INTO users (name, email) VALUES ('Them', 'them@example.com')")).lastInsertRowid);
});

const POSTING = `About the role
We're hiring a product designer.

Requirements:
- 5+ years in product design
• Right to work in the EU
* Figma and prototyping
1. Portfolio of shipped work
2) Experience with design systems
- 5+ years in product design

Nice to have: motion design`;

const job = (userId = me, extra: Record<string, unknown> = {}) => createJob(db, userId, { company: "Fernway Studio", title: "Product Designer", ...extra });

describe("facts", () => {
  it("are created, listed, edited and deleted", async () => {
    const f = await createFact(db, me, { category: "availability", label: "Notice period", value: "4 weeks" });
    expect(f).toMatchObject({ category: "availability", label: "Notice period", value: "4 weeks", confirmed: 1 });
    const g = await updateFact(db, me, f.id, { value: "2 weeks", confirmed: false });
    expect(g).toMatchObject({ value: "2 weeks", confirmed: 0, label: "Notice period" });
    expect(await listFacts(db, me)).toHaveLength(1);
    await deleteFact(db, me, f.id);
    expect(await listFacts(db, me)).toHaveLength(0);
  });

  it("need a label and value, and a known category", async () => {
    await expect(createFact(db, me, { label: "", value: "x" })).rejects.toThrow("Label is required");
    await expect(createFact(db, me, { label: "x", value: "   " })).rejects.toThrow("Value is required");
    await expect(createFact(db, me, { label: "x", value: "y", category: "nope" })).rejects.toThrow("category must be one of");
    await expect(createFact(db, me, { label: "x".repeat(81), value: "y" })).rejects.toThrow("too long");
    await expect(createFact(db, me, { label: 5, value: "y" })).rejects.toThrow("must be text");
  });

  it("are private to their owner", async () => {
    const f = await createFact(db, them, { label: "Secret", value: "x" });
    expect(await listFacts(db, me)).toHaveLength(0);
    await expect(updateFact(db, me, f.id, { value: "hacked" })).rejects.toThrow("Fact not found");
    await expect(deleteFact(db, me, f.id)).rejects.toThrow("Fact not found");
  });
});

describe("jobs", () => {
  it("are created with requirements pulled from the posting's bullet points", async () => {
    const j = await job(me, { posting: POSTING, url: "https://fernway.studio/jobs/1", closes_on: "2026-12-24" });
    expect(j.requirements.map((r) => r.text)).toEqual([
      "5+ years in product design",
      "Right to work in the EU",
      "Figma and prototyping",
      "Portfolio of shipped work",
      "Experience with design systems",
    ]);
    expect(j.requirements.every((r) => r.status === "unknown")).toBe(true);
    expect(j.url).toBe("https://fernway.studio/jobs/1");
  });

  it("don't import the same requirement twice", async () => {
    const j = await job(me, { posting: POSTING });
    expect(await importRequirements(db, me, j.id)).toBe(0);
    expect((await getJobDetail(db, me, j.id)).requirements).toHaveLength(5);
  });

  it("check their inputs", async () => {
    await expect(job(me, { company: "" })).rejects.toThrow("Company is required");
    await expect(job(me, { url: "javascript:alert(1)" })).rejects.toThrow("Link must be a web address");
    await expect(job(me, { closes_on: "next week" })).rejects.toThrow("Closing date must be a date");
  });

  it("can be starred, archived and edited, keeping other fields", async () => {
    const j = await job(me, { location: "Remote, EU" });
    const k = await updateJob(db, me, j.id, { starred: true, salary: "€78–92k" });
    expect(k).toMatchObject({ starred: 1, salary: "€78–92k", location: "Remote, EU", company: "Fernway Studio" });
    const l = await updateJob(db, me, j.id, { status: "archived" });
    expect(l.status).toBe("archived");
    await expect(updateJob(db, me, j.id, { status: "deleted" })).rejects.toThrow("status must be one of");
  });

  it("track the fit check: link a fact and the requirement is met", async () => {
    const j = await job(me, { posting: POSTING });
    const f = await createFact(db, me, { category: "work_rights", label: "EU work rights", value: "EU citizen" });
    const r = j.requirements[1];
    const after = await updateRequirement(db, me, r.id, { fact_id: f.id });
    expect(after.requirements[1]).toMatchObject({ status: "met", fact_id: f.id });
    const gap = await updateRequirement(db, me, j.requirements[0].id, { status: "gap" });
    expect(gap.requirements[0].status).toBe("gap");
    const list = await listJobs(db, me);
    expect(list[0]).toMatchObject({ req_total: 5, req_met: 1, req_gap: 1 });
    // deleting the fact keeps the requirement but unlinks it
    await deleteFact(db, me, f.id);
    expect((await getJobDetail(db, me, j.id)).requirements[1].fact_id).toBeNull();
  });

  it("can't use someone else's fact as evidence", async () => {
    const j = await job(me, { posting: POSTING });
    const theirs = await createFact(db, them, { label: "x", value: "y" });
    await expect(updateRequirement(db, me, j.requirements[0].id, { fact_id: theirs.id })).rejects.toThrow("Fact not found");
  });

  it("are private to their owner, requirements included", async () => {
    const j = await job(them, { posting: POSTING });
    expect(await listJobs(db, me)).toHaveLength(0);
    await expect(getJob(db, me, j.id)).rejects.toThrow("Job not found");
    await expect(updateJob(db, me, j.id, { title: "x" })).rejects.toThrow("Job not found");
    await expect(deleteJob(db, me, j.id)).rejects.toThrow("Job not found");
    await expect(addRequirement(db, me, j.id, { text: "x" })).rejects.toThrow("Job not found");
    await expect(updateRequirement(db, me, j.requirements[0].id, { status: "met" })).rejects.toThrow("Requirement not found");
  });

  it("delete cleanly, with their application and requirements", async () => {
    const j = await job(me, { posting: POSTING });
    const a = await createApplication(db, me, j.id);
    const e = await createEvent(db, me, { title: "Interview", kind: "interview", starts_at: "2026-12-21T10:00:00Z", ends_at: "2026-12-21T11:00:00Z", job_id: j.id });
    await deleteJob(db, me, j.id);
    await expect(getApplication(db, me, a.id)).rejects.toThrow("Application not found");
    expect((await db.execute("SELECT COUNT(*) n FROM requirements")).rows[0].n).toBe(0);
    const events = await listEvents(db, me, "2026-12-20T00:00:00Z", "2026-12-22T00:00:00Z");
    expect(events).toEqual([expect.objectContaining({ id: e.id, job_id: null })]);
  });
});

describe("requirement lines", () => {
  it("are bullet and numbered items only", () => {
    expect(requirementLines("Intro text\n- one\nnot a bullet\n  * two  \n10. three\n-no space")).toEqual(["one", "two", "three"]);
  });
});

describe("applications", () => {
  const ready = async () => {
    const j = await job();
    const a = await createApplication(db, me, j.id);
    await updateApplication(db, me, a.id, { resume: "Six years in product design.", answers: "Notice period: 4 weeks." });
    await moveApplication(db, me, a.id, { stage: "ready" });
    return { j, a };
  };

  it("start as a draft, one per job, and mark the job as applying", async () => {
    const j = await job();
    const a = await createApplication(db, me, j.id);
    expect(a.stage).toBe("draft");
    expect(a.history.map((h) => h.to_stage)).toEqual(["draft"]);
    expect((await getJob(db, me, j.id)).status).toBe("applying");
    await expect(createApplication(db, me, j.id)).rejects.toThrow("already has an application");
  });

  it("can't be marked ready while empty", async () => {
    const j = await job();
    const a = await createApplication(db, me, j.id);
    await expect(moveApplication(db, me, a.id, { stage: "ready" })).rejects.toThrow("Write the resume or answers");
  });

  it("go draft → ready → approved → sent → interview → offer", async () => {
    const { a } = await ready();
    const approved = await moveApplication(db, me, a.id, { stage: "approved" });
    expect(approved).toMatchObject({ stage: "approved", approvedTextIntact: true });
    expect(approved.approved_at).toBeTruthy();
    const sent = await moveApplication(db, me, a.id, { stage: "sent", note: "Sent through their careers page" });
    expect(sent.sent_at).toBeTruthy();
    await moveApplication(db, me, a.id, { stage: "interview" });
    const offer = await moveApplication(db, me, a.id, { stage: "offer" });
    expect(offer.history.map((h) => h.to_stage)).toEqual(["draft", "ready", "approved", "sent", "interview", "offer"]);
    expect(offer.history[3].note).toBe("Sent through their careers page");
  });

  it("can't skip the approval", async () => {
    const { a } = await ready();
    await expect(moveApplication(db, me, a.id, { stage: "sent" })).rejects.toThrow("Can't move from ready to sent");
    const j2 = await job();
    const b = await createApplication(db, me, j2.id);
    await expect(moveApplication(db, me, b.id, { stage: "approved" })).rejects.toThrow("Can't move from draft to approved");
  });

  it("need approving again after any edit (approval is locked to the text)", async () => {
    const { a } = await ready();
    await moveApplication(db, me, a.id, { stage: "approved" });
    const edited = await updateApplication(db, me, a.id, { answers: "Notice period: 2 weeks." });
    expect(edited).toMatchObject({ stage: "ready", approved_hash: null, approvedTextIntact: false });
    expect(edited.history.at(-1)).toMatchObject({ from_stage: "approved", to_stage: "ready", note: expect.stringContaining("Edited after approval") });
    await expect(moveApplication(db, me, a.id, { stage: "sent" })).rejects.toThrow("Can't move from ready to sent");
  });

  it("refuse to be marked sent if the approved text was changed behind its back", async () => {
    const { a } = await ready();
    await moveApplication(db, me, a.id, { stage: "approved" });
    await db.execute({ sql: "UPDATE applications SET answers = 'tampered' WHERE id = ?", args: [a.id] });
    await expect(moveApplication(db, me, a.id, { stage: "sent" })).rejects.toThrow("Approve the exact text");
  });

  it("can't be edited or deleted once sent, but can be withdrawn", async () => {
    const { a, j } = await ready();
    await moveApplication(db, me, a.id, { stage: "approved" });
    await moveApplication(db, me, a.id, { stage: "sent" });
    await expect(updateApplication(db, me, a.id, { resume: "changed" })).rejects.toThrow("can't be edited");
    await expect(deleteApplication(db, me, a.id)).rejects.toThrow("Withdraw it instead");
    const w = await moveApplication(db, me, a.id, { stage: "withdrawn" });
    expect(w.stage).toBe("withdrawn");
    expect((await getJob(db, me, j.id)).status).toBe("archived");
  });

  it("reject unknown stages and dead ends", async () => {
    const { a } = await ready();
    await expect(moveApplication(db, me, a.id, { stage: "hired" })).rejects.toThrow("stage must be one of");
    await moveApplication(db, me, a.id, { stage: "approved" });
    await moveApplication(db, me, a.id, { stage: "sent" });
    await moveApplication(db, me, a.id, { stage: "rejected" });
    await expect(moveApplication(db, me, a.id, { stage: "interview" })).rejects.toThrow("Can't move from rejected");
  });

  it("deleting an unsent one puts the job back to saved", async () => {
    const j = await job();
    const a = await createApplication(db, me, j.id);
    await deleteApplication(db, me, a.id);
    expect((await getJob(db, me, j.id)).status).toBe("saved");
  });

  it("are private to their owner", async () => {
    const j = await job(them);
    await expect(createApplication(db, me, j.id)).rejects.toThrow("Job not found");
    const a = await createApplication(db, them, j.id);
    await expect(getApplication(db, me, a.id)).rejects.toThrow("Application not found");
    await expect(moveApplication(db, me, a.id, { stage: "withdrawn" })).rejects.toThrow("Application not found");
  });
});

describe("schedule", () => {
  const ev = (extra: Record<string, unknown> = {}) =>
    createEvent(db, me, { title: "Interview", kind: "interview", starts_at: "2026-12-21T10:00:00Z", ends_at: "2026-12-21T10:45:00Z", ...extra });

  it("creates, lists by range, edits and deletes events", async () => {
    const e = await ev({ confirmed: true });
    expect(e).toMatchObject({ title: "Interview", kind: "interview", confirmed: 1 });
    expect(await listEvents(db, me, "2026-12-21T00:00:00Z", "2026-12-22T00:00:00Z")).toHaveLength(1);
    expect(await listEvents(db, me, "2026-12-22T00:00:00Z", "2026-12-23T00:00:00Z")).toHaveLength(0);
    const moved = await updateEvent(db, me, e.id, { starts_at: "2026-12-22T09:00:00Z", ends_at: "2026-12-22T09:30:00Z" });
    expect(moved).toMatchObject({ starts_at: "2026-12-22T09:00:00.000Z", title: "Interview", confirmed: 1 });
    await deleteEvent(db, me, e.id);
    expect(await listEvents(db, me, "2026-12-01T00:00:00Z", "2026-12-31T00:00:00Z")).toHaveLength(0);
  });

  it("check times and links", async () => {
    await expect(ev({ ends_at: "2026-12-21T09:00:00Z" })).rejects.toThrow("end must be after the start");
    await expect(ev({ starts_at: "soon" })).rejects.toThrow("Start must be a date and time");
    await expect(ev({ ends_at: "2026-12-23T10:00:00Z" })).rejects.toThrow("24 hours at most");
    await expect(ev({ kind: "party" })).rejects.toThrow("kind must be one of");
    const theirs = await job(them);
    await expect(ev({ job_id: theirs.id })).rejects.toThrow("Job not found");
  });

  it("are private to their owner", async () => {
    const e = await createEvent(db, them, { title: "x", starts_at: "2026-12-21T10:00:00Z", ends_at: "2026-12-21T11:00:00Z" });
    expect(await listEvents(db, me, "2026-12-01T00:00:00Z", "2026-12-31T00:00:00Z")).toHaveLength(0);
    await expect(updateEvent(db, me, e.id, { title: "y" })).rejects.toThrow("Event not found");
    await expect(deleteEvent(db, me, e.id)).rejects.toThrow("Event not found");
  });
});

describe("overview and companies", () => {
  it("count your work and list what needs you", async () => {
    const NOW = "2026-12-18T09:00:00.000Z";
    await createFact(db, me, { label: "a", value: "b" });
    await createFact(db, me, { label: "c", value: "d", confirmed: false });
    const j1 = await job(me, { closes_on: "2026-12-19", posting: POSTING, starred: true });
    const j2 = await job(me, { company: "Lumen Freight", title: "Design Lead" });
    await updateJob(db, me, j1.id, { starred: true });
    const a = await createApplication(db, me, j2.id);
    await createEvent(db, me, { title: "Call", kind: "interview", starts_at: "2026-12-19T10:00:00Z", ends_at: "2026-12-19T10:30:00Z", job_id: j2.id });
    await job(them); // not mine

    const o = await overview(db, me, NOW);
    expect(o.counts).toEqual({ jobs: 2, starred: 1, facts: 2, unconfirmed: 1 });
    expect(o.stages).toEqual({ draft: 1 });
    expect(o.needs.map((n) => n.kind).sort()).toEqual(["check", "closing", "prepare"]);
    expect(o.needs.find((n) => n.kind === "prepare")).toMatchObject({ appId: a.id, detail: "Design Lead at Lumen Freight" });
    expect(o.needs.find((n) => n.kind === "closing")?.title).toBe("Closes tomorrow");
    expect(o.upcoming).toEqual([expect.objectContaining({ title: "Call", company: "Lumen Freight" })]);
  });

  it("group your jobs by company, ignoring case and spaces", async () => {
    await job(me, { company: "Fernway Studio" });
    await job(me, { company: "fernway studio ", title: "Researcher" });
    await job(me, { company: "Lumen" });
    await job(them, { company: "Fernway Studio" });
    const c = await companies(db, me);
    expect(c).toHaveLength(2);
    expect(c.find((x) => x.name.toLowerCase() === "fernway studio")?.jobs).toHaveLength(2);
  });
});
