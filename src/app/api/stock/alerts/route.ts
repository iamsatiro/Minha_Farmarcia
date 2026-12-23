import { NextRequest, NextResponse } from "next/server";
import { getStockAlertsAndCoverage } from "@/lib/stock/alerts";
import { ensureDailyDeductionUpToDate } from "@/lib/stock/deduction";
import { logger } from "@/lib/logger";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    await ensureDailyDeductionUpToDate();
    const profileId = req.nextUrl.searchParams.get("profileId");
    const severity = req.nextUrl.searchParams.get("severity");
    const data = await getStockAlertsAndCoverage({ profileId, severity });
    return NextResponse.json(data, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    logger.error({
      event: "stock_alerts_failed",
      message: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json(
      { error: "Erro ao carregar alertas de estoque." },
      { status: 503 }
    );
  }
}
