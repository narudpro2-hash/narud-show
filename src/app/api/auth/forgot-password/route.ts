import { NextResponse } from "next/server";
import { generateSessionToken, hashSessionToken } from "@/lib/auth-core";
import { getDb } from "@/lib/db";
import {
  checkSameOrigin,
  clientIp,
  jsonError,
  parseJson,
  rateLimit,
  zodErrorMessage,
} from "@/lib/http";
import { sendPasswordResetEmail } from "@/lib/mailer";
import { createPasswordReset } from "@/lib/repositories/password-resets";
import { findUserByEmail } from "@/lib/repositories/users";
import { getBaseUrl } from "@/lib/session";
import { forgotPasswordSchema } from "@/lib/validation";

export const runtime = "nodejs";

const RESET_TTL_MS = 60 * 60 * 1000;

export async function POST(req: Request) {
  const originError = checkSameOrigin(req);
  if (originError) return originError;

  if (!rateLimit(`forgot:${clientIp(req)}`, 5, 15 * 60 * 1000)) {
    return jsonError(
      "Muitas tentativas em pouco tempo. Aguarde alguns minutos.",
      429,
    );
  }

  const parsed = forgotPasswordSchema.safeParse(await parseJson(req));
  if (!parsed.success) return jsonError(zodErrorMessage(parsed.error), 422);

  const db = getDb();
  const user = findUserByEmail(db, parsed.data.email);

  // A resposta é sempre a mesma para não revelar quais e-mails têm conta.
  let devResetUrl: string | undefined;

  if (user) {
    const token = generateSessionToken();
    createPasswordReset(db, {
      tokenHash: hashSessionToken(token),
      userId: user.id,
      expiresAt: new Date(Date.now() + RESET_TTL_MS).toISOString(),
    });

    const baseUrl = await getBaseUrl();
    const resetUrl = `${baseUrl}/redefinir-senha?token=${encodeURIComponent(token)}`;
    await sendPasswordResetEmail({ to: user.email, resetUrl });

    // Atalho explícito e opt-in para testes locais sem provedor de e-mail.
    if (process.env.NARUD_DEV_SHOW_RESET_LINK === "true") {
      devResetUrl = resetUrl;
    }
  }

  return NextResponse.json({
    ok: true,
    message:
      "Se este e-mail estiver cadastrado, enviamos um link para redefinir a senha. Confira também a caixa de spam.",
    ...(devResetUrl ? { devResetUrl } : {}),
  });
}
