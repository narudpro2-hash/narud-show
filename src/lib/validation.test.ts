import { describe, expect, it } from "vitest";
import {
  forgotPasswordSchema,
  loginSchema,
  profileSchema,
  publicRequestSchema,
  registerSchema,
  requestStatusSchema,
  resetPasswordSchema,
  songSchema,
  tipSchema,
} from "./validation";

describe("registerSchema / loginSchema", () => {
  it("normaliza e-mail (trim + minúsculas)", () => {
    const parsed = registerSchema.parse({
      email: "  Artista@Exemplo.COM ",
      password: "senha-forte-123",
      stageName: "Banda Horizonte",
    });
    expect(parsed.email).toBe("artista@exemplo.com");
    expect(parsed.stageName).toBe("Banda Horizonte");
  });

  it("rejeita e-mail inválido e senha curta", () => {
    expect(
      registerSchema.safeParse({
        email: "nao-e-email",
        password: "12345678",
        stageName: "Banda",
      }).success,
    ).toBe(false);
    expect(
      registerSchema.safeParse({
        email: "ok@exemplo.com",
        password: "1234567",
        stageName: "Banda",
      }).success,
    ).toBe(false);
    expect(
      registerSchema.safeParse({
        email: "ok@exemplo.com",
        password: "12345678",
        stageName: "X",
      }).success,
    ).toBe(false);
  });

  it("login exige senha preenchida", () => {
    expect(
      loginSchema.safeParse({ email: "a@b.com", password: "" }).success,
    ).toBe(false);
  });
});

describe("forgotPasswordSchema / resetPasswordSchema", () => {
  it("normaliza o e-mail do pedido de recuperação", () => {
    const parsed = forgotPasswordSchema.parse({ email: "  Artista@Exemplo.COM " });
    expect(parsed.email).toBe("artista@exemplo.com");
    expect(forgotPasswordSchema.safeParse({ email: "nao-e-email" }).success).toBe(
      false,
    );
  });

  it("exige token plausível e senha forte na redefinição", () => {
    const token = "a".repeat(43);
    expect(
      resetPasswordSchema.safeParse({ token, password: "nova-senha-123" }).success,
    ).toBe(true);
    expect(
      resetPasswordSchema.safeParse({ token: "curto", password: "nova-senha-123" })
        .success,
    ).toBe(false);
    expect(
      resetPasswordSchema.safeParse({ token, password: "1234567" }).success,
    ).toBe(false);
  });
});

describe("songSchema", () => {
  it("aplica padrões nos campos opcionais", () => {
    const song = songSchema.parse({ title: "  Evidências  " });
    expect(song).toEqual({
      title: "Evidências",
      artist: "",
      category: "Outras",
      notes: "",
      referenceUrl: "",
      active: true,
    });
  });

  it("valida URL de referência (aceita vazio, http e https)", () => {
    expect(songSchema.safeParse({ title: "A", referenceUrl: "" }).success).toBe(true);
    expect(
      songSchema.safeParse({ title: "A", referenceUrl: "https://youtu.be/x" }).success,
    ).toBe(true);
    expect(
      songSchema.safeParse({ title: "A", referenceUrl: "javascript:alert(1)" }).success,
    ).toBe(false);
    expect(
      songSchema.safeParse({ title: "A", referenceUrl: "youtube.com/x" }).success,
    ).toBe(false);
  });

  it("exige título", () => {
    expect(songSchema.safeParse({ title: "   " }).success).toBe(false);
  });
});

describe("profileSchema", () => {
  it("normaliza slug e aceita campos vazios", () => {
    const parsed = profileSchema.parse({
      stageName: "Banda Horizonte",
      slug: "  Banda-Horizonte ",
    });
    expect(parsed).toEqual({
      stageName: "Banda Horizonte",
      slug: "banda-horizonte",
      bio: "",
      city: "",
      pixKey: "",
    });
  });

  it("recusa slug inválido e chave Pix com espaços", () => {
    expect(
      profileSchema.safeParse({ stageName: "Banda", slug: "ab" }).success,
    ).toBe(false);
    expect(
      profileSchema.safeParse({ stageName: "Banda", slug: "banda--x" }).success,
    ).toBe(false);
    expect(
      profileSchema.safeParse({
        stageName: "Banda",
        slug: "banda",
        pixKey: "chave com espaco",
      }).success,
    ).toBe(false);
  });
});

describe("publicRequestSchema", () => {
  it("aceita pedido vinculado a uma música do repertório", () => {
    const parsed = publicRequestSchema.parse({ songId: "abc" });
    expect(parsed.songId).toBe("abc");
    expect(parsed.guestName).toBe("");
  });

  it("exige nome da música quando não há songId", () => {
    expect(publicRequestSchema.safeParse({ songTitle: "" }).success).toBe(false);
    expect(publicRequestSchema.safeParse({ songTitle: "A" }).success).toBe(false);
    expect(publicRequestSchema.safeParse({ songTitle: "Evidências" }).success).toBe(true);
  });
});

describe("tipSchema", () => {
  it("aceita valores entre R$ 1 e R$ 1.000", () => {
    expect(tipSchema.safeParse({ amountCents: 100 }).success).toBe(true);
    expect(tipSchema.safeParse({ amountCents: 100000 }).success).toBe(true);
  });

  it("recusa valores fora do intervalo ou fracionados", () => {
    expect(tipSchema.safeParse({ amountCents: 99 }).success).toBe(false);
    expect(tipSchema.safeParse({ amountCents: 100001 }).success).toBe(false);
    expect(tipSchema.safeParse({ amountCents: 10.5 }).success).toBe(false);
    expect(tipSchema.safeParse({ amountCents: "1000" }).success).toBe(false);
  });
});

describe("requestStatusSchema", () => {
  it("aceita apenas status conhecidos", () => {
    expect(requestStatusSchema.safeParse({ status: "na_fila" }).success).toBe(true);
    expect(requestStatusSchema.safeParse({ status: "invalido" }).success).toBe(false);
  });
});
