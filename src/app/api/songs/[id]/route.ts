import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import {
  checkSameOrigin,
  jsonError,
  parseJson,
  zodErrorMessage,
} from "@/lib/http";
import { deleteSong, updateSong } from "@/lib/repositories/songs";
import { getCurrentUser } from "@/lib/session";
import { songSchema } from "@/lib/validation";

export const runtime = "nodejs";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, context: RouteContext) {
  const originError = checkSameOrigin(req);
  if (originError) return originError;

  const user = await getCurrentUser();
  if (!user) return jsonError("Faça login para continuar.", 401);

  const { id } = await context.params;
  const parsed = songSchema.safeParse(await parseJson(req));
  if (!parsed.success) return jsonError(zodErrorMessage(parsed.error), 422);

  const song = updateSong(getDb(), user.id, id, parsed.data);
  if (!song) return jsonError("Música não encontrada.", 404);
  return NextResponse.json({ song });
}

export async function DELETE(req: Request, context: RouteContext) {
  const originError = checkSameOrigin(req);
  if (originError) return originError;

  const user = await getCurrentUser();
  if (!user) return jsonError("Faça login para continuar.", 401);

  const { id } = await context.params;
  const deleted = deleteSong(getDb(), user.id, id);
  if (!deleted) return jsonError("Música não encontrada.", 404);
  return NextResponse.json({ ok: true });
}
