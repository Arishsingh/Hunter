import type { NextRequest } from "next/server";
import { api } from "@/lib/hunter/api";
import { deleteJob, getJobDetail, updateJob } from "@/lib/hunter/jobs";
import { id } from "@/lib/hunter/validate";

export const GET = (req: NextRequest, ctx: RouteContext<"/api/jobs/[id]">) =>
  api(req, async ({ db, userId }) => getJobDetail(db, userId, id((await ctx.params).id)));
export const PATCH = (req: NextRequest, ctx: RouteContext<"/api/jobs/[id]">) =>
  api(req, async ({ db, userId, body }) => updateJob(db, userId, id((await ctx.params).id), body));
export const DELETE = (req: NextRequest, ctx: RouteContext<"/api/jobs/[id]">) =>
  api(req, async ({ db, userId }) => deleteJob(db, userId, id((await ctx.params).id)));
