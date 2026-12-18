import type { NextRequest } from "next/server";
import { api } from "@/lib/hunter/api";
import { createFact, listFacts } from "@/lib/hunter/facts";

export const GET = (req: NextRequest) => api(req, ({ db, userId }) => listFacts(db, userId));
export const POST = (req: NextRequest) => api(req, ({ db, userId, body }) => createFact(db, userId, body), { created: true });
