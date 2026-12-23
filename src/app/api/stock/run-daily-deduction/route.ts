import { NextRequest, NextResponse } from "next/server";
import { runDailyDeduction } from "@/lib/stock/deduction";
import { logger } from "@/lib/logger";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const refDate =
      typeof body?.referenceDate === "string" &&
      /^\d{4}-\d{2}-\d{2}$/.test(body.referenceDate)
        ? body.referenceDate
        : undefined;

    const summary = await runDailyDeduction(refDate);
    return NextResponse.json(summary, { status: 200 });
  } catch (error) {
    logger.error({
      event: "daily_deduction_failed",
      message: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json(
      { error: "Erro ao executar baixa automática diária." },
      { status: 503 }
    );
  }
}
