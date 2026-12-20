import { NextResponse } from "next/server";
import QRCode from "qrcode";
import { getDb } from "@/lib/db";
import {
  checkSameOrigin,
  clientIp,
  jsonError,
  parseJson,
  rateLimit,
  zodErrorMessage,
} from "@/lib/http";
import { buildPixPayload } from "@/lib/pix";
import { createTip } from "@/lib/repositories/tips";
import { findUserBySlug } from "@/lib/repositories/users";
import { tipSchema } from "@/lib/validation";

export const runtime = "nodejs";

type RouteContext = { params: Promise<{ slug: string }> };

export async function POST(req: Request, context: RouteContext) {
  const originError = checkSameOrigin(req);
  if (originError) return originError;

  if (!rateLimit(`public-tip:${clientIp(req)}`, 12, 5 * 60 * 1000)) {
    return jsonError("Muitas gorjetas em pouco tempo. Aguarde um pouco e tente novamente.", 429);
  }

  const parsed = tipSchema.safeParse(await parseJson(req));
  if (!parsed.success) return jsonError(zodErrorMessage(parsed.error), 422);

  const { slug } = await context.params;
  const db = getDb();
  const musician = findUserBySlug(db, slug);
  if (!musician) return jsonError("Show não encontrado.", 404);

  if (!musician.pixKey) {
    return jsonError("Este músico ainda não cadastrou uma chave Pix para receber gorjetas.", 422);
  }

  // Valida a chave antes de registrar a gorjeta (evita registro órfão).
  try {
    buildPixPayload({
      key: musician.pixKey,
      merchantName: musician.stageName,
      merchantCity: musician.city || "SAO PAULO",
      amountCents: parsed.data.amountCents,
      description: "NaruD Show",
    });
  } catch {
    return jsonError("A chave Pix cadastrada pelo músico parece inválida.", 422);
  }

  const tip = createTip(db, {
    userId: musician.id,
    amountCents: parsed.data.amountCents,
    guestName: parsed.data.guestName,
    message: parsed.data.message,
  });

  const copyPaste = buildPixPayload({
    key: musician.pixKey,
    merchantName: musician.stageName,
    merchantCity: musician.city || "SAO PAULO",
    amountCents: tip.amountCents,
    description: "NaruD Show",
    txid: tip.id.replace(/[^A-Za-z0-9]/g, "").slice(0, 25),
  });

  let qrDataUrl: string | null = null;
  try {
    qrDataUrl = await QRCode.toDataURL(copyPaste, {
      errorCorrectionLevel: "M",
      margin: 1,
      width: 360,
      color: { dark: "#0c0c16", light: "#ffffff" },
    });
  } catch {
    qrDataUrl = null;
  }

  return NextResponse.json(
    {
      tip: {
        id: tip.id,
        amountCents: tip.amountCents,
        status: tip.status,
        createdAt: tip.createdAt,
      },
      pix: { copyPaste, qrDataUrl },
    },
    { status: 201 },
  );
}
