import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ShowClient } from "@/components/show/ShowClient";
import { getDb } from "@/lib/db";
import { listSongsByUser } from "@/lib/repositories/songs";
import { findUserBySlug } from "@/lib/repositories/users";

export const dynamic = "force-dynamic";

type PageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const musician = findUserBySlug(getDb(), slug);
  if (!musician) return { title: "Show não encontrado" };

  const title = `${musician.stageName} — repertório do show`;
  const description =
    musician.bio ||
    `Veja o repertório de ${musician.stageName}, peça uma música e mande uma gorjeta via Pix.`;

  return {
    title,
    description,
    openGraph: { title, description, type: "website" },
  };
}

export default async function ShowPage({ params }: PageProps) {
  const { slug } = await params;
  const db = getDb();
  const musician = findUserBySlug(db, slug);
  if (!musician) notFound();

  const songs = listSongsByUser(db, musician.id, { activeOnly: true }).map(
    (song) => ({
      id: song.id,
      title: song.title,
      artist: song.artist,
      category: song.category,
      notes: song.notes,
      referenceUrl: song.referenceUrl,
    }),
  );

  return (
    <ShowClient
      musician={{
        stageName: musician.stageName,
        slug: musician.slug,
        bio: musician.bio,
        city: musician.city,
        hasPixKey: musician.pixKey !== "",
      }}
      songs={songs}
    />
  );
}
