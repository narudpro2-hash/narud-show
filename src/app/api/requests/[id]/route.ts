import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { checkSameOrigin, jsonError, parseJson, zodErrorMessage } from "@/lib/http";
import { updateRequestStatus } from "@/lib/repositories/requests";
import { getCurrentUser } from "@/lib/session";
import { requestStatusSchema } from "@/lib/validation";

export const runtime = "nodejs";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, context: RouteContext) {
  const originError = checkSameOrigin(req);
  if (originError) return originError;

  const user = await getCurrentUser();
  if (!user) return jsonError("Faça login para continuar.", 401);

  const parsed = requestStatusSchema.safeParse(await parseJson(req));
  if (!parsed.success) return jsonError(zodErrorMessage(parsed.error), 422);

  const { id } = await context.params;
  const request = updateRequestStatus(getDb(), user.id, id, parsed.data.status);
  if (!request) return jsonError("Pedido não encontrado.", 404);

  return NextResponse.json({ request });
}
