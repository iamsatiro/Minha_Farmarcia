import { NextRequest, NextResponse } from "next/server";
import {
  getActiveRegimenWithCalibration,
  upsertDosageRegimen,
} from "@/lib/stock/regimens";
import { logger } from "@/lib/logger";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const itemId = req.nextUrl.searchParams.get("itemId");
    if (!itemId) {
      return NextResponse.json(
        { error: "Informe o parâmetro itemId." },
        { status: 400 }
      );
    }
    const regimen = await getActiveRegimenWithCalibration(itemId);
    return NextResponse.json(regimen, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    logger.error({
      event: "regimen_get_failed",
      message: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json(
      { error: "Erro ao consultar posologia." },
      { status: 503 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const result = await upsertDosageRegimen(body);
    if (!result.ok) {
      return NextResponse.json(
        { error: result.message },
        { status: result.status }
      );
    }
    return NextResponse.json({ id: result.id }, { status: 201 });
  } catch (error) {
    logger.error({
      event: "regimen_create_failed",
      message: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json(
      { error: "Erro ao salvar posologia." },
      { status: 503 }
    );
  }
}
