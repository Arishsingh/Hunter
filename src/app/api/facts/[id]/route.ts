import type { NextRequest } from "next/server";
import { api } from "@/lib/hunter/api";
import { deleteFact, updateFact } from "@/lib/hunter/facts";
import { id } from "@/lib/hunter/validate";

export const PATCH = (req: NextRequest, ctx: RouteContext<"/api/facts/[id]">) =>
  api(req, async ({ db, userId, body }) => updateFact(db, userId, id((await ctx.params).id), body));
export const DELETE = (req: NextRequest, ctx: RouteContext<"/api/facts/[id]">) =>
  api(req, async ({ db, userId }) => deleteFact(db, userId, id((await ctx.params).id)));
