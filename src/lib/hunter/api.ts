/**
 * One wrapper for every Hunter API route: signed-in users only, writes only from
 * this site, JSON in and out, and errors a person can read.
 */
import { unstable_rethrow } from "next/navigation";
import { NextResponse, type NextRequest } from "next/server";
import { getDb, type Db } from "@/lib/auth/db";
import { googleConfigFromEnv } from "@/lib/auth/google";
import { SESSION_COOKIE, userForToken } from "@/lib/auth/session";

type Ctx = { db: Db; userId: number; body: Record<string, unknown>; req: NextRequest };

const json = (data: unknown, status = 200) => NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } });

export async function api(req: NextRequest, fn: (ctx: Ctx) => Promise<unknown>, { created = false } = {}) {
  try {
    const db = await getDb();
    const user = await userForToken(db, req.cookies.get(SESSION_COOKIE)?.value);
    if (!user) return json({ error: "Sign in first" }, 401);

    let body: Record<string, unknown> = {};
    if (req.method !== "GET" && req.method !== "HEAD") {
      // the session cookie is SameSite=Strict; this also refuses writes sent from other sites
      const origin = req.headers.get("origin");
      const allowed = [req.nextUrl.origin, googleConfigFromEnv()?.publicUrl].filter(Boolean);
      if (origin && !allowed.includes(origin)) return json({ error: "Not allowed" }, 403);
      const raw = await req.text();
      if (raw.length > 100_000) return json({ error: "That's too much text in one go" }, 413);
      if (raw) {
        try {
          const parsed = JSON.parse(raw);
          if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error();
          body = parsed;
        } catch {
          return json({ error: "Send JSON" }, 400);
        }
      }
    }

    const result = await fn({ db, userId: user.id, body, req });
    return result === undefined ? new NextResponse(null, { status: 204 }) : json(result, created ? 201 : 200);
  } catch (e) {
    unstable_rethrow(e); // Next's own signals (e.g. "this route is dynamic") must reach Next
    const status = (e as { status?: number }).status;
    if (status && status < 500) return json({ error: (e as Error).message }, status);
    console.error("api:", e);
    return json({ error: "Something went wrong. Try again." }, 500);
  }
}
