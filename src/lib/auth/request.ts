import type { NextRequest } from "next/server";
import type { GoogleConfig } from "./google";

/** The address sign-in runs on: PUBLIC_URL when set, otherwise the one this request came to. */
export const originFor = (req: NextRequest, cfg?: GoogleConfig | null) => cfg?.publicUrl || req.nextUrl.origin;

export const isSecure = (origin: string) => origin.startsWith("https:");

/** A 303 back to the login page with a message. */
export function toLogin(origin: string, err?: string) {
  const u = new URL("/login", origin);
  if (err) u.searchParams.set("err", err);
  return u;
}
