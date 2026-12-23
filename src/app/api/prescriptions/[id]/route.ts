import { NextResponse } from "next/server";
import { deletePrescription } from "@/lib/prescriptions/prescriptions";
import { logger } from "@/lib/logger";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  try {
    const result = await deletePrescription(id);
    if (!result.ok) {
      return NextResponse.json(
        { error: "not_found", message: result.message },
        { status: result.status }
      );
    }
    logger.info({ event: "prescription_deleted", id });
    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (error) {
    logger.error({
      event: "prescription_delete_failed",
      id,
      message: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json(
      { error: "storage_unavailable", message: "Erro ao excluir receita." },
      { status: 503 }
    );
  }
}
