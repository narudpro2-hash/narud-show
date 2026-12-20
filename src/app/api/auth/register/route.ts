import { NextResponse } from "next/server";
import { hashPassword } from "@/lib/auth-core";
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
import { createUser, findUserByEmail, isSlugTaken } from "@/lib/repositories/users";
import { startSession } from "@/lib/session";
import { uniqueSlug } from "@/lib/slug";
import { registerSchema } from "@/lib/validation";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const originError = checkSameOrigin(req);
  if (originError) return originError;

  if (!rateLimit(`register:${clientIp(req)}`, 5, 10 * 60 * 1000)) {
    return jsonError("Muitas tentativas. Aguarde alguns minutos e tente novamente.", 429);
  }

  const parsed = registerSchema.safeParse(await parseJson(req));
  if (!parsed.success) return jsonError(zodErrorMessage(parsed.error), 422);

  const db = getDb();
  const { email, password, stageName } = parsed.data;

  if (findUserByEmail(db, email)) {
    return jsonError("Já existe uma conta com esse e-mail.", 409);
  }

  const passwordHash = await hashPassword(password);
  const slug = uniqueSlug(stageName, (candidate) => isSlugTaken(db, candidate));

  let user;
  try {
    user = createUser(db, { email, passwordHash, stageName, slug });
  } catch (error) {
    // Corrida entre duas requisições com o mesmo e-mail: o UNIQUE do banco decide.
    if (error instanceof Error && error.message.includes("UNIQUE constraint")) {
      return jsonError("Já existe uma conta com esse e-mail.", 409);
    }
    throw error;
  }

  await startSession(user.id);
  return NextResponse.json({ user: toPublicUser(user) }, { status: 201 });
}
