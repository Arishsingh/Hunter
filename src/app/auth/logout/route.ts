import { NextResponse, type NextRequest } from "next/server";
import { audit, getDb } from "@/lib/auth/db";
import { googleConfigFromEnv } from "@/lib/auth/google";
import { isSecure, originFor } from "@/lib/auth/request";
import { clearSessionCookie, deleteSession, SESSION_COOKIE, userForToken } from "@/lib/auth/session";

/** Signs out: deletes the session row and the cookie. POST only, from this site only. */
export async function POST(req: NextRequest) {
  const origin = originFor(req, googleConfigFromEnv());
  const from = req.headers.get("origin");
  if (from && from !== req.nextUrl.origin && from !== origin) return new NextResponse("Not allowed", { status: 403 });

  const token = req.cookies.get(SESSION_COOKIE)?.value;
  if (token) {
    const db = await getDb();
    const user = await userForToken(db, token);
    await deleteSession(db, token);
    if (user) await audit(db, user.id, "user.logout");
  }
  const res = NextResponse.redirect(new URL("/login", origin), 303);
  res.headers.append("Set-Cookie", clearSessionCookie(isSecure(origin)));
  return res;
}
