import type { NextRequest } from "next/server";
import { api } from "@/lib/hunter/api";
import { deleteEvent, updateEvent } from "@/lib/hunter/events";
import { id } from "@/lib/hunter/validate";

export const PATCH = (req: NextRequest, ctx: RouteContext<"/api/events/[id]">) =>
  api(req, async ({ db, userId, body }) => updateEvent(db, userId, id((await ctx.params).id), body));
export const DELETE = (req: NextRequest, ctx: RouteContext<"/api/events/[id]">) =>
  api(req, async ({ db, userId }) => deleteEvent(db, userId, id((await ctx.params).id)));
