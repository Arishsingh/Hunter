import type { NextRequest } from "next/server";
import { api } from "@/lib/hunter/api";
import { createApplication, listApplications } from "@/lib/hunter/applications";
import { id } from "@/lib/hunter/validate";

export const GET = (req: NextRequest) => api(req, ({ db, userId }) => listApplications(db, userId));
export const POST = (req: NextRequest) => api(req, ({ db, userId, body }) => createApplication(db, userId, id(body.job_id, "Job")), { created: true });
