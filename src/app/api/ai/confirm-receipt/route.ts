import { NextRequest, NextResponse } from "next/server";
import { hasValidHumanSession } from "@/lib/ai/auth-guard";
import { confirmReceiptSchema } from "@/lib/ai/schemas";
import { prisma as db } from "@/lib/db";
import { logger } from "@/lib/logger";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const authorized = await hasValidHumanSession(req);
  if (!authorized) {
    return NextResponse.json(
      { error: "Sessão humana obrigatória." },
      { status: 401 }
    );
  }

  try {
    const body = await req.json().catch(() => null);
    const parsed = confirmReceiptSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Dados inválidos para confirmação da nota fiscal." },
        { status: 400 }
      );
    }

    const { storeId, purchaseDate, lines } = parsed.data;
    const observedAt = purchaseDate ? new Date(`${purchaseDate}T12:00:00Z`) : new Date();
    const safeObservedAt = Number.isNaN(observedAt.getTime()) ? new Date() : observedAt;

    const store = await db.store.findUnique({ where: { id: storeId } });
    if (!store) {
      return NextResponse.json({ error: "Loja não encontrada." }, { status: 404 });
    }

    const itemIds = Array.from(new Set(lines.map((l) => l.itemId)));
    const items = await db.item.findMany({
      where: { id: { in: itemIds } },
      select: { id: true },
    });
    const validIds = new Set(items.map((i) => i.id));
    if (itemIds.some((id) => !validIds.has(id))) {
      return NextResponse.json(
        { error: "Um ou mais itens vinculados não foram encontrados." },
        { status: 404 }
      );
    }

    const result = await db.$transaction(async (tx) => {
      let createdLots = 0;
      let createdPriceEntries = 0;

      for (const line of lines) {
        const totalUnits = line.quantityPacks * line.unitsPerPack;
        const unitCost = totalUnits > 0 ? line.totalPriceBrl / totalUnits : 0;
        const expiryDate = new Date(`${line.expiryDate}T12:00:00Z`);

        const lot = await tx.stockLot.create({
          data: {
            itemId: line.itemId,
            lotCode: line.lotCode?.trim() || null,
            expiryDate: Number.isNaN(expiryDate.getTime())
              ? new Date(Date.now() + 365 * 86400 * 1000)
              : expiryDate,
            initialQuantity: totalUnits,
            remainingQuantity: totalUnits,
            unitCost,
            status: "ATIVO",
          },
        });
        createdLots += 1;

        await tx.stockMovement.create({
          data: {
            itemId: line.itemId,
            lotId: lot.id,
            type: "ENTRADA",
            quantityDelta: totalUnits,
            reason: `Entrada via nota fiscal (${store.name})`,
          },
        });

        await tx.priceEntry.create({
          data: {
            itemId: line.itemId,
            storeId,
            entryKind: "PAGO",
            source: "GEMINI_VISION",
            observedAt: safeObservedAt,
            totalPriceBrl: line.totalPriceBrl,
            currencyOriginal: "BRL",
            quantityPerPack: line.unitsPerPack,
            packCount: line.quantityPacks,
            dosesPerUnit: 1,
            pricePerPackUnit: unitCost,
            pricePerDose: unitCost,
            notes: `Importado de nota fiscal (${store.name})`,
          },
        });
        createdPriceEntries += 1;
      }

      return { createdLots, createdPriceEntries };
    });

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    logger.error({
      event: "ai_confirm_receipt_failed",
      message: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json(
      { error: "Erro ao salvar lotes e cotações da nota fiscal." },
      { status: 500 }
    );
  }
}
