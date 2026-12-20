import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CopyButton } from "@/components/CopyButton";
import { ExternalLinkIcon, MapPinIcon, MusicIcon } from "@/components/icons";
import { getDb } from "@/lib/db";
import { initials } from "@/lib/format";
import { findSharedSongByToken } from "@/lib/repositories/songs";
import { isValidShareToken } from "@/lib/share";

export const dynamic = "force-dynamic";

type PageProps = { params: Promise<{ token: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { token } = await params;
  if (!isValidShareToken(token)) return { title: "Música não encontrada" };

  const shared = findSharedSongByToken(getDb(), token);
  if (!shared) return { title: "Música não encontrada" };

  const title = `${shared.song.title}${shared.song.artist ? ` — ${shared.song.artist}` : ""}`;
  const description = `Letra, cifra e referências de “${shared.song.title}” compartilhadas por ${shared.owner.stageName}.`;

  return { title, description, openGraph: { title, description, type: "article" } };
}

export default async function SharedSongPage({ params }: PageProps) {
  const { token } = await params;
  if (!isValidShareToken(token)) notFound();

  const shared = findSharedSongByToken(getDb(), token);
  if (!shared) notFound();

  const { song, owner } = shared;

  return (
    <main className="mx-auto min-h-dvh w-full max-w-2xl bg-stage-glow px-4 py-8 sm:px-6 sm:py-12">
      <article className="card overflow-hidden">
        <header className="border-b border-white/5 px-5 py-5 sm:px-7">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-400 to-pulse-500 text-sm font-extrabold text-ink-950">
              {initials(owner.stageName)}
            </span>
            <div className="min-w-0">
              <p className="text-xs font-semibold tracking-wider text-brand-300 uppercase">
                Biblioteca de {owner.stageName}
              </p>
              {owner.city && (
                <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-slate-400">
                  <MapPinIcon className="h-3 w-3" /> {owner.city}
                </p>
              )}
            </div>
          </div>

          <h1 className="mt-5 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
            {song.title}
          </h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-slate-400">
            {song.artist && <span>{song.artist}</span>}
            <span className="badge border border-white/10 bg-white/5 text-slate-300">
              {song.category}
            </span>
          </div>
        </header>

        <div className="px-5 py-6 sm:px-7">
          {song.notes ? (
            <p className="text-sm leading-relaxed whitespace-pre-wrap text-slate-200">
              {song.notes}
            </p>
          ) : (
            <p className="text-sm text-slate-400">
              Esta música ainda não tem letra ou cifra cadastrada.
            </p>
          )}

          {song.referenceUrl && (
            <div className="mt-6 flex flex-wrap items-center gap-2">
              <a
                href={song.referenceUrl}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="btn btn-secondary btn-sm"
              >
                <ExternalLinkIcon className="h-4 w-4" /> Ouvir referência
              </a>
              <CopyButton
                text={song.referenceUrl}
                label="Copiar link"
                ariaLabel="Copiar link de referência"
              />
            </div>
          )}
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-white/5 px-5 py-4 text-xs text-slate-500 sm:px-7">
          <span className="inline-flex items-center gap-1.5">
            <MusicIcon className="h-3.5 w-3.5" /> Compartilhado via{" "}
            <span className="font-semibold text-slate-400">NaruD Show</span>
          </span>
          <Link
            href={`/show/${owner.slug}`}
            className="font-semibold text-brand-300 hover:underline"
          >
            Ver o show de {owner.stageName} →
          </Link>
        </footer>
      </article>

      <p className="mt-6 text-center text-xs leading-relaxed text-slate-600">
        Este é um link somente leitura. Para pedir músicas ou mandar gorjeta,
        acesse a página do show.
      </p>
    </main>
  );
}
