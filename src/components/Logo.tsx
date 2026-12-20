import Link from "next/link";

export function Logo({
  href = "/",
  compact = false,
}: {
  href?: string;
  compact?: boolean;
}) {
  return (
    <Link
      href={href}
      className="group inline-flex items-center gap-2.5"
      aria-label="NaruD Show — início"
    >
      <span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-gradient-to-br from-brand-300 via-brand-400 to-pulse-500 shadow-lg shadow-pulse-500/20 transition-transform group-hover:scale-105">
        <svg viewBox="0 0 24 24" className="h-5 w-5 text-ink-950" fill="currentColor" aria-hidden="true">
          <rect x="3.5" y="11" width="3" height="8.5" rx="1.5" />
          <rect x="8.2" y="7" width="3" height="12.5" rx="1.5" />
          <rect x="12.9" y="4" width="3" height="15.5" rx="1.5" />
          <rect x="17.6" y="9" width="3" height="10.5" rx="1.5" />
        </svg>
      </span>
      <span className="text-lg leading-none font-extrabold tracking-tight text-white">
        Naru<span className="text-brand-400">D</span>
        {!compact && <span className="ml-1 font-semibold text-slate-300">Show</span>}
      </span>
    </Link>
  );
}
