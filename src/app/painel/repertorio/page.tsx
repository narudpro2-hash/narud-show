import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { RepertoireManager } from "@/components/panel/RepertoireManager";
import { getDb } from "@/lib/db";
import { listSongsByUser } from "@/lib/repositories/songs";
import { getCurrentUser } from "@/lib/session";

export const metadata: Metadata = {
  title: "Repertório",
};

export const dynamic = "force-dynamic";

export default async function RepertorioPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/entrar");

  const songs = listSongsByUser(getDb(), user.id);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
          Repertório
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-slate-400">
          Organize as músicas que o público pode ver e pedir no show. As músicas
          ocultas ficam disponíveis apenas para você.
        </p>
      </div>
      <RepertoireManager initialSongs={songs} />
    </div>
  );
}
