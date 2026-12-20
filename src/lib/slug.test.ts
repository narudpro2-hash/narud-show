import { describe, expect, it } from "vitest";
import { isValidSlug, slugify, uniqueSlug } from "./slug";

describe("slugify", () => {
  it("remove acentos e normaliza espaços e símbolos", () => {
    expect(slugify("Banda Horizonte")).toBe("banda-horizonte");
    expect(slugify("João & Maria!!!")).toBe("joao-maria");
    expect(slugify("  Trio   Coração  ")).toBe("trio-coracao");
    expect(slugify("Ação—É")).toBe("acao-e");
  });

  it("garante tamanho mínimo de 3 caracteres", () => {
    expect(slugify("Zé")).toBe("ze-show");
    expect(slugify("A")).toBe("a-show");
    expect(slugify("")).toBe("show");
    expect(slugify("!!!")).toBe("show");
  });

  it("limita o tamanho máximo a 30 caracteres", () => {
    const slug = slugify("Um nome artístico absurdamente longo para caber no slug");
    expect(slug.length).toBeLessThanOrEqual(30);
    expect(slug.endsWith("-")).toBe(false);
    expect(isValidSlug(slug)).toBe(true);
  });
});

describe("isValidSlug", () => {
  it("aceita slugs válidos", () => {
    expect(isValidSlug("banda-horizonte")).toBe(true);
    expect(isValidSlug("show")).toBe(true);
    expect(isValidSlug("a1b2c3")).toBe(true);
  });

  it("recusa slugs inválidos", () => {
    expect(isValidSlug("ab")).toBe(false);
    expect(isValidSlug("Banda")).toBe(false);
    expect(isValidSlug("-banda")).toBe(false);
    expect(isValidSlug("banda-")).toBe(false);
    expect(isValidSlug("banda--show")).toBe(false);
    expect(isValidSlug("banda show")).toBe(false);
    expect(isValidSlug("a".repeat(31))).toBe(false);
  });
});

describe("uniqueSlug", () => {
  it("retorna o slug base quando está livre", () => {
    expect(uniqueSlug("Banda Horizonte", () => false)).toBe("banda-horizonte");
  });

  it("adiciona sufixo numérico quando o slug já existe", () => {
    const taken = new Set(["banda-horizonte", "banda-horizonte-2"]);
    expect(uniqueSlug("Banda Horizonte", (slug) => taken.has(slug))).toBe(
      "banda-horizonte-3",
    );
  });

  it("mantém o limite de 30 caracteres ao adicionar sufixo", () => {
    const base = "a".repeat(30);
    const taken = new Set([base]);
    const candidate = uniqueSlug(base, (slug) => taken.has(slug));
    expect(candidate).toBe(`${"a".repeat(28)}-2`);
    expect(candidate.length).toBeLessThanOrEqual(30);
    expect(isValidSlug(candidate)).toBe(true);
  });

  it("gera slug válido mesmo para nome curto já ocupado", () => {
    const taken = new Set(["ze-show"]);
    const candidate = uniqueSlug("Zé", (slug) => taken.has(slug));
    expect(candidate).toBe("ze-show-2");
    expect(isValidSlug(candidate)).toBe(true);
  });
});
