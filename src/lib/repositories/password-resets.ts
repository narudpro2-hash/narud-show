import type { Db } from "../db";

export type PasswordReset = {
  tokenHash: string;
  userId: string;
  expiresAt: string;
  createdAt: string;
};

type PasswordResetRow = {
  token_hash: string;
  user_id: string;
  expires_at: string;
  created_at: string;
};

function mapReset(row: PasswordResetRow): PasswordReset {
  return {
    tokenHash: row.token_hash,
    userId: row.user_id,
    expiresAt: row.expires_at,
    createdAt: row.created_at,
  };
}

/**
 * Registra um token de redefinição (guarda só o hash).
 * Invalida tokens anteriores do mesmo usuário e descarta os expirados.
 */
export function createPasswordReset(
  db: Db,
  input: { tokenHash: string; userId: string; expiresAt: string },
): void {
  const now = new Date().toISOString();
  db.prepare("DELETE FROM password_resets WHERE expires_at <= ?").run(now);
  db.prepare("DELETE FROM password_resets WHERE user_id = ?").run(input.userId);
  db.prepare(
    `INSERT INTO password_resets (token_hash, user_id, expires_at, created_at)
     VALUES (?, ?, ?, ?)`,
  ).run(input.tokenHash, input.userId, input.expiresAt, now);
}

/** Busca um token ainda válido (não expirado). */
export function findPasswordReset(
  db: Db,
  tokenHash: string,
  nowIso: string = new Date().toISOString(),
): PasswordReset | null {
  const row = db
    .prepare(
      `SELECT token_hash, user_id, expires_at, created_at FROM password_resets
       WHERE token_hash = ? AND expires_at > ?`,
    )
    .get(tokenHash, nowIso) as unknown as PasswordResetRow | undefined;
  return row ? mapReset(row) : null;
}

export function deletePasswordReset(db: Db, tokenHash: string): boolean {
  const result = db
    .prepare("DELETE FROM password_resets WHERE token_hash = ?")
    .run(tokenHash);
  return Number(result.changes) > 0;
}

export function deletePasswordResetsByUser(db: Db, userId: string): void {
  db.prepare("DELETE FROM password_resets WHERE user_id = ?").run(userId);
}
