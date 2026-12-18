/**
 * The dashboard's API over real HTTP against the production build: signed-in
 * only, same-site writes only, each person sees only their own records, and
 * the whole flow from facts to a sent application works.
 */
import { beforeAll, describe, expect, it } from "vitest";
import { base, cookieValue, get, signIn } from "./sign-in";

type Json = Record<string, unknown> & { id: number };

async function session(sub: string, name: string) {
  const { back } = await signIn({ sub, email: `${sub}@example.com`, name });
  return `sid=${cookieValue(back, "sid")!.value}`;
}

function client(cookie: string) {
  const call = async (method: string, path: string, body?: unknown, origin = base) => {
    const res = await get(path, cookie, {
      method,
      headers: { origin, ...(body !== undefined ? { "content-type": "application/json" } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const data = res.status === 204 ? null : await res.json();
    return { status: res.status, data };
  };
  return {
    get: (p: string) => call("GET", p),
    post: (p: string, b?: unknown, origin?: string) => call("POST", p, b, origin),
    patch: (p: string, b: unknown) => call("PATCH", p, b),
    del: (p: string) => call("DELETE", p),
  };
}

let asha: ReturnType<typeof client>;
let ben: ReturnType<typeof client>;

beforeAll(async () => {
  asha = client(await session("api-asha", "Asha Rao"));
  ben = client(await session("api-ben", "Ben Okafor"));
});

describe("the API is private", () => {
  it("needs you signed in", async () => {
    for (const path of ["/api/facts", "/api/jobs", "/api/applications", "/api/overview", "/api/companies", "/api/events?from=2026-12-01&to=2026-12-08"]) {
      const res = await get(path);
      expect(res.status, path).toBe(401);
      expect(await res.json()).toEqual({ error: "Sign in first" });
    }
    expect((await get("/api/facts", "sid=" + "a".repeat(64), { method: "POST", body: "{}" })).status).toBe(401);
  });

  it("refuses writes sent from another site", async () => {
    const r = await asha.post("/api/facts", { label: "x", value: "y" }, "https://evil.example");
    expect(r).toEqual({ status: 403, data: { error: "Not allowed" } });
  });

  it("refuses bad JSON and explains bad input", async () => {
    const raw = await get("/api/facts", undefined, { method: "POST" });
    expect(raw.status).toBe(401);
    expect((await asha.post("/api/facts", [1, 2])).status).toBe(400);
    expect(await asha.post("/api/facts", { label: "", value: "y" })).toEqual({ status: 400, data: { error: "Label is required" } });
    expect((await asha.get("/api/jobs/abc")).status).toBe(400);
    expect((await asha.get("/api/jobs/999999")).status).toBe(404);
  });

  it("keeps each person's records to themselves", async () => {
    const fact = (await ben.post("/api/facts", { label: "Ben's secret", value: "x" })).data as Json;
    const job = (await ben.post("/api/jobs", { company: "Ben Co", title: "Ben's job", posting: "- one" })).data as Json & { requirements: Json[] };

    expect(((await asha.get("/api/facts")).data as Json[]).some((f) => f.id === fact.id)).toBe(false);
    expect(((await asha.get("/api/jobs")).data as Json[]).some((j) => j.id === job.id)).toBe(false);
    expect((await asha.get(`/api/jobs/${job.id}`)).status).toBe(404);
    expect((await asha.patch(`/api/facts/${fact.id}`, { value: "hacked" })).status).toBe(404);
    expect((await asha.del(`/api/jobs/${job.id}`)).status).toBe(404);
    expect((await asha.patch(`/api/requirements/${job.requirements[0].id}`, { status: "met" })).status).toBe(404);
    expect((await asha.post("/api/applications", { job_id: job.id })).status).toBe(404);
    expect(
      (await asha.post("/api/events", { title: "x", starts_at: "2026-12-21T10:00:00Z", ends_at: "2026-12-21T11:00:00Z", job_id: job.id })).status,
    ).toBe(404);
    // still intact for Ben
    expect(((await ben.get(`/api/jobs/${job.id}`)).data as Json).title).toBe("Ben's job");
  });
});

describe("a whole application, start to finish", () => {
  it("facts → job → fit check → application → approve → sent → interview", async () => {
    // facts
    const rights = await asha.post("/api/facts", { category: "work_rights", label: "EU work rights", value: "EU citizen" });
    expect(rights.status).toBe(201);
    const fact = rights.data as Json;

    // job, with requirements pulled from the posting
    const created = await asha.post("/api/jobs", {
      company: "Fernway Studio",
      title: "Senior Product Designer",
      url: "https://fernway.example/jobs/42",
      closes_on: "2026-12-30",
      posting: "We're hiring.\n- Right to work in the EU\n- 5+ years in product design\n• Figma",
    });
    expect(created.status).toBe(201);
    const job = created.data as Json & { requirements: Json[] };
    expect(job.requirements.map((r) => r.text)).toEqual(["Right to work in the EU", "5+ years in product design", "Figma"]);

    // fit check: back one requirement with a fact, mark one a gap
    const linked = (await asha.patch(`/api/requirements/${job.requirements[0].id}`, { fact_id: fact.id })).data as { requirements: Json[] };
    expect(linked.requirements[0]).toMatchObject({ status: "met", fact_id: fact.id });
    await asha.patch(`/api/requirements/${job.requirements[2].id}`, { status: "gap" });
    const listed = ((await asha.get("/api/jobs")).data as Json[]).find((j) => j.id === job.id)!;
    expect(listed).toMatchObject({ req_total: 3, req_met: 1, req_gap: 1 });

    // application
    const started = await asha.post("/api/applications", { job_id: job.id });
    expect(started.status).toBe(201);
    const app = started.data as Json;
    expect(app.stage).toBe("draft");
    expect((await asha.post("/api/applications", { job_id: job.id })).status).toBe(409);

    const move = (stage: string, note?: string) => asha.post(`/api/applications/${app.id}/stage`, { stage, note });
    expect((await move("ready")).data).toEqual({ error: "Write the resume or answers before marking it ready" });
    await asha.patch(`/api/applications/${app.id}`, { resume: "• Six years in product design", answers: "Right to work: EU citizen" });
    expect((await move("ready")).status).toBe(200);
    expect((await move("sent")).status).toBe(400); // can't skip the approval
    const approved = (await move("approved")).data as Json;
    expect(approved).toMatchObject({ stage: "approved", approvedTextIntact: true });

    // editing after approval needs a fresh approval
    const edited = (await asha.patch(`/api/applications/${app.id}`, { answers: "Right to work: EU citizen, no visa needed" })).data as Json;
    expect(edited).toMatchObject({ stage: "ready", approvedTextIntact: false });
    await move("approved");
    const sent = (await move("sent", "Careers page")).data as Json & { history: Json[] };
    expect(sent.stage).toBe("sent");
    expect(sent.history.at(-1)).toMatchObject({ to_stage: "sent", note: "Careers page" });
    expect((await asha.patch(`/api/applications/${app.id}`, { resume: "changed" })).status).toBe(400);
    expect((await asha.del(`/api/applications/${app.id}`)).status).toBe(400);

    // schedule the interview
    const ev = await asha.post("/api/events", { title: "Interview", kind: "interview", starts_at: "2026-12-22T10:00:00Z", ends_at: "2026-12-22T10:45:00Z", job_id: job.id, confirmed: true });
    expect(ev.status).toBe(201);
    expect((await move("interview")).status).toBe(200);
    const week = (await asha.get("/api/events?from=2026-12-21T00:00:00Z&to=2026-12-28T00:00:00Z")).data as Json[];
    expect(week).toEqual([expect.objectContaining({ title: "Interview", company: "Fernway Studio", confirmed: 1 })]);
    expect((await asha.get("/api/events?from=2026-01-01&to=2026-12-31")).status).toBe(400); // range too long

    // overview and companies reflect it all
    const o = (await asha.get("/api/overview")).data as { counts: Json; stages: Record<string, number> };
    expect(o.counts).toMatchObject({ jobs: 1, facts: 1 });
    expect(o.stages).toEqual({ interview: 1 });
    const companies = (await asha.get("/api/companies")).data as { name: string; jobs: Json[] }[];
    expect(companies).toEqual([expect.objectContaining({ name: "Fernway Studio", jobs: [expect.objectContaining({ stage: "interview" })] })]);

    // and deleting the job cleans up after it
    expect((await asha.del(`/api/jobs/${job.id}`)).status).toBe(204);
    expect((await asha.get(`/api/applications/${app.id}`)).status).toBe(404);
    expect(((await asha.get("/api/events?from=2026-12-21T00:00:00Z&to=2026-12-28T00:00:00Z")).data as Json[])[0].job_id).toBeNull();
  });
});
