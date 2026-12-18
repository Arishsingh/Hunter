/**
 * Sign in with Google (OpenID Connect, authorization-code flow with PKCE),
 * ported from the Runaboutx desk's src/google.js.
 *
 * The ID token comes straight from Google's token endpoint over TLS, so its
 * claims are trusted after checking issuer, audience, expiry, nonce and a
 * verified email (Google's documented rule). The sign-in attempt (state,
 * nonce, PKCE verifier) travels in an encrypted, short-lived cookie rather
 * than in server memory, so it still works when a different server instance
 * receives Google's reply (as on Vercel).
 */
import crypto from "node:crypto";
import { audit, findUser, type Db } from "./db";
import { createSession, deleteExpiredSessions } from "./session";

export const AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
export const TOKEN_URL = "https://oauth2.googleapis.com/token";
const ISSUERS = ["https://accounts.google.com", "accounts.google.com"];
export const STATE_COOKIE = "g_oauth";
const STATE_MINUTES = 10;

export type GoogleConfig = {
  clientId: string;
  clientSecret: string;
  /** Address the site is served at, e.g. http://localhost:3000. Unset: taken from the request. */
  publicUrl: string | null;
  /** Only let accounts from this Google Workspace domain in. */
  allowedDomain: string;
  /** Google's token endpoint. Tests point this at a fake Google. */
  tokenUrl: string;
};

type Attempt = { state: string; nonce: string; verifier: string; exp: number; next: string };

const b64url = (buf: Buffer | Uint8Array) => Buffer.from(buf).toString("base64url");

export function googleConfigFromEnv(env: Record<string, string | undefined> = process.env): GoogleConfig | null {
  if (!env.GOOGLE_CLIENT_ID?.trim() || !env.GOOGLE_CLIENT_SECRET?.trim()) return null;
  return {
    clientId: env.GOOGLE_CLIENT_ID.trim(),
    clientSecret: env.GOOGLE_CLIENT_SECRET.trim(),
    publicUrl: env.PUBLIC_URL?.trim().replace(/\/+$/, "") || null,
    allowedDomain: (env.GOOGLE_ALLOWED_DOMAIN || "").trim().toLowerCase(),
    tokenUrl: env.GOOGLE_TOKEN_URL?.trim() || TOKEN_URL,
  };
}

function keyFor(cfg: GoogleConfig) {
  return crypto.createHash("sha256").update(`hunter-oauth-state:${cfg.clientSecret}`).digest();
}

export function seal(cfg: GoogleConfig, obj: unknown) {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv("aes-256-gcm", keyFor(cfg), iv);
  const out = Buffer.concat([c.update(JSON.stringify(obj), "utf8"), c.final()]);
  return [iv, c.getAuthTag(), out].map(b64url).join(".");
}

export function unseal<T>(cfg: GoogleConfig, str: string | null | undefined): T | null {
  try {
    const [iv, tag, out] = String(str).split(".").map((x) => Buffer.from(x, "base64url"));
    const d = crypto.createDecipheriv("aes-256-gcm", keyFor(cfg), iv);
    d.setAuthTag(tag);
    return JSON.parse(Buffer.concat([d.update(out), d.final()]).toString("utf8")) as T;
  } catch {
    return null;
  }
}

export function decodeIdToken(jwt: string) {
  const part = String(jwt || "").split(".")[1];
  if (!part) throw new Error("No ID token");
  return JSON.parse(Buffer.from(part, "base64url").toString("utf8")) as Record<string, unknown>;
}

export const redirectUri = (origin: string) => `${origin}/auth/google/callback`;

/** Only same-site paths, so the sign-in can't be used to bounce someone to another site. */
export const safeNext = (next: string | null | undefined) =>
  next && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") ? next : "/dashboard";

export function stateCookie(value: string, secure: boolean, maxAge = STATE_MINUTES * 60) {
  return `${STATE_COOKIE}=${value}; HttpOnly; SameSite=Lax; Path=/auth/google; Max-Age=${maxAge}${secure ? "; Secure" : ""}`;
}

/** Step 1: where to send the browser, and the cookie that remembers this attempt. */
export function startSignIn(cfg: GoogleConfig, origin: string, next?: string | null, now = Date.now()) {
  const a: Attempt = {
    state: b64url(crypto.randomBytes(24)),
    nonce: b64url(crypto.randomBytes(24)),
    verifier: b64url(crypto.randomBytes(48)),
    exp: now + STATE_MINUTES * 60e3,
    next: safeNext(next),
  };
  const q = new URLSearchParams({
    client_id: cfg.clientId,
    redirect_uri: redirectUri(origin),
    response_type: "code",
    scope: "openid email profile",
    state: a.state,
    nonce: a.nonce,
    prompt: "select_account",
    code_challenge: b64url(crypto.createHash("sha256").update(a.verifier).digest()),
    code_challenge_method: "S256",
  });
  if (cfg.allowedDomain) q.set("hd", cfg.allowedDomain);
  return { url: `${AUTH_URL}?${q}`, sealed: seal(cfg, a) };
}

export type FinishResult = { ok: true; token: string; userId: number; next: string } | { ok: false; error: string };

/** Step 2: Google sent the browser back. Check everything, then sign the person in. */
export async function finishSignIn({
  cfg,
  db,
  origin,
  params,
  sealed,
  fetchImpl = fetch,
  now = Date.now(),
}: {
  cfg: GoogleConfig;
  db: Db;
  origin: string;
  params: URLSearchParams;
  sealed: string | null;
  fetchImpl?: typeof fetch;
  now?: number;
}): Promise<FinishResult> {
  const fail = (error: string): FinishResult => ({ ok: false, error });
  const a = sealed ? unseal<Attempt>(cfg, sealed) : null;
  if (params.get("error")) return fail(`Google sign-in was cancelled (${params.get("error")})`);
  if (!a || a.exp < now || params.get("state") !== a.state)
    return fail("Sign-in expired or came from somewhere else. Try again.");

  let claims: Record<string, unknown>;
  try {
    const res = await fetchImpl(cfg.tokenUrl, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code: params.get("code") || "",
        client_id: cfg.clientId,
        client_secret: cfg.clientSecret,
        redirect_uri: redirectUri(origin),
        grant_type: "authorization_code",
        code_verifier: a.verifier,
      }).toString(),
      signal: AbortSignal.timeout(15000),
    });
    const body = (await res.json()) as Record<string, string>;
    if (!res.ok) throw new Error(body.error_description || body.error || `HTTP ${res.status}`);
    claims = decodeIdToken(body.id_token);
  } catch (e) {
    return fail(`Google did not accept the sign-in: ${(e as Error).message}`);
  }

  if (
    !ISSUERS.includes(String(claims.iss)) ||
    claims.aud !== cfg.clientId ||
    !(Number(claims.exp) * 1000 > now) ||
    claims.nonce !== a.nonce
  )
    return fail("Google sign-in could not be verified");
  if (claims.email_verified !== true && claims.email_verified !== "true")
    return fail("That Google account has no verified email");
  const email = String(claims.email || "").toLowerCase();
  if (cfg.allowedDomain && String(claims.hd || "").toLowerCase() !== cfg.allowedDomain)
    return fail(`Only ${cfg.allowedDomain} accounts can sign in`);

  const sub = String(claims.sub);
  const name = String(claims.name || email.split("@")[0]);
  const picture = claims.picture ? String(claims.picture) : null;

  let u = (await findUser(db, { sub })) ?? (await findUser(db, { email }));
  if (!u) {
    // Anyone with a Google account can start hunting: the first sign-in creates the account.
    const rs = await db.execute({
      sql: "INSERT INTO users (name, email, google_sub, picture) VALUES (?, ?, ?, ?)",
      args: [name, email, sub, picture],
    });
    const id = Number(rs.lastInsertRowid);
    await audit(db, id, "user.created", "via Google sign-in");
    u = await findUser(db, { id });
  } else {
    if (!u.active) return fail("This account has been turned off");
    if (u.google_sub && u.google_sub !== sub) return fail("This email is linked to a different Google account");
    await db.execute({
      sql: "UPDATE users SET google_sub = ?, name = ?, picture = ? WHERE id = ?",
      args: [sub, name, picture, u.id],
    });
  }
  if (!u) return fail("Your account could not be created");

  await deleteExpiredSessions(db, now);
  const token = await createSession(db, u.id, now);
  await audit(db, u.id, "user.login", "Google");
  return { ok: true, token, userId: u.id, next: a.next };
}
