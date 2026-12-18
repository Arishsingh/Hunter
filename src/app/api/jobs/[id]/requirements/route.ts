import type { NextRequest } from "next/server";
import { api } from "@/lib/hunter/api";
import { addRequirement, getJobDetail, importRequirements } from "@/lib/hunter/jobs";
import { id } from "@/lib/hunter/validate";

/** Add one requirement, or { "import": true } to pull them from the posting's bullet points. */
export const POST = (req: NextRequest, ctx: RouteContext<"/api/jobs/[id]/requirements">) =>
  api(req, async ({ db, userId, body }) => {
    const jobId = id((await ctx.params).id);
    if (body.import === true) {
      const added = await importRequirements(db, userId, jobId);
      return { added, job: await getJobDetail(db, userId, jobId) };
    }
    return addRequirement(db, userId, jobId, body);
  });
