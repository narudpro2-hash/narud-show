import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { jsonError } from "@/lib/http";
import {
  countPendingRequests,
  listRequestsByUser,
} from "@/lib/repositories/requests";
import { listTipsByUser, tipsSummary } from "@/lib/repositories/tips";
import { getCurrentUser } from "@/lib/session";

export const runtime = "nodejs";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return jsonError("Faça login para continuar.", 401);

  const db = getDb();
  return NextResponse.json(
    {
      requests: listRequestsByUser(db, user.id, 100),
      tips: listTipsByUser(db, user.id, 100),
      summary: {
        pendingRequests: countPendingRequests(db, user.id),
        ...tipsSummary(db, user.id),
      },
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
