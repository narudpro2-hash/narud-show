import { NextResponse } from "next/server";
import type { ZodError } from "zod";

export function jsonError(message: string, status = 400): NextResponse {
  return NextResponse.json({ error: message }, { status });
}

export function zodErrorMessage(error: ZodError): string {
  return error.issues[0]?.message ?? "Dados inválidos";
}

export async function parseJson(req: Request): Promise<unknown> {
  try {
    return await req.json();
  } catch {
    return null;
  }
}

export function clientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return req.headers.get("x-real-ip")?.trim() || "local";
}

const buckets = new Map<string, number[]>();

/**
 * Rate limit simples em memória (por processo).
 * Retorna `false` quando o limite foi excedido na janela informada.
 */
export function rateLimit(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const recent = (buckets.get(key) ?? []).filter((time) => now - time < windowMs);
  if (recent.length >= limit) {
    buckets.set(key, recent);
    return false;
  }
  recent.push(now);
  buckets.set(key, recent);

  if (buckets.size > 2000) {
    for (const [bucketKey, times] of buckets) {
      if (!times.some((time) => now - time < windowMs)) buckets.delete(bucketKey);
    }
  }
  return true;
}

/**
 * Bloqueia mutações cross-site quando o navegador envia o header Origin.
 * Requisições sem Origin (curl, testes) passam; origens desconhecidas são recusadas.
 */
export function checkSameOrigin(req: Request): NextResponse | null {
  const origin = req.headers.get("origin");
  if (!origin) return null;

  const allowedHosts = new Set<string>();
  for (const header of [req.headers.get("x-forwarded-host"), req.headers.get("host")]) {
    for (const part of (header ?? "").split(",")) {
      const host = part.trim().toLowerCase();
      if (host) allowedHosts.add(host);
    }
  }
  const configured = process.env.NEXT_PUBLIC_APP_URL;
  if (configured) {
    try {
      allowedHosts.add(new URL(configured).host.toLowerCase());
    } catch {
      // ignora URL mal configurada
    }
  }

  try {
    const originUrl = new URL(origin);
    if (originUrl.protocol !== "http:" && originUrl.protocol !== "https:") {
      return jsonError("Origem não permitida", 403);
    }
    if (allowedHosts.has(originUrl.host.toLowerCase())) return null;
  } catch {
    // Origin inválido cai no bloqueio abaixo
  }
  return jsonError("Origem não permitida", 403);
}
