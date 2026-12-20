import { randomUUID } from "node:crypto";
import type { Db } from "../db";
import type { RequestStatus } from "../domain";

export type SongRequest = {
  id: string;
  userId: string;
  songId: string | null;
  songTitle: string;
  songArtist: string;
  guestName: string;
  message: string;
  status: RequestStatus;
  createdAt: string;
  updatedAt: string;
};

export type PublicRequestStatus = {
  id: string;
  songTitle: string;
  status: RequestStatus;
  createdAt: string;
};

type RequestRow = {
  id: string;
  user_id: string;
  song_id: string | null;
  song_title: string;
  song_artist: string;
  guest_name: string;
  message: string;
  status: RequestStatus;
  created_at: string;
  updated_at: string;
};

const COLUMNS =
  "id, user_id, song_id, song_title, song_artist, guest_name, message, status, created_at, updated_at";

function mapRequest(row: RequestRow): SongRequest {
  return {
    id: row.id,
    userId: row.user_id,
    songId: row.song_id,
    songTitle: row.song_title,
    songArtist: row.song_artist,
    guestName: row.guest_name,
    message: row.message,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function createRequest(
  db: Db,
  input: {
    userId: string;
    songId?: string | null;
    songTitle: string;
    songArtist?: string;
    guestName?: string;
    message?: string;
  },
): SongRequest {
  const id = randomUUID();
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO requests (id, user_id, song_id, song_title, song_artist, guest_name, message, status, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'pendente', ?, ?)`,
  ).run(
    id,
    input.userId,
    input.songId ?? null,
    input.songTitle,
    input.songArtist ?? "",
    input.guestName ?? "",
    input.message ?? "",
    now,
    now,
  );
  return findRequestByIdForUser(db, input.userId, id) as SongRequest;
}

export function findRequestByIdForUser(
  db: Db,
  userId: string,
  requestId: string,
): SongRequest | null {
  const row = db
    .prepare(`SELECT ${COLUMNS} FROM requests WHERE id = ? AND user_id = ?`)
    .get(requestId, userId) as unknown as RequestRow | undefined;
  return row ? mapRequest(row) : null;
}

export function listRequestsByUser(
  db: Db,
  userId: string,
  limit = 100,
): SongRequest[] {
  const safeLimit = Math.min(Math.max(Math.trunc(limit), 1), 200);
  const rows = db
    .prepare(
      `SELECT ${COLUMNS} FROM requests
       WHERE user_id = ? AND show_id IS NULL
       ORDER BY created_at DESC
       LIMIT ?`,
    )
    .all(userId, safeLimit) as unknown as RequestRow[];
  return rows.map(mapRequest);
}

export function updateRequestStatus(
  db: Db,
  userId: string,
  requestId: string,
  status: RequestStatus,
): SongRequest | null {
  const result = db
    .prepare(
      `UPDATE requests SET status = ?, updated_at = ?
       WHERE id = ? AND user_id = ?`,
    )
    .run(status, new Date().toISOString(), requestId, userId);
  if (Number(result.changes) === 0) return null;
  return findRequestByIdForUser(db, userId, requestId);
}

export function countPendingRequests(db: Db, userId: string): number {
  const row = db
    .prepare(
      "SELECT COUNT(*) AS total FROM requests WHERE user_id = ? AND show_id IS NULL AND status = 'pendente'",
    )
    .get(userId) as unknown as { total: number };
  return Number(row.total);
}

/** Acompanhamento pelo público: devolve apenas dados mínimos dos pedidos informados. */export function getPublicRequestStatuses(
  db: Db,
  userId: string,
  ids: string[],
): PublicRequestStatus[] {
  const unique = [...new Set(ids.filter(Boolean))].slice(0, 20);
  if (unique.length === 0) return [];
  const placeholders = unique.map(() => "?").join(", ");
  const rows = db
    .prepare(
      `SELECT id, song_title, status, created_at FROM requests
       WHERE user_id = ? AND id IN (${placeholders})`,
    )
    .all(userId, ...unique) as unknown as Array<{
    id: string;
    song_title: string;
    status: RequestStatus;
    created_at: string;
  }>;
  return rows.map((row) => ({
    id: row.id,
    songTitle: row.song_title,
    status: row.status,
    createdAt: row.created_at,
  }));
}

export type PublicQueueItem = { songTitle: string; songArtist: string };

export type PublicQueue = {
  playing: PublicQueueItem | null;
  queue: PublicQueueItem[];
};

/**
 * Fila pública do show em andamento: música tocando agora e as próximas.
 * Expõe apenas título/artista (nunca nome do solicitante ou mensagem).
 */
export function getPublicShowQueue(
  db: Db,
  userId: string,
  limit = 5,
): PublicQueue {
  const safeLimit = Math.min(Math.max(Math.trunc(limit), 1), 10);
  const rows = db
    .prepare(
      `SELECT song_title, song_artist, status FROM requests
       WHERE user_id = ? AND show_id IS NULL AND status IN ('tocando', 'na_fila')
       ORDER BY CASE status WHEN 'tocando' THEN 0 ELSE 1 END, updated_at ASC`,
    )
    .all(userId) as unknown as Array<{
    song_title: string;
    song_artist: string;
    status: RequestStatus;
  }>;

  const toItem = (row: { song_title: string; song_artist: string }) => ({
    songTitle: row.song_title,
    songArtist: row.song_artist,
  });

  const playingRow = rows.find((row) => row.status === "tocando");
  return {
    playing: playingRow ? toItem(playingRow) : null,
    queue: rows
      .filter((row) => row.status === "na_fila")
      .slice(0, safeLimit)
      .map(toItem),
  };
}
