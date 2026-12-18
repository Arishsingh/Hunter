import type { NextRequest } from "next/server";
import { api } from "@/lib/hunter/api";
import { createJob, listJobs } from "@/lib/hunter/jobs";

export const GET = (req: NextRequest) => api(req, ({ db, userId }) => listJobs(db, userId));
export const POST = (req: NextRequest) => api(req, ({ db, userId, body }) => createJob(db, userId, body), { created: true });
