import crypto from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Db } from "@/lib/auth/db";
import {
  AUTH_URL,
  decodeIdToken,
  finishSignIn,
  googleConfigFromEnv,
  safeNext,
  seal,
  startSignIn,
  unseal,
  type GoogleConfig,
} from "@/lib/auth/google";
import { userForToken } from "@/lib/auth/session";
import { CLIENT_ID, idToken, memoryDb } from "../helpers";

const ORIGIN = "http://localhost:3000";
const NOW = Date.parse("2026-12-18T10:00:00Z");
const cfg = googleConfigFromEnv({ GOOGLE_CLIENT_ID: CLIENT_ID, GOOGLE_CLIENT_SECRET: "s3cret" })!;

/** Runs step 1, then gives back everything step 2 needs. */
function begin(c: GoogleConfig = cfg, next?: string) {
  const { url, sealed } = startSignIn(c, ORIGIN, next, NOW);
  const q = new URL(url).searchParams;
  return { url, sealed, state: q.get("state")!, nonce: q.get("nonce")!, challenge: q.get("code_challenge")! };
}

const goodClaims = (nonce: string, extra: Record<string, unknown> = {}) => ({
  iss: "https://accounts.google.com",
  aud: CLIENT_ID,
  exp: NOW / 1000 + 3600,
  nonce,
  sub: "google-sub-1",
  email: "Asha@Example.com",
  email_verified: true,
  name: "Asha Rao",
  picture: "https://lh3.googleusercontent.com/a/photo",
  ...extra,
});

/** A fake Google token endpoint that answers with these claims. */
function google(claims: Record<string, unknown> | null, status = 200) {
  return vi.fn<typeof fetch>(async () =>
    Response.json(claims ? { id_token: idToken(claims), access_token: "x" } : { error: "invalid_grant", error_description: "Bad Request" }, {
      status,
    }),
  );
}

async function finish(db: Db, a: ReturnType<typeof begin>, fetchImpl: typeof fetch, params?: Record<string, string>) {
  return finishSignIn({
    cfg,
    db,
    origin: ORIGIN,
    params: new URLSearchParams(params ?? { code: "one-time-code", state: a.state }),
    sealed: a.sealed,
    fetchImpl,
    now: NOW,
  });
}

let db: Db;
beforeEach(async () => {
  db = await memoryDb();
});

describe("settings", () => {
  it("are off until both the client ID and secret are set", () => {
    expect(googleConfigFromEnv({})).toBeNull();
    expect(googleConfigFromEnv({ GOOGLE_CLIENT_ID: "x" })).toBeNull();
    expect(googleConfigFromEnv({ GOOGLE_CLIENT_ID: " ", GOOGLE_CLIENT_SECRET: "y" })).toBeNull();
  });

  it("trim values and the public address", () => {
    const c = googleConfigFromEnv({ GOOGLE_CLIENT_ID: " id ", GOOGLE_CLIENT_SECRET: " s ", PUBLIC_URL: "https://hunter.app/", GOOGLE_ALLOWED_DOMAIN: "Acme.COM" })!;
    expect(c).toMatchObject({ clientId: "id", clientSecret: "s", publicUrl: "https://hunter.app", allowedDomain: "acme.com" });
    expect(c.tokenUrl).toBe("https://oauth2.googleapis.com/token");
  });
});

describe("sealed state cookie", () => {
  it("round-trips", () => {
    expect(unseal(cfg, seal(cfg, { a: 1 }))).toEqual({ a: 1 });
  });

  it("can't be read or forged without the secret", () => {
    const other = { ...cfg, clientSecret: "different" };
    expect(unseal(other, seal(cfg, { a: 1 }))).toBeNull();
    const s = seal(cfg, { a: 1 });
    const tampered = s.slice(0, -2) + (s.endsWith("A") ? "BB" : "AA");
    expect(unseal(cfg, tampered)).toBeNull();
    expect(unseal(cfg, "garbage")).toBeNull();
    expect(unseal(cfg, null)).toBeNull();
  });
});

describe("step 1: sending the browser to Google", () => {
  it("asks for an authorization code with PKCE, state and nonce", () => {
    const a = begin();
    const u = new URL(a.url);
    expect(`${u.origin}${u.pathname}`).toBe(AUTH_URL);
    const q = u.searchParams;
    expect(q.get("client_id")).toBe(CLIENT_ID);
    expect(q.get("redirect_uri")).toBe(`${ORIGIN}/auth/google/callback`);
    expect(q.get("response_type")).toBe("code");
    expect(q.get("scope")).toBe("openid email profile");
    expect(q.get("code_challenge_method")).toBe("S256");
    expect(q.get("prompt")).toBe("select_account");
    expect(a.state.length).toBeGreaterThanOrEqual(32);
    expect(a.nonce.length).toBeGreaterThanOrEqual(32);
    expect(q.has("hd")).toBe(false);
  });

  it("keeps the PKCE verifier secret but matching the challenge", () => {
    const a = begin();
    const attempt = unseal<{ verifier: string; state: string; nonce: string }>(cfg, a.sealed)!;
    expect(a.url).not.toContain(attempt.verifier);
    expect(crypto.createHash("sha256").update(attempt.verifier).digest("base64url")).toBe(a.challenge);
    expect(attempt.state).toBe(a.state);
    expect(attempt.nonce).toBe(a.nonce);
  });

  it("uses a new state and nonce every time", () => {
    const a = begin();
    const b = begin();
    expect(a.state).not.toBe(b.state);
    expect(a.nonce).not.toBe(b.nonce);
  });

  it("restricts to a domain when one is set", () => {
    expect(new URL(begin({ ...cfg, allowedDomain: "acme.com" }).url).searchParams.get("hd")).toBe("acme.com");
  });
});

describe("safe return addresses", () => {
  it("only allow paths on this site", () => {
    expect(safeNext("/dashboard")).toBe("/dashboard");
    expect(safeNext("/dashboard?tab=2")).toBe("/dashboard?tab=2");
    expect(safeNext("https://evil.example")).toBe("/dashboard");
    expect(safeNext("//evil.example")).toBe("/dashboard");
    expect(safeNext("/\\evil.example")).toBe("/dashboard");
    expect(safeNext(null)).toBe("/dashboard");
  });
});

describe("step 2: Google sends the browser back", () => {
  it("creates the account and a working session on first sign-in", async () => {
    const a = begin(cfg, "/dashboard");
    const g = google(goodClaims(a.nonce));
    const r = await finish(db, a, g);
    expect(r).toMatchObject({ ok: true, next: "/dashboard" });
    if (!r.ok) return;

    const u = await userForToken(db, r.token, NOW);
    expect(u).toMatchObject({ name: "Asha Rao", email: "asha@example.com", google_sub: "google-sub-1" });
    const log = (await db.execute("SELECT action FROM audit ORDER BY id")).rows.map((x) => x.action);
    expect(log).toEqual(["user.created", "user.login"]);
  });

  it("sends Google the code, the PKCE verifier and the same redirect address", async () => {
    const a = begin();
    const g = google(goodClaims(a.nonce));
    await finish(db, a, g);
    expect(g).toHaveBeenCalledOnce();
    const [url, init] = g.mock.calls[0];
    expect(url).toBe("https://oauth2.googleapis.com/token");
    const body = new URLSearchParams(String(init?.body));
    const attempt = unseal<{ verifier: string }>(cfg, a.sealed)!;
    expect(body.get("code")).toBe("one-time-code");
    expect(body.get("code_verifier")).toBe(attempt.verifier);
    expect(body.get("redirect_uri")).toBe(`${ORIGIN}/auth/google/callback`);
    expect(body.get("grant_type")).toBe("authorization_code");
    expect(body.get("client_secret")).toBe("s3cret");
  });

  it("signs the same person back in to the same account", async () => {
    const a = begin();
    await finish(db, a, google(goodClaims(a.nonce)));
    const b = begin();
    const r = await finish(db, b, google(goodClaims(b.nonce, { name: "Asha R.", picture: null })));
    expect(r.ok).toBe(true);
    const users = (await db.execute("SELECT name, picture FROM users")).rows;
    expect(users).toHaveLength(1);
    expect(users[0]).toMatchObject({ name: "Asha R.", picture: null });
  });

  it("links an existing account by email the first time", async () => {
    await db.execute("INSERT INTO users (name, email) VALUES ('Asha', 'asha@example.com')");
    const a = begin();
    const r = await finish(db, a, google(goodClaims(a.nonce)));
    expect(r.ok).toBe(true);
    const rows = (await db.execute("SELECT google_sub FROM users")).rows;
    expect(rows).toEqual([expect.objectContaining({ google_sub: "google-sub-1" })]);
  });

  const refuse = async (a: ReturnType<typeof begin>, fetchImpl: typeof fetch, message: RegExp, params?: Record<string, string>) => {
    const r = await finish(db, a, fetchImpl, params);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toMatch(message);
    expect((await db.execute("SELECT COUNT(*) n FROM sessions")).rows[0].n).toBe(0);
  };

  it("refuses when the person cancelled at Google", async () => {
    const a = begin();
    await refuse(a, google(goodClaims(a.nonce)), /cancelled \(access_denied\)/, { error: "access_denied", state: a.state });
  });

  it("refuses a reply with the wrong state (CSRF)", async () => {
    const a = begin();
    await refuse(a, google(goodClaims(a.nonce)), /expired or came from somewhere else/, { code: "c", state: "forged" });
  });

  it("refuses when the state cookie is missing or tampered with", async () => {
    const a = begin();
    await refuse({ ...a, sealed: "" }, google(goodClaims(a.nonce)), /expired or came from somewhere else/);
    await refuse({ ...a, sealed: a.sealed.slice(0, -4) + "AAAA" }, google(goodClaims(a.nonce)), /expired or came from somewhere else/);
  });

  it("refuses an attempt older than 10 minutes", async () => {
    const { sealed, url } = startSignIn(cfg, ORIGIN, null, NOW - 11 * 60e3);
    const q = new URL(url).searchParams;
    await refuse({ url, sealed, state: q.get("state")!, nonce: q.get("nonce")!, challenge: "" }, google(goodClaims(q.get("nonce")!)), /expired/);
  });

  it("refuses when Google rejects the code", async () => {
    const a = begin();
    await refuse(a, google(null, 400), /Google did not accept the sign-in: Bad Request/);
  });

  it("refuses when Google can't be reached", async () => {
    const a = begin();
    const down = vi.fn(async () => {
      throw new Error("network down");
    });
    await refuse(a, down, /network down/);
  });

  it("refuses an ID token for another app, issuer or sign-in", async () => {
    const a = begin();
    await refuse(a, google(goodClaims(a.nonce, { aud: "someone-else" })), /could not be verified/);
    await refuse(a, google(goodClaims(a.nonce, { iss: "https://evil.example" })), /could not be verified/);
    await refuse(a, google(goodClaims("replayed-nonce")), /could not be verified/);
    await refuse(a, google(goodClaims(a.nonce, { exp: NOW / 1000 - 1 })), /could not be verified/);
  });

  it("refuses an account without a verified email", async () => {
    const a = begin();
    await refuse(a, google(goodClaims(a.nonce, { email_verified: false })), /no verified email/);
  });

  it("refuses accounts outside the allowed domain", async () => {
    const c = { ...cfg, allowedDomain: "acme.com" };
    const { url, sealed } = startSignIn(c, ORIGIN, null, NOW);
    const q = new URL(url).searchParams;
    const r = await finishSignIn({
      cfg: c,
      db,
      origin: ORIGIN,
      params: new URLSearchParams({ code: "c", state: q.get("state")! }),
      sealed,
      fetchImpl: google(goodClaims(q.get("nonce")!, { hd: "gmail.com" })),
      now: NOW,
    });
    expect(r).toEqual({ ok: false, error: "Only acme.com accounts can sign in" });
  });

  it("refuses an email already linked to a different Google account", async () => {
    await db.execute("INSERT INTO users (name, email, google_sub) VALUES ('Asha', 'asha@example.com', 'other-sub')");
    const a = begin();
    await refuse(a, google(goodClaims(a.nonce)), /linked to a different Google account/);
  });

  it("refuses an account that was turned off", async () => {
    await db.execute("INSERT INTO users (name, email, google_sub, active) VALUES ('Asha', 'asha@example.com', 'google-sub-1', 0)");
    const a = begin();
    await refuse(a, google(goodClaims(a.nonce)), /turned off/);
  });
});

describe("ID tokens", () => {
  it("decode their payload", () => {
    expect(decodeIdToken(idToken({ sub: "1" }))).toEqual({ sub: "1" });
    expect(() => decodeIdToken("")).toThrow("No ID token");
  });
});
