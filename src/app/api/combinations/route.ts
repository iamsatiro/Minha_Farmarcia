import { NextRequest, NextResponse } from "next/server";
import { prisma, ensureSqlitePragmas } from "@/lib/db";
import { createApprovedCombination } from "@/lib/compare/combinations";
import { logger } from "@/lib/logger";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    await ensureSqlitePragmas();
    const targetItemId = req.nextUrl.searchParams.get("targetItemId");
    const rows = await prisma.approvedCombination.findMany({
      where: targetItemId ? { targetItemId } : undefined,
      orderBy: [{ isActive: "desc" }, { createdAt: "desc" }],
      include: {
        parts: { include: { componentItem: { select: { name: true } } } },
      },
    });
    return NextResponse.json(rows, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    logger.error({
      event: "combinations_list_failed",
      message: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json(
      { error: "Erro ao listar combinações." },
      { status: 503 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const result = await createApprovedCombination(body);
    if (!result.ok) {
      return NextResponse.json(
        { error: result.message },
        { status: result.status }
      );
    }
    return NextResponse.json({ id: result.id }, { status: 201 });
  } catch (error) {
    logger.error({
      event: "combination_create_failed",
      message: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json(
      { error: "Erro ao salvar combinação pré-aprovada." },
      { status: 503 }
    );
  }
}
