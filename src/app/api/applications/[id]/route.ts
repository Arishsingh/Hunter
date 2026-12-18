import type { NextRequest } from "next/server";
import { api } from "@/lib/hunter/api";
import { deleteApplication, getApplication, updateApplication } from "@/lib/hunter/applications";
import { id } from "@/lib/hunter/validate";

export const GET = (req: NextRequest, ctx: RouteContext<"/api/applications/[id]">) =>
  api(req, async ({ db, userId }) => getApplication(db, userId, id((await ctx.params).id)));
export const PATCH = (req: NextRequest, ctx: RouteContext<"/api/applications/[id]">) =>
  api(req, async ({ db, userId, body }) => updateApplication(db, userId, id((await ctx.params).id), body));
export const DELETE = (req: NextRequest, ctx: RouteContext<"/api/applications/[id]">) =>
  api(req, async ({ db, userId }) => deleteApplication(db, userId, id((await ctx.params).id)));
