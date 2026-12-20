import { NextResponse } from "next/server";
import { checkSameOrigin } from "@/lib/http";
import { endSession } from "@/lib/session";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const originError = checkSameOrigin(req);
  if (originError) return originError;

  await endSession();
  return NextResponse.json({ ok: true });
}
