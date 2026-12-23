import { NextRequest, NextResponse } from "next/server";
import { compareVitaminsByNutrient } from "@/lib/compare/vitamins";
import { logger } from "@/lib/logger";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const nutrientName = req.nextUrl.searchParams.get("nutrientName");
    const data = await compareVitaminsByNutrient(nutrientName);
    return NextResponse.json(data, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    logger.error({
      event: "compare_vitamins_failed",
      message: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json(
      { error: "Erro ao comparar vitaminas." },
      { status: 503 }
    );
  }
}
