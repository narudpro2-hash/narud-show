"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { Logo } from "@/components/Logo";
import { LogOutIcon } from "@/components/icons";
import { apiRequest } from "@/lib/api-client";

const links = [
  { href: "/painel", label: "Visão geral" },
  { href: "/painel/repertorio", label: "Repertório" },
  { href: "/painel/ao-vivo", label: "Ao vivo" },
  { href: "/painel/historico", label: "Histórico" },
  { href: "/painel/biblioteca", label: "Biblioteca" },
  { href: "/painel/ferramentas", label: "Ferramentas" },
  { href: "/painel/perfil", label: "Perfil" },
];

export function PanelNav({ artistName }: { artistName: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    if (loggingOut) return;
    setLoggingOut(true);
    await apiRequest("/api/auth/logout", { method: "POST" });
    router.replace("/");
    router.refresh();
  }

  function isActive(href: string) {
    if (href === "/painel") return pathname === "/painel";
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  return (
    <header className="sticky top-0 z-30 border-b border-white/5 bg-ink-950/80 backdrop-blur-xl">
      <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex min-w-0 items-center gap-2.5">
          <Logo href="/painel" compact />
          <span className="hidden truncate text-sm text-slate-400 sm:inline">
            · {artistName}
          </span>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          disabled={loggingOut}
          className="btn btn-ghost btn-sm"
          aria-label="Sair da conta"
        >
          <LogOutIcon className="h-4 w-4" />
          <span className="hidden sm:inline">{loggingOut ? "Saindo..." : "Sair"}</span>
        </button>
      </div>
      <nav
        aria-label="Navegação do painel"
        className="mx-auto w-full max-w-5xl px-4 pb-3 sm:px-6"
      >
        <ul className="no-scrollbar flex gap-1.5 overflow-x-auto">
          {links.map((link) => {
            const active = isActive(link.href);
            return (
              <li key={link.href}>
                <Link
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={`inline-flex whitespace-nowrap rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors ${
                    active
                      ? "bg-brand-400/15 text-brand-200"
                      : "text-slate-400 hover:bg-white/5 hover:text-white"
                  }`}
                >
                  {link.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </header>
  );
}
