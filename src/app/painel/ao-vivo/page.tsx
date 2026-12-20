import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LivePanel, type LiveSnapshot } from "@/components/panel/LivePanel";
import { getDb } from "@/lib/db";
import {
  countPendingRequests,
  listRequestsByUser,
} from "@/lib/repositories/requests";
import { listTipsByUser, tipsSummary } from "@/lib/repositories/tips";
import { getCurrentUser } from "@/lib/session";

export const metadata: Metadata = {
  title: "Ao vivo",
};

export const dynamic = "force-dynamic";

export default async function AoVivoPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/entrar");

  const db = getDb();
  const initial: LiveSnapshot = {
    requests: listRequestsByUser(db, user.id, 100),
    tips: listTipsByUser(db, user.id, 100),
    summary: {
      pendingRequests: countPendingRequests(db, user.id),
      ...tipsSummary(db, user.id),
    },
  };

  return <LivePanel initial={initial} />;
}
