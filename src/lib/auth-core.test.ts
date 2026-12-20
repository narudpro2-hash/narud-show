import { describe, expect, it } from "vitest";
import {
  hashPassword,
  hashSessionToken,
  generateSessionToken,
  verifyPassword,
} from "./auth-core";

describe("senhas", () => {
  it("gera hash no formato scrypt$sal$hash e valida a senha correta", async () => {
    const hash = await hashPassword("minha-senha-forte");
    expect(hash.startsWith("scrypt$")).toBe(true);
    expect(hash.split("$")).toHaveLength(3);
    await expect(verifyPassword("minha-senha-forte", hash)).resolves.toBe(true);
  });

  it("recusa senha errada", async () => {
    const hash = await hashPassword("minha-senha-forte");
    await expect(verifyPassword("outra-senha", hash)).resolves.toBe(false);
  });

  it("usa sal diferente a cada hash", async () => {
    const [a, b] = await Promise.all([
      hashPassword("mesma-senha"),
      hashPassword("mesma-senha"),
    ]);
    expect(a).not.toBe(b);
  });

  it("retorna false para hash malformado", async () => {
    await expect(verifyPassword("x", "")).resolves.toBe(false);
    await expect(verifyPassword("x", "scrypt$sem-hash")).resolves.toBe(false);
    await expect(verifyPassword("x", "bcrypt$00$00")).resolves.toBe(false);
  });
});

describe("tokens de sessão", () => {
  it("gera tokens aleatórios e faz hash determinístico", () => {
    const a = generateSessionToken();
    const b = generateSessionToken();
    expect(a).not.toBe(b);
    expect(a.length).toBeGreaterThan(20);
    expect(hashSessionToken(a)).toBe(hashSessionToken(a));
    expect(hashSessionToken(a)).not.toBe(hashSessionToken(b));
    expect(hashSessionToken(a)).not.toBe(a);
  });
});
