import { NextResponse } from "next/server";
import { centsToCsvAmount, toCsv, withUtf8Bom } from "@/lib/csv";
import { getDb } from "@/lib/db";
import { TIP_STATUS_LABELS } from "@/lib/domain";
import { formatDateTime } from "@/lib/format";
import { jsonError } from "@/lib/http";
import { listArchivedTipsByUser } from "@/lib/repositories/show-sessions";
import { getCurrentUser } from "@/lib/session";

export const runtime = "nodejs";

/** Exporta as gorjetas dos shows encerrados em CSV (Excel pt-BR). */
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return jsonError("Faça login para continuar.", 401);

  const tips = listArchivedTipsByUser(getDb(), user.id);

  const rows: string[][] = [
    [
      "show_encerrado_em",
      "gorjeta_id",
      "data_hora",
      "valor_reais",
      "status",
      "nome",
      "mensagem",
      "confirmada_em",
    ],
    ...tips.map((tip) => [
      formatDateTime(tip.showEndedAt),
      tip.id,
      formatDateTime(tip.createdAt),
      centsToCsvAmount(tip.amountCents),
      TIP_STATUS_LABELS[tip.status],
      tip.guestName,
      tip.message,
      tip.receivedAt ? formatDateTime(tip.receivedAt) : "",
    ]),
  ];

  const csv = `${withUtf8Bom(toCsv(rows))}\r\n`;
  const filename = `narud-gorjetas-${new Date().toISOString().slice(0, 10)}.csv`;

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
