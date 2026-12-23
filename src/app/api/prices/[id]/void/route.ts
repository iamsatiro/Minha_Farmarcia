import { NextRequest, NextResponse } from "next/server";
import { voidPriceEntry } from "@/lib/prices/prices";
import { logger } from "@/lib/logger";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await req.json().catch(() => null);
    const result = await voidPriceEntry(id, body?.voidReason);
    if (!result.ok) {
      return NextResponse.json(
        { error: result.message },
        { status: result.status }
      );
    }
    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (error) {
    logger.error({
      event: "price_void_failed",
      message: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json(
      { error: "Erro ao invalidar registro de preço." },
      { status: 503 }
    );
  }
}
