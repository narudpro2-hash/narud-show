"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { CopyButton } from "@/components/CopyButton";
import {
  ExternalLinkIcon,
  PencilIcon,
  PlusIcon,
  SearchIcon,
  ScrollIcon,
  TrashIcon,
  XIcon,
} from "@/components/icons";
import { apiRequest } from "@/lib/api-client";
import { SONG_CATEGORIES } from "@/lib/domain";
import type { Song } from "@/lib/repositories/songs";

type FormState = {
  title: string;
  artist: string;
  category: string;
  notes: string;
  referenceUrl: string;
  active: boolean;
};

const EMPTY_FORM: FormState = {
  title: "",
  artist: "",
  category: "Outras",
  notes: "",
  referenceUrl: "",
  active: true,
};

export function RepertoireManager({ initialSongs }: { initialSongs: Song[] }) {
  const router = useRouter();

  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("Todas");

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Song | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const activeCount = initialSongs.filter((song) => song.active).length;

  const categories = [
    "Todas",
    ...Array.from(new Set(initialSongs.map((song) => song.category))).sort(
      (a, b) => a.localeCompare(b, "pt-BR"),
    ),
  ];

  const normalizedQuery = query.trim().toLowerCase();
  const filtered = initialSongs.filter((song) => {
    const matchesCategory =
      categoryFilter === "Todas" || song.category === categoryFilter;
    if (!matchesCategory) return false;
    if (!normalizedQuery) return true;
    return (
      song.title.toLowerCase().includes(normalizedQuery) ||
      song.artist.toLowerCase().includes(normalizedQuery)
    );
  });

  const categoryOptions = Array.from(
    new Set([...SONG_CATEGORIES, form.category].filter(Boolean)),
  );

  function openCreate() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormError(null);
    setFormOpen(true);
  }

  function openEdit(song: Song) {
    setEditing(song);
    setForm({
      title: song.title,
      artist: song.artist,
      category: song.category,
      notes: song.notes,
      referenceUrl: song.referenceUrl,
      active: song.active,
    });
    setFormError(null);
    setFormOpen(true);
  }

  function closeForm() {
    setFormOpen(false);
    setEditing(null);
    setFormError(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;

    setSaving(true);
    setFormError(null);

    const payload: FormState = {
      title: form.title.trim(),
      artist: form.artist.trim(),
      category: form.category.trim() || "Outras",
      notes: form.notes.trim(),
      referenceUrl: form.referenceUrl.trim(),
      active: form.active,
    };

    const result = await apiRequest<{ song: Song }>(
      editing ? `/api/songs/${editing.id}` : "/api/songs",
      { method: editing ? "PATCH" : "POST", body: payload },
    );

    setSaving(false);
    if (!result.ok) {
      setFormError(result.error);
      return;
    }

    closeForm();
    router.refresh();
  }

  async function handleDelete(songId: string) {
    if (busyId) return;
    setBusyId(songId);
    setActionError(null);

    const result = await apiRequest<{ ok: true }>(`/api/songs/${songId}`, {
      method: "DELETE",
    });

    setBusyId(null);
    if (!result.ok) {
      setActionError(result.error);
      return;
    }

    setConfirmDeleteId(null);
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm text-slate-400">
            {initialSongs.length === 0
              ? "Nenhuma música cadastrada"
              : `${activeCount} ativa${activeCount === 1 ? "" : "s"} de ${initialSongs.length} música${initialSongs.length === 1 ? "" : "s"}`}
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={formOpen && !editing ? closeForm : openCreate}
          aria-expanded={formOpen && !editing}
        >
          {formOpen && !editing ? (
            <>
              <XIcon className="h-4 w-4" /> Fechar formulário
            </>
          ) : (
            <>
              <PlusIcon className="h-4 w-4" /> Nova música
            </>
          )}
        </button>
      </div>

      {formOpen && (
        <form onSubmit={handleSubmit} className="card space-y-5 p-6" noValidate={false}>
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-white">
              {editing ? "Editar música" : "Nova música"}
            </h2>
            <button
              type="button"
              onClick={closeForm}
              className="btn btn-ghost btn-sm"
              aria-label="Fechar formulário"
            >
              <XIcon className="h-4 w-4" />
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="song-title" className="label">
                Título *
              </label>
              <input
                id="song-title"
                type="text"
                required
                maxLength={100}
                placeholder="Ex.: Evidências"
                value={form.title}
                onChange={(event) =>
                  setForm((current) => ({ ...current, title: event.target.value }))
                }
                className="input"
              />
            </div>

            <div>
              <label htmlFor="song-artist" className="label">
                Artista / intérprete
              </label>
              <input
                id="song-artist"
                type="text"
                maxLength={80}
                placeholder="Ex.: Chitãozinho & Xororó"
                value={form.artist}
                onChange={(event) =>
                  setForm((current) => ({ ...current, artist: event.target.value }))
                }
                className="input"
              />
            </div>

            <div>
              <label htmlFor="song-category" className="label">
                Categoria
              </label>
              <select
                id="song-category"
                value={form.category}
                onChange={(event) =>
                  setForm((current) => ({ ...current, category: event.target.value }))
                }
                className="input"
              >
                {categoryOptions.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="song-reference" className="label">
                Link de referência
              </label>
              <input
                id="song-reference"
                type="url"
                maxLength={300}
                placeholder="https://..."
                value={form.referenceUrl}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    referenceUrl: event.target.value,
                  }))
                }
                className="input"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="song-notes" className="label">
                Letra, cifra ou observações
              </label>
              <textarea
                id="song-notes"
                rows={4}
                maxLength={2000}
                placeholder="Opcional. Tom da música, trecho da letra, cifra, combinados com a banda..."
                value={form.notes}
                onChange={(event) =>
                  setForm((current) => ({ ...current, notes: event.target.value }))
                }
                className="input resize-y"
              />
            </div>

            <label className="flex items-center gap-2.5 text-sm text-slate-300 sm:col-span-2">
              <input
                type="checkbox"
                checked={form.active}
                onChange={(event) =>
                  setForm((current) => ({ ...current, active: event.target.checked }))
                }
                className="h-4 w-4 accent-brand-400"
              />
              Ativa no show (aparece para o público pedir)
            </label>
          </div>

          {formError && (
            <p
              role="alert"
              className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-sm text-rose-200"
            >
              {formError}
            </p>
          )}

          <div className="flex flex-wrap justify-end gap-2">
            <button type="button" onClick={closeForm} className="btn btn-ghost">
              Cancelar
            </button>
            <button type="submit" disabled={saving} className="btn btn-primary">
              {saving ? "Salvando..." : editing ? "Salvar alterações" : "Adicionar música"}
            </button>
          </div>
        </form>
      )}

      {initialSongs.length > 0 && (
        <div className="space-y-3">
          <div className="relative">
            <SearchIcon
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-500"
            />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Buscar por título ou artista..."
              aria-label="Buscar no repertório"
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
      )}

      {actionError && (
        <p
          role="alert"
          className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-sm text-rose-200"
        >
          {actionError}
        </p>
      )}

      {initialSongs.length === 0 ? (
        <div className="card flex flex-col items-center px-6 py-14 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/10 bg-white/5 text-3xl">
            🎵
          </span>
          <h2 className="mt-4 text-lg font-bold text-white">
            Seu repertório está vazio
          </h2>
          <p className="mt-2 max-w-sm text-sm leading-relaxed text-slate-400">
            Adicione as músicas que você costuma tocar. Elas aparecem na página
            do show para a plateia pedir.
          </p>
          <button type="button" onClick={openCreate} className="btn btn-primary mt-6">
            <PlusIcon className="h-4 w-4" /> Adicionar primeira música
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="card px-6 py-10 text-center">
          <p className="text-sm text-slate-300">Nenhuma música encontrada.</p>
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
          {filtered.map((song) => (
            <li
              key={song.id}
              className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:p-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-bold text-white">{song.title}</h3>
                    <span className="badge border border-white/10 bg-white/5 text-slate-300">
                      {song.category}
                    </span>
                    {!song.active && (
                      <span className="badge border border-amber-400/20 bg-amber-400/10 text-amber-200">
                        Oculta no show
                      </span>
                    )}
                  </div>
                  {song.artist && (
                    <p className="mt-1 text-sm text-slate-400">{song.artist}</p>
                  )}
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                  <Link
                    href={`/painel/ferramentas?musica=${encodeURIComponent(song.id)}`}
                    className="btn btn-ghost btn-sm"
                    aria-label={`Abrir ${song.title} no teleprompter`}
                  >
                    <ScrollIcon className="h-4 w-4" />
                    <span className="hidden sm:inline">Teleprompter</span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => openEdit(song)}
                    className="btn btn-ghost btn-sm"
                    aria-label={`Editar ${song.title}`}
                  >
                    <PencilIcon className="h-4 w-4" /> Editar
                  </button>
                  {confirmDeleteId === song.id ? (
                    <>
                      <button
                        type="button"
                        onClick={() => handleDelete(song.id)}
                        disabled={busyId === song.id}
                        className="btn btn-danger btn-sm"
                      >
                        {busyId === song.id ? "Excluindo..." : "Confirmar exclusão"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="btn btn-ghost btn-sm"
                        disabled={busyId === song.id}
                      >
                        Cancelar
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(song.id)}
                      className="btn btn-ghost btn-sm text-rose-300 hover:bg-rose-500/10 hover:text-rose-200"
                      aria-label={`Excluir ${song.title}`}
                    >
                      <TrashIcon className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>

              {(song.notes || song.referenceUrl) && (
                <div className="mt-3 space-y-2">
                  {song.notes && (
                    <details className="rounded-xl border border-white/5 bg-ink-900/50 px-3.5 py-2.5">
                      <summary className="cursor-pointer text-xs font-semibold text-slate-300">
                        Letra / cifra / observações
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
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
