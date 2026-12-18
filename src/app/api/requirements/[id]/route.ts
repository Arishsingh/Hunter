import type { NextRequest } from "next/server";
import { api } from "@/lib/hunter/api";
import { deleteRequirement, updateRequirement } from "@/lib/hunter/jobs";
import { id } from "@/lib/hunter/validate";

export const PATCH = (req: NextRequest, ctx: RouteContext<"/api/requirements/[id]">) =>
  api(req, async ({ db, userId, body }) => updateRequirement(db, userId, id((await ctx.params).id), body));
export const DELETE = (req: NextRequest, ctx: RouteContext<"/api/requirements/[id]">) =>
  api(req, async ({ db, userId }) => deleteRequirement(db, userId, id((await ctx.params).id)));
