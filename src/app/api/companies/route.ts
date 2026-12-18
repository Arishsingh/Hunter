import type { NextRequest } from "next/server";
import { api } from "@/lib/hunter/api";
import { companies } from "@/lib/hunter/overview";

export const GET = (req: NextRequest) => api(req, ({ db, userId }) => companies(db, userId));
