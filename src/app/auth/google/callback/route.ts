import { NextResponse, type NextRequest } from "next/server";
import { getDb } from "@/lib/auth/db";
import { finishSignIn, googleConfigFromEnv, STATE_COOKIE, stateCookie } from "@/lib/auth/google";
import { isSecure, originFor, toLogin } from "@/lib/auth/request";
import { sessionCookie } from "@/lib/auth/session";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** Google sends the browser back here with a one-time code. */
export async function GET(req: NextRequest) {
  const cfg = googleConfigFromEnv();
  const origin = originFor(req, cfg);
  const secure = isSecure(origin);
  if (!cfg) return NextResponse.redirect(toLogin(origin, "Google sign-in is not set up yet."), 303);

  let result;
  try {
    result = await finishSignIn({
      cfg,
      db: await getDb(),
      origin,
      params: req.nextUrl.searchParams,
      sealed: req.cookies.get(STATE_COOKIE)?.value ?? null,
    });
  } catch (e) {
    console.error("sign-in:", e);
    result = { ok: false as const, error: "Something went wrong while signing you in. Try again." };
  }

  if (!result.ok) {
    const res = NextResponse.redirect(toLogin(origin, result.error), 303);
    res.headers.append("Set-Cookie", stateCookie("", secure, 0));
    return res;
  }

  // A same-site hop, so the browser sends the new (SameSite=Strict) session cookie on the next request.
  const next = esc(result.next);
  const res = new NextResponse(
    `<!DOCTYPE html><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=${next}"><title>Signing in…</title><a href="${next}">Continue</a>`,
    { status: 200, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } },
  );
  res.headers.append("Set-Cookie", stateCookie("", secure, 0));
  res.headers.append("Set-Cookie", sessionCookie(result.token, secure));
  return res;
}
