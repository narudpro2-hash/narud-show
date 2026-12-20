import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { checkSameOrigin, jsonError } from "@/lib/http";
import { closeShowSession } from "@/lib/repositories/show-sessions";
import { getCurrentUser } from "@/lib/session";

export const runtime = "nodejs";

/** Encerra o show atual, arquivando pedidos e gorjetas no histórico. */
export async function POST(req: Request) {
  const originError = checkSameOrigin(req);
  if (originError) return originError;

  const user = await getCurrentUser();
  if (!user) return jsonError("Faça login para continuar.", 401);

  const session = closeShowSession(getDb(), user.id);
  if (!session) {
    return jsonError(
      "Não há pedidos nem gorjetas em aberto para encerrar.",
      422,
    );
  }

  return NextResponse.json({ session }, { status: 201 });
}
