import { NextRequest, NextResponse } from "next/server";
import { prisma, ensureSqlitePragmas } from "@/lib/db";
import { logger } from "@/lib/logger";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await req.json().catch(() => ({}));
    await ensureSqlitePragmas();
    const existing = await prisma.approvedCombination.findUnique({
      where: { id },
    });
    if (!existing) {
      return NextResponse.json(
        { error: "Combinação não encontrada." },
        { status: 404 }
      );
    }

    await prisma.approvedCombination.update({
      where: { id },
      data: {
        ...(typeof body.isActive === "boolean" ? { isActive: body.isActive } : {}),
        ...(typeof body.label === "string" && body.label.trim()
          ? { label: body.label.trim() }
          : {}),
        ...(body.approvedByNote !== undefined
          ? {
              approvedByNote:
                typeof body.approvedByNote === "string" &&
                body.approvedByNote.trim()
                  ? body.approvedByNote.trim()
                  : null,
            }
          : {}),
      },
    });
    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (error) {
    logger.error({
      event: "combination_update_failed",
      message: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json(
      { error: "Erro ao atualizar combinação." },
      { status: 503 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    await ensureSqlitePragmas();
    const existing = await prisma.approvedCombination.findUnique({
      where: { id },
    });
    if (!existing) {
      return NextResponse.json(
        { error: "Combinação não encontrada." },
        { status: 404 }
      );
    }
    await prisma.approvedCombination.delete({ where: { id } });
    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (error) {
    logger.error({
      event: "combination_delete_failed",
      message: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json(
      { error: "Erro ao remover combinação." },
      { status: 503 }
    );
  }
}
