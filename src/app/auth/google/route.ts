import { NextResponse, type NextRequest } from "next/server";
import { googleConfigFromEnv, startSignIn, stateCookie } from "@/lib/auth/google";
import { isSecure, originFor, toLogin } from "@/lib/auth/request";

/** Starts Google sign-in: remembers the attempt in a sealed cookie and sends the browser to Google. */
export function GET(req: NextRequest) {
  const cfg = googleConfigFromEnv();
  const origin = originFor(req, cfg);
  if (!cfg) return NextResponse.redirect(toLogin(origin, "Google sign-in is not set up yet."), 303);
  // Cookies belong to one host name: start (and finish) the flow on the configured address.
  if (new URL(origin).host !== req.nextUrl.host) return NextResponse.redirect(new URL(`/auth/google${req.nextUrl.search}`, origin), 302);

  const { url, sealed } = startSignIn(cfg, origin, req.nextUrl.searchParams.get("next"));
  const res = NextResponse.redirect(url, 302);
  res.headers.append("Set-Cookie", stateCookie(sealed, isSecure(origin)));
  res.headers.set("Cache-Control", "no-store");
  return res;
}
