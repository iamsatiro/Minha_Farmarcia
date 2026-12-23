import { NextRequest, NextResponse } from "next/server";
import { compareMedicationsForTarget } from "@/lib/compare/medications";
import { logger } from "@/lib/logger";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const targetItemId = req.nextUrl.searchParams.get("targetItemId");
    if (!targetItemId) {
      return NextResponse.json(
        { error: "Informe o parâmetro targetItemId." },
        { status: 400 }
      );
    }
    const data = await compareMedicationsForTarget(targetItemId);
    if (!data) {
      return NextResponse.json(
        { error: "Item alvo não encontrado." },
        { status: 404 }
      );
    }
    return NextResponse.json(data, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    logger.error({
      event: "compare_medications_failed",
      message: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json(
      { error: "Erro ao comparar medicamentos." },
      { status: 503 }
    );
  }
}
