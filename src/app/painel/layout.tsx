import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { PanelNav } from "@/components/panel/PanelNav";
import { getCurrentUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function PanelLayout({ children }: { children: ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/entrar");

  return (
    <div className="min-h-dvh bg-stage-glow">
      <PanelNav artistName={user.stageName} />
      <main className="mx-auto w-full max-w-5xl px-4 pt-6 pb-20 sm:px-6">
        {children}
      </main>
    </div>
  );
}
