/** Your facts: the confirmed things about you that every application is built from. */
import type { Db } from "@/lib/auth/db";
import { all, now, NotFound, one, run } from "./db-util";
import { bool, has, oneOf, text } from "./validate";

export const FACT_CATEGORIES = ["work_rights", "experience", "skills", "education", "location", "availability", "salary", "links", "other"] as const;
export type FactCategory = (typeof FACT_CATEGORIES)[number];

export type Fact = {
  id: number;
  category: FactCategory;
  label: string;
  value: string;
  confirmed: number;
  created_at: string;
  updated_at: string;
};

const COLS = "id, category, label, value, confirmed, created_at, updated_at";

export const listFacts = (db: Db, userId: number) =>
  all<Fact>(db, `SELECT ${COLS} FROM facts WHERE user_id = ? ORDER BY category, id`, [userId]);

export async function getFact(db: Db, userId: number, id: number) {
  const f = await one<Fact>(db, `SELECT ${COLS} FROM facts WHERE id = ? AND user_id = ?`, [id, userId]);
  if (!f) throw new NotFound("Fact");
  return f;
}

export async function createFact(db: Db, userId: number, body: Record<string, unknown>) {
  const category = oneOf(body, "category", FACT_CATEGORIES, "other");
  const label = text(body, "label", { label: "Label", max: 80, required: true });
  const value = text(body, "value", { label: "Value", max: 2000, required: true });
  const confirmed = bool(body, "confirmed", true) ? 1 : 0;
  const rs = await run(db, "INSERT INTO facts (user_id, category, label, value, confirmed) VALUES (?, ?, ?, ?, ?)", [userId, category, label, value, confirmed]);
  return getFact(db, userId, Number(rs.lastInsertRowid));
}

export async function updateFact(db: Db, userId: number, id: number, body: Record<string, unknown>) {
  const f = await getFact(db, userId, id);
  const next = {
    category: has(body, "category") ? oneOf(body, "category", FACT_CATEGORIES) : f.category,
    label: has(body, "label") ? text(body, "label", { label: "Label", max: 80, required: true }) : f.label,
    value: has(body, "value") ? text(body, "value", { label: "Value", max: 2000, required: true }) : f.value,
    confirmed: has(body, "confirmed") ? (bool(body, "confirmed") ? 1 : 0) : f.confirmed,
  };
  await run(db, "UPDATE facts SET category = ?, label = ?, value = ?, confirmed = ?, updated_at = ? WHERE id = ? AND user_id = ?", [
    next.category,
    next.label,
    next.value,
    next.confirmed,
    now(),
    id,
    userId,
  ]);
  return getFact(db, userId, id);
}

export async function deleteFact(db: Db, userId: number, id: number) {
  await getFact(db, userId, id);
  await run(db, "UPDATE requirements SET fact_id = NULL WHERE fact_id = ?", [id]);
  await run(db, "DELETE FROM facts WHERE id = ? AND user_id = ?", [id, userId]);
}
