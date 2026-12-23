import { NextRequest, NextResponse } from "next/server";
import { createPriceEntry, listPriceEntries } from "@/lib/prices/prices";
import { logger } from "@/lib/logger";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const itemId = req.nextUrl.searchParams.get("itemId");
    const storeId = req.nextUrl.searchParams.get("storeId");
    const daysRaw = req.nextUrl.searchParams.get("days");
    const days = daysRaw && daysRaw !== "all" ? Number(daysRaw) : null;
    const includeVoided =
      req.nextUrl.searchParams.get("includeVoided") === "true";

    const data = await listPriceEntries({
      itemId,
      storeId,
      days: Number.isFinite(days) ? days : null,
      includeVoided,
    });
    return NextResponse.json(data, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    logger.error({
      event: "prices_list_failed",
      message: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json(
      { error: "Erro ao listar preços." },
      { status: 503 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const result = await createPriceEntry(body);
    if (!result.ok) {
      return NextResponse.json(
        { error: result.message },
        { status: result.status }
      );
    }
    return NextResponse.json(
      { id: result.id, deduplicated: result.deduplicated },
      { status: result.deduplicated ? 200 : 201 }
    );
  } catch (error) {
    logger.error({
      event: "price_create_failed",
      message: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json(
      { error: "Erro ao registrar preço." },
      { status: 503 }
    );
  }
}
