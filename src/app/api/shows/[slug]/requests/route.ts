import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import {
  checkSameOrigin,
  clientIp,
  jsonError,
  parseJson,
  rateLimit,
  zodErrorMessage,
} from "@/lib/http";
import {
  createRequest,
  getPublicRequestStatuses,
} from "@/lib/repositories/requests";
import { findSongByIdForUser } from "@/lib/repositories/songs";
import { findUserBySlug } from "@/lib/repositories/users";
import { publicRequestSchema } from "@/lib/validation";

export const runtime = "nodejs";

type RouteContext = { params: Promise<{ slug: string }> };

export async function GET(req: Request, context: RouteContext) {
  if (!rateLimit(`public-status:${clientIp(req)}`, 120, 60_000)) {
    return jsonError("Muitas consultas em pouco tempo. Aguarde um instante.", 429);
  }

  const { slug } = await context.params;
  const db = getDb();
  const musician = findUserBySlug(db, slug);
  if (!musician) return jsonError("Show não encontrado.", 404);

  const ids = (new URL(req.url).searchParams.get("ids") ?? "")
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean)
    .slice(0, 20);

  return NextResponse.json(
    { requests: getPublicRequestStatuses(db, musician.id, ids) },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(req: Request, context: RouteContext) {
  const originError = checkSameOrigin(req);
  if (originError) return originError;

  if (!rateLimit(`public-request:${clientIp(req)}`, 15, 5 * 60 * 1000)) {
    return jsonError("Muitos pedidos em pouco tempo. Aguarde um pouco e tente novamente.", 429);
  }

  const parsed = publicRequestSchema.safeParse(await parseJson(req));
  if (!parsed.success) return jsonError(zodErrorMessage(parsed.error), 422);

  const { slug } = await context.params;
  const db = getDb();
  const musician = findUserBySlug(db, slug);
  if (!musician) return jsonError("Show não encontrado.", 404);

  let songId: string | null = null;
  let songTitle = "";
  let songArtist = "";

  const requestedSongId = parsed.data.songId ?? null;
  if (requestedSongId) {
    const song = findSongByIdForUser(db, musician.id, requestedSongId);
    if (!song || !song.active) {
      return jsonError("Essa música não está disponível no repertório agora.", 404);
    }
    songId = song.id;
    songTitle = song.title;
    songArtist = song.artist;
  } else {
    songTitle = parsed.data.songTitle;
  }

  const request = createRequest(db, {
    userId: musician.id,
    songId,
    songTitle,
    songArtist,
    guestName: parsed.data.guestName,
    message: parsed.data.message,
  });

  return NextResponse.json(
    {
      request: {
        id: request.id,
        songTitle: request.songTitle,
        songArtist: request.songArtist,
        status: request.status,
        createdAt: request.createdAt,
      },
    },
    { status: 201 },
  );
}
