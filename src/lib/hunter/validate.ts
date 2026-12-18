/** Small input checks for the Hunter API. Each throws InputError with a message a person can act on. */
export class InputError extends Error {
  status = 400;
}

type Body = Record<string, unknown>;

export function text(body: Body, key: string, { label = key, max = 200, required = false } = {}) {
  const v = body[key];
  if (v == null || v === "") {
    if (required) throw new InputError(`${label} is required`);
    return "";
  }
  if (typeof v !== "string") throw new InputError(`${label} must be text`);
  const t = v.trim();
  if (required && !t) throw new InputError(`${label} is required`);
  if (t.length > max) throw new InputError(`${label} is too long (${max} characters at most)`);
  return t;
}

export function oneOf<T extends string>(body: Body, key: string, options: readonly T[], fallback?: T): T {
  const v = body[key];
  if ((v == null || v === "") && fallback !== undefined) return fallback;
  if (typeof v !== "string" || !options.includes(v as T)) throw new InputError(`${key} must be one of: ${options.join(", ")}`);
  return v as T;
}

export function bool(body: Body, key: string, fallback = false) {
  const v = body[key];
  if (v == null) return fallback;
  if (typeof v !== "boolean") throw new InputError(`${key} must be true or false`);
  return v;
}

/** A calendar date, YYYY-MM-DD, or empty. */
export function day(body: Body, key: string, label = key) {
  const v = text(body, key, { label, max: 10 });
  if (!v) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v) || Number.isNaN(Date.parse(`${v}T00:00:00Z`))) throw new InputError(`${label} must be a date (YYYY-MM-DD)`);
  return v;
}

/** A moment in time, ISO 8601. */
export function moment(body: Body, key: string, label = key) {
  const v = text(body, key, { label, max: 40, required: true });
  const t = Date.parse(v);
  if (Number.isNaN(t)) throw new InputError(`${label} must be a date and time`);
  return new Date(t).toISOString();
}

export function url(body: Body, key: string, label = key) {
  const v = text(body, key, { label, max: 2000 });
  if (!v) return "";
  try {
    const u = new URL(v);
    if (u.protocol !== "https:" && u.protocol !== "http:") throw new Error();
    return u.toString();
  } catch {
    throw new InputError(`${label} must be a web address starting with http:// or https://`);
  }
}

export function id(v: unknown, label = "id") {
  const n = typeof v === "number" ? v : typeof v === "string" && /^\d+$/.test(v) ? Number(v) : NaN;
  if (!Number.isSafeInteger(n) || n <= 0) throw new InputError(`${label} is not valid`);
  return n;
}

export function optionalId(body: Body, key: string, label = key) {
  const v = body[key];
  return v == null || v === "" ? null : id(v, label);
}

/** Only the keys present in the body: for partial updates. */
export const has = (body: Body, key: string) => Object.prototype.hasOwnProperty.call(body, key);
