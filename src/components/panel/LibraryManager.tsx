"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { CopyButton } from "@/components/CopyButton";
import {
  ExternalLinkIcon,
  LinkIcon,
  ScrollIcon,
  SearchIcon,
  TrashIcon,
} from "@/components/icons";
import { apiRequest } from "@/lib/api-client";
import type { Song } from "@/lib/repositories/songs";

export function LibraryManager({
  songs,
  baseUrl,
}: {
  songs: Song[];
  baseUrl: string;
}) {
  const router = useRouter();

  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("Todas");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmRevokeId, setConfirmRevokeId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const sharedCount = songs.filter((song) => song.shareToken).length;
  const withNotesCount = songs.filter((song) => song.notes.trim()).length;

  const categories = [
    "Todas",
    ...Array.from(new Set(songs.map((song) => song.category))).sort((a, b) =>
      a.localeCompare(b, "pt-BR"),
    ),
  ];

  const normalizedQuery = query.trim().toLowerCase();
  const filtered = songs.filter((song) => {
    if (categoryFilter !== "Todas" && song.category !== categoryFilter) {
      return false;
    }
    if (!normalizedQuery) return true;
    return (
      song.title.toLowerCase().includes(normalizedQuery) ||
      song.artist.toLowerCase().includes(normalizedQuery) ||
      song.notes.toLowerCase().includes(normalizedQuery)
    );
  });

  function shareUrl(token: string) {
    return `${baseUrl}/b/${token}`;
  }

  async function createLink(song: Song) {
    if (busyId) return;
    setBusyId(song.id);
    setError(null);

    const result = await apiRequest<{ shareToken: string; path: string }>(
      `/api/songs/${song.id}/share`,
      { method: "POST" },
    );

    setBusyId(null);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    router.refresh();
  }

  async function revokeLink(song: Song) {
    if (busyId) return;
    setBusyId(song.id);
    setError(null);

    const result = await apiRequest<{ ok: true }>(
      `/api/songs/${song.id}/share`,
      { method: "DELETE" },
    );

    setBusyId(null);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setConfirmRevokeId(null);
    router.refresh();
  }

  if (songs.length === 0) {
    return (
      <div className="card flex flex-col items-center px-6 py-14 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/10 bg-white/5 text-slate-300">
          <ScrollIcon className="h-7 w-7" />
        </span>
        <h2 className="mt-4 text-lg font-bold text-white">
          Sua biblioteca está vazia
        </h2>
        <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-400">
          A biblioteca reúne as letras, cifras e referências das músicas do seu
          repertório. Cadastre músicas para consultar e compartilhar no palco.
        </p>
        <Link href="/painel/repertorio" className="btn btn-primary mt-6">
          Ir para o repertório
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-slate-400">
        <span>
          <strong className="text-white">{withNotesCount}</strong> com letra/cifra
        </span>
        <span>
          <strong className="text-white">{sharedCount}</strong> link
          {sharedCount === 1 ? "" : "s"} compartilhado{sharedCount === 1 ? "" : "s"}
        </span>
      </div>

      <div className="space-y-3">
        <div className="relative">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Buscar por música, artista ou trecho da letra..."
            aria-label="Buscar na biblioteca"
            className="input pl-10"
          />
        </div>
        <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
          {categories.map((category) => (
            <button
              key={category}
              type="button"
              onClick={() => setCategoryFilter(category)}
              aria-pressed={categoryFilter === category}
              className={`chip-button shrink-0 ${
                categoryFilter === category ? "chip-button-active" : ""
              }`}
            >
              {category}
            </button>
          ))}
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

      {filtered.length === 0 ? (
        <div className="card px-6 py-10 text-center">
          <p className="text-sm text-slate-300">
            Nenhuma música encontrada na biblioteca.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setCategoryFilter("Todas");
            }}
            className="btn btn-secondary btn-sm mt-4"
          >
            Limpar filtros
          </button>
        </div>
      ) : (
        <ul className="space-y-3">
          {filtered.map((song) => {
            const busy = busyId === song.id;
            return (
              <li
                key={song.id}
                className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-bold text-white">
                        {song.title}
                      </h3>
                      <span className="badge border border-white/10 bg-white/5 text-slate-300">
                        {song.category}
                      </span>
                      {song.shareToken && (
                        <span className="badge border border-mint-400/30 bg-mint-400/10 text-mint-400">
                          Link ativo
                        </span>
                      )}
                    </div>
                    {song.artist && (
                      <p className="mt-1 text-sm text-slate-400">{song.artist}</p>
                    )}
                  </div>

                  <Link
                    href={`/painel/ferramentas?musica=${encodeURIComponent(song.id)}`}
                    className="btn btn-ghost btn-sm shrink-0"
                  >
                    <ScrollIcon className="h-4 w-4" />
                    <span className="hidden sm:inline">Teleprompter</span>
                  </Link>
                </div>

                {song.notes ? (
                  <details className="mt-3 rounded-xl border border-white/5 bg-ink-900/50 px-3.5 py-2.5">
                    <summary className="cursor-pointer text-xs font-semibold text-slate-300">
                      Ver letra / cifra
                    </summary>
                    <p className="mt-2 max-h-64 overflow-y-auto text-sm leading-relaxed whitespace-pre-wrap text-slate-300">
                      {song.notes}
                    </p>
                  </details>
                ) : (
                  <p className="mt-3 text-xs text-slate-500">
                    Sem letra/cifra cadastrada.
                  </p>
                )}

                {song.referenceUrl && (
                  <span className="mt-2.5 flex flex-wrap items-center gap-2">
                    <a
                      href={song.referenceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-brand-300 hover:underline"
                    >
                      <ExternalLinkIcon className="h-3.5 w-3.5" /> Link de referência
                    </a>
                    <CopyButton
                      text={song.referenceUrl}
                      label="Copiar"
                      ariaLabel={`Copiar link de referência de ${song.title}`}
                      className="btn btn-ghost btn-sm"
                    />
                  </span>
                )}

                <div className="mt-3 border-t border-white/5 pt-3">
                  {song.shareToken ? (
                    <div className="space-y-2.5">
                      <p className="font-mono text-xs break-all text-slate-400">
                        {shareUrl(song.shareToken)}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <CopyButton
                          text={shareUrl(song.shareToken)}
                          label="Copiar link"
                          ariaLabel={`Copiar link público de ${song.title}`}
                        />
                        <a
                          href={`/b/${song.shareToken}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn btn-secondary btn-sm"
                        >
                          <ExternalLinkIcon className="h-4 w-4" /> Abrir
                        </a>
                        {confirmRevokeId === song.id ? (
                          <>
                            <button
                              type="button"
                              onClick={() => void revokeLink(song)}
                              disabled={busy}
                              className="btn btn-danger btn-sm"
                            >
                              {busy ? "Revogando..." : "Confirmar revogação"}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmRevokeId(null)}
                              disabled={busy}
                              className="btn btn-ghost btn-sm"
                            >
                              Cancelar
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmRevokeId(song.id)}
                            className="btn btn-ghost btn-sm text-rose-300 hover:bg-rose-500/10 hover:text-rose-200"
                          >
                            <TrashIcon className="h-4 w-4" /> Revogar
                          </button>
                        )}
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void createLink(song)}
                      disabled={busy}
                      className="btn btn-secondary btn-sm"
                    >
                      <LinkIcon className="h-4 w-4" />
                      {busy ? "Gerando..." : "Criar link compartilhado"}
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
