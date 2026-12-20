import type { RequestStatus, TipStatus } from "./domain";

export const REQUEST_BADGE: Record<RequestStatus, string> = {
  pendente: "border border-brand-400/30 bg-brand-400/10 text-brand-200",
  na_fila: "border border-sky-400/30 bg-sky-400/10 text-sky-200",
  tocando: "border border-mint-400/30 bg-mint-400/10 text-mint-400",
  concluido: "border border-white/10 bg-white/5 text-slate-400",
  recusado: "border border-rose-400/25 bg-rose-500/10 text-rose-300",
};

export const TIP_BADGE: Record<TipStatus, string> = {
  informada: "border border-amber-400/25 bg-amber-400/10 text-amber-200",
  recebida: "border border-mint-400/30 bg-mint-400/10 text-mint-400",
};
