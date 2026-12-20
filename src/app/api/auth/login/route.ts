import { NextResponse } from "next/server";
import { verifyPassword } from "@/lib/auth-core";
import { getDb } from "@/lib/db";
import {
  checkSameOrigin,
  clientIp,
  jsonError,
  parseJson,
  rateLimit,
  zodErrorMessage,
} from "@/lib/http";
import { toPublicUser } from "@/lib/public";
import { findUserByEmail } from "@/lib/repositories/users";
import { startSession } from "@/lib/session";
import { loginSchema } from "@/lib/validation";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const originError = checkSameOrigin(req);
  if (originError) return originError;

  const ip = clientIp(req);
  if (!rateLimit(`login:${ip}`, 15, 5 * 60 * 1000)) {
    return jsonError("Muitas tentativas de login. Aguarde alguns minutos.", 429);
  }

  const parsed = loginSchema.safeParse(await parseJson(req));
  if (!parsed.success) return jsonError(zodErrorMessage(parsed.error), 422);

  const user = findUserByEmail(getDb(), parsed.data.email);
  const valid = user ? await verifyPassword(parsed.data.password, user.passwordHash) : false;
  if (!user || !valid) {
    return jsonError("E-mail ou senha inválidos.", 401);
  }

  await startSession(user.id);
  return NextResponse.json({ user: toPublicUser(user) });
}
