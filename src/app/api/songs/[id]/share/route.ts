import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { checkSameOrigin, jsonError } from "@/lib/http";
import {
  findSongByIdForUser,
  setSongShareToken,
} from "@/lib/repositories/songs";
import { getCurrentUser } from "@/lib/session";
import { createShareToken, sharePath } from "@/lib/share";

export const runtime = "nodejs";

type RouteContext = { params: Promise<{ id: string }> };

/** Cria (ou reaproveita) o link público da música. */
export async function POST(req: Request, context: RouteContext) {
  const originError = checkSameOrigin(req);
  if (originError) return originError;

  const user = await getCurrentUser();
  if (!user) return jsonError("Faça login para continuar.", 401);

  const db = getDb();
  const { id } = await context.params;

  const song = findSongByIdForUser(db, user.id, id);
  if (!song) return jsonError("Música não encontrada.", 404);

  if (song.shareToken) {
    return NextResponse.json({
      shareToken: song.shareToken,
      path: sharePath(song.shareToken),
    });
  }

  // O token é aleatório; o índice único protege contra colisões improváveis.
  for (let attempt = 0; attempt < 3; attempt++) {
    const token = createShareToken();
    try {
      const updated = setSongShareToken(db, user.id, id, token);
      if (!updated?.shareToken) return jsonError("Música não encontrada.", 404);
      return NextResponse.json(
        { shareToken: updated.shareToken, path: sharePath(updated.shareToken) },
        { status: 201 },
      );
    } catch {
      // colisão: tenta outro token
    }
  }

  return jsonError("Não foi possível gerar o link. Tente novamente.", 500);
}

/** Revoga o link público da música. */
export async function DELETE(req: Request, context: RouteContext) {
  const originError = checkSameOrigin(req);
  if (originError) return originError;

  const user = await getCurrentUser();
  if (!user) return jsonError("Faça login para continuar.", 401);

  const { id } = await context.params;
  const song = setSongShareToken(getDb(), user.id, id, null);
  if (!song) return jsonError("Música não encontrada.", 404);
  return NextResponse.json({ ok: true });
}
