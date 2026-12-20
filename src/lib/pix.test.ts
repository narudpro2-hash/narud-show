import { describe, expect, it } from "vitest";
import { buildPixPayload, crc16ccitt, formatPixAmount } from "./pix";

function parseTlv(payload: string): Map<string, string> {
  const result = new Map<string, string>();
  let index = 0;
  while (index < payload.length) {
    const id = payload.slice(index, index + 2);
    const length = Number(payload.slice(index + 2, index + 4));
    const value = payload.slice(index + 4, index + 4 + length);
    result.set(id, value);
    index += 4 + length;
  }
  return result;
}

const baseInput = {
  key: "pix@exemplo.com",
  merchantName: "Banda Ação",
  merchantCity: "São Paulo",
  amountCents: 1250,
  description: "Gorjeta",
  txid: "abc-123",
};

describe("crc16ccitt", () => {
  it("confere com o vetor padrão CRC-16/CCITT-FALSE", () => {
    expect(crc16ccitt("123456789")).toBe("29B1");
  });

  it("confere com o exemplo oficial de BR Code estático", () => {
    const payload =
      "00020126580014br.gov.bcb.pix0136123e4567-e12b-12d1-a456-4266554400005204000053039865802BR5913Fulano de Tal6008BRASILIA62070503***6304";
    expect(crc16ccitt(payload)).toBe("1D3D");
  });
});

describe("buildPixPayload", () => {
  it("monta um BR Code dinâmico válido com valor, descrição e txid", () => {
    const payload = buildPixPayload(baseInput);
    const fields = parseTlv(payload);

    expect(fields.get("00")).toBe("01");
    expect(fields.get("01")).toBe("12"); // uso único (tem valor)
    expect(fields.get("53")).toBe("986");
    expect(fields.get("54")).toBe("12.50");
    expect(fields.get("58")).toBe("BR");
    expect(fields.get("59")).toBe("BANDA ACAO");
    expect(fields.get("60")).toBe("SAO PAULO");

    const account = parseTlv(fields.get("26") ?? "");
    expect(account.get("00")).toBe("br.gov.bcb.pix");
    expect(account.get("01")).toBe("pix@exemplo.com");
    expect(account.get("02")).toBe("GORJETA");

    const additional = parseTlv(fields.get("62") ?? "");
    expect(additional.get("05")).toBe("abc123");

    // CRC no final confere com o restante do payload
    expect(payload.slice(-8, -4)).toBe("6304");
    expect(payload.slice(-4)).toBe(crc16ccitt(payload.slice(0, -4)));
  });

  it("gera um Pix reutilizável (sem valor) quando amountCents não é informado", () => {
    const payload = buildPixPayload({
      key: "11999998888",
      merchantName: "NaruD",
      merchantCity: "Rio de Janeiro",
    });
    const fields = parseTlv(payload);

    expect(fields.get("01")).toBe("11");
    expect(fields.has("54")).toBe(false);
    expect(fields.get("59")).toBe("NARUD");
    expect(fields.get("60")).toBe("RIO DE JANEIRO");
    expect(parseTlv(fields.get("62") ?? "").get("05")).toBe("***");
    expect(payload.slice(-4)).toBe(crc16ccitt(payload.slice(0, -4)));
  });

  it("normaliza nome/cidade longos e sem acento para ASCII", () => {
    const payload = buildPixPayload({
      key: "chave-aleatoria-uuid",
      merchantName: "Orquestra Sinfônica Municipal de São Paulo",
      merchantCity: "São José dos Campos",
    });
    const fields = parseTlv(payload);

    expect(fields.get("59")?.length).toBeLessThanOrEqual(25);
    expect(fields.get("60")?.length).toBeLessThanOrEqual(15);
    expect(fields.get("59")).toMatch(/^[A-Z0-9 ]+$/);
    expect(fields.get("60")).toMatch(/^[A-Z0-9 ]+$/);
  });

  it("mantém a chave Pix original (sem alterar maiúsculas/minúsculas)", () => {
    const payload = buildPixPayload({
      key: "Minha.Chave-Pix@Exemplo.com",
      merchantName: "Artista",
      merchantCity: "Curitiba",
    });
    const fields = parseTlv(payload);
    expect(parseTlv(fields.get("26") ?? "").get("01")).toBe(
      "Minha.Chave-Pix@Exemplo.com",
    );
  });

  it("recusa chave vazia ou muito longa", () => {
    expect(() =>
      buildPixPayload({ key: "   ", merchantName: "A", merchantCity: "B" }),
    ).toThrow();
    expect(() =>
      buildPixPayload({
        key: "x".repeat(78),
        merchantName: "A",
        merchantCity: "B",
      }),
    ).toThrow();
  });
});

describe("formatPixAmount", () => {
  it("formata centavos com duas casas decimais", () => {
    expect(formatPixAmount(500)).toBe("5.00");
    expect(formatPixAmount(123456)).toBe("1234.56");
    expect(formatPixAmount(undefined)).toBeUndefined();
  });

  it("recusa valores inválidos", () => {
    expect(() => formatPixAmount(0)).toThrow();
    expect(() => formatPixAmount(-10)).toThrow();
    expect(() => formatPixAmount(10.5)).toThrow();
  });
});
