import type { NextRequest } from "next/server";
import { api } from "@/lib/hunter/api";
import { overview } from "@/lib/hunter/overview";

export const GET = (req: NextRequest) => api(req, ({ db, userId }) => overview(db, userId));
