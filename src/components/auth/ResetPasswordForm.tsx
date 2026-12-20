"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Logo } from "@/components/Logo";
import { apiRequest } from "@/lib/api-client";

export function ResetPasswordForm({ token }: { token: string }) {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;

    setError(null);
    if (password !== confirm) {
      setError("As senhas não conferem.");
      return;
    }

    setLoading(true);
    const response = await apiRequest<{ ok: true }>("/api/auth/reset-password", {
      method: "POST",
      body: { token, password },
    });
    setLoading(false);

    if (!response.ok) {
      setError(response.error);
      return;
    }
    setDone(true);
  }

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-stage-glow px-5 py-10">
      <div className="w-full max-w-md">
        <div className="mb-8 flex justify-center">
          <Logo />
        </div>

        <div className="card p-6 sm:p-8">
          {!token ? (
            <>
              <h1 className="text-2xl font-extrabold tracking-tight text-white">
                Link inválido
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-slate-400">
                O link de redefinição está incompleto ou expirou. Solicite um
                novo.
              </p>
              <Link
                href="/recuperar-senha"
                className="btn btn-primary mt-6 w-full py-3"
              >
                Pedir novo link
              </Link>
            </>
          ) : done ? (
            <>
              <h1 className="text-2xl font-extrabold tracking-tight text-white">
                Senha redefinida!
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-slate-400">
                Use a nova senha para entrar. Todas as sessões antigas foram
                encerradas por segurança.
              </p>
              <Link href="/entrar" className="btn btn-primary mt-6 w-full py-3">
                Entrar no painel
              </Link>
            </>
          ) : (
            <>
              <h1 className="text-2xl font-extrabold tracking-tight text-white">
                Criar nova senha
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-slate-400">
                Escolha uma senha nova com pelo menos 8 caracteres.
              </p>

              <form onSubmit={handleSubmit} className="mt-7 space-y-5">
                <div>
                  <label htmlFor="reset-password" className="label">
                    Nova senha
                  </label>
                  <input
                    id="reset-password"
                    type="password"
                    required
                    minLength={8}
                    maxLength={100}
                    autoComplete="new-password"
                    placeholder="Mínimo de 8 caracteres"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    className="input"
                  />
                </div>

                <div>
                  <label htmlFor="reset-confirm" className="label">
                    Confirme a nova senha
                  </label>
                  <input
                    id="reset-confirm"
                    type="password"
                    required
                    minLength={8}
                    maxLength={100}
                    autoComplete="new-password"
                    placeholder="Repita a senha"
                    value={confirm}
                    onChange={(event) => setConfirm(event.target.value)}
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
                  {loading ? "Salvando..." : "Salvar nova senha"}
                </button>
              </form>
            </>
          )}

          <p className="mt-6 text-center text-sm text-slate-400">
            <Link
              href="/entrar"
              className="font-semibold text-brand-300 hover:underline"
            >
              Voltar para o login
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}
