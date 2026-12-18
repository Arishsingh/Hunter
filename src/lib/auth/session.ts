/**
 * Sessions, as in the Runaboutx desk: a random 64-hex token in an HttpOnly
 * cookie, looked up in the sessions table on every request, valid for 7 days.
 */
import crypto from "node:crypto";
import type { Db, User } from "./db";

export const SESSION_COOKIE = "sid";
export const SESSION_DAYS = 7;
const TOKEN = /^[a-f0-9]{64}$/;

export async function createSession(db: Db, userId: number, now = Date.now()) {
  const token = crypto.randomBytes(32).toString("hex");
  const expires = new Date(now + SESSION_DAYS * 864e5).toISOString();
  await db.execute({ sql: "INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)", args: [token, userId, expires] });
  return token;
}

/** The signed-in user for a session token, or null if it is unknown, expired or the account is off. */
export async function userForToken(db: Db, token: string | undefined | null, now = Date.now()) {
  if (!token || !TOKEN.test(token)) return null;
  const rs = await db.execute({
    sql: "SELECT s.expires_at, u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token = ?",
    args: [token],
  });
  const row = rs.rows[0] as unknown as (User & { expires_at: string }) | undefined;
  if (!row || row.expires_at < new Date(now).toISOString() || !row.active) return null;
  return row as User;
}

export async function deleteSession(db: Db, token: string) {
  await db.execute({ sql: "DELETE FROM sessions WHERE token = ?", args: [token] });
}

export async function deleteExpiredSessions(db: Db, now = Date.now()) {
  await db.execute({ sql: "DELETE FROM sessions WHERE expires_at < ?", args: [new Date(now).toISOString()] });
}

export function sessionCookie(token: string, secure: boolean) {
  return `${SESSION_COOKIE}=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${SESSION_DAYS * 86400}${secure ? "; Secure" : ""}`;
}

export function clearSessionCookie(secure: boolean) {
  return `${SESSION_COOKIE}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0${secure ? "; Secure" : ""}`;
}

export function readCookie(header: string | null | undefined, name: string) {
  const m = new RegExp(`(?:^|;\\s*)${name}=([^;]*)`).exec(header || "");
  return m ? m[1] : null;
}
