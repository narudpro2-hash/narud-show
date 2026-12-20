import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { checkSameOrigin, jsonError, parseJson, zodErrorMessage } from "@/lib/http";
import { isSlugTaken, updateUserProfile } from "@/lib/repositories/users";
import { getCurrentUser } from "@/lib/session";
import { toPublicUser } from "@/lib/public";
import { profileSchema } from "@/lib/validation";

export const runtime = "nodejs";

export async function PATCH(req: Request) {
  const originError = checkSameOrigin(req);
  if (originError) return originError;

  const user = await getCurrentUser();
  if (!user) return jsonError("Faça login para continuar.", 401);

  const parsed = profileSchema.safeParse(await parseJson(req));
  if (!parsed.success) return jsonError(zodErrorMessage(parsed.error), 422);

  const db = getDb();
  if (isSlugTaken(db, parsed.data.slug, user.id)) {
    return jsonError("Esse endereço já está em uso. Escolha outro.", 409);
  }

  const updated = updateUserProfile(db, user.id, parsed.data);
  if (!updated) return jsonError("Perfil não encontrado.", 404);

  return NextResponse.json({ user: toPublicUser(updated) });
}
