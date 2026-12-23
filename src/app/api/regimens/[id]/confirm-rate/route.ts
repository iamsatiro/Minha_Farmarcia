import { NextRequest, NextResponse } from "next/server";
import { confirmRegimenEffectiveRate } from "@/lib/stock/regimens";
import { logger } from "@/lib/logger";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await req.json().catch(() => ({}));
    const result = await confirmRegimenEffectiveRate(
      id,
      body?.effectiveDailyRate
    );
    if (!result.ok) {
      return NextResponse.json(
        { error: result.message },
        { status: result.status }
      );
    }
    return NextResponse.json(
      { ok: true, effectiveDailyRate: result.effectiveDailyRate },
      { status: 200 }
    );
  } catch (error) {
    logger.error({
      event: "regimen_confirm_rate_failed",
      message: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json(
      { error: "Erro ao confirmar taxa efetiva." },
      { status: 503 }
    );
  }
}
