import { createClient } from "@libsql/client";
import { migrate, type Db } from "@/lib/auth/db";

/** A fresh, empty in-memory sign-in database. */
export async function memoryDb(): Promise<Db> {
  const db = createClient({ url: ":memory:" });
  await migrate(db);
  return db;
}

/** An ID token shaped like Google's (only the payload is read, as Google's token endpoint is trusted over TLS). */
export function idToken(claims: Record<string, unknown>) {
  const part = (o: unknown) => Buffer.from(JSON.stringify(o)).toString("base64url");
  return `${part({ alg: "RS256", typ: "JWT" })}.${part(claims)}.signature`;
}

export const CLIENT_ID = "test-client.apps.googleusercontent.com";
