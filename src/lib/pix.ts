export type PixPayloadInput = {
  /** Chave Pix (aleatória, e-mail, telefone, CPF/CNPJ). */
  key: string;
  /** Nome do recebedor (será normalizado para ASCII maiúsculo, máx. 25). */
  merchantName: string;
  /** Cidade do recebedor (ASCII maiúsculo, máx. 15). */
  merchantCity: string;
  /** Valor em centavos. Sem valor = Pix reutilizável (sem valor definido). */
  amountCents?: number;
  description?: string;
  txid?: string;
};

function field(id: string, value: string): string {
  return `${id}${String(value.length).padStart(2, "0")}${value}`;
}

function toAscii(text: string, maxLength: number): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Za-z0-9 ]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toUpperCase()
    .slice(0, maxLength)
    .trim();
}

/** CRC16-CCITT (0xFFFF, polinômio 0x1021) usado no BR Code Pix. */
export function crc16ccitt(payload: string): string {
  let crc = 0xffff;
  for (const byte of Buffer.from(payload, "utf8")) {
    crc ^= byte << 8;
    for (let i = 0; i < 8; i++) {
      crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

export function formatPixAmount(cents?: number): string | undefined {
  if (cents === undefined) return undefined;
  if (!Number.isInteger(cents) || cents <= 0 || cents > 9999999999) {
    throw new Error("Valor inválido para Pix");
  }
  return (cents / 100).toFixed(2);
}

/**
 * Monta o payload "Pix Copia e Cola" (BR Code, padrão EMV/BCB).
 * Pode ser testado em qualquer app bancário.
 */
export function buildPixPayload(input: PixPayloadInput): string {
  const key = input.key.trim();
  if (!key) throw new Error("Chave Pix é obrigatória");
  if (key.length > 77) throw new Error("Chave Pix muito longa");

  const name = toAscii(input.merchantName, 25) || "NARUD SHOW";
  const city = toAscii(input.merchantCity, 15) || "SAO PAULO";
  const amount = formatPixAmount(input.amountCents);
  const description = input.description ? toAscii(input.description, 25) : "";

  const merchantAccount =
    field("00", "br.gov.bcb.pix") +
    field("01", key) +
    (description ? field("02", description) : "");

  const cleanTxid = (input.txid ?? "").replace(/[^A-Za-z0-9]/g, "").slice(0, 25);
  const txid = cleanTxid || "***";

  const payload =
    field("00", "01") +
    field("01", amount ? "12" : "11") +
    field("26", merchantAccount) +
    field("52", "0000") +
    field("53", "986") +
    (amount ? field("54", amount) : "") +
    field("58", "BR") +
    field("59", name) +
    field("60", city) +
    field("62", field("05", txid)) +
    "6304";

  return payload + crc16ccitt(payload);
}
