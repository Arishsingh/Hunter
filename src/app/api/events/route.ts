import type { NextRequest } from "next/server";
import { api } from "@/lib/hunter/api";
import { createEvent, listEvents } from "@/lib/hunter/events";
import { InputError } from "@/lib/hunter/validate";

/** GET /api/events?from=ISO&to=ISO (at most 62 days). */
export const GET = (req: NextRequest) =>
  api(req, async ({ db, userId }) => {
    const from = Date.parse(req.nextUrl.searchParams.get("from") ?? "");
    const to = Date.parse(req.nextUrl.searchParams.get("to") ?? "");
    if (Number.isNaN(from) || Number.isNaN(to) || to <= from || to - from > 62 * 864e5) throw new InputError("Give a from and to date, at most 62 days apart");
    return listEvents(db, userId, new Date(from).toISOString(), new Date(to).toISOString());
  });
export const POST = (req: NextRequest) => api(req, ({ db, userId, body }) => createEvent(db, userId, body), { created: true });
