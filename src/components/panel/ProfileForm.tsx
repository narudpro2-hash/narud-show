"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { apiRequest } from "@/lib/api-client";
import { slugify } from "@/lib/slug";

type ProfileValues = {
  email: string;
  stageName: string;
  slug: string;
  bio: string;
  city: string;
  pixKey: string;
};

export function ProfileForm({ user }: { user: ProfileValues }) {
  const router = useRouter();

  const [stageName, setStageName] = useState(user.stageName);
  const [slug, setSlug] = useState(user.slug);
  const [bio, setBio] = useState(user.bio);
  const [city, setCity] = useState(user.city);
  const [pixKey, setPixKey] = useState(user.pixKey);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;

    setSaving(true);
    setError(null);
    setSuccess(null);

    const result = await apiRequest<{
      user: { stageName: string; slug: string; bio: string; city: string; hasPixKey: boolean };
    }>("/api/profile", {
      method: "PATCH",
      body: {
        stageName: stageName.trim(),
        slug: slug.trim().toLowerCase(),
        bio: bio.trim(),
        city: city.trim(),
        pixKey: pixKey.trim(),
      },
    });

    setSaving(false);

    if (!result.ok) {
      setError(result.error);
      return;
    }

    setStageName(result.data.user.stageName);
    setSlug(result.data.user.slug);
    setBio(result.data.user.bio);
    setCity(result.data.user.city);
    setSuccess("Perfil atualizado com sucesso!");
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="card space-y-6 p-6 sm:p-7" noValidate={false}>
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="profile-stage-name" className="label">
            Nome artístico *
          </label>
          <input
            id="profile-stage-name"
            type="text"
            required
            minLength={2}
            maxLength={60}
            value={stageName}
            onChange={(event) => setStageName(event.target.value)}
            className="input"
          />
        </div>

        <div>
          <label htmlFor="profile-slug" className="label">
            Endereço do show *
          </label>
          <div className="flex items-center overflow-hidden rounded-xl border border-white/10 bg-ink-900/80 transition focus-within:border-brand-400/60 focus-within:ring-2 focus-within:ring-brand-400/20">
            <span className="shrink-0 py-2.5 pr-1 pl-3.5 text-sm text-slate-500">
              /show/
            </span>
            <input
              id="profile-slug"
              type="text"
              required
              minLength={3}
              maxLength={30}
              pattern="[a-z0-9][a-z0-9\-]{1,28}[a-z0-9]"
              title="Use de 3 a 30 letras minúsculas, números e hífens, sem hífens seguidos."
              value={slug}
              onChange={(event) =>
                setSlug(event.target.value.toLowerCase().replace(/\s+/g, "-"))
              }
              className="w-full bg-transparent py-2.5 pr-3.5 pl-0 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none"
            />
          </div>
          <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-slate-500">
              Letras minúsculas, números e hífens (3 a 30).
            </p>
            <button
              type="button"
              onClick={() => setSlug(slugify(stageName || "meu-show"))}
              className="text-xs font-semibold text-brand-300 hover:underline"
            >
              Gerar a partir do nome
            </button>
          </div>
        </div>

        <div>
          <label htmlFor="profile-city" className="label">
            Cidade
          </label>
          <input
            id="profile-city"
            type="text"
            maxLength={60}
            placeholder="Ex.: São Paulo"
            value={city}
            onChange={(event) => setCity(event.target.value)}
            className="input"
          />
          <p className="mt-1.5 text-xs text-slate-500">
            Aparece no seu show e no QR Code de gorjeta.
          </p>
        </div>

        <div>
          <label htmlFor="profile-email" className="label">
            E-mail de acesso
          </label>
          <input
            id="profile-email"
            type="email"
            value={user.email}
            readOnly
            className="input cursor-not-allowed opacity-60"
          />
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="profile-bio" className="label">
            Bio do show
          </label>
          <textarea
            id="profile-bio"
            rows={3}
            maxLength={280}
            placeholder="Conte em poucas linhas quem você é e que estilo toca."
            value={bio}
            onChange={(event) => setBio(event.target.value)}
            className="input resize-y"
          />
          <p className="mt-1.5 text-right text-xs text-slate-500">
            {bio.length}/280
          </p>
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="profile-pix" className="label">
            Chave Pix (para gorjetas)
          </label>
          <input
            id="profile-pix"
            type="text"
            maxLength={77}
            placeholder="Ex.: voce@email.com, telefone ou chave aleatória"
            value={pixKey}
            onChange={(event) => setPixKey(event.target.value)}
            className="input"
          />
          <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
            Usada para gerar o QR Code e o Pix Copia e Cola das gorjetas. O
            dinheiro vai direto para a sua conta — o NaruD Show não retém o
            valor. Sem chave Pix, o botão de gorjeta não aparece no show.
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

      {success && (
        <p
          role="status"
          className="rounded-xl border border-mint-400/30 bg-mint-400/10 px-3.5 py-2.5 text-sm text-mint-400"
        >
          {success}
        </p>
      )}

      <div className="flex justify-end">
        <button type="submit" disabled={saving} className="btn btn-primary">
          {saving ? "Salvando..." : "Salvar perfil"}
        </button>
      </div>
    </form>
  );
}
