import { cookies, headers } from "next/headers";
import { generateSessionToken, hashSessionToken } from "./auth-core";
import { getDb } from "./db";
import {
  createSession,
  deleteSession,
  findUserBySessionToken,
} from "./repositories/sessions";
import type { User } from "./repositories/users";

export const SESSION_COOKIE = "narud_session";
const SESSION_DAYS = 30;
const SESSION_MS = SESSION_DAYS * 24 * 60 * 60 * 1000;

export async function getCurrentUser(): Promise<User | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return findUserBySessionToken(getDb(), hashSessionToken(token));
}

export async function startSession(userId: string): Promise<void> {
  const token = generateSessionToken();
  const expiresAt = new Date(Date.now() + SESSION_MS);
  createSession(getDb(), {
    tokenHash: hashSessionToken(token),
    userId,
    expiresAt: expiresAt.toISOString(),
  });

  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
}

export async function endSession(): Promise<void> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) deleteSession(getDb(), hashSessionToken(token));
  store.set(SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

/** URL pública da aplicação (para montar o link/QR Code do show). */
export async function getBaseUrl(): Promise<string> {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/+$/, "");
  if (configured) return configured;

  const h = await headers();
  const host = (h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000")
    .split(",")[0]
    ?.trim() || "localhost:3000";
  const isLocal =
    host.startsWith("localhost") ||
    host.startsWith("127.0.0.1") ||
    host.startsWith("[::1]");
  const proto =
    h.get("x-forwarded-proto")?.split(",")[0]?.trim() || (isLocal ? "http" : "https");
  return `${proto}://${host}`;
}
