import { NextResponse, type NextRequest } from "next/server";

/**
 * Quick gate for the dashboard: no session cookie means straight to the login
 * page. The dashboard itself still checks the session against the database.
 */
export function proxy(req: NextRequest) {
  if (!/^[a-f0-9]{64}$/.test(req.cookies.get("sid")?.value ?? "")) {
    const login = new URL("/login", req.url);
    login.searchParams.set("next", req.nextUrl.pathname);
    return NextResponse.redirect(login, 307);
  }
  return NextResponse.next();
}

export const config = { matcher: ["/dashboard/:path*"] };
