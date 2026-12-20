"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Logo } from "@/components/Logo";
import { apiRequest } from "@/lib/api-client";

type Mode = "login" | "register";

export function AuthForm({ mode }: { mode: Mode }) {
  const isRegister = mode === "register";
  const router = useRouter();

  const [stageName, setStageName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;

    setError(null);
    setLoading(true);

    const result = await apiRequest<{ user: unknown }>(
      isRegister ? "/api/auth/register" : "/api/auth/login",
      {
        method: "POST",
        body: isRegister ? { stageName, email, password } : { email, password },
      },
    );

    if (!result.ok) {
      setError(result.error);
      setLoading(false);
      return;
    }

    router.replace("/painel");
    router.refresh();
  }

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-stage-glow px-5 py-10">
      <div className="w-full max-w-md">
        <div className="mb-8 flex justify-center">
          <Logo />
        </div>

        <div className="card p-6 sm:p-8">
          <h1 className="text-2xl font-extrabold tracking-tight text-white">
            {isRegister ? "Crie seu show em segundos" : "Bem-vindo de volta"}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-400">
            {isRegister
              ? "Monte seu repertório, receba pedidos da plateia e gorjetas via Pix."
              : "Entre para acompanhar seus pedidos, repertório e gorjetas."}
          </p>

          <form onSubmit={handleSubmit} className="mt-7 space-y-5" noValidate={false}>
            {isRegister && (
              <div>
                <label htmlFor="stageName" className="label">
                  Nome artístico
                </label>
                <input
                  id="stageName"
                  name="stageName"
                  type="text"
                  required
                  minLength={2}
                  maxLength={60}
                  autoComplete="nickname"
                  placeholder="Ex.: Banda Horizonte"
                  value={stageName}
                  onChange={(event) => setStageName(event.target.value)}
                  className="input"
                />
                <p className="mt-1.5 text-xs text-slate-500">
                  É o nome que o público vê no show. Você pode mudar depois.
                </p>
              </div>
            )}

            <div>
              <label htmlFor="email" className="label">
                E-mail
              </label>
              <input
                id="email"
                name="email"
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

            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <label
                  htmlFor="password"
                  className="text-xs font-semibold tracking-wider text-slate-400 uppercase"
                >
                  Senha
                </label>
                {!isRegister && (
                  <Link
                    href="/recuperar-senha"
                    className="text-xs font-semibold text-brand-300 hover:underline"
                  >
                    Esqueci minha senha
                  </Link>
                )}
              </div>
              <input
                id="password"
                name="password"
                type="password"
                required
                minLength={isRegister ? 8 : 1}
                maxLength={100}
                autoComplete={isRegister ? "new-password" : "current-password"}
                placeholder={isRegister ? "Mínimo de 8 caracteres" : "Sua senha"}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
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
              {loading
                ? "Aguarde..."
                : isRegister
                  ? "Criar meu show"
                  : "Entrar"}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-400">
            {isRegister ? (
              <>
                Já tem conta?{" "}
                <Link href="/entrar" className="font-semibold text-brand-300 hover:underline">
                  Entrar
                </Link>
              </>
            ) : (
              <>
                Ainda não tem conta?{" "}
                <Link href="/cadastrar" className="font-semibold text-brand-300 hover:underline">
                  Criar meu show grátis
                </Link>
              </>
            )}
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
