import { NextResponse } from "next/server";
import { listPurchaseDecisionsAndInsights } from "@/lib/purchase/decisions";
import { suggestPurchaseItems } from "@/lib/purchase/simulator";
import { logger } from "@/lib/logger";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const [decisionsData, buyTiming] = await Promise.all([
      listPurchaseDecisionsAndInsights(),
      suggestPurchaseItems(30),
    ]);
    return NextResponse.json(
      {
        ...decisionsData,
        buyTimingSignals: buyTiming.suggested,
      },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    logger.error({
      event: "insights_buy_timing_failed",
      message: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json(
      { error: "Erro ao carregar insights de compra." },
      { status: 503 }
    );
  }
}
