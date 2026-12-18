import type { Db } from "@/lib/auth/db";

export const now = () => new Date().toISOString();

export async function all<T>(db: Db, sql: string, args: (string | number | null)[] = []) {
  return (await db.execute({ sql, args })).rows.map((r) => ({ ...r }) as unknown as T);
}

export async function one<T>(db: Db, sql: string, args: (string | number | null)[] = []) {
  return ((await all<T>(db, sql, args))[0] ?? null) as T | null;
}

export async function run(db: Db, sql: string, args: (string | number | null)[] = []) {
  return db.execute({ sql, args });
}

export class NotFound extends Error {
  status = 404;
  constructor(what: string) {
    super(`${what} not found`);
  }
}
