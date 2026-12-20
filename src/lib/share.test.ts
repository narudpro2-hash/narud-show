import { describe, expect, it } from "vitest";
import { createShareToken, isValidShareToken, sharePath } from "./share";

describe("createShareToken", () => {
  it("gera tokens base64url de 16 caracteres", () => {
    for (let i = 0; i < 50; i++) {
      const token = createShareToken();
      expect(token).toHaveLength(16);
      expect(token).toMatch(/^[A-Za-z0-9_-]+$/);
      expect(isValidShareToken(token)).toBe(true);
    }
  });

  it("não repete tokens", () => {
    const tokens = new Set(Array.from({ length: 200 }, () => createShareToken()));
    expect(tokens.size).toBe(200);
  });
});

describe("isValidShareToken", () => {
  it("aceita apenas o formato esperado", () => {
    expect(isValidShareToken("AbCdEfGh_-123456")).toBe(true);
    expect(isValidShareToken("curto")).toBe(false);
    expect(isValidShareToken("a".repeat(17))).toBe(false);
    expect(isValidShareToken("com espaco 12345")).toBe(false);
    expect(isValidShareToken("caracteres/invalidos!")).toBe(false);
    expect(isValidShareToken("")).toBe(false);
  });
});

describe("sharePath", () => {
  it("monta o caminho público", () => {
    expect(sharePath("AbCdEfGh_-123456")).toBe("/b/AbCdEfGh_-123456");
  });
});
