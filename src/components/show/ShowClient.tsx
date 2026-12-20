"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { CopyButton } from "@/components/CopyButton";
import {
  ExternalLinkIcon,
  HeartIcon,
  MapPinIcon,
  SearchIcon,
  SparklesIcon,
  XIcon,
} from "@/components/icons";
import { apiRequest } from "@/lib/api-client";
import { REQUEST_STATUS_LABELS, type RequestStatus } from "@/lib/domain";
import { formatBRL, initials } from "@/lib/format";
import { REQUEST_BADGE } from "@/lib/status-ui";

export type ShowMusician = {
  stageName: string;
  slug: string;
  bio: string;
  city: string;
  hasPixKey: boolean;
};

export type ShowSong = {
  id: string;
  title: string;
  artist: string;
  category: string;
  notes: string;
  referenceUrl: string;
};

type TrackedRequest = {
  id: string;
  songTitle: string;
  songArtist: string;
  status: RequestStatus;
  createdAt: string;
};

type RequestTarget =
  | { kind: "song"; song: ShowSong }
  | { kind: "custom" };

type TipResult = {
  amountCents: number;
  copyPaste: string;
  qrDataUrl: string | null;
};

type StageQueue = {
  playing: { songTitle: string; songArtist: string } | null;
  queue: { songTitle: string; songArtist: string }[];
};

const PRESETS = [500, 1000, 2000, 5000] as const;
const MAX_TRACKED = 10;
const STATUS_POLL_MS = 8000;
const STAGE_POLL_MS = 10000;

function storageKey(slug: string) {
  return `narud:show:${slug}:requests`;
}

function isTrackedRequest(value: unknown): value is TrackedRequest {
  if (typeof value !== "object" || value === null) return false;
  const item = value as Record<string, unknown>;
  return (
    typeof item.id === "string" &&
    typeof item.songTitle === "string" &&
    typeof item.songArtist === "string" &&
    typeof item.status === "string" &&
    item.status in REQUEST_STATUS_LABELS &&
    typeof item.createdAt === "string"
  );
}

function loadTracked(slug: string): TrackedRequest[] {
  try {
    const raw = window.localStorage.getItem(storageKey(slug));
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isTrackedRequest).slice(0, MAX_TRACKED);
  } catch {
    return [];
  }
}

function saveTracked(slug: string, tracked: TrackedRequest[]) {
  try {
    window.localStorage.setItem(
      storageKey(slug),
      JSON.stringify(tracked.slice(0, MAX_TRACKED)),
    );
  } catch {
    // Armazenamento indisponível (navegação privada etc.): segue sem persistir.
  }
}

function parseAmountToCents(input: string): number | null {
  const cleaned = input.replace(/[^\d.,]/g, "").trim();
  if (!cleaned) return null;
  const normalized = cleaned.includes(",")
    ? cleaned.replace(/\./g, "").replace(",", ".")
    : cleaned;
  const value = Number(normalized);
  if (!Number.isFinite(value) || value <= 0) return null;
  const cents = Math.round(value * 100);
  return Number.isFinite(cents) && cents > 0 ? cents : null;
}

export function ShowClient({
  musician,
  songs,
}: {
  musician: ShowMusician;
  songs: ShowSong[];
}) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("Todas");
  const [target, setTarget] = useState<RequestTarget | null>(null);

  const [tracked, setTracked] = useState<TrackedRequest[]>([]);
  const [trackedLoaded, setTrackedLoaded] = useState(false);
  const [stage, setStage] = useState<StageQueue | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const noticeTimer = useRef<number | undefined>(undefined);

  const [amountPreset, setAmountPreset] = useState<number | "custom">(1000);
  const [customAmount, setCustomAmount] = useState("");
  const [tipName, setTipName] = useState("");
  const [tipMessage, setTipMessage] = useState("");
  const [tipLoading, setTipLoading] = useState(false);
  const [tipError, setTipError] = useState<string | null>(null);
  const [tipResult, setTipResult] = useState<TipResult | null>(null);

  useEffect(() => {
    // Carrega os pedidos salvos no navegador após a hidratação (evita divergência SSR/cliente).
    const timer = window.setTimeout(() => {
      setTracked(loadTracked(musician.slug));
      setTrackedLoaded(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [musician.slug]);

  useEffect(() => {
    if (trackedLoaded) saveTracked(musician.slug, tracked);
  }, [tracked, trackedLoaded, musician.slug]);

  const trackedIds = tracked.map((item) => item.id).join(",");
  useEffect(() => {
    if (!trackedIds) return;
    let cancelled = false;

    async function refreshStatuses() {
      const result = await apiRequest<{
        requests: { id: string; status: RequestStatus }[];
      }>(
        `/api/shows/${musician.slug}/requests?ids=${encodeURIComponent(trackedIds)}`,
      );
      if (cancelled || !result.ok) return;

      setTracked((current) => {
        let changed = false;
        const next = current.map((item) => {
          const updated = result.data.requests.find(
            (request) => request.id === item.id,
          );
          if (updated && updated.status !== item.status) {
            changed = true;
            return { ...item, status: updated.status };
          }
          return item;
        });
        return changed ? next : current;
      });
    }

    void refreshStatuses();
    const interval = window.setInterval(() => {
      void refreshStatuses();
    }, STATUS_POLL_MS);

    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, [musician.slug, trackedIds]);

  useEffect(() => {
    return () => window.clearTimeout(noticeTimer.current);
  }, []);

  // Fila pública do palco (tocando agora + próximas), atualizada sozinha.
  useEffect(() => {
    let cancelled = false;

    async function refreshStage() {
      const result = await apiRequest<StageQueue>(
        `/api/shows/${musician.slug}/queue`,
      );
      if (cancelled || !result.ok) return;
      setStage(result.data);
    }

    void refreshStage();
    const interval = window.setInterval(() => {
      void refreshStage();
    }, STAGE_POLL_MS);

    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, [musician.slug]);

  const handleCloseTarget = useCallback(() => setTarget(null), []);

  const handleCreated = useCallback((created: TrackedRequest) => {
    setTracked((current) =>
      [created, ...current.filter((item) => item.id !== created.id)].slice(
        0,
        MAX_TRACKED,
      ),
    );
    setNotice(
      `Pedido enviado: “${created.songTitle}”. Acompanhe o status em “Seus pedidos”.`,
    );
    window.clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(() => setNotice(null), 6000);
    window.setTimeout(() => {
      document
        .getElementById("meus-pedidos")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 120);
  }, []);

  const categories = [
    "Todas",
    ...Array.from(new Set(songs.map((song) => song.category))).sort((a, b) =>
      a.localeCompare(b, "pt-BR"),
    ),
  ];

  const normalizedQuery = query.trim().toLowerCase();
  const filtered = songs.filter((song) => {
    if (category !== "Todas" && song.category !== category) return false;
    if (!normalizedQuery) return true;
    return (
      song.title.toLowerCase().includes(normalizedQuery) ||
      song.artist.toLowerCase().includes(normalizedQuery)
    );
  });

  const selectedAmount =
    amountPreset === "custom" ? parseAmountToCents(customAmount) : amountPreset;

  async function handleTipSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (tipLoading) return;

    setTipError(null);
    if (selectedAmount === null) {
      setTipError("Informe o valor da gorjeta (ex.: 15,00).");
      return;
    }
    if (selectedAmount < 100) {
      setTipError("A gorjeta mínima é de R$ 1,00.");
      return;
    }
    if (selectedAmount > 100000) {
      setTipError("A gorjeta máxima é de R$ 1.000,00.");
      return;
    }

    setTipLoading(true);
    const result = await apiRequest<{
      tip: { id: string; amountCents: number };
      pix: { copyPaste: string; qrDataUrl: string | null };
    }>(`/api/shows/${musician.slug}/tips`, {
      method: "POST",
      body: {
        amountCents: selectedAmount,
        guestName: tipName.trim(),
        message: tipMessage.trim(),
      },
    });
    setTipLoading(false);

    if (!result.ok) {
      setTipError(result.error);
      return;
    }

    setTipResult({
      amountCents: result.data.tip.amountCents,
      copyPaste: result.data.pix.copyPaste,
      qrDataUrl: result.data.pix.qrDataUrl,
    });
  }

  function resetTip() {
    setTipResult(null);
    setTipError(null);
  }

  return (
    <div className="min-h-dvh bg-stage-glow">
      <main className="mx-auto w-full max-w-2xl space-y-5 px-4 pt-6 pb-16 sm:px-6">
        <header className="card relative overflow-hidden p-6 sm:p-8">
          <div
            className="absolute -top-24 -right-16 h-56 w-56 rounded-full bg-brand-400/15 blur-3xl"
            aria-hidden="true"
          />
          <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center">
            <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-400 to-pulse-500 text-xl font-extrabold text-ink-950 shadow-lg shadow-pulse-500/20">
              {initials(musician.stageName)}
            </span>
            <div className="min-w-0">
              <p className="text-xs font-semibold tracking-wider text-brand-300 uppercase">
                Show ao vivo · repertório
              </p>
              <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                {musician.stageName}
              </h1>
              <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-400">
                {musician.city && (
                  <span className="inline-flex items-center gap-1">
                    <MapPinIcon className="h-3.5 w-3.5" />
                    {musician.city}
                  </span>
                )}
                <span>
                  {songs.length} música{songs.length === 1 ? "" : "s"} no
                  repertório
                </span>
              </div>
              {musician.bio && (
                <p className="mt-3 text-sm leading-relaxed whitespace-pre-wrap text-slate-300">
                  {musician.bio}
                </p>
              )}
            </div>
          </div>
        </header>

        {notice && (
          <p
            role="status"
            className="rounded-xl border border-mint-400/30 bg-mint-400/10 px-3.5 py-2.5 text-sm text-mint-400"
          >
            {notice}
          </p>
        )}

        {stage && (stage.playing || stage.queue.length > 0) && (
          <section
            aria-labelledby="palco-heading"
            aria-live="polite"
            className="card p-5 sm:p-6"
          >
            <h2
              id="palco-heading"
              className="flex items-center gap-2 text-base font-bold text-white"
            >
              <span className="live-dot" /> No palco
            </h2>

            {stage.playing && (
              <div className="mt-3 rounded-2xl border border-mint-400/25 bg-mint-400/[0.07] px-4 py-3">
                <p className="text-xs font-semibold tracking-wider text-mint-400 uppercase">
                  Tocando agora
                </p>
                <p className="mt-1 text-base font-bold break-words text-white">
                  {stage.playing.songTitle}
                </p>
                {stage.playing.songArtist && (
                  <p className="text-sm text-slate-400">
                    {stage.playing.songArtist}
                  </p>
                )}
              </div>
            )}

            {stage.queue.length > 0 && (
              <div className="mt-3">
                <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
                  Próximas da fila
                </p>
                <ol className="mt-2 space-y-2">
                  {stage.queue.map((item, index) => (
                    <li
                      key={`${index}-${item.songTitle}`}
                      className="flex items-center gap-3 rounded-xl border border-white/5 bg-white/[0.03] px-3.5 py-2.5"
                    >
                      <span className="text-xs font-bold text-brand-300">
                        {index + 1}
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-semibold text-white">
                          {item.songTitle}
                        </span>
                        {item.songArtist && (
                          <span className="block truncate text-xs text-slate-400">
                            {item.songArtist}
                          </span>
                        )}
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </section>
        )}

        {tracked.length > 0 && (
          <section
            id="meus-pedidos"
            aria-labelledby="meus-pedidos-heading"
            className="card scroll-mt-4 p-5 sm:p-6"
          >
            <div className="flex items-center justify-between gap-3">
              <h2
                id="meus-pedidos-heading"
                className="text-base font-bold text-white"
              >
                Seus pedidos neste show
              </h2>
              <button
                type="button"
                onClick={() => setTracked([])}
                className="text-xs font-medium text-slate-400 hover:text-white"
              >
                Limpar
              </button>
            </div>
            <ul className="mt-3 space-y-2">
              {tracked.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-white/5 bg-white/[0.03] px-3.5 py-2.5"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-white">
                      {item.songTitle}
                    </span>
                    {item.songArtist && (
                      <span className="block truncate text-xs text-slate-400">
                        {item.songArtist}
                      </span>
                    )}
                  </span>
                  <span className={`badge ${REQUEST_BADGE[item.status]}`}>
                    {REQUEST_STATUS_LABELS[item.status]}
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-2.5 text-xs text-slate-500">
              O status atualiza sozinho enquanto o músico responde.
            </p>
          </section>
        )}

        <section
          aria-labelledby="repertorio-heading"
          className="card p-5 sm:p-6"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2
                id="repertorio-heading"
                className="text-lg font-bold text-white"
              >
                Repertório
              </h2>
              <p className="mt-0.5 text-sm text-slate-400">
                Escolha uma música e envie seu pedido para o palco.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setTarget({ kind: "custom" })}
              className="btn btn-secondary btn-sm"
            >
              <SparklesIcon className="h-3.5 w-3.5" /> Sugerir outra música
            </button>
          </div>

          {songs.length === 0 ? (
            <p className="mt-5 rounded-2xl border border-dashed border-white/10 px-4 py-8 text-center text-sm text-slate-400">
              O repertório deste show ainda está sendo montado. Você pode
              sugerir uma música!
            </p>
          ) : (
            <>
              <div className="mt-4 space-y-3">
                <div className="relative">
                  <SearchIcon className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-500" />
                  <input
                    type="search"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Buscar música ou artista..."
                    aria-label="Buscar no repertório"
                    className="input pl-10"
                  />
                </div>
                {categories.length > 1 && (
                  <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
                    {categories.map((item) => (
                      <button
                        key={item}
                        type="button"
                        onClick={() => setCategory(item)}
                        aria-pressed={category === item}
                        className={`chip-button shrink-0 ${
                          category === item ? "chip-button-active" : ""
                        }`}
                      >
                        {item}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {filtered.length === 0 ? (
                <div className="mt-5 rounded-2xl border border-dashed border-white/10 px-4 py-8 text-center">
                  <p className="text-sm text-slate-300">
                    Nenhuma música encontrada
                    {normalizedQuery ? ` para “${query.trim()}”` : ""}.
                  </p>
                  <div className="mt-4 flex flex-wrap justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setQuery("");
                        setCategory("Todas");
                      }}
                      className="btn btn-secondary btn-sm"
                    >
                      Limpar busca
                    </button>
                    <button
                      type="button"
                      onClick={() => setTarget({ kind: "custom" })}
                      className="btn btn-primary btn-sm"
                    >
                      Sugerir essa música
                    </button>
                  </div>
                </div>
              ) : (
                <ul className="mt-4 space-y-2.5">
                  {filtered.map((song) => (
                    <li
                      key={song.id}
                      className="rounded-2xl border border-white/10 bg-white/[0.03] p-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <p className="text-base font-bold break-words text-white">
                            {song.title}
                          </p>
                          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-slate-400">
                            {song.artist && <span>{song.artist}</span>}
                            <span className="badge border border-white/10 bg-white/5 text-[11px] text-slate-300">
                              {song.category}
                            </span>
                          </div>
                        </div>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() =>
                            setTarget({ kind: "song", song })
                          }
                          aria-label={`Pedir ${song.title}`}
                        >
                          Pedir
                        </button>
                      </div>

                      {(song.notes || song.referenceUrl) && (
                        <div className="mt-2.5 space-y-2">
                          {song.notes && (
                            <details className="rounded-xl border border-white/5 bg-ink-900/50 px-3.5 py-2.5">
                              <summary className="cursor-pointer text-xs font-semibold text-slate-300">
                                Ver letra / cifra
                              </summary>
                              <p className="mt-2 text-sm leading-relaxed whitespace-pre-wrap text-slate-300">
                                {song.notes}
                              </p>
                            </details>
                          )}
                          {song.referenceUrl && (
                            <span className="flex flex-wrap items-center gap-2">
                              <a
                                href={song.referenceUrl}
                                target="_blank"
                                rel="noopener noreferrer nofollow"
                                className="inline-flex items-center gap-1.5 text-xs font-medium text-brand-300 hover:underline"
                              >
                                <ExternalLinkIcon className="h-3.5 w-3.5" /> Ouvir
                                referência
                              </a>
                              <CopyButton
                                text={song.referenceUrl}
                                label="Copiar"
                                ariaLabel="Copiar link de referência"
                                className="btn btn-ghost btn-sm"
                              />
                            </span>
                          )}
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </section>

        {musician.hasPixKey ? (
          <section
            aria-labelledby="gorjeta-heading"
            className="card p-5 sm:p-6"
          >
            <h2
              id="gorjeta-heading"
              className="flex items-center gap-2 text-lg font-bold text-white"
            >
              <HeartIcon className="h-5 w-5 text-pulse-400" /> Mandar gorjeta
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Gostou do show? Reconheça o músico com um Pix de qualquer valor.
              Vai direto para ele.
            </p>

            {tipResult ? (
              <div className="mt-5 space-y-4">
                <div className="rounded-2xl border border-mint-400/25 bg-mint-400/[0.06] px-4 py-3">
                  <p className="text-sm font-semibold text-mint-400">
                    Pix de {formatBRL(tipResult.amountCents)} gerado!
                  </p>
                  <p className="mt-0.5 text-xs text-slate-400">
                    Pague no app do seu banco para enviar a gorjeta a{" "}
                    {musician.stageName}.
                  </p>
                </div>

                <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
                  {tipResult.qrDataUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={tipResult.qrDataUrl}
                      alt={`QR Code Pix de ${formatBRL(tipResult.amountCents)} para ${musician.stageName}`}
                      width={208}
                      height={208}
                      className="h-52 w-52 shrink-0 rounded-2xl bg-white p-2.5"
                    />
                  )}
                  <div className="min-w-0 flex-1 space-y-3">
                    <ol className="list-decimal space-y-1.5 pl-5 text-sm text-slate-300">
                      <li>
                        Abra o app do seu banco e escolha{" "}
                        <strong className="text-white">Pagar com Pix</strong>.
                      </li>
                      <li>
                        Escaneie o QR Code ao lado ou use o Pix Copia e Cola.
                      </li>
                      <li>
                        Confira o valor de{" "}
                        <strong className="text-white">
                          {formatBRL(tipResult.amountCents)}
                        </strong>{" "}
                        para{" "}
                        <strong className="text-white">
                          {musician.stageName}
                        </strong>{" "}
                        e confirme.
                      </li>
                    </ol>
                    <div className="rounded-xl border border-white/10 bg-ink-900/70 p-3">
                      <p className="text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                        Pix Copia e Cola
                      </p>
                      <p className="mt-1 max-h-20 overflow-y-auto font-mono text-xs break-all text-slate-300">
                        {tipResult.copyPaste}
                      </p>
                      <CopyButton
                        text={tipResult.copyPaste}
                        label="Copiar código Pix"
                        ariaLabel="Copiar código Pix Copia e Cola"
                        className="btn btn-secondary btn-sm mt-2.5"
                      />
                    </div>
                  </div>
                </div>

                <p className="text-xs leading-relaxed text-slate-500">
                  O pagamento vai direto para a conta do músico. Depois de
                  pagar, ele confirma o recebimento no painel.
                </p>

                <button
                  type="button"
                  onClick={resetTip}
                  className="btn btn-secondary btn-sm"
                >
                  Enviar outra gorjeta
                </button>
              </div>
            ) : (
              <form onSubmit={handleTipSubmit} className="mt-5 space-y-5">
                <fieldset>
                  <legend className="label">Valor da gorjeta</legend>
                  <div className="flex flex-wrap gap-2">
                    {PRESETS.map((value) => (
                      <button
                        key={value}
                        type="button"
                        onClick={() => {
                          setAmountPreset(value);
                          setCustomAmount("");
                        }}
                        aria-pressed={amountPreset === value}
                        className={`chip-button ${
                          amountPreset === value ? "chip-button-active" : ""
                        }`}
                      >
                        {formatBRL(value)}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => setAmountPreset("custom")}
                      aria-pressed={amountPreset === "custom"}
                      className={`chip-button ${
                        amountPreset === "custom" ? "chip-button-active" : ""
                      }`}
                    >
                      Outro valor
                    </button>
                  </div>

                  {amountPreset === "custom" && (
                    <div className="mt-3 max-w-xs">
                      <label htmlFor="tip-custom-amount" className="label">
                        Valor em reais
                      </label>
                      <div className="flex items-center overflow-hidden rounded-xl border border-white/10 bg-ink-900/80 transition focus-within:border-brand-400/60 focus-within:ring-2 focus-within:ring-brand-400/20">
                        <span className="py-2.5 pr-1 pl-3.5 text-sm text-slate-500">
                          R$
                        </span>
                        <input
                          id="tip-custom-amount"
                          type="text"
                          inputMode="decimal"
                          placeholder="15,00"
                          value={customAmount}
                          onChange={(event) =>
                            setCustomAmount(event.target.value)
                          }
                          autoFocus
                          className="w-full bg-transparent py-2.5 pr-3.5 pl-0 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none"
                        />
                      </div>
                      <p className="mt-1.5 text-xs text-slate-500">
                        De R$ 1,00 a R$ 1.000,00.
                      </p>
                    </div>
                  )}
                </fieldset>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="tip-name" className="label">
                      Seu nome (opcional)
                    </label>
                    <input
                      id="tip-name"
                      type="text"
                      maxLength={40}
                      autoComplete="given-name"
                      placeholder="Ex.: Ana"
                      value={tipName}
                      onChange={(event) => setTipName(event.target.value)}
                      className="input"
                    />
                  </div>
                  <div>
                    <label htmlFor="tip-message" className="label">
                      Mensagem (opcional)
                    </label>
                    <input
                      id="tip-message"
                      type="text"
                      maxLength={140}
                      placeholder="Ex.: Show incrível!"
                      value={tipMessage}
                      onChange={(event) => setTipMessage(event.target.value)}
                      className="input"
                    />
                  </div>
                </div>

                {tipError && (
                  <p
                    role="alert"
                    className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-sm text-rose-200"
                  >
                    {tipError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={tipLoading}
                  className="btn btn-primary w-full py-3 sm:w-auto"
                >
                  <HeartIcon className="h-4 w-4" />
                  {tipLoading
                    ? "Gerando Pix..."
                    : selectedAmount
                      ? `Gerar Pix de ${formatBRL(selectedAmount)}`
                      : "Gerar Pix da gorjeta"}
                </button>
              </form>
            )}
          </section>
        ) : (
          <section className="card p-5 text-sm leading-relaxed text-slate-400 sm:p-6">
            Este artista ainda não ativou as gorjetas via Pix. Que tal retribuir
            com um aplauso? 👏
          </section>
        )}

        <footer className="pt-2 text-center text-xs text-slate-600">
          Feito com ♪ por{" "}
          <span className="font-semibold text-slate-500">NaruD Show</span> · o
          público escolhe, o músico toca e a música aproxima.
        </footer>
      </main>

      {target && (
        <RequestModal
          slug={musician.slug}
          target={target}
          onClose={handleCloseTarget}
          onCreated={handleCreated}
        />
      )}
    </div>
  );
}

function RequestModal({
  slug,
  target,
  onClose,
  onCreated,
}: {
  slug: string;
  target: RequestTarget;
  onClose: () => void;
  onCreated: (created: TrackedRequest) => void;
}) {
  const [songTitle, setSongTitle] = useState("");
  const [guestName, setGuestName] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;

    const title = target.kind === "custom" ? songTitle.trim() : target.song.title;
    if (target.kind === "custom" && title.length < 2) {
      setError("Informe o nome da música que você quer ouvir.");
      return;
    }

    setSending(true);
    setError(null);

    const body =
      target.kind === "song"
        ? {
            songId: target.song.id,
            guestName: guestName.trim(),
            message: message.trim(),
          }
        : {
            songTitle: title,
            guestName: guestName.trim(),
            message: message.trim(),
          };

    const result = await apiRequest<{ request: TrackedRequest }>(
      `/api/shows/${slug}/requests`,
      { method: "POST", body },
    );

    if (!result.ok) {
      setError(result.error);
      setSending(false);
      return;
    }

    onCreated(result.data.request);
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-sm sm:items-center sm:p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="request-modal-title"
        className="max-h-[90dvh] w-full overflow-y-auto rounded-t-3xl border border-white/10 bg-ink-800 p-5 shadow-2xl shadow-black/60 sm:max-w-md sm:rounded-3xl sm:p-6"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2
              id="request-modal-title"
              className="text-lg font-bold text-white"
            >
              {target.kind === "song" ? "Pedir música" : "Sugerir uma música"}
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              {target.kind === "song"
                ? "Seu pedido vai direto para o músico."
                : "Não achou no repertório? Manda a sugestão."}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn btn-ghost btn-sm"
            aria-label="Fechar"
          >
            <XIcon className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {target.kind === "song" ? (
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
              <p className="text-base font-bold text-white">
                {target.song.title}
              </p>
              <p className="mt-0.5 text-sm text-slate-400">
                {target.song.artist ? `${target.song.artist} · ` : ""}
                {target.song.category}
              </p>
            </div>
          ) : (
            <div>
              <label htmlFor="request-song-title" className="label">
                Música e artista *
              </label>
              <input
                id="request-song-title"
                type="text"
                required
                minLength={2}
                maxLength={100}
                autoFocus
                placeholder="Ex.: Evidências — Chitãozinho & Xororó"
                value={songTitle}
                onChange={(event) => setSongTitle(event.target.value)}
                className="input"
              />
            </div>
          )}

          <div>
            <label htmlFor="request-guest-name" className="label">
              Seu nome (opcional)
            </label>
            <input
              id="request-guest-name"
              type="text"
              maxLength={40}
              autoComplete="given-name"
              placeholder="Para o músico saber quem pediu"
              value={guestName}
              onChange={(event) => setGuestName(event.target.value)}
              className="input"
            />
          </div>

          <div>
            <label htmlFor="request-message" className="label">
              Mensagem (opcional)
            </label>
            <textarea
              id="request-message"
              rows={2}
              maxLength={140}
              placeholder="Ex.: Em homenagem à minha esposa ❤️"
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              className="input resize-y"
            />
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-sm text-rose-200"
            >
              {error}
            </p>
          )}

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              className="btn btn-ghost"
              disabled={sending}
            >
              Cancelar
            </button>
            <button type="submit" className="btn btn-primary" disabled={sending}>
              {sending ? "Enviando..." : "Enviar pedido"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
