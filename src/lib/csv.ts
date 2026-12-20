// Geração de CSV compatível com Excel pt-BR: separador ";" e decimal com vírgula.

/** Escapa um campo CSV (aspas, separador e quebras de linha). */
export function escapeCsvField(value: string, delimiter = ";"): string {
  const needsQuotes =
    value.includes(delimiter) ||
    value.includes('"') ||
    value.includes("\n") ||
    value.includes("\r");
  const escaped = value.replace(/"/g, '""');
  return needsQuotes ? `"${escaped}"` : escaped;
}

/** Monta o CSV (CRLF entre linhas, sem BOM). */
export function toCsv(rows: string[][], delimiter = ";"): string {
  return rows
    .map((row) => row.map((field) => escapeCsvField(field, delimiter)).join(delimiter))
    .join("\r\n");
}

/** Valor em centavos → string decimal pt-BR (ex.: 1234 → "12,34"). */
export function centsToCsvAmount(cents: number): string {
  return (cents / 100).toFixed(2).replace(".", ",");
}

/** Prefixa o BOM UTF-8 para o Excel reconhecer os acentos. */
export function withUtf8Bom(content: string): string {
  return `\uFEFF${content}`;
}
