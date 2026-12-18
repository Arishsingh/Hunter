/**
 * Sign-in database: users and sessions, the same two tables the Runaboutx desk
 * uses. SQLite through libsql, so it is a local file during development and a
 * Turso database once TURSO_DATABASE_URL is set (needed on Vercel, where the
 * file system is not kept between requests).
 */
import { createClient, type Client } from "@libsql/client";
import fs from "node:fs";
import path from "node:path";

export type Db = Client;

export type User = {
  id: number;
  name: string;
  email: string;
  google_sub: string | null;
  picture: string | null;
  active: number;
  created_at: string;
};

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE COLLATE NOCASE,
    google_sub TEXT,
    picture TEXT,
    active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS users_google_sub ON users(google_sub) WHERE google_sub IS NOT NULL`,
  `CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id),
    expires_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS audit (
    id INTEGER PRIMARY KEY,
    user_id INTEGER,
    action TEXT NOT NULL,
    detail TEXT NOT NULL DEFAULT '',
    at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
  )`,
  /* ── Hunter: everything below belongs to one user ── */
  `CREATE TABLE IF NOT EXISTS facts (
    id INTEGER PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id),
    category TEXT NOT NULL,
    label TEXT NOT NULL,
    value TEXT NOT NULL,
    confirmed INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
    updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
  )`,
  `CREATE INDEX IF NOT EXISTS facts_user ON facts(user_id)`,
  `CREATE TABLE IF NOT EXISTS jobs (
    id INTEGER PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id),
    company TEXT NOT NULL,
    title TEXT NOT NULL,
    url TEXT NOT NULL DEFAULT '',
    location TEXT NOT NULL DEFAULT '',
    salary TEXT NOT NULL DEFAULT '',
    source TEXT NOT NULL DEFAULT '',
    closes_on TEXT,
    posting TEXT NOT NULL DEFAULT '',
    notes TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'saved',
    starred INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
    updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
  )`,
  `CREATE INDEX IF NOT EXISTS jobs_user ON jobs(user_id)`,
  `CREATE TABLE IF NOT EXISTS requirements (
    id INTEGER PRIMARY KEY,
    job_id INTEGER NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
    text TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'unknown',
    fact_id INTEGER REFERENCES facts(id) ON DELETE SET NULL,
    position INTEGER NOT NULL DEFAULT 0
  )`,
  `CREATE INDEX IF NOT EXISTS requirements_job ON requirements(job_id)`,
  `CREATE TABLE IF NOT EXISTS applications (
    id INTEGER PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id),
    job_id INTEGER NOT NULL UNIQUE REFERENCES jobs(id) ON DELETE CASCADE,
    stage TEXT NOT NULL DEFAULT 'draft',
    resume TEXT NOT NULL DEFAULT '',
    answers TEXT NOT NULL DEFAULT '',
    approved_hash TEXT,
    approved_at TEXT,
    sent_at TEXT,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
    updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
  )`,
  `CREATE INDEX IF NOT EXISTS applications_user ON applications(user_id)`,
  `CREATE TABLE IF NOT EXISTS stage_history (
    id INTEGER PRIMARY KEY,
    application_id INTEGER NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
    from_stage TEXT,
    to_stage TEXT NOT NULL,
    note TEXT NOT NULL DEFAULT '',
    at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
  )`,
  `CREATE TABLE IF NOT EXISTS events (
    id INTEGER PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id),
    job_id INTEGER REFERENCES jobs(id) ON DELETE SET NULL,
    title TEXT NOT NULL,
    kind TEXT NOT NULL,
    starts_at TEXT NOT NULL,
    ends_at TEXT NOT NULL,
    confirmed INTEGER NOT NULL DEFAULT 0,
    notes TEXT NOT NULL DEFAULT ''
  )`,
  `CREATE INDEX IF NOT EXISTS events_user_time ON events(user_id, starts_at)`,
];

export async function migrate(db: Db) {
  await db.batch(SCHEMA, "write");
}

/** Where the database lives when no Turso URL is set. */
function localUrl() {
  // Vercel only lets a function write to /tmp (and loses it on restart).
  const dir = process.env.VERCEL ? "/tmp" : path.join(process.cwd(), "data");
  fs.mkdirSync(dir, { recursive: true });
  return `file:${path.join(dir, "hunter.db")}`;
}

let shared: Promise<Db> | null = null;

/** The app's database, opened and migrated once per server process. */
export function getDb(): Promise<Db> {
  shared ??= (async () => {
    const url = process.env.TURSO_DATABASE_URL?.trim() || process.env.HUNTER_DB_URL?.trim() || localUrl();
    const db = createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN?.trim() || undefined });
    await db.execute("PRAGMA foreign_keys = ON");
    await migrate(db);
    return db;
  })().catch((e) => {
    shared = null;
    throw e;
  });
  return shared;
}

/** Append-only record of sign-ins and sign-outs. */
export async function audit(db: Db, userId: number | null, action: string, detail = "") {
  await db.execute({ sql: "INSERT INTO audit (user_id, action, detail) VALUES (?, ?, ?)", args: [userId, action, detail] });
}

export async function findUser(db: Db, where: { id?: number; sub?: string; email?: string }) {
  const [col, val] =
    where.id != null ? ["id", where.id] : where.sub != null ? ["google_sub", where.sub] : ["email", where.email ?? ""];
  const rs = await db.execute({ sql: `SELECT * FROM users WHERE ${col} = ?`, args: [val] });
  return (rs.rows[0] as unknown as User | undefined) ?? null;
}
