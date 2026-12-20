import { NextResponse } from "next/server";
import { hashPassword, hashSessionToken } from "@/lib/auth-core";
import { getDb } from "@/lib/db";
import {
  checkSameOrigin,
  clientIp,
  jsonError,
  parseJson,
  rateLimit,
  zodErrorMessage,
} from "@/lib/http";
import {
  deletePasswordReset,
  deletePasswordResetsByUser,
  findPasswordReset,
} from "@/lib/repositories/password-resets";
import { deleteSessionsByUser } from "@/lib/repositories/sessions";
import { updateUserPassword } from "@/lib/repositories/users";
import { resetPasswordSchema } from "@/lib/validation";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const originError = checkSameOrigin(req);
  if (originError) return originError;

  if (!rateLimit(`reset:${clientIp(req)}`, 10, 15 * 60 * 1000)) {
    return jsonError(
      "Muitas tentativas em pouco tempo. Aguarde alguns minutos.",
      429,
    );
  }

  const parsed = resetPasswordSchema.safeParse(await parseJson(req));
  if (!parsed.success) return jsonError(zodErrorMessage(parsed.error), 422);

  const db = getDb();
  const tokenHash = hashSessionToken(parsed.data.token);
  const reset = findPasswordReset(db, tokenHash);
  if (!reset) {
    return jsonError(
      "Link inválido ou expirado. Solicite um novo link de redefinição.",
      422,
    );
  }

  const passwordHash = await hashPassword(parsed.data.password);

  // Transação: consome o token (uso único), troca a senha e derruba as sessões.
  db.exec("BEGIN");
  try {
    if (!deletePasswordReset(db, tokenHash)) {
      db.exec("ROLLBACK");
      return jsonError(
        "Link inválido ou expirado. Solicite um novo link de redefinição.",
        422,
      );
    }
    if (!updateUserPassword(db, reset.userId, passwordHash)) {
      db.exec("ROLLBACK");
      return jsonError("Conta não encontrada.", 404);
    }
    deletePasswordResetsByUser(db, reset.userId);
    deleteSessionsByUser(db, reset.userId);
    db.exec("COMMIT");
  } catch {
    db.exec("ROLLBACK");
    return jsonError("Não foi possível redefinir a senha. Tente novamente.", 500);
  }

  return NextResponse.json({ ok: true });
}
