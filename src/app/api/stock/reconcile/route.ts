import { NextRequest, NextResponse } from "next/server";
import { reconcileItemStock } from "@/lib/stock/lots";
import { logger } from "@/lib/logger";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const result = await reconcileItemStock(body);
    if (!result.ok) {
      return NextResponse.json(
        { error: result.message },
        { status: result.status }
      );
    }
    return NextResponse.json(
      {
        delta: result.delta,
        newBalance: result.newBalance,
        movementsCount: result.movementsCount,
      },
      { status: 200 }
    );
  } catch (error) {
    logger.error({
      event: "stock_reconcile_failed",
      message: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json(
      { error: "Erro ao conciliar estoque." },
      { status: 503 }
    );
  }
}
