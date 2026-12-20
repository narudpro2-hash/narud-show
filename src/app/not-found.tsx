import Link from "next/link";
import { Logo } from "@/components/Logo";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-stage-glow px-5 py-16 text-center">
      <Logo />
      <p className="mt-10 text-6xl font-extrabold tracking-tight text-brand-400">
        404
      </p>
      <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-white">
        Show não encontrado
      </h1>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-400">
        O link pode estar errado ou o show ainda não foi criado. Confira o QR
        Code com o músico ou volte para o início.
      </p>
      <Link href="/" className="btn btn-primary mt-7">
        Voltar para o início
      </Link>
    </main>
  );
}
