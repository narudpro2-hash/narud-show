"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Logo } from "@/components/Logo";
import { CopyButton } from "@/components/CopyButton";
import { apiRequest } from "@/lib/api-client";

type ForgotResult = {
  ok: true;
  message: string;
  devResetUrl?: string;
};

export function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ForgotResult | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;

    setError(null);
    setLoading(true);

    const response = await apiRequest<ForgotResult>(
      "/api/auth/forgot-password",
      { method: "POST", body: { email } },
    );

    setLoading(false);
    if (!response.ok) {
      setError(response.error);
      return;
    }
    setResult(response.data);
  }

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-stage-glow px-5 py-10">
      <div className="w-full max-w-md">
        <div className="mb-8 flex justify-center">
          <Logo />
        </div>

        <div className="card p-6 sm:p-8">
          <h1 className="text-2xl font-extrabold tracking-tight text-white">
            Esqueceu a senha?
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-400">
            Informe o e-mail da sua conta e enviamos um link para você criar uma
            nova senha. O link vale por 1 hora.
          </p>

          {result ? (
            <div className="mt-6 space-y-4">
              <p
                role="status"
                className="rounded-xl border border-mint-400/30 bg-mint-400/10 px-3.5 py-2.5 text-sm text-mint-400"
              >
                {result.message}
              </p>

              {result.devResetUrl && (
                <div className="rounded-xl border border-brand-400/25 bg-brand-400/[0.08] p-3.5">
                  <p className="text-xs font-semibold tracking-wider text-brand-200 uppercase">
                    Modo desenvolvimento
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-400">
                    Nenhum provedor de e-mail configurado. Use o link abaixo:
                  </p>
                  <p className="mt-2 text-xs break-all text-slate-300">
                    {result.devResetUrl}
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    <CopyButton
                      text={result.devResetUrl}
                      label="Copiar link"
                      ariaLabel="Copiar link de redefinição"
                    />
                    <Link
                      href={result.devResetUrl}
                      className="btn btn-primary btn-sm"
                    >
                      Abrir link
                    </Link>
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={() => setResult(null)}
                className="btn btn-ghost btn-sm"
              >
                Usar outro e-mail
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-7 space-y-5">
              <div>
                <label htmlFor="forgot-email" className="label">
                  E-mail
                </label>
                <input
                  id="forgot-email"
                  type="email"
                  required
                  maxLength={120}
                  autoComplete="email"
                  placeholder="voce@email.com"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className="input"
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

              <button
                type="submit"
                disabled={loading}
                className="btn btn-primary w-full py-3 text-base"
              >
                {loading ? "Enviando..." : "Enviar link de redefinição"}
              </button>
            </form>
          )}

          <p className="mt-6 text-center text-sm text-slate-400">
            Lembrou a senha?{" "}
            <Link
              href="/entrar"
              className="font-semibold text-brand-300 hover:underline"
            >
              Entrar
            </Link>
          </p>
        </div>

        <p className="mt-6 text-center text-xs text-slate-500">
          <Link href="/" className="hover:text-slate-300">
            ← Voltar para o início
          </Link>
        </p>
      </div>
    </main>
  );
}
