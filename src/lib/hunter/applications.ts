/**
 * Applications: one per job, moved through stages by you.
 *
 * The approval is locked to the exact text, as in the Runaboutx desk: approving
 * records a fingerprint of the resume and answers, editing them afterwards sends
 * the application back to "ready", and it can only be marked sent while the
 * approved text is unchanged. Hunter never sends anything itself.
 */
import crypto from "node:crypto";
import type { Db } from "@/lib/auth/db";
import { all, now, NotFound, one, run } from "./db-util";
import { getJob } from "./jobs";
import { has, oneOf, text, InputError } from "./validate";

export const STAGES = ["draft", "ready", "approved", "sent", "interview", "offer", "rejected", "withdrawn"] as const;
export type Stage = (typeof STAGES)[number];

/** Where each stage can go next. */
export const NEXT: Record<Stage, readonly Stage[]> = {
  draft: ["ready", "withdrawn"],
  ready: ["draft", "approved", "withdrawn"],
  approved: ["ready", "sent", "withdrawn"],
  sent: ["interview", "offer", "rejected", "withdrawn"],
  interview: ["offer", "rejected", "withdrawn"],
  offer: [],
  rejected: [],
  withdrawn: ["draft"],
};

const EDITABLE: readonly Stage[] = ["draft", "ready", "approved", "withdrawn"];

export type Application = {
  id: number;
  job_id: number;
  stage: Stage;
  resume: string;
  answers: string;
  approved_hash: string | null;
  approved_at: string | null;
  sent_at: string | null;
  created_at: string;
  updated_at: string;
  company: string;
  title: string;
  closes_on: string | null;
};

export type History = { id: number; from_stage: Stage | null; to_stage: Stage; note: string; at: string };

const fingerprint = (resume: string, answers: string) => crypto.createHash("sha256").update(`${resume}\u0000${answers}`).digest("hex");

const COLS = `a.id, a.job_id, a.stage, a.resume, a.answers, a.approved_hash, a.approved_at, a.sent_at, a.created_at, a.updated_at,
  j.company, j.title, j.closes_on`;

export const listApplications = (db: Db, userId: number) =>
  all<Application>(db, `SELECT ${COLS} FROM applications a JOIN jobs j ON j.id = a.job_id WHERE a.user_id = ? ORDER BY a.updated_at DESC, a.id DESC`, [userId]);

export async function getApplication(db: Db, userId: number, id: number) {
  const a = await one<Application>(db, `SELECT ${COLS} FROM applications a JOIN jobs j ON j.id = a.job_id WHERE a.id = ? AND a.user_id = ?`, [id, userId]);
  if (!a) throw new NotFound("Application");
  const history = await all<History>(db, "SELECT id, from_stage, to_stage, note, at FROM stage_history WHERE application_id = ? ORDER BY id", [id]);
  return { ...a, history, approvedTextIntact: a.approved_hash != null && a.approved_hash === fingerprint(a.resume, a.answers) };
}

async function log(db: Db, appId: number, from: Stage | null, to: Stage, note = "") {
  await run(db, "INSERT INTO stage_history (application_id, from_stage, to_stage, note) VALUES (?, ?, ?, ?)", [appId, from, to, note]);
}

/** Starts an application for one of your jobs (one per job). */
export async function createApplication(db: Db, userId: number, jobId: number) {
  await getJob(db, userId, jobId);
  const existing = await one<{ id: number }>(db, "SELECT id FROM applications WHERE job_id = ?", [jobId]);
  if (existing) throw Object.assign(new InputError("This job already has an application"), { status: 409 });
  const rs = await run(db, "INSERT INTO applications (user_id, job_id) VALUES (?, ?)", [userId, jobId]);
  const id = Number(rs.lastInsertRowid);
  await log(db, id, null, "draft", "Started");
  await run(db, "UPDATE jobs SET status = 'applying', updated_at = ? WHERE id = ?", [now(), jobId]);
  return getApplication(db, userId, id);
}

/** Edits the resume and answers. After approval, any change needs approving again. */
export async function updateApplication(db: Db, userId: number, id: number, body: Record<string, unknown>) {
  const a = await getApplication(db, userId, id);
  if (!has(body, "resume") && !has(body, "answers")) return a;
  if (!EDITABLE.includes(a.stage)) throw new InputError("A sent application can't be edited");
  const resume = has(body, "resume") ? text(body, "resume", { label: "Resume", max: 20000 }) : a.resume;
  const answers = has(body, "answers") ? text(body, "answers", { label: "Answers", max: 20000 }) : a.answers;
  const changed = resume !== a.resume || answers !== a.answers;
  if (!changed) return a;

  if (a.stage === "approved") {
    await run(db, "UPDATE applications SET resume = ?, answers = ?, stage = 'ready', approved_hash = NULL, approved_at = NULL, updated_at = ? WHERE id = ?", [
      resume,
      answers,
      now(),
      id,
    ]);
    await log(db, id, "approved", "ready", "Edited after approval: needs approving again");
  } else {
    await run(db, "UPDATE applications SET resume = ?, answers = ?, updated_at = ? WHERE id = ?", [resume, answers, now(), id]);
  }
  return getApplication(db, userId, id);
}

/** Moves an application to another stage, if that move is allowed. */
export async function moveApplication(db: Db, userId: number, id: number, body: Record<string, unknown>) {
  const a = await getApplication(db, userId, id);
  const to = oneOf(body, "stage", STAGES);
  const note = text(body, "note", { label: "Note", max: 500 });
  if (to === a.stage) return a;
  if (!NEXT[a.stage].includes(to)) throw new InputError(`Can't move from ${a.stage} to ${to}`);

  if (to === "ready" && a.stage === "draft" && !a.resume.trim() && !a.answers.trim())
    throw new InputError("Write the resume or answers before marking it ready");
  if (to === "sent" && !a.approvedTextIntact) throw new InputError("Approve the exact text before marking it sent");

  const t = now();
  if (to === "approved") {
    await run(db, "UPDATE applications SET stage = ?, approved_hash = ?, approved_at = ?, updated_at = ? WHERE id = ?", [to, fingerprint(a.resume, a.answers), t, t, id]);
  } else if (to === "sent") {
    await run(db, "UPDATE applications SET stage = ?, sent_at = ?, updated_at = ? WHERE id = ?", [to, t, t, id]);
  } else if (to === "ready" || to === "draft") {
    await run(db, "UPDATE applications SET stage = ?, approved_hash = NULL, approved_at = NULL, updated_at = ? WHERE id = ?", [to, t, id]);
  } else {
    await run(db, "UPDATE applications SET stage = ?, updated_at = ? WHERE id = ?", [to, t, id]);
  }
  await log(db, id, a.stage, to, note);
  const jobStatus = to === "withdrawn" || to === "rejected" ? "archived" : "applying";
  await run(db, "UPDATE jobs SET status = ?, updated_at = ? WHERE id = ?", [jobStatus, t, a.job_id]);
  return getApplication(db, userId, id);
}

export async function deleteApplication(db: Db, userId: number, id: number) {
  const a = await getApplication(db, userId, id);
  if (a.sent_at) throw new InputError("A sent application is kept as a record. Withdraw it instead.");
  await run(db, "DELETE FROM stage_history WHERE application_id = ?", [id]);
  await run(db, "DELETE FROM applications WHERE id = ?", [id]);
  await run(db, "UPDATE jobs SET status = 'saved', updated_at = ? WHERE id = ? AND status = 'applying'", [now(), a.job_id]);
}
