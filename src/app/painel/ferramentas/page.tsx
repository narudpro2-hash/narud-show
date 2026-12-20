import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { StageTools } from "@/components/panel/StageTools";
import { getDb } from "@/lib/db";
import { listSongsByUser } from "@/lib/repositories/songs";
import { getCurrentUser } from "@/lib/session";

export const metadata: Metadata = {
  title: "Ferramentas de palco",
};

export const dynamic = "force-dynamic";

type PageProps = {
  searchParams: Promise<{
    musica?: string | string[];
    ferramenta?: string | string[];
  }>;
};

export default async function FerramentasPage({ searchParams }: PageProps) {
  const user = await getCurrentUser();
  if (!user) redirect("/entrar");

  const params = await searchParams;
  const initialSongId =
    typeof params.musica === "string" ? params.musica : undefined;
  const initialTool =
    params.ferramenta === "afinador" ? "tuner" : "teleprompter";

  const songs = listSongsByUser(getDb(), user.id).map((song) => ({
    id: song.id,
    title: song.title,
    artist: song.artist,
    notes: song.notes,
  }));

  return (
    <StageTools
      songs={songs}
      initialSongId={initialSongId}
      initialTool={initialTool}
    />
  );
}
