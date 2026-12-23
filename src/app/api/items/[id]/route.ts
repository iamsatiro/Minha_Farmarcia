import { NextResponse } from "next/server";
import { getItemDetail, updateItem } from "@/lib/items/items";
import { logger } from "@/lib/logger";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  try {
    const item = await getItemDetail(id);
    if (!item) {
      return NextResponse.json(
        { error: "not_found", message: "Item não encontrado." },
        { status: 404 }
      );
    }
    return NextResponse.json(item, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    logger.error({
      event: "item_get_failed",
      id,
      message: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json(
      { error: "storage_unavailable", message: "Erro ao carregar item." },
      { status: 503 }
    );
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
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
    const result = await updateItem(id, body);
    if (!result.ok) {
      return NextResponse.json(
        { error: result.error, message: result.message },
        { status: result.status }
      );
    }
    return NextResponse.json(result.item, { status: 200 });
  } catch (error) {
    logger.error({
      event: "item_update_failed",
      id,
      message: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json(
      { error: "storage_unavailable", message: "Erro ao atualizar item." },
      { status: 503 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  try {
    const result = await updateItem(id, { isArchived: true });
    if (!result.ok) {
      return NextResponse.json(
        { error: result.error, message: result.message },
        { status: result.status }
      );
    }
    return NextResponse.json(result.item, { status: 200 });
  } catch (error) {
    logger.error({
      event: "item_archive_failed",
      id,
      message: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json(
      { error: "storage_unavailable", message: "Erro ao arquivar item." },
      { status: 503 }
    );
  }
}
