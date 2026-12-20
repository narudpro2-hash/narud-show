import { afterEach, describe, expect, it } from "vitest";
import { checkSameOrigin, clientIp, rateLimit } from "./http";

function request(headers: Record<string, string>): Request {
  return new Request("http://localhost:3000/api/teste", { headers });
}

const originalAppUrl = process.env.NEXT_PUBLIC_APP_URL;

afterEach(() => {
  if (originalAppUrl === undefined) delete process.env.NEXT_PUBLIC_APP_URL;
  else process.env.NEXT_PUBLIC_APP_URL = originalAppUrl;
});

describe("checkSameOrigin", () => {
  it("aceita requisições sem Origin (curl, testes, apps nativos)", () => {
    expect(checkSameOrigin(request({}))).toBeNull();
  });

  it("aceita Origin igual ao host da requisição", () => {
    expect(
      checkSameOrigin(
        request({ origin: "http://localhost:3000", host: "localhost:3000" }),
      ),
    ).toBeNull();
  });

  it("considera x-forwarded-host e a porta", () => {
    expect(
      checkSameOrigin(
        request({
          origin: "https://show.exemplo.com",
          "x-forwarded-host": "show.exemplo.com",
        }),
      ),
    ).toBeNull();
  });

  it("aceita o host configurado em NEXT_PUBLIC_APP_URL", () => {
    process.env.NEXT_PUBLIC_APP_URL = "https://narud.exemplo.com/";
    expect(
      checkSameOrigin(
        request({ origin: "https://narud.exemplo.com", host: "localhost:3000" }),
      ),
    ).toBeNull();
  });

  it("recusa origem diferente do host", () => {
    const response = checkSameOrigin(
      request({ origin: "https://evil.example", host: "localhost:3000" }),
    );
    expect(response?.status).toBe(403);
  });

  it("recusa Origin inválido ou com esquema não http(s)", () => {
    expect(
      checkSameOrigin(request({ origin: "javascript:alert(1)", host: "x" }))
        ?.status,
    ).toBe(403);
    expect(
      checkSameOrigin(request({ origin: "não é url", host: "x" }))?.status,
    ).toBe(403);
  });
});

describe("clientIp", () => {
  it("usa o primeiro IP de x-forwarded-for", () => {
    expect(
      clientIp(request({ "x-forwarded-for": "203.0.113.9, 10.0.0.1" })),
    ).toBe("203.0.113.9");
  });

  it("cai para x-real-ip e depois para local", () => {
    expect(clientIp(request({ "x-real-ip": "198.51.100.4" }))).toBe(
      "198.51.100.4",
    );
    expect(clientIp(request({}))).toBe("local");
  });
});

describe("rateLimit", () => {
  it("bloqueia depois do limite dentro da janela", () => {
    const key = `teste-${crypto.randomUUID()}`;
    expect(rateLimit(key, 2, 60_000)).toBe(true);
    expect(rateLimit(key, 2, 60_000)).toBe(true);
    expect(rateLimit(key, 2, 60_000)).toBe(false);
  });

  it("libera quando a janela expira", async () => {
    const key = `teste-${crypto.randomUUID()}`;
    expect(rateLimit(key, 1, 30)).toBe(true);
    expect(rateLimit(key, 1, 30)).toBe(false);
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(rateLimit(key, 1, 30)).toBe(true);
  });

  it("chaves diferentes têm limites independentes", () => {
    const a = `teste-${crypto.randomUUID()}`;
    const b = `teste-${crypto.randomUUID()}`;
    expect(rateLimit(a, 1, 60_000)).toBe(true);
    expect(rateLimit(a, 1, 60_000)).toBe(false);
    expect(rateLimit(b, 1, 60_000)).toBe(true);
  });
});
