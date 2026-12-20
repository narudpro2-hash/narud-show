import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LibraryManager } from "@/components/panel/LibraryManager";
import { getDb } from "@/lib/db";
import { listSongsByUser } from "@/lib/repositories/songs";
import { getBaseUrl, getCurrentUser } from "@/lib/session";

export const metadata: Metadata = {
  title: "Biblioteca",
};

export const dynamic = "force-dynamic";

export default async function BibliotecaPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/entrar");

  const songs = listSongsByUser(getDb(), user.id);
  const baseUrl = await getBaseUrl();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
          Biblioteca musical
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-slate-400">
          Consulte letras, cifras e referências do seu repertório e compartilhe
          cada música com a banda por um link público somente leitura.
        </p>
      </div>
      <LibraryManager songs={songs} baseUrl={baseUrl} />
    </div>
  );
}
