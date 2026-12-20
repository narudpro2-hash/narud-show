import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { clientIp, jsonError, rateLimit } from "@/lib/http";
import { getPublicShowQueue } from "@/lib/repositories/requests";
import { findUserBySlug } from "@/lib/repositories/users";

export const runtime = "nodejs";

type RouteContext = { params: Promise<{ slug: string }> };

/** Fila pública do show: tocando agora + próximas músicas. */
export async function GET(req: Request, context: RouteContext) {
  if (!rateLimit(`public-queue:${clientIp(req)}`, 120, 60_000)) {
    return jsonError("Muitas consultas em pouco tempo. Aguarde um instante.", 429);
  }

  const { slug } = await context.params;
  const db = getDb();
  const musician = findUserBySlug(db, slug);
  if (!musician) return jsonError("Show não encontrado.", 404);

  return NextResponse.json(getPublicShowQueue(db, musician.id), {
    headers: { "Cache-Control": "no-store" },
  });
}
