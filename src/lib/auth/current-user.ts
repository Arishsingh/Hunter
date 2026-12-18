import "server-only";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { getDb } from "./db";
import { SESSION_COOKIE, userForToken } from "./session";

/** The signed-in user for this request, or null. Reads the session cookie. */
export async function getCurrentUser() {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  await io(); // the expiry check reads the clock, which must happen per request
  const user = await userForToken(await getDb(), token);
  return user && { id: user.id, name: user.name, email: user.email, picture: user.picture };
}
