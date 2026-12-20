"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { CheckIcon, ClockIcon, DownloadIcon, RadioIcon, WalletIcon } from "@/components/icons";
import { apiRequest } from "@/lib/api-client";
import { formatBRL, formatDateTime } from "@/lib/format";
import type { ShowSessionReport } from "@/lib/repositories/show-sessions";

function formatDuration(startedAt: string, endedAt: string): string {
  const ms = new Date(endedAt).getTime() - new Date(startedAt).getTime();
  if (!Number.isFinite(ms) || ms <= 0) return "—";
  const minutes = Math.round(ms / 60000);
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest === 0 ? `${hours}h` : `${hours}h ${rest}min`;
}

export function ShowHistory({ reports }: { reports: ShowSessionReport[] }) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function confirmTip(tipId: string) {
    if (busyId) return;
    setBusyId(tipId);
    setError(null);

    const result = await apiRequest<{ tip: { id: string } }>(
      `/api/tips/${tipId}`,
      { method: "PATCH", body: { status: "recebida" } },
    );

    setBusyId(null);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    router.refresh();
  }

  if (reports.length === 0) {
    return (
      <div className="card flex flex-col items-center px-6 py-14 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/10 bg-white/5 text-slate-300">
          <ClockIcon className="h-7 w-7" />
        </span>
        <h2 className="mt-4 text-lg font-bold text-white">
          Nenhum show encerrado ainda
        </h2>
        <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-400">
          Quando o show terminar, use “Encerrar show” na tela Ao vivo. Os
          pedidos e gorjetas da noite ficam registrados aqui com os totais.
        </p>
      </div>
    );
  }

  const totals = reports.reduce(
    (acc, report) => ({
      requests: acc.requests + report.requests.total,
      tipsCount: acc.tipsCount + report.tips.count,
      totalCents: acc.totalCents + report.tips.totalCents,
      receivedCents: acc.receivedCents + report.tips.receivedCents,
    }),
    { requests: 0, tipsCount: 0, totalCents: 0, receivedCents: 0 },
  );

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3.5">
          <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
            Shows registrados
          </p>
          <p className="mt-1 text-2xl font-extrabold text-white">
            {reports.length}
          </p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3.5">
          <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
            Pedidos no histórico
          </p>
          <p className="mt-1 text-2xl font-extrabold text-white">
            {totals.requests}
          </p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3.5">
          <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
            Gorjetas recebidas
          </p>
          <p className="mt-1 text-2xl font-extrabold text-mint-400">
            {formatBRL(totals.receivedCents)}
          </p>
          <p className="mt-0.5 text-xs text-slate-500">
            {formatBRL(totals.totalCents)} informadas ({totals.tipsCount})
          </p>
        </div>
      </div>

      {error && (
        <p
          role="alert"
          className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-sm text-rose-200"
        >
          {error}
        </p>
      )}

      <div className="flex justify-end">
        <a
          href="/api/show-sessions/export"
          download
          className="btn btn-secondary btn-sm"
        >
          <DownloadIcon className="h-4 w-4" /> Exportar gorjetas (CSV)
        </a>
      </div>

      <ul className="space-y-3">
        {reports.map((report) => (
          <li key={report.id} className="card p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-white">
                  Show de {formatDateTime(report.endedAt)}
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Início {formatDateTime(report.startedAt)} · duração{" "}
                  {formatDuration(report.startedAt, report.endedAt)}
                </p>
              </div>
              <span className="badge border border-white/10 bg-white/5 text-slate-300">
                Encerrado
              </span>
            </div>

            <div className="mt-4 grid gap-2.5 text-sm sm:grid-cols-3">
              <p className="flex items-center gap-2 rounded-xl border border-white/5 bg-white/[0.03] px-3 py-2 text-slate-300">
                <RadioIcon className="h-4 w-4 text-brand-300" />
                {report.requests.total} pedido
                {report.requests.total === 1 ? "" : "s"}
                {report.requests.open > 0 && (
                  <span className="text-xs text-amber-300">
                    ({report.requests.open} sem resposta)
                  </span>
                )}
              </p>
              <p className="flex items-center gap-2 rounded-xl border border-white/5 bg-white/[0.03] px-3 py-2 text-slate-300">
                <WalletIcon className="h-4 w-4 text-pulse-400" />
                {report.tips.count} gorjeta{report.tips.count === 1 ? "" : "s"}
              </p>
              <p className="flex items-center gap-2 rounded-xl border border-white/5 bg-white/[0.03] px-3 py-2 text-slate-300">
                <span className="text-mint-400">
                  {formatBRL(report.tips.receivedCents)}
                </span>
                <span className="text-xs text-slate-500">
                  de {formatBRL(report.tips.totalCents)}
                </span>
              </p>
            </div>

            {report.pendingTips.length > 0 && (
              <div className="mt-4 rounded-xl border border-amber-400/20 bg-amber-400/[0.06] p-3.5">
                <p className="text-xs font-semibold tracking-wider text-amber-200 uppercase">
                  Gorjetas a confirmar
                </p>
                <ul className="mt-2.5 space-y-2">
                  {report.pendingTips.map((tip) => (
                    <li
                      key={tip.id}
                      className="flex flex-wrap items-center justify-between gap-2 text-sm"
                    >
                      <span className="min-w-0 text-slate-300">
                        <strong className="text-white">
                          {formatBRL(tip.amountCents)}
                        </strong>
                        {tip.guestName ? ` · ${tip.guestName}` : ""}
                        {tip.message ? (
                          <span className="text-slate-400"> · “{tip.message}”</span>
                        ) : null}
                      </span>
                      <button
                        type="button"
                        onClick={() => void confirmTip(tip.id)}
                        disabled={busyId === tip.id}
                        className="btn btn-secondary btn-sm"
                      >
                        <CheckIcon className="h-4 w-4" />
                        {busyId === tip.id ? "Salvando..." : "Confirmar recebimento"}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
