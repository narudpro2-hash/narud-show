import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import {
  checkSameOrigin,
  jsonError,
  parseJson,
  zodErrorMessage,
} from "@/lib/http";
import {
  createSong,
  listSongsByUser,
} from "@/lib/repositories/songs";
import { getCurrentUser } from "@/lib/session";
import { songSchema } from "@/lib/validation";

export const runtime = "nodejs";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return jsonError("Faça login para continuar.", 401);

  return NextResponse.json({ songs: listSongsByUser(getDb(), user.id) });
}

export async function POST(req: Request) {
  const originError = checkSameOrigin(req);
  if (originError) return originError;

  const user = await getCurrentUser();
  if (!user) return jsonError("Faça login para continuar.", 401);

  const parsed = songSchema.safeParse(await parseJson(req));
  if (!parsed.success) return jsonError(zodErrorMessage(parsed.error), 422);

  const song = createSong(getDb(), user.id, parsed.data);
  return NextResponse.json({ song }, { status: 201 });
}
