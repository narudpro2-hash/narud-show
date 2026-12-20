import { randomBytes } from "node:crypto";

/** Tamanho em bytes do token aleatório (12 bytes → 16 caracteres base64url). */
const TOKEN_BYTES = 12;

const TOKEN_PATTERN = /^[A-Za-z0-9_-]{16}$/;

/** Gera um token opaco e seguro para links públicos de música. */
export function createShareToken(): string {
  return randomBytes(TOKEN_BYTES).toString("base64url");
}

/** Valida o formato do token antes de consultar o banco. */
export function isValidShareToken(token: string): boolean {
  return TOKEN_PATTERN.test(token);
}

/** Caminho público de uma música compartilhada. */
export function sharePath(token: string): string {
  return `/b/${token}`;
}
