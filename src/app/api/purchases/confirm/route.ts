import { NextRequest, NextResponse } from "next/server";
import { confirmPurchaseDecision } from "@/lib/purchase/decisions";
import { logger } from "@/lib/logger";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const result = await confirmPurchaseDecision(body);
    if (!result.ok) {
      return NextResponse.json(
        { error: result.message },
        { status: result.status }
      );
    }
    return NextResponse.json({ id: result.id }, { status: 201 });
  } catch (error) {
    logger.error({
      event: "purchase_confirm_failed",
      message: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json(
      { error: "Erro ao confirmar decisão de compra." },
      { status: 503 }
    );
  }
}
