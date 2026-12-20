"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ClockIcon, RadioIcon, WalletIcon } from "@/components/icons";
import { apiRequest } from "@/lib/api-client";
import {
  REQUEST_STATUS_LABELS,
  TIP_STATUS_LABELS,
  type RequestStatus,
} from "@/lib/domain";
import { formatBRL, formatDateTime, formatTime } from "@/lib/format";
import type { SongRequest } from "@/lib/repositories/requests";
import type { Tip } from "@/lib/repositories/tips";
import { REQUEST_BADGE, TIP_BADGE } from "@/lib/status-ui";

export type LiveSummary = {
  pendingRequests: number;
  totalCents: number;
  receivedCents: number;
  count: number;
};

export type LiveSnapshot = {
  requests: SongRequest[];
  tips: Tip[];
  summary: LiveSummary;
};

const STATUS_ORDER: Record<RequestStatus, number> = {
  pendente: 0,
  na_fila: 1,
  tocando: 2,
  concluido: 3,
  recusado: 4,
};

const POLL_INTERVAL_MS = 5000;

export function LivePanel({ initial }: { initial: LiveSnapshot }) {
  const router = useRouter();
  const [data, setData] = useState<LiveSnapshot>(initial);
  const [refreshing, setRefreshing] = useState(false);
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [confirmClose, setConfirmClose] = useState(false);
  const [closing, setClosing] = useState(false);
  const [closeNotice, setCloseNotice] = useState<string | null>(null);

  const inFlight = useRef(false);

  const load = useCallback(async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    setRefreshing(true);

    const result = await apiRequest<LiveSnapshot>("/api/live");

    inFlight.current = false;
    setRefreshing(false);

    if (result.ok) {
      setData(result.data);
      setConnectionError(null);
      setLastUpdated(new Date().toISOString());
    } else {
      setConnectionError(result.error);
    }
  }, []);

  useEffect(() => {
    const interval = window.setInterval(() => {
      void load();
    }, POLL_INTERVAL_MS);

    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") void load();
    };
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [load]);

  async function updateRequestStatus(id: string, status: RequestStatus) {
    if (busyKey) return;
    setBusyKey(`request:${id}`);
    setActionError(null);

    const result = await apiRequest<{ request: SongRequest }>(
      `/api/requests/${id}`,
      { method: "PATCH", body: { status } },
    );

    if (!result.ok) {
      setActionError(result.error);
      setBusyKey(null);
      return;
    }

    await load();
    setBusyKey(null);
  }

  async function markTipReceived(id: string) {
    if (busyKey) return;
    setBusyKey(`tip:${id}`);
    setActionError(null);

    const result = await apiRequest<{ tip: Tip }>(`/api/tips/${id}`, {
      method: "PATCH",
      body: { status: "recebida" },
    });

    if (!result.ok) {
      setActionError(result.error);
      setBusyKey(null);
      return;
    }

    await load();
    setBusyKey(null);
  }

  async function handleCloseShow() {
    if (closing) return;
    setClosing(true);
    setActionError(null);
    setCloseNotice(null);

    const result = await apiRequest<{ session: { id: string } }>(
      "/api/show-sessions",
      { method: "POST" },
    );

    setClosing(false);
    setConfirmClose(false);

    if (!result.ok) {
      setActionError(result.error);
      return;
    }

    setCloseNotice(
      "Show encerrado! Pedidos e gorjetas foram arquivados no histórico.",
    );
    await load();
    router.refresh();
  }

  const sortedRequests = [...data.requests].sort((a, b) => {
    const byStatus = STATUS_ORDER[a.status] - STATUS_ORDER[b.status];
    if (byStatus !== 0) return byStatus;
    return a.createdAt < b.createdAt ? 1 : -1;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
            Ao vivo
          </h1>
          <p className="mt-1.5 max-w-xl text-sm text-slate-400">
            Pedidos e gorjetas da plateia chegam aqui automaticamente durante o
            show.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-2 text-xs text-slate-400">
            <span className="live-dot" />
            Atualizando a cada 5s
            {lastUpdated ? ` · ${formatTime(lastUpdated)}` : ""}
          </span>
          <button
            type="button"
            onClick={() => void load()}
            disabled={refreshing}
            className="btn btn-secondary btn-sm"
          >
            {refreshing ? "Atualizando..." : "Atualizar agora"}
          </button>
          {confirmClose ? (
            <>
              <button
                type="button"
                onClick={() => void handleCloseShow()}
                disabled={closing}
                className="btn btn-danger btn-sm"
              >
                {closing ? "Encerrando..." : "Confirmar encerramento"}
              </button>
              <button
                type="button"
                onClick={() => setConfirmClose(false)}
                disabled={closing}
                className="btn btn-ghost btn-sm"
              >
                Cancelar
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => {
                setConfirmClose(true);
                setCloseNotice(null);
              }}
              className="btn btn-secondary btn-sm"
            >
              Encerrar show
            </button>
          )}
        </div>
      </div>

      {closeNotice && (
        <p
          role="status"
          className="rounded-xl border border-mint-400/30 bg-mint-400/10 px-3.5 py-2.5 text-sm text-mint-400"
        >
          {closeNotice}
        </p>
      )}

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3.5">
          <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
            Pedidos aguardando
          </p>
          <p className="mt-1 text-2xl font-extrabold text-white">
            {data.summary.pendingRequests}
          </p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3.5">
          <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
            Gorjetas recebidas
          </p>
          <p className="mt-1 text-2xl font-extrabold text-mint-400">
            {formatBRL(data.summary.receivedCents)}
          </p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3.5">
          <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
            Gorjetas informadas
          </p>
          <p className="mt-1 text-2xl font-extrabold text-brand-300">
            {formatBRL(data.summary.totalCents)}
          </p>
          <p className="mt-0.5 text-xs text-slate-500">
            {data.summary.count} gorjeta{data.summary.count === 1 ? "" : "s"} no
            total
          </p>
        </div>
      </div>

      {connectionError && (
        <p
          role="alert"
          className="rounded-xl border border-amber-400/30 bg-amber-400/10 px-3.5 py-2.5 text-sm text-amber-200"
        >
          Não foi possível atualizar agora ({connectionError}). Vou tentar de
          novo em instantes.
        </p>
      )}

      {actionError && (
        <p
          role="alert"
          className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-sm text-rose-200"
        >
          {actionError}
        </p>
      )}

      <div className="grid gap-8 lg:grid-cols-2">
        <section aria-labelledby="requests-heading">
          <h2
            id="requests-heading"
            className="flex items-center gap-2 text-lg font-bold text-white"
          >
            <RadioIcon className="h-5 w-5 text-brand-300" />
            Pedidos da plateia
            <span className="text-sm font-medium text-slate-500">
              ({data.requests.length})
            </span>
          </h2>

          {sortedRequests.length === 0 ? (
            <div className="card mt-3 px-6 py-10 text-center">
              <p className="text-sm text-slate-300">Nenhum pedido ainda.</p>
              <p className="mt-1 text-xs leading-relaxed text-slate-500">
                Assim que alguém pedir uma música pelo QR Code, o pedido aparece
                aqui.
              </p>
            </div>
          ) : (
            <ul className="mt-3 space-y-3">
              {sortedRequests.map((request) => {
                const busy = busyKey === `request:${request.id}`;
                return (
                  <li
                    key={request.id}
                    className="rounded-2xl border border-white/10 bg-white/[0.03] p-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-base font-bold break-words text-white">
                          {request.songTitle}
                        </p>
                        {request.songArtist && (
                          <p className="text-sm text-slate-400">
                            {request.songArtist}
                          </p>
                        )}
                      </div>
                      <span className={`badge ${REQUEST_BADGE[request.status]}`}>
                        {request.status === "tocando" && (
                          <span className="live-dot mr-0.5" />
                        )}
                        {REQUEST_STATUS_LABELS[request.status]}
                      </span>
                    </div>

                    {(request.guestName || request.message) && (
                      <div className="mt-2.5 space-y-1.5 text-sm">
                        {request.guestName && (
                          <p className="text-slate-300">
                            Pedido de{" "}
                            <span className="font-semibold text-white">
                              {request.guestName}
                            </span>
                          </p>
                        )}
                        {request.message && (
                          <p className="rounded-xl border border-white/5 bg-ink-900/50 px-3 py-2 text-slate-300 italic">
                            “{request.message}”
                          </p>
                        )}
                      </div>
                    )}

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                        <ClockIcon className="h-3.5 w-3.5" />
                        {formatDateTime(request.createdAt)}
                      </span>

                      <div className="flex flex-wrap gap-1.5">
                        {request.status === "pendente" && (
                          <>
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              disabled={busy}
                              onClick={() =>
                                void updateRequestStatus(request.id, "na_fila")
                              }
                            >
                              {busy ? "Salvando..." : "Aceitar (na fila)"}
                            </button>
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm text-rose-300 hover:bg-rose-500/10 hover:text-rose-200"
                              disabled={busy}
                              onClick={() =>
                                void updateRequestStatus(request.id, "recusado")
                              }
                            >
                              Recusar
                            </button>
                          </>
                        )}
                        {request.status === "na_fila" && (
                          <>
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              disabled={busy}
                              onClick={() =>
                                void updateRequestStatus(request.id, "tocando")
                              }
                            >
                              {busy ? "Salvando..." : "Tocar agora"}
                            </button>
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm text-rose-300 hover:bg-rose-500/10 hover:text-rose-200"
                              disabled={busy}
                              onClick={() =>
                                void updateRequestStatus(request.id, "recusado")
                              }
                            >
                              Recusar
                            </button>
                          </>
                        )}
                        {request.status === "tocando" && (
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            disabled={busy}
                            onClick={() =>
                              void updateRequestStatus(request.id, "concluido")
                            }
                          >
                            {busy ? "Salvando..." : "Concluir"}
                          </button>
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section aria-labelledby="tips-heading">
          <h2
            id="tips-heading"
            className="flex items-center gap-2 text-lg font-bold text-white"
          >
            <WalletIcon className="h-5 w-5 text-pulse-400" />
            Gorjetas
            <span className="text-sm font-medium text-slate-500">
              ({data.tips.length})
            </span>
          </h2>

          {data.tips.length === 0 ? (
            <div className="card mt-3 px-6 py-10 text-center">
              <p className="text-sm text-slate-300">Nenhuma gorjeta ainda.</p>
              <p className="mt-1 text-xs leading-relaxed text-slate-500">
                O público envia pela página do show. Depois de receber no seu
                banco, confirme aqui.
              </p>
            </div>
          ) : (
            <ul className="mt-3 space-y-3">
              {data.tips.map((tip) => {
                const busy = busyKey === `tip:${tip.id}`;
                return (
                  <li
                    key={tip.id}
                    className="rounded-2xl border border-white/10 bg-white/[0.03] p-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="text-xl font-extrabold text-brand-300">
                          {formatBRL(tip.amountCents)}
                        </p>
                        <p className="mt-0.5 text-sm text-slate-300">
                          {tip.guestName
                            ? `De ${tip.guestName}`
                            : "Gorjeta da plateia"}
                        </p>
                      </div>
                      <span className={`badge ${TIP_BADGE[tip.status]}`}>
                        {TIP_STATUS_LABELS[tip.status]}
                      </span>
                    </div>

                    {tip.message && (
                      <p className="mt-2.5 rounded-xl border border-white/5 bg-ink-900/50 px-3 py-2 text-sm text-slate-300 italic">
                        “{tip.message}”
                      </p>
                    )}

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                        <ClockIcon className="h-3.5 w-3.5" />
                        {formatDateTime(tip.createdAt)}
                      </span>
                      {tip.status === "informada" && (
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          disabled={busy}
                          onClick={() => void markTipReceived(tip.id)}
                        >
                          {busy ? "Salvando..." : "Confirmar recebimento"}
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
