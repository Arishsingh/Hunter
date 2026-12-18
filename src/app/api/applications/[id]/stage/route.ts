import type { NextRequest } from "next/server";
import { api } from "@/lib/hunter/api";
import { moveApplication } from "@/lib/hunter/applications";
import { id } from "@/lib/hunter/validate";

export const POST = (req: NextRequest, ctx: RouteContext<"/api/applications/[id]/stage">) =>
  api(req, async ({ db, userId, body }) => moveApplication(db, userId, id((await ctx.params).id), body));
