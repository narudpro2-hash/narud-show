import type { Db } from "../db";
import { mapUser, type User, type UserRow } from "./users";

export function createSession(
  db: Db,
  input: { tokenHash: string; userId: string; expiresAt: string },
): void {
  const now = new Date().toISOString();
  db.prepare("DELETE FROM sessions WHERE expires_at <= ?").run(now);
  db.prepare(
    `INSERT INTO sessions (token_hash, user_id, expires_at, created_at)
     VALUES (?, ?, ?, ?)`,
  ).run(input.tokenHash, input.userId, input.expiresAt, now);
}

export function findUserBySessionToken(
  db: Db,
  tokenHash: string,
  nowIso: string = new Date().toISOString(),
): User | null {
  const row = db
    .prepare(
      `SELECT u.* FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ? AND s.expires_at > ?`,
    )
    .get(tokenHash, nowIso) as unknown as UserRow | undefined;
  return row ? mapUser(row) : null;
}

export function deleteSession(db: Db, tokenHash: string): void {
  db.prepare("DELETE FROM sessions WHERE token_hash = ?").run(tokenHash);
}

/** Encerra todas as sessões do usuário (ex.: depois de redefinir a senha). */
export function deleteSessionsByUser(db: Db, userId: string): void {
  db.prepare("DELETE FROM sessions WHERE user_id = ?").run(userId);
}
