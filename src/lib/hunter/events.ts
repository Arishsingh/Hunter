/** Schedule: interviews, deadlines, follow-ups and tasks, optionally linked to a job. */
import type { Db } from "@/lib/auth/db";
import { all, NotFound, one, run } from "./db-util";
import { getJob } from "./jobs";
import { bool, has, InputError, moment, oneOf, optionalId, text } from "./validate";

export const EVENT_KINDS = ["interview", "deadline", "followup", "task"] as const;

export type HunterEvent = {
  id: number;
  job_id: number | null;
  title: string;
  kind: (typeof EVENT_KINDS)[number];
  starts_at: string;
  ends_at: string;
  confirmed: number;
  notes: string;
  company: string | null;
};

const COLS = "e.id, e.job_id, e.title, e.kind, e.starts_at, e.ends_at, e.confirmed, e.notes, j.company";

/** Events that overlap [from, to). */
export const listEvents = (db: Db, userId: number, from: string, to: string) =>
  all<HunterEvent>(
    db,
    `SELECT ${COLS} FROM events e LEFT JOIN jobs j ON j.id = e.job_id WHERE e.user_id = ? AND e.starts_at < ? AND e.ends_at > ? ORDER BY e.starts_at`,
    [userId, to, from],
  );

export async function getEvent(db: Db, userId: number, id: number) {
  const e = await one<HunterEvent>(db, `SELECT ${COLS} FROM events e LEFT JOIN jobs j ON j.id = e.job_id WHERE e.id = ? AND e.user_id = ?`, [id, userId]);
  if (!e) throw new NotFound("Event");
  return e;
}

async function fields(db: Db, userId: number, body: Record<string, unknown>) {
  const title = text(body, "title", { label: "Title", max: 160, required: true });
  const kind = oneOf(body, "kind", EVENT_KINDS, "task");
  const starts = moment(body, "starts_at", "Start");
  const ends = moment(body, "ends_at", "End");
  if (ends <= starts) throw new InputError("The end must be after the start");
  if (Date.parse(ends) - Date.parse(starts) > 24 * 36e5) throw new InputError("An event can last 24 hours at most");
  const jobId = optionalId(body, "job_id", "Job");
  if (jobId != null) await getJob(db, userId, jobId); // only your own jobs
  return { title, kind, starts, ends, jobId, confirmed: bool(body, "confirmed") ? 1 : 0, notes: text(body, "notes", { label: "Notes", max: 2000 }) };
}

export async function createEvent(db: Db, userId: number, body: Record<string, unknown>) {
  const f = await fields(db, userId, body);
  const rs = await run(db, "INSERT INTO events (user_id, job_id, title, kind, starts_at, ends_at, confirmed, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?)", [
    userId,
    f.jobId,
    f.title,
    f.kind,
    f.starts,
    f.ends,
    f.confirmed,
    f.notes,
  ]);
  return getEvent(db, userId, Number(rs.lastInsertRowid));
}

export async function updateEvent(db: Db, userId: number, id: number, body: Record<string, unknown>) {
  const e = await getEvent(db, userId, id);
  const merged: Record<string, unknown> = {
    title: e.title,
    kind: e.kind,
    starts_at: e.starts_at,
    ends_at: e.ends_at,
    job_id: e.job_id,
    confirmed: !!e.confirmed,
    notes: e.notes,
  };
  for (const k of Object.keys(merged)) if (has(body, k)) merged[k] = body[k];
  const f = await fields(db, userId, merged);
  await run(db, "UPDATE events SET job_id = ?, title = ?, kind = ?, starts_at = ?, ends_at = ?, confirmed = ?, notes = ? WHERE id = ? AND user_id = ?", [
    f.jobId,
    f.title,
    f.kind,
    f.starts,
    f.ends,
    f.confirmed,
    f.notes,
    id,
    userId,
  ]);
  return getEvent(db, userId, id);
}

export async function deleteEvent(db: Db, userId: number, id: number) {
  await getEvent(db, userId, id);
  await run(db, "DELETE FROM events WHERE id = ? AND user_id = ?", [id, userId]);
}
