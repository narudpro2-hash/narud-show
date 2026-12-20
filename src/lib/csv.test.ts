import { describe, expect, it } from "vitest";
import {
  centsToCsvAmount,
  escapeCsvField,
  toCsv,
  withUtf8Bom,
} from "./csv";

describe("escapeCsvField", () => {
  it("mantém campos simples intactos", () => {
    expect(escapeCsvField("Evidências")).toBe("Evidências");
    expect(escapeCsvField("")).toBe("");
  });

  it("aspas campos com separador, aspas ou quebra de linha", () => {
    expect(escapeCsvField("Ana;Maria")).toBe('"Ana;Maria"');
    expect(escapeCsvField('Ele disse "oi"')).toBe('"Ele disse ""oi"""');
    expect(escapeCsvField("linha 1\nlinha 2")).toBe('"linha 1\nlinha 2"');
    expect(escapeCsvField("a\r\nb")).toBe('"a\r\nb"');
  });

  it("respeita outro separador", () => {
    expect(escapeCsvField("Ana,Maria", ",")).toBe('"Ana,Maria"');
    expect(escapeCsvField("Ana;Maria", ",")).toBe("Ana;Maria");
  });
});

describe("toCsv", () => {
  it("monta linhas com CRLF e separador padrão", () => {
    expect(
      toCsv([
        ["nome", "mensagem"],
        ["Ana", "Show; incrível"],
        ["Bia", 'Disse "valeu"'],
      ]),
    ).toBe(
      'nome;mensagem\r\nAna;"Show; incrível"\r\nBia;"Disse ""valeu"""',
    );
  });
});

describe("centsToCsvAmount", () => {
  it("formata centavos com vírgula decimal", () => {
    expect(centsToCsvAmount(500)).toBe("5,00");
    expect(centsToCsvAmount(1234)).toBe("12,34");
    expect(centsToCsvAmount(100000)).toBe("1000,00");
    expect(centsToCsvAmount(1)).toBe("0,01");
  });
});

describe("withUtf8Bom", () => {
  it("adiciona o BOM apenas uma vez no início", () => {
    expect(withUtf8Bom("abc")).toBe("\uFEFFabc");
    expect(withUtf8Bom("abc").charCodeAt(0)).toBe(0xfeff);
  });
});
