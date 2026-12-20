import { randomUUID } from "node:crypto";
import type { Db } from "../db";

export type Song = {
  id: string;
  userId: string;
  title: string;
  artist: string;
  category: string;
  notes: string;
  referenceUrl: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
};

export type SongInput = {
  title: string;
  artist: string;
  category: string;
  notes: string;
  referenceUrl: string;
  active: boolean;
};

type SongRow = {
  id: string;
  user_id: string;
  title: string;
  artist: string;
  category: string;
  notes: string;
  reference_url: string;
  active: number;
  created_at: string;
  updated_at: string;
};

const COLUMNS =
  "id, user_id, title, artist, category, notes, reference_url, active, created_at, updated_at";

function mapSong(row: SongRow): Song {
  return {
    id: row.id,
    userId: row.user_id,
    title: row.title,
    artist: row.artist,
    category: row.category,
    notes: row.notes,
    referenceUrl: row.reference_url,
    active: row.active === 1,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function listSongsByUser(
  db: Db,
  userId: string,
  options?: { activeOnly?: boolean },
): Song[] {
  const filter = options?.activeOnly ? "AND active = 1" : "";
  const rows = db
    .prepare(
      `SELECT ${COLUMNS} FROM songs
       WHERE user_id = ? ${filter}
       ORDER BY category COLLATE NOCASE, title COLLATE NOCASE`,
    )
    .all(userId) as unknown as SongRow[];
  return rows.map(mapSong);
}

export function findSongByIdForUser(
  db: Db,
  userId: string,
  songId: string,
): Song | null {
  const row = db
    .prepare(`SELECT ${COLUMNS} FROM songs WHERE id = ? AND user_id = ?`)
    .get(songId, userId) as unknown as SongRow | undefined;
  return row ? mapSong(row) : null;
}

export function createSong(db: Db, userId: string, input: SongInput): Song {
  const id = randomUUID();
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO songs (id, user_id, title, artist, category, notes, reference_url, active, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    id,
    userId,
    input.title,
    input.artist,
    input.category,
    input.notes,
    input.referenceUrl,
    input.active ? 1 : 0,
    now,
    now,
  );
  return findSongByIdForUser(db, userId, id) as Song;
}

export function updateSong(
  db: Db,
  userId: string,
  songId: string,
  input: SongInput,
): Song | null {
  const result = db
    .prepare(
      `UPDATE songs
       SET title = ?, artist = ?, category = ?, notes = ?, reference_url = ?, active = ?, updated_at = ?
       WHERE id = ? AND user_id = ?`,
    )
    .run(
      input.title,
      input.artist,
      input.category,
      input.notes,
      input.referenceUrl,
      input.active ? 1 : 0,
      new Date().toISOString(),
      songId,
      userId,
    );
  if (Number(result.changes) === 0) return null;
  return findSongByIdForUser(db, userId, songId);
}

export function deleteSong(db: Db, userId: string, songId: string): boolean {
  const result = db
    .prepare("DELETE FROM songs WHERE id = ? AND user_id = ?")
    .run(songId, userId);
  return Number(result.changes) > 0;
}

export function countSongs(
  db: Db,
  userId: string,
): { total: number; active: number } {
  const row = db
    .prepare(
      `SELECT COUNT(*) AS total, COALESCE(SUM(active), 0) AS active
       FROM songs WHERE user_id = ?`,
    )
    .get(userId) as unknown as { total: number; active: number };
  return { total: Number(row.total), active: Number(row.active) };
}
