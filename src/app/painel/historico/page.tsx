import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ShowHistory } from "@/components/panel/ShowHistory";
import { getDb } from "@/lib/db";
import { listShowSessionReports } from "@/lib/repositories/show-sessions";
import { getCurrentUser } from "@/lib/session";

export const metadata: Metadata = {
  title: "Histórico",
};

export const dynamic = "force-dynamic";

export default async function HistoricoPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/entrar");

  const reports = listShowSessionReports(getDb(), user.id);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
          Histórico de shows
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-slate-400">
          Cada show encerrado no painel ao vivo fica registrado aqui com
          pedidos, gorjetas e pendências de confirmação.
        </p>
      </div>
      <ShowHistory reports={reports} />
    </div>
  );
}
