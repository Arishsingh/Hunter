/** Overview numbers, what needs you, and companies: all worked out from your own records. */
import type { Db } from "@/lib/auth/db";
import { all, one } from "./db-util";
import type { Stage } from "./applications";

export type NeedsYou = { kind: "prepare" | "approve" | "send" | "closing" | "check" | "followup"; title: string; detail: string; jobId: number | null; appId: number | null };

export async function overview(db: Db, userId: number, nowIso = new Date().toISOString()) {
  const counts = (await one<{ jobs: number; starred: number; facts: number; unconfirmed: number }>(
    db,
    `SELECT
       (SELECT COUNT(*) FROM jobs WHERE user_id = ? AND status != 'archived') AS jobs,
       (SELECT COUNT(*) FROM jobs WHERE user_id = ? AND starred = 1 AND status != 'archived') AS starred,
       (SELECT COUNT(*) FROM facts WHERE user_id = ?) AS facts,
       (SELECT COUNT(*) FROM facts WHERE user_id = ? AND confirmed = 0) AS unconfirmed`,
    [userId, userId, userId, userId],
  ))!;
  const stageRows = await all<{ stage: Stage; n: number }>(db, "SELECT stage, COUNT(*) AS n FROM applications WHERE user_id = ? GROUP BY stage", [userId]);
  const stages = Object.fromEntries(stageRows.map((r) => [r.stage, r.n])) as Partial<Record<Stage, number>>;

  const needs: NeedsYou[] = [];
  const apps = await all<{ id: number; job_id: number; stage: Stage; company: string; title: string }>(
    db,
    "SELECT a.id, a.job_id, a.stage, j.company, j.title FROM applications a JOIN jobs j ON j.id = a.job_id WHERE a.user_id = ? AND a.stage IN ('draft','ready','approved') ORDER BY a.updated_at",
    [userId],
  );
  for (const a of apps) {
    const where = `${a.title} at ${a.company}`;
    if (a.stage === "draft") needs.push({ kind: "prepare", title: "Finish the draft", detail: where, jobId: a.job_id, appId: a.id });
    if (a.stage === "ready") needs.push({ kind: "approve", title: "Approve the text", detail: where, jobId: a.job_id, appId: a.id });
    if (a.stage === "approved") needs.push({ kind: "send", title: "Send it yourself, then mark it sent", detail: where, jobId: a.job_id, appId: a.id });
  }

  const today = nowIso.slice(0, 10);
  const soon = new Date(Date.parse(nowIso) + 3 * 864e5).toISOString().slice(0, 10);
  const closing = await all<{ id: number; company: string; title: string; closes_on: string }>(
    db,
    `SELECT j.id, j.company, j.title, j.closes_on FROM jobs j
     WHERE j.user_id = ? AND j.status != 'archived' AND j.closes_on IS NOT NULL AND j.closes_on >= ? AND j.closes_on <= ?
       AND NOT EXISTS (SELECT 1 FROM applications a WHERE a.job_id = j.id AND a.sent_at IS NOT NULL)
     ORDER BY j.closes_on`,
    [userId, today, soon],
  );
  const tomorrow = new Date(Date.parse(nowIso) + 864e5).toISOString().slice(0, 10);
  const when = (d: string) => (d === today ? "today" : d === tomorrow ? "tomorrow" : `in ${Math.round((Date.parse(d) - Date.parse(today)) / 864e5)} days`);
  for (const j of closing) needs.push({ kind: "closing", title: `Closes ${when(j.closes_on)}`, detail: `${j.title} at ${j.company}`, jobId: j.id, appId: null });

  const unchecked = await all<{ id: number; company: string; title: string; n: number }>(
    db,
    `SELECT j.id, j.company, j.title, COUNT(r.id) AS n FROM jobs j JOIN requirements r ON r.job_id = j.id
     WHERE j.user_id = ? AND j.status = 'saved' AND r.status = 'unknown' GROUP BY j.id ORDER BY j.updated_at DESC LIMIT 5`,
    [userId],
  );
  for (const j of unchecked) needs.push({ kind: "check", title: `Check ${j.n} requirement${j.n === 1 ? "" : "s"}`, detail: `${j.title} at ${j.company}`, jobId: j.id, appId: null });

  const upcoming = await all<{ id: number; title: string; kind: string; starts_at: string; ends_at: string; company: string | null }>(
    db,
    `SELECT e.id, e.title, e.kind, e.starts_at, e.ends_at, j.company FROM events e LEFT JOIN jobs j ON j.id = e.job_id
     WHERE e.user_id = ? AND e.ends_at > ? AND e.starts_at < ? ORDER BY e.starts_at LIMIT 8`,
    [userId, nowIso, new Date(Date.parse(nowIso) + 7 * 864e5).toISOString()],
  );

  return { counts, stages, needs, upcoming };
}

export async function companies(db: Db, userId: number) {
  const rows = await all<{ id: number; company: string; title: string; status: string; stage: Stage | null; updated_at: string }>(
    db,
    `SELECT j.id, j.company, j.title, j.status, a.stage, j.updated_at FROM jobs j LEFT JOIN applications a ON a.job_id = j.id
     WHERE j.user_id = ? ORDER BY j.updated_at DESC`,
    [userId],
  );
  const map = new Map<string, { name: string; jobs: typeof rows; lastActivity: string }>();
  for (const r of rows) {
    const key = r.company.trim().toLowerCase();
    const c = map.get(key) ?? { name: r.company.trim(), jobs: [], lastActivity: r.updated_at };
    c.jobs.push(r);
    if (r.updated_at > c.lastActivity) c.lastActivity = r.updated_at;
    map.set(key, c);
  }
  return [...map.values()].sort((a, b) => b.lastActivity.localeCompare(a.lastActivity));
}
