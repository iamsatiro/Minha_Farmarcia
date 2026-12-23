import { NextRequest, NextResponse } from "next/server";
import { suggestPurchaseItems } from "@/lib/purchase/simulator";
import { logger } from "@/lib/logger";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const horizonRaw = Number(req.nextUrl.searchParams.get("horizonDays") ?? 30);
    const horizonDays =
      Number.isFinite(horizonRaw) && horizonRaw > 0 && horizonRaw <= 365
        ? Math.trunc(horizonRaw)
        : 30;
    const data = await suggestPurchaseItems(horizonDays);
    return NextResponse.json(data, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    logger.error({
      event: "purchase_sim_suggest_failed",
      message: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json(
      { error: "Erro ao gerar sugestões de compra." },
      { status: 503 }
    );
  }
}
