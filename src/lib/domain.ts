export const REQUEST_STATUSES = [
  "pendente",
  "na_fila",
  "tocando",
  "concluido",
  "recusado",
] as const;

export type RequestStatus = (typeof REQUEST_STATUSES)[number];

export const TIP_STATUSES = ["informada", "recebida"] as const;

export type TipStatus = (typeof TIP_STATUSES)[number];

export const SONG_CATEGORIES = [
  "MPB",
  "Sertanejo",
  "Pagode",
  "Pop",
  "Rock",
  "Forró",
  "Gospel",
  "Internacional",
  "Outras",
] as const;

export const REQUEST_STATUS_LABELS: Record<RequestStatus, string> = {
  pendente: "Novo pedido",
  na_fila: "Na fila",
  tocando: "Tocando agora",
  concluido: "Já tocou",
  recusado: "Recusado",
};

export const TIP_STATUS_LABELS: Record<TipStatus, string> = {
  informada: "Aguardando confirmação",
  recebida: "Gorjeta recebida",
};
