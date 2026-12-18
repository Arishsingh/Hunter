/** Shared helpers for e2e tests: HTTP against the built app, and a full Google sign-in. */
import crypto from "node:crypto";
import { expect, inject } from "vitest";
import { idToken } from "../helpers";

export const base = inject("baseUrl");
export const googleUrl = inject("googleUrl");
export const CLIENT_ID = "e2e-client.apps.googleusercontent.com";

export const get = (path: string, cookie?: string, init: RequestInit = {}) =>
  fetch(`${base}${path}`, { redirect: "manual", ...init, headers: { ...(cookie ? { cookie } : {}), ...init.headers } });

export const cookieValue = (res: Response, name: string) => {
  const line = res.headers.getSetCookie().find((c) => c.startsWith(`${name}=`));
  return line ? { value: line.split(";")[0].slice(name.length + 1), line } : null;
};

/** Runs the whole Google sign-in for one person and returns their session cookie. */
export async function signIn(person: { sub: string; email: string; name: string }, next = "/dashboard") {
  const start = await get(`/auth/google?next=${encodeURIComponent(next)}`);
  expect(start.status).toBe(302);
  const to = new URL(start.headers.get("location")!);
  const state = to.searchParams.get("state")!;
  const nonce = to.searchParams.get("nonce")!;
  const challenge = to.searchParams.get("code_challenge")!;
  const oauth = cookieValue(start, "g_oauth")!;

  const code = crypto.randomUUID();
  await fetch(`${googleUrl}/queue`, {
    method: "POST",
    body: JSON.stringify({
      code,
      response: {
        id_token: idToken({
          iss: "https://accounts.google.com",
          aud: CLIENT_ID,
          exp: Math.floor(Date.now() / 1000) + 3600,
          nonce,
          email_verified: true,
          ...person,
        }),
      },
    }),
  });
  const back = await get(`/auth/google/callback?code=${code}&state=${state}`, `g_oauth=${oauth.value}`);
  return { back, state, oauth, code, challenge };
}

