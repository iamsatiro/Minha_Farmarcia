import { NextRequest, NextResponse } from "next/server";
import { createStockLot, listItemLots } from "@/lib/stock/lots";
import { logger } from "@/lib/logger";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const itemId = req.nextUrl.searchParams.get("itemId");
    if (!itemId) {
      return NextResponse.json(
        { error: "validation_error", message: "Informe o parâmetro itemId." },
        { status: 400 }
      );
    }
    const includeInactive =
      req.nextUrl.searchParams.get("includeInactive") !== "false";
    const lots = await listItemLots(itemId, includeInactive);
    return NextResponse.json(lots, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    logger.error({
      event: "lots_list_failed",
      message: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json(
      { error: "storage_unavailable", message: "Erro ao listar lotes." },
      { status: 503 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const result = await createStockLot(body);
    if (!result.ok) {
      return NextResponse.json(
        { error: result.message },
        { status: result.status }
      );
    }
    return NextResponse.json({ id: result.id }, { status: 201 });
  } catch (error) {
    logger.error({
      event: "lot_create_failed",
      message: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json(
      { error: "Erro ao cadastrar lote." },
      { status: 503 }
    );
  }
}
