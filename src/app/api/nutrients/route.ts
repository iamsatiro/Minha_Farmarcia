import { NextRequest, NextResponse } from "next/server";
import { createItemNutrient, listItemNutrients } from "@/lib/compare/vitamins";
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
    const rows = await listItemNutrients(itemId);
    return NextResponse.json(rows, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    logger.error({
      event: "nutrients_list_failed",
      message: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json(
      { error: "Erro ao listar nutrientes." },
      { status: 503 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const result = await createItemNutrient(body);
    if (!result.ok) {
      return NextResponse.json(
        { error: result.message },
        { status: result.status }
      );
    }
    return NextResponse.json({ id: result.id }, { status: 201 });
  } catch (error) {
    logger.error({
      event: "nutrient_create_failed",
      message: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json(
      { error: "Erro ao cadastrar nutriente." },
      { status: 503 }
    );
  }
}
