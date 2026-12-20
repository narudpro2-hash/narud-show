"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  MinusIcon,
  MusicIcon,
  PauseIcon,
  PlayIcon,
  PlusIcon,
  RestartIcon,
  ScrollIcon,
} from "@/components/icons";

export type StageSong = {
  id: string;
  title: string;
  artist: string;
  notes: string;
};

const DEFAULT_FONT_SIZE = 44;
const MIN_FONT_SIZE = 24;
const MAX_FONT_SIZE = 80;
const DEFAULT_SPEED = 4;
const PIXELS_PER_SPEED = 18;

export function Teleprompter({
  songs,
  initialSongId,
}: {
  songs: StageSong[];
  initialSongId?: string;
}) {
  const initial =
    songs.find((song) => song.id === initialSongId) ??
    songs.find((song) => song.notes.trim().length > 0) ??
    songs[0];

  const [selectedId, setSelectedId] = useState(initial?.id ?? "");
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(DEFAULT_SPEED);
  const [fontSize, setFontSize] = useState(DEFAULT_FONT_SIZE);
  const scrollRef = useRef<HTMLDivElement>(null);

  const selected = songs.find((song) => song.id === selectedId) ?? null;
  const content = selected?.notes.trim() ?? "";
  const hasContent = content.length > 0;

  useEffect(() => {
    if (!playing) return;

    let rafId = 0;
    let last = performance.now();

    const step = (now: number) => {
      const element = scrollRef.current;
      if (!element) return;

      const deltaSeconds = Math.min(now - last, 100) / 1000;
      last = now;

      const maxScroll = element.scrollHeight - element.clientHeight;
      if (maxScroll <= 0 || element.scrollTop >= maxScroll - 0.5) {
        element.scrollTop = Math.max(0, maxScroll);
        setPlaying(false);
        return;
      }

      element.scrollTop = Math.min(
        element.scrollTop + speed * PIXELS_PER_SPEED * deltaSeconds,
        maxScroll,
      );
      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [playing, speed]);

  function handleSelect(songId: string) {
    setSelectedId(songId);
    setPlaying(false);
  }

  function handleRestart() {
    setPlaying(false);
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
  }

  function togglePlaying() {
    if (!hasContent) return;
    if (playing) {
      setPlaying(false);
      return;
    }

    const element = scrollRef.current;
    if (element) {
      const maxScroll = element.scrollHeight - element.clientHeight;
      if (maxScroll > 0 && element.scrollTop >= maxScroll - 1) {
        element.scrollTop = 0;
      }
    }
    setPlaying(true);
  }

  if (songs.length === 0) {
    return (
      <div className="card flex flex-col items-center px-6 py-14 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/10 bg-white/5 text-slate-300">
          <ScrollIcon className="h-7 w-7" />
        </span>
        <h2 className="mt-4 text-lg font-bold text-white">
          Nenhuma música para exibir
        </h2>
        <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-400">
          Cadastre suas músicas com letra, cifra ou observações no repertório
          para usar o teleprompter no palco.
        </p>
        <Link href="/painel/repertorio" className="btn btn-primary mt-6">
          <MusicIcon className="h-4 w-4" /> Ir para o repertório
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="card space-y-4 p-4 sm:p-5">
        <div className="grid gap-4 lg:grid-cols-[1fr_auto] lg:items-end">
          <div>
            <label htmlFor="prompter-song" className="label">
              Música
            </label>
            <select
              id="prompter-song"
              value={selectedId}
              onChange={(event) => handleSelect(event.target.value)}
              className="input"
            >
              {songs.map((song) => (
                <option key={song.id} value={song.id}>
                  {song.title}
                  {song.artist ? ` — ${song.artist}` : ""}
                  {song.notes.trim() ? "" : " (sem letra/cifra)"}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleRestart}
              className="btn btn-secondary"
              aria-label="Voltar ao início"
            >
              <RestartIcon className="h-4 w-4" /> Reiniciar
            </button>
            <button
              type="button"
              onClick={togglePlaying}
              disabled={!hasContent}
              className="btn btn-primary min-w-28"
            >
              {playing ? (
                <>
                  <PauseIcon className="h-4 w-4" /> Pausar
                </>
              ) : (
                <>
                  <PlayIcon className="h-4 w-4" /> Rolar
                </>
              )}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-white/5 pt-4">
          <div className="flex items-center gap-2">
            <span
              id="font-size-label"
              className="text-xs font-semibold tracking-wider text-slate-400 uppercase"
            >
              Texto
            </span>
            <div
              className="flex items-center gap-1"
              role="group"
              aria-labelledby="font-size-label"
            >
              <button
                type="button"
                onClick={() =>
                  setFontSize((size) => Math.max(MIN_FONT_SIZE, size - 4))
                }
                disabled={fontSize <= MIN_FONT_SIZE}
                className="btn btn-secondary h-8 w-8 p-0!"
                aria-label="Diminuir texto"
              >
                <MinusIcon className="h-4 w-4" />
              </button>
              <span className="w-12 text-center text-xs font-semibold text-slate-300">
                {fontSize}px
              </span>
              <button
                type="button"
                onClick={() =>
                  setFontSize((size) => Math.min(MAX_FONT_SIZE, size + 4))
                }
                disabled={fontSize >= MAX_FONT_SIZE}
                className="btn btn-secondary h-8 w-8 p-0!"
                aria-label="Aumentar texto"
              >
                <PlusIcon className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="flex min-w-52 flex-1 items-center gap-3">
            <label
              htmlFor="prompter-speed"
              className="shrink-0 text-xs font-semibold tracking-wider text-slate-400 uppercase"
            >
              Velocidade
            </label>
            <input
              id="prompter-speed"
              type="range"
              min={1}
              max={10}
              step={1}
              value={speed}
              onChange={(event) => setSpeed(Number(event.target.value))}
              className="w-full accent-brand-400"
            />
            <span className="w-10 text-right text-xs font-semibold text-slate-300">
              {speed}/10
            </span>
          </div>
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="flex items-center justify-between gap-3 border-b border-white/5 px-5 py-3 text-xs text-slate-400">
          <span className="min-w-0 truncate font-semibold text-slate-200">
            {selected?.title ?? "Selecione uma música"}
            {selected?.artist ? ` · ${selected.artist}` : ""}
          </span>
          <span className="shrink-0">
            {hasContent ? (playing ? "Rolando..." : "Pronto para rolar") : "Sem letra/cifra"}
          </span>
        </div>

        <div className="relative">
          <div
            ref={scrollRef}
            key={selectedId}
            className="h-[58dvh] min-h-[340px] overflow-y-auto bg-ink-950/80 px-5 py-24 sm:px-10"
          >
            {selected && hasContent ? (
              <p
                className="mx-auto max-w-2xl text-center leading-relaxed font-semibold whitespace-pre-wrap text-white"
                style={{ fontSize: `${fontSize}px`, lineHeight: 1.55 }}
              >
                {content}
              </p>
            ) : (
              <div className="flex h-full flex-col items-center justify-center text-center">
                <p className="text-sm text-slate-300">
                  {selected
                    ? "Essa música ainda não tem letra, cifra ou observações."
                    : "Selecione uma música acima."}
                </p>
                {selected && (
                  <Link
                    href="/painel/repertorio"
                    className="btn btn-secondary btn-sm mt-4"
                  >
                    Editar no repertório
                  </Link>
                )}
              </div>
            )}
          </div>
          <div
            className="pointer-events-none absolute inset-x-0 top-0 h-14 bg-gradient-to-b from-ink-900 to-transparent"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-ink-900 to-transparent"
            aria-hidden="true"
          />
        </div>
      </div>

      <p className="text-xs leading-relaxed text-slate-500">
        Dica: aumente o texto e use a rolagem automática durante o show. Você
        também pode rolar a tela manualmente a qualquer momento.
      </p>
    </div>
  );
}
