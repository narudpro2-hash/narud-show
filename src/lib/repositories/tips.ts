import { randomUUID } from "node:crypto";
import type { Db } from "../db";
import type { TipStatus } from "../domain";

export type Tip = {
  id: string;
  userId: string;
  amountCents: number;
  guestName: string;
  message: string;
  status: TipStatus;
  createdAt: string;
  receivedAt: string | null;
};

type TipRow = {
  id: string;
  user_id: string;
  amount_cents: number;
  guest_name: string;
  message: string;
  status: TipStatus;
  created_at: string;
  received_at: string | null;
};

const COLUMNS =
  "id, user_id, amount_cents, guest_name, message, status, created_at, received_at";

function mapTip(row: TipRow): Tip {
  return {
    id: row.id,
    userId: row.user_id,
    amountCents: Number(row.amount_cents),
    guestName: row.guest_name,
    message: row.message,
    status: row.status,
    createdAt: row.created_at,
    receivedAt: row.received_at,
  };
}

export function createTip(
  db: Db,
  input: {
    userId: string;
    amountCents: number;
    guestName?: string;
    message?: string;
  },
): Tip {
  const id = randomUUID();
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO tips (id, user_id, amount_cents, guest_name, message, status, created_at, received_at)
     VALUES (?, ?, ?, ?, ?, 'informada', ?, NULL)`,
  ).run(
    id,
    input.userId,
    input.amountCents,
    input.guestName ?? "",
    input.message ?? "",
    now,
  );
  return findTipByIdForUser(db, input.userId, id) as Tip;
}

export function findTipByIdForUser(
  db: Db,
  userId: string,
  tipId: string,
): Tip | null {
  const row = db
    .prepare(`SELECT ${COLUMNS} FROM tips WHERE id = ? AND user_id = ?`)
    .get(tipId, userId) as unknown as TipRow | undefined;
  return row ? mapTip(row) : null;
}

export function listTipsByUser(db: Db, userId: string, limit = 100): Tip[] {
  const safeLimit = Math.min(Math.max(Math.trunc(limit), 1), 200);
  const rows = db
    .prepare(
      `SELECT ${COLUMNS} FROM tips
       WHERE user_id = ? AND show_id IS NULL
       ORDER BY created_at DESC
       LIMIT ?`,
    )
    .all(userId, safeLimit) as unknown as TipRow[];
  return rows.map(mapTip);
}

export function updateTipStatus(
  db: Db,
  userId: string,
  tipId: string,
  status: TipStatus,
): Tip | null {
  const now = new Date().toISOString();
  const result = db
    .prepare(
      `UPDATE tips SET status = ?, received_at = ?
       WHERE id = ? AND user_id = ?`,
    )
    .run(status, status === "recebida" ? now : null, tipId, userId);
  if (Number(result.changes) === 0) return null;
  return findTipByIdForUser(db, userId, tipId);
}

export function tipsSummary(
  db: Db,
  userId: string,
): { totalCents: number; receivedCents: number; count: number } {
  const row = db
    .prepare(
      `SELECT COUNT(*) AS count,
              COALESCE(SUM(amount_cents), 0) AS total,
              COALESCE(SUM(CASE WHEN status = 'recebida' THEN amount_cents ELSE 0 END), 0) AS received
       FROM tips WHERE user_id = ? AND show_id IS NULL`,
    )
    .get(userId) as unknown as { count: number; total: number; received: number };
  return {
    totalCents: Number(row.total),
    receivedCents: Number(row.received),
    count: Number(row.count),
  };
}
