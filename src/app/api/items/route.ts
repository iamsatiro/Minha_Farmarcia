import { NextResponse } from "next/server";
import { createItem, listItems } from "@/lib/items/items";
import { logger } from "@/lib/logger";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const profileId = url.searchParams.get("profileId");
    const category = url.searchParams.get("category");
    const archivedParam = url.searchParams.get("archived");
    const archived =
      archivedParam === "true" || archivedParam === "all"
        ? archivedParam
        : "false";
    const q = url.searchParams.get("q");

    const items = await listItems({ profileId, category, archived, q });
    return NextResponse.json(items, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    logger.error({
      event: "items_list_failed",
      message: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json(
      { error: "storage_unavailable", message: "Erro ao listar itens." },
      { status: 503 }
    );
  }
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "validation_error", message: "JSON inválido." },
      { status: 400 }
    );
  }

  try {
    const result = await createItem(body);
    if (!result.ok) {
      return NextResponse.json(
        { error: result.error, message: result.message },
        { status: result.status }
      );
    }
    return NextResponse.json(result.item, { status: 201 });
  } catch (error) {
    logger.error({
      event: "item_create_failed",
      message: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json(
      { error: "storage_unavailable", message: "Erro ao cadastrar item." },
      { status: 503 }
    );
  }
}
