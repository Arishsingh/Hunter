import { beforeEach, describe, expect, it } from "vitest";
import type { Db } from "@/lib/auth/db";
import {
  clearSessionCookie,
  createSession,
  deleteExpiredSessions,
  deleteSession,
  readCookie,
  sessionCookie,
  userForToken,
} from "@/lib/auth/session";
import { memoryDb } from "../helpers";

let db: Db;
let userId: number;

beforeEach(async () => {
  db = await memoryDb();
  const rs = await db.execute("INSERT INTO users (name, email) VALUES ('Asha Rao', 'asha@example.com')");
  userId = Number(rs.lastInsertRowid);
});

describe("sessions", () => {
  it("creates a 64-hex token that resolves to its user", async () => {
    const token = await createSession(db, userId);
    expect(token).toMatch(/^[a-f0-9]{64}$/);
    const u = await userForToken(db, token);
    expect(u?.email).toBe("asha@example.com");
  });

  it("gives every session a different token", async () => {
    const a = await createSession(db, userId);
    const b = await createSession(db, userId);
    expect(a).not.toBe(b);
  });

  it("rejects missing, malformed and unknown tokens", async () => {
    expect(await userForToken(db, undefined)).toBeNull();
    expect(await userForToken(db, "")).toBeNull();
    expect(await userForToken(db, "not-a-token' OR 1=1 --")).toBeNull();
    expect(await userForToken(db, "a".repeat(64))).toBeNull();
  });

  it("expires after 7 days", async () => {
    const start = Date.parse("2026-12-01T00:00:00Z");
    const token = await createSession(db, userId, start);
    expect(await userForToken(db, token, start + 6.9 * 864e5)).not.toBeNull();
    expect(await userForToken(db, token, start + 7.1 * 864e5)).toBeNull();
  });

  it("stops working when the account is turned off", async () => {
    const token = await createSession(db, userId);
    await db.execute({ sql: "UPDATE users SET active = 0 WHERE id = ?", args: [userId] });
    expect(await userForToken(db, token)).toBeNull();
  });

  it("stops working once deleted (sign-out)", async () => {
    const token = await createSession(db, userId);
    await deleteSession(db, token);
    expect(await userForToken(db, token)).toBeNull();
  });

  it("clears out expired sessions only", async () => {
    const old = await createSession(db, userId, Date.now() - 30 * 864e5);
    const fresh = await createSession(db, userId);
    await deleteExpiredSessions(db);
    const rows = (await db.execute("SELECT token FROM sessions")).rows.map((r) => r.token);
    expect(rows).toEqual([fresh]);
    expect(rows).not.toContain(old);
  });
});

describe("cookies", () => {
  it("are HttpOnly, SameSite=Strict, site-wide and 7 days long", () => {
    const c = sessionCookie("ab".repeat(32), false);
    expect(c).toContain("HttpOnly");
    expect(c).toContain("SameSite=Strict");
    expect(c).toContain("Path=/");
    expect(c).toContain(`Max-Age=${7 * 86400}`);
    expect(c).not.toContain("Secure");
    expect(sessionCookie("x", true)).toContain("; Secure");
  });

  it("can be cleared", () => {
    expect(clearSessionCookie(false)).toMatch(/^sid=;.*Max-Age=0/);
  });

  it("are read from a Cookie header", () => {
    expect(readCookie("a=1; sid=abc; b=2", "sid")).toBe("abc");
    expect(readCookie("xsid=abc", "sid")).toBeNull();
    expect(readCookie(null, "sid")).toBeNull();
  });
});
