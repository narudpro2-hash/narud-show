import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import QRCode from "qrcode";
import { CopyButton } from "@/components/CopyButton";
import {
  ArrowRightIcon,
  DownloadIcon,
  ExternalLinkIcon,
  ListIcon,
  QrIcon,
  RadioIcon,
  WalletIcon,
} from "@/components/icons";
import { getDb } from "@/lib/db";
import { formatBRL } from "@/lib/format";
import {
  countPendingRequests,
  listRequestsByUser,
} from "@/lib/repositories/requests";
import { countSongs } from "@/lib/repositories/songs";
import { tipsSummary } from "@/lib/repositories/tips";
import { getBaseUrl, getCurrentUser } from "@/lib/session";

export const metadata: Metadata = {
  title: "Painel",
};

export const dynamic = "force-dynamic";

export default async function PainelPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/entrar");

  const db = getDb();
  const songs = countSongs(db, user.id);
  const pending = countPendingRequests(db, user.id);
  const tips = tipsSummary(db, user.id);
  const pendingRequests = listRequestsByUser(db, user.id, 100)
    .filter((request) => request.status === "pendente")
    .slice(0, 3);

  const baseUrl = await getBaseUrl();
  const showUrl = `${baseUrl}/show/${user.slug}`;
  const qrDataUrl = await QRCode.toDataURL(showUrl, {
    errorCorrectionLevel: "M",
    margin: 1,
    width: 400,
    color: { dark: "#0c0c16", light: "#ffffff" },
  });

  const firstName = user.stageName.trim().split(/\s+/)[0] ?? user.stageName;

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm text-slate-400">Olá, {firstName} 👋</p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
          Seu show, pronto para a plateia
        </h1>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Link
          href="/painel/repertorio"
          className="card p-5 transition-colors hover:border-white/20"
        >
          <span className="flex items-center gap-2 text-xs font-semibold tracking-wider text-slate-400 uppercase">
            <ListIcon className="h-4 w-4" /> Repertório
          </span>
          <p className="mt-3 text-3xl font-extrabold text-white">{songs.active}</p>
          <p className="mt-1 text-xs text-slate-400">
            {songs.total === 0
              ? "Nenhuma música cadastrada"
              : `ativa${songs.active === 1 ? "" : "s"} no show${
                  songs.total > songs.active
                    ? ` · ${songs.total - songs.active} oculta${songs.total - songs.active === 1 ? "" : "s"}`
                    : ""
                }`}
          </p>
        </Link>

        <Link
          href="/painel/ao-vivo"
          className="card p-5 transition-colors hover:border-white/20"
        >
          <span className="flex items-center gap-2 text-xs font-semibold tracking-wider text-slate-400 uppercase">
            <RadioIcon className="h-4 w-4" /> Pedidos
          </span>
          <p className="mt-3 text-3xl font-extrabold text-white">{pending}</p>
          <p className="mt-1 text-xs text-slate-400">
            {pending === 1 ? "pedido aguardando" : "pedidos aguardando"} resposta
          </p>
        </Link>

        <Link
          href="/painel/ao-vivo"
          className="card p-5 transition-colors hover:border-white/20"
        >
          <span className="flex items-center gap-2 text-xs font-semibold tracking-wider text-slate-400 uppercase">
            <WalletIcon className="h-4 w-4" /> Gorjetas
          </span>
          <p className="mt-3 text-3xl font-extrabold text-white">
            {formatBRL(tips.receivedCents)}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            recebidas · {formatBRL(tips.totalCents)} informadas ({tips.count})
          </p>
        </Link>
      </div>

      {songs.total === 0 && (
        <div className="card border-brand-400/20 bg-brand-400/[0.06] p-6">
          <h2 className="text-lg font-bold text-white">Comece em 3 passos</h2>
          <ol className="mt-4 space-y-2.5 text-sm text-slate-300">
            <li>
              <span className="font-bold text-brand-300">1.</span>{" "}
              <Link
                href="/painel/repertorio"
                className="font-semibold text-white underline decoration-white/30 underline-offset-4 hover:decoration-white"
              >
                Adicione músicas ao repertório
              </Link>{" "}
              — é o que a plateia vai ver.
            </li>
            <li>
              <span className="font-bold text-brand-300">2.</span>{" "}
              <Link
                href="/painel/perfil"
                className="font-semibold text-white underline decoration-white/30 underline-offset-4 hover:decoration-white"
              >
                Cadastre sua chave Pix no perfil
              </Link>{" "}
              para receber gorjetas.
            </li>
            <li>
              <span className="font-bold text-brand-300">3.</span> Compartilhe o
              QR Code abaixo no palco para o público acessar.
            </li>
          </ol>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
        <section className="card p-6">
          <h2 className="flex items-center gap-2 text-lg font-bold text-white">
            <QrIcon className="h-5 w-5 text-brand-300" /> Link e QR Code do show
          </h2>
          <p className="mt-1.5 text-sm text-slate-400">
            O público escaneia e cai direto no seu repertório.
          </p>

          <div className="mt-5 rounded-2xl border border-white/10 bg-ink-900/70 p-4">
            <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
              Endereço do show
            </p>
            <p className="mt-1.5 text-sm font-medium break-all text-slate-200">
              {showUrl}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <CopyButton text={showUrl} label="Copiar link" ariaLabel="Copiar link do show" />
              <a
                href={`/show/${user.slug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-secondary btn-sm"
              >
                Abrir show <ExternalLinkIcon className="h-3.5 w-3.5" />
              </a>
              {!user.pixKey && (
                <Link href="/painel/perfil" className="btn btn-ghost btn-sm text-brand-200">
                  Cadastrar Pix para gorjetas
                </Link>
              )}
            </div>
          </div>

          {user.pixKey === "" && (
            <p className="mt-3 text-xs text-slate-500">
              Dica: sem chave Pix, a página do show não exibe o botão de gorjeta.
            </p>
          )}

          {pendingRequests.length > 0 && (
            <div className="mt-6">
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-sm font-semibold text-white">
                  Pedidos aguardando
                </h3>
                <Link
                  href="/painel/ao-vivo"
                  className="text-xs font-semibold text-brand-300 hover:underline"
                >
                  Ver todos <ArrowRightIcon className="inline h-3 w-3" />
                </Link>
              </div>
              <ul className="mt-3 space-y-2">
                {pendingRequests.map((request) => (
                  <li
                    key={request.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-white/5 bg-white/[0.03] px-3.5 py-2.5"
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold text-white">
                        {request.songTitle}
                      </span>
                      <span className="block truncate text-xs text-slate-400">
                        {request.guestName
                          ? `Pedido de ${request.guestName}`
                          : "Pedido da plateia"}
                        {request.message ? ` · “${request.message}”` : ""}
                      </span>
                    </span>
                    <RadioIcon className="h-4 w-4 shrink-0 text-mint-400" />
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        <section className="card flex flex-col items-center p-6 text-center">
          <h2 className="text-lg font-bold text-white">QR Code do show</h2>
          <p className="mt-1 text-sm text-slate-400">
            Imprima ou mostre na tela do palco.
          </p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={qrDataUrl}
            alt={`QR Code para acessar o show de ${user.stageName}`}
            width={220}
            height={220}
            className="mt-5 h-[220px] w-[220px] rounded-2xl bg-white p-2.5"
          />
          <a
            href={qrDataUrl}
            download={`qr-code-${user.slug}.png`}
            className="btn btn-secondary btn-sm mt-5"
          >
            <DownloadIcon className="h-4 w-4" /> Baixar QR Code
          </a>
        </section>
      </div>
    </div>
  );
}
