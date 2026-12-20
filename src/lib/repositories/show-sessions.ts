import { randomUUID } from "node:crypto";
import type { Db } from "../db";
import type { TipStatus } from "../domain";
import type { Tip } from "./tips";

export type ShowSession = {
  id: string;
  userId: string;
  startedAt: string;
  endedAt: string;
};

export type ShowSessionReport = ShowSession & {
  requests: { total: number; open: number };
  tips: { count: number; totalCents: number; receivedCents: number };
  /** Gorjetas informadas que ainda não foram confirmadas como recebidas. */
  pendingTips: Tip[];
};

export type ArchivedTip = {
  id: string;
  amountCents: number;
  guestName: string;
  message: string;
  status: TipStatus;
  createdAt: string;
  receivedAt: string | null;
  showId: string;
  showEndedAt: string;
};

const OPEN_REQUEST_STATUSES = "('pendente', 'na_fila', 'tocando')";

/**
 * Encerra o show atual: arquiva pedidos e gorjetas em aberto numa sessão
 * e zera o painel ao vivo. Retorna null se não houver nada para encerrar.
 */
export function closeShowSession(db: Db, userId: string): ShowSession | null {
  const openRequests = db
    .prepare(
      "SELECT COUNT(*) AS total FROM requests WHERE user_id = ? AND show_id IS NULL",
    )
    .get(userId) as unknown as { total: number };
  const openTips = db
    .prepare(
      "SELECT COUNT(*) AS total FROM tips WHERE user_id = ? AND show_id IS NULL",
    )
    .get(userId) as unknown as { total: number };

  if (Number(openRequests.total) === 0 && Number(openTips.total) === 0) {
    return null;
  }

  const startedRow = db
    .prepare(
      `SELECT MIN(created_at) AS started FROM (
         SELECT created_at FROM requests WHERE user_id = ? AND show_id IS NULL
         UNION ALL
         SELECT created_at FROM tips WHERE user_id = ? AND show_id IS NULL
       )`,
    )
    .get(userId, userId) as unknown as { started: string | null };

  const id = randomUUID();
  const endedAt = new Date().toISOString();
  const startedAt = startedRow.started ?? endedAt;

  db.exec("BEGIN");
  try {
    db.prepare(
      `INSERT INTO show_sessions (id, user_id, started_at, ended_at)
       VALUES (?, ?, ?, ?)`,
    ).run(id, userId, startedAt, endedAt);
    db.prepare(
      "UPDATE requests SET show_id = ? WHERE user_id = ? AND show_id IS NULL",
    ).run(id, userId);
    db.prepare(
      "UPDATE tips SET show_id = ? WHERE user_id = ? AND show_id IS NULL",
    ).run(id, userId);
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }

  return { id, userId, startedAt, endedAt };
}

type SessionRow = {
  id: string;
  user_id: string;
  started_at: string;
  ended_at: string;
};

type RequestAggregateRow = { show_id: string; total: number; open: number };
type TipAggregateRow = {
  show_id: string;
  count: number;
  total: number;
  received: number;
};

type PendingTipRow = {
  id: string;
  user_id: string;
  show_id: string;
  amount_cents: number;
  guest_name: string;
  message: string;
  status: TipStatus;
  created_at: string;
  received_at: string | null;
};

/** Histórico de shows encerrados com totais calculados a partir dos registros arquivados. */
export function listShowSessionReports(
  db: Db,
  userId: string,
  limit = 50,
): ShowSessionReport[] {
  const safeLimit = Math.min(Math.max(Math.trunc(limit), 1), 100);

  const sessions = db
    .prepare(
      `SELECT id, user_id, started_at, ended_at FROM show_sessions
       WHERE user_id = ?
       ORDER BY ended_at DESC
       LIMIT ?`,
    )
    .all(userId, safeLimit) as unknown as SessionRow[];

  if (sessions.length === 0) return [];

  const requestAggregates = db
    .prepare(
      `SELECT show_id, COUNT(*) AS total,
              COALESCE(SUM(CASE WHEN status IN ${OPEN_REQUEST_STATUSES} THEN 1 ELSE 0 END), 0) AS open
       FROM requests
       WHERE user_id = ? AND show_id IS NOT NULL
       GROUP BY show_id`,
    )
    .all(userId) as unknown as RequestAggregateRow[];

  const tipAggregates = db
    .prepare(
      `SELECT show_id, COUNT(*) AS count,
              COALESCE(SUM(amount_cents), 0) AS total,
              COALESCE(SUM(CASE WHEN status = 'recebida' THEN amount_cents ELSE 0 END), 0) AS received
       FROM tips
       WHERE user_id = ? AND show_id IS NOT NULL
       GROUP BY show_id`,
    )
    .all(userId) as unknown as TipAggregateRow[];

  const pendingRows = db
    .prepare(
      `SELECT id, user_id, show_id, amount_cents, guest_name, message, status, created_at, received_at
       FROM tips
       WHERE user_id = ? AND show_id IS NOT NULL AND status = 'informada'
       ORDER BY created_at DESC`,
    )
    .all(userId) as unknown as PendingTipRow[];

  const requestMap = new Map(requestAggregates.map((row) => [row.show_id, row]));
  const tipMap = new Map(tipAggregates.map((row) => [row.show_id, row]));
  const pendingMap = new Map<string, Tip[]>();
  for (const row of pendingRows) {
    const list = pendingMap.get(row.show_id) ?? [];
    list.push({
      id: row.id,
      userId: row.user_id,
      amountCents: Number(row.amount_cents),
      guestName: row.guest_name,
      message: row.message,
      status: row.status,
      createdAt: row.created_at,
      receivedAt: row.received_at,
    });
    pendingMap.set(row.show_id, list);
  }

  return sessions.map((session) => {
    const requests = requestMap.get(session.id);
    const tips = tipMap.get(session.id);
    return {
      id: session.id,
      userId: session.user_id,
      startedAt: session.started_at,
      endedAt: session.ended_at,
      requests: {
        total: Number(requests?.total ?? 0),
        open: Number(requests?.open ?? 0),
      },
      tips: {
        count: Number(tips?.count ?? 0),
        totalCents: Number(tips?.total ?? 0),
        receivedCents: Number(tips?.received ?? 0),
      },
      pendingTips: pendingMap.get(session.id) ?? [],
    };
  });
}

type ArchivedTipRow = {
  id: string;
  amount_cents: number;
  guest_name: string;
  message: string;
  status: TipStatus;
  created_at: string;
  received_at: string | null;
  show_id: string;
  show_ended_at: string;
};

/** Gorjetas de shows encerrados, da sessão mais recente para a mais antiga. */
export function listArchivedTipsByUser(db: Db, userId: string): ArchivedTip[] {
  const rows = db
    .prepare(
      `SELECT t.id, t.amount_cents, t.guest_name, t.message, t.status,
              t.created_at, t.received_at, t.show_id, s.ended_at AS show_ended_at
       FROM tips t
       JOIN show_sessions s ON s.id = t.show_id
       WHERE t.user_id = ?
       ORDER BY s.ended_at DESC, t.created_at ASC`,
    )
    .all(userId) as unknown as ArchivedTipRow[];

  return rows.map((row) => ({
    id: row.id,
    amountCents: Number(row.amount_cents),
    guestName: row.guest_name,
    message: row.message,
    status: row.status,
    createdAt: row.created_at,
    receivedAt: row.received_at,
    showId: row.show_id,
    showEndedAt: row.show_ended_at,
  }));
}
