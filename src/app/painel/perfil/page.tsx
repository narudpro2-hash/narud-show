import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ProfileForm } from "@/components/panel/ProfileForm";
import { getCurrentUser } from "@/lib/session";

export const metadata: Metadata = {
  title: "Perfil",
};

export const dynamic = "force-dynamic";

export default async function PerfilPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/entrar");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
          Perfil do show
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-slate-400">
          Essas informações aparecem para o público na página do show e no QR
          Code de gorjeta.
        </p>
      </div>
      <ProfileForm
        user={{
          email: user.email,
          stageName: user.stageName,
          slug: user.slug,
          bio: user.bio,
          city: user.city,
          pixKey: user.pixKey,
        }}
      />
    </div>
  );
}
