/** Jobs you're looking at, and a by-hand fit check: each requirement is met or a gap, backed by a fact. */
import type { Db } from "@/lib/auth/db";
import { all, now, NotFound, one, run } from "./db-util";
import { getFact } from "./facts";
import { bool, day, has, id as toId, oneOf, optionalId, text, url } from "./validate";

export const JOB_STATUSES = ["saved", "applying", "archived"] as const;
export const REQ_STATUSES = ["unknown", "met", "gap"] as const;

export type Job = {
  id: number;
  company: string;
  title: string;
  url: string;
  location: string;
  salary: string;
  source: string;
  closes_on: string | null;
  posting: string;
  notes: string;
  status: (typeof JOB_STATUSES)[number];
  starred: number;
  created_at: string;
  updated_at: string;
};

export type JobListItem = Job & { req_total: number; req_met: number; req_gap: number; stage: string | null };

export type Requirement = { id: number; job_id: number; text: string; status: (typeof REQ_STATUSES)[number]; fact_id: number | null; position: number };

const COLS = "j.id, j.company, j.title, j.url, j.location, j.salary, j.source, j.closes_on, j.posting, j.notes, j.status, j.starred, j.created_at, j.updated_at";

export const listJobs = (db: Db, userId: number) =>
  all<JobListItem>(
    db,
    `SELECT ${COLS},
       (SELECT COUNT(*) FROM requirements r WHERE r.job_id = j.id) AS req_total,
       (SELECT COUNT(*) FROM requirements r WHERE r.job_id = j.id AND r.status = 'met') AS req_met,
       (SELECT COUNT(*) FROM requirements r WHERE r.job_id = j.id AND r.status = 'gap') AS req_gap,
       (SELECT a.stage FROM applications a WHERE a.job_id = j.id) AS stage
     FROM jobs j WHERE j.user_id = ? ORDER BY j.starred DESC, j.updated_at DESC, j.id DESC`,
    [userId],
  );

export async function getJob(db: Db, userId: number, id: number) {
  const j = await one<Job>(db, `SELECT ${COLS} FROM jobs j WHERE j.id = ? AND j.user_id = ?`, [id, userId]);
  if (!j) throw new NotFound("Job");
  return j;
}

export async function getJobDetail(db: Db, userId: number, id: number) {
  const job = await getJob(db, userId, id);
  const requirements = await all<Requirement>(db, "SELECT id, job_id, text, status, fact_id, position FROM requirements WHERE job_id = ? ORDER BY position, id", [id]);
  const application = await one<{ id: number; stage: string }>(db, "SELECT id, stage FROM applications WHERE job_id = ?", [id]);
  return { ...job, requirements, application };
}

function fields(body: Record<string, unknown>) {
  return {
    company: text(body, "company", { label: "Company", max: 120, required: true }),
    title: text(body, "title", { label: "Job title", max: 160, required: true }),
    url: url(body, "url", "Link"),
    location: text(body, "location", { label: "Location", max: 120 }),
    salary: text(body, "salary", { label: "Salary", max: 80 }),
    source: text(body, "source", { label: "Source", max: 80 }),
    closes_on: day(body, "closes_on", "Closing date"),
    posting: text(body, "posting", { label: "Posting", max: 30000 }),
    notes: text(body, "notes", { label: "Notes", max: 5000 }),
  };
}

export async function createJob(db: Db, userId: number, body: Record<string, unknown>) {
  const f = fields(body);
  const rs = await run(
    db,
    "INSERT INTO jobs (user_id, company, title, url, location, salary, source, closes_on, posting, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
    [userId, f.company, f.title, f.url, f.location, f.salary, f.source, f.closes_on, f.posting, f.notes],
  );
  const id = Number(rs.lastInsertRowid);
  // pull requirement lines out of the posting straight away, so the fit check is ready to go
  if (f.posting) await importRequirements(db, userId, id);
  return getJobDetail(db, userId, id);
}

export async function updateJob(db: Db, userId: number, id: number, body: Record<string, unknown>) {
  const j = await getJob(db, userId, id);
  const merged = { ...j, ...body };
  const f = fields(merged);
  const status = has(body, "status") ? oneOf(body, "status", JOB_STATUSES) : j.status;
  const starred = has(body, "starred") ? (bool(body, "starred") ? 1 : 0) : j.starred;
  await run(
    db,
    `UPDATE jobs SET company = ?, title = ?, url = ?, location = ?, salary = ?, source = ?, closes_on = ?, posting = ?, notes = ?,
       status = ?, starred = ?, updated_at = ? WHERE id = ? AND user_id = ?`,
    [f.company, f.title, f.url, f.location, f.salary, f.source, f.closes_on, f.posting, f.notes, status, starred, now(), id, userId],
  );
  return getJobDetail(db, userId, id);
}

export async function deleteJob(db: Db, userId: number, id: number) {
  await getJob(db, userId, id);
  const app = await one<{ id: number }>(db, "SELECT id FROM applications WHERE job_id = ?", [id]);
  if (app) {
    await run(db, "DELETE FROM stage_history WHERE application_id = ?", [app.id]);
    await run(db, "DELETE FROM applications WHERE id = ?", [app.id]);
  }
  await run(db, "DELETE FROM requirements WHERE job_id = ?", [id]);
  await run(db, "UPDATE events SET job_id = NULL WHERE job_id = ? AND user_id = ?", [id, userId]);
  await run(db, "DELETE FROM jobs WHERE id = ? AND user_id = ?", [id, userId]);
}

/**
 * Lines from a posting that read like requirements: bullet points and numbered items.
 * Not AI: just the posting's own list items, for you to mark met or gap.
 */
export function requirementLines(posting: string) {
  const out: string[] = [];
  for (const raw of posting.split(/\r?\n/)) {
    const m = /^\s*(?:[-*•·▪◦‣–—]|\d{1,2}[.)])\s+(.+)$/.exec(raw);
    if (!m) continue;
    const line = m[1].trim().replace(/\s+/g, " ");
    if (line.length >= 3 && line.length <= 400 && !out.includes(line)) out.push(line);
    if (out.length >= 40) break;
  }
  return out;
}

export async function importRequirements(db: Db, userId: number, jobId: number) {
  const job = await getJob(db, userId, jobId);
  const existing = new Set((await all<{ text: string }>(db, "SELECT text FROM requirements WHERE job_id = ?", [jobId])).map((r) => r.text));
  const start = (await one<{ n: number }>(db, "SELECT COALESCE(MAX(position), -1) + 1 AS n FROM requirements WHERE job_id = ?", [jobId]))!.n;
  const lines = requirementLines(job.posting).filter((l) => !existing.has(l));
  for (const [i, line] of lines.entries()) {
    await run(db, "INSERT INTO requirements (job_id, text, position) VALUES (?, ?, ?)", [jobId, line, start + i]);
  }
  return lines.length;
}

export async function addRequirement(db: Db, userId: number, jobId: number, body: Record<string, unknown>) {
  await getJob(db, userId, jobId);
  const t = text(body, "text", { label: "Requirement", max: 400, required: true });
  const pos = (await one<{ n: number }>(db, "SELECT COALESCE(MAX(position), -1) + 1 AS n FROM requirements WHERE job_id = ?", [jobId]))!.n;
  await run(db, "INSERT INTO requirements (job_id, text, position) VALUES (?, ?, ?)", [jobId, t, pos]);
  return getJobDetail(db, userId, jobId);
}

async function ownRequirement(db: Db, userId: number, reqId: number) {
  const r = await one<Requirement>(
    db,
    "SELECT r.id, r.job_id, r.text, r.status, r.fact_id, r.position FROM requirements r JOIN jobs j ON j.id = r.job_id WHERE r.id = ? AND j.user_id = ?",
    [reqId, userId],
  );
  if (!r) throw new NotFound("Requirement");
  return r;
}

export async function updateRequirement(db: Db, userId: number, reqId: number, body: Record<string, unknown>) {
  const r = await ownRequirement(db, userId, reqId);
  const status = has(body, "status") ? oneOf(body, "status", REQ_STATUSES) : r.status;
  let factId = r.fact_id;
  if (has(body, "fact_id")) {
    factId = optionalId(body, "fact_id", "Fact");
    if (factId != null) await getFact(db, userId, factId); // only your own facts
  }
  const t = has(body, "text") ? text(body, "text", { label: "Requirement", max: 400, required: true }) : r.text;
  // linking a fact means you've shown you meet it
  const finalStatus = has(body, "fact_id") && factId != null && !has(body, "status") ? "met" : status;
  await run(db, "UPDATE requirements SET status = ?, fact_id = ?, text = ? WHERE id = ?", [finalStatus, factId, t, reqId]);
  await run(db, "UPDATE jobs SET updated_at = ? WHERE id = ?", [now(), r.job_id]);
  return getJobDetail(db, userId, r.job_id);
}

export async function deleteRequirement(db: Db, userId: number, reqId: number) {
  const r = await ownRequirement(db, userId, reqId);
  await run(db, "DELETE FROM requirements WHERE id = ?", [reqId]);
  return getJobDetail(db, userId, r.job_id);
}

export const jobId = toId;
