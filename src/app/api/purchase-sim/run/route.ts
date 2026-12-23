import { NextRequest, NextResponse } from "next/server";
import { runPurchaseSimulation } from "@/lib/purchase/simulator";
import { logger } from "@/lib/logger";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const result = await runPurchaseSimulation(body);
    if (!result.ok) {
      return NextResponse.json(
        { error: result.message },
        { status: result.status }
      );
    }
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    logger.error({
      event: "purchase_sim_run_failed",
      message: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json(
      { error: "Erro ao simular Compra do Mês." },
      { status: 503 }
    );
  }
}
