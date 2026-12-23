import "server-only";
import { z } from "zod";
import { prisma, ensureSqlitePragmas } from "@/lib/db";
import { getAppConfig } from "@/lib/config/app-config";
import { computeUnitPrices, roundPrice4 } from "@/lib/prices/math";
import {
  classifyExpirySeverity,
  getLocalDateString,
  parseLocalDateToUtcMidnight,
} from "@/lib/stock/dates-and-alerts";

export const confirmPurchaseSchema = z.object({
  horizonDays: z.coerce.number().int().min(1).max(365).optional().default(30),
  recommendedStrategy: z.enum(["SINGLE_STORE", "SPLIT_BASKET"]),
  recommendedTotalBrl: z.coerce.number().min(0),
  chosenStrategy: z.enum(["SINGLE_STORE", "SPLIT_BASKET", "MANUAL_OVERRIDE"]),
  actualShippingBrl: z.coerce.number().min(0).optional().default(0),
  overrideReason: z
    .string()
    .trim()
    .max(300)
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null)),
  fulfillmentStatus: z
    .enum(["RECEBIDO", "PENDENTE_ENTREGA"])
    .optional()
    .default("RECEBIDO"),
  items: z
    .array(
      z.object({
        itemId: z.string().trim().min(1),
        storeId: z.string().trim().min(1),
        quantityPacks: z.coerce.number().int().min(1).default(1),
        unitsPerPack: z.coerce.number().positive(),
        subtotalBrl: z.coerce.number().positive(),
        shippingMode: z
          .enum(["DELIVERY", "FREE_PICKUP"])
          .optional()
          .default("DELIVERY"),
        lotCode: z
          .string()
          .trim()
          .max(60)
          .optional()
          .nullable()
          .transform((v) => (v && v.length > 0 ? v : null)),
        expiryDate: z.string().trim().optional().nullable(),
      })
    )
    .min(1, "Inclua ao menos 1 item na confirmação."),
});

export const receiveDecisionSchema = z.object({
  items: z
    .array(
      z.object({
        decisionItemId: z.string().trim().min(1),
        lotCode: z
          .string()
          .trim()
          .max(60)
          .optional()
          .nullable()
          .transform((v) => (v && v.length > 0 ? v : null)),
        expiryDate: z.string().trim().min(10, "Informe a validade."),
      })
    )
    .min(1),
});

export async function confirmPurchaseDecision(raw: unknown) {
  const parsed = confirmPurchaseSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false as const,
      status: 400 as const,
      message: parsed.error.issues[0]?.message ?? "Dados da compra inválidos.",
    };
  }

  await ensureSqlitePragmas();
  const cfg = await getAppConfig();
  const data = parsed.data;
  const todayLocal = getLocalDateString();

  if (data.fulfillmentStatus === "RECEBIDO") {
    for (const it of data.items) {
      if (!it.expiryDate || it.expiryDate.trim().length < 10) {
        return {
          ok: false as const,
          status: 400 as const,
          message:
            "Informe a data de validade de todos os itens recebidos ou marque como PENDENTE_ENTREGA.",
        };
      }
    }
  }

  const actualSubtotal = data.items.reduce((acc, it) => acc + it.subtotalBrl, 0);
  const actualTotalBrl = Math.round((actualSubtotal + data.actualShippingBrl) * 100) / 100;
  const estimatedSavingsBrl =
    data.recommendedTotalBrl > actualTotalBrl
      ? Math.round((data.recommendedTotalBrl - actualTotalBrl) * 100) / 100
      : 0;

  const decisionId = await prisma.$transaction(async (tx) => {
    const decision = await tx.purchaseDecision.create({
      data: {
        cepUsed: cfg.defaultCep,
        horizonDays: data.horizonDays,
        recommendedStrategy: data.recommendedStrategy,
        recommendedTotalBrl: data.recommendedTotalBrl,
        chosenStrategy: data.chosenStrategy,
        actualTotalBrl,
        actualShippingBrl: data.actualShippingBrl,
        overrideReason: data.overrideReason ?? null,
        estimatedSavingsBrl,
        fulfillmentStatus: data.fulfillmentStatus,
      },
    });

    for (const it of data.items) {
      const dbItem = await tx.item.findUnique({
        where: { id: it.itemId },
        select: { dosageValue: true },
      });
      const calc = computeUnitPrices({
        totalPriceBrl: it.subtotalBrl,
        quantityPerPack: it.unitsPerPack,
        packCount: it.quantityPacks,
        dosesPerUnit: 1,
        itemDosageValue: dbItem?.dosageValue,
      });

      const priceEntry = await tx.priceEntry.create({
        data: {
          itemId: it.itemId,
          storeId: it.storeId,
          entryKind: "PAGO",
          source: "MANUAL",
          observedAt: new Date(),
          totalPriceBrl: roundPrice4(it.subtotalBrl),
          quantityPerPack: it.unitsPerPack,
          packCount: it.quantityPacks,
          dosesPerUnit: 1,
          pricePerPackUnit: calc.pricePerPackUnit,
          pricePerDose: calc.pricePerDose,
          unitPriceNormalized: calc.unitPriceNormalized,
          notes: "Compra do Mês confirmada",
        },
      });

      let lotCreatedId: string | null = null;
      if (data.fulfillmentStatus === "RECEBIDO" && it.expiryDate) {
        const expStr = it.expiryDate.slice(0, 10);
        const totalUnits = it.unitsPerPack * it.quantityPacks;
        const { severity } = classifyExpirySeverity(expStr, todayLocal);

        const lot = await tx.stockLot.create({
          data: {
            itemId: it.itemId,
            lotCode: it.lotCode ?? null,
            expiryDate: parseLocalDateToUtcMidnight(expStr),
            initialQuantity: totalUnits,
            remainingQuantity: totalUnits,
            unitCost: calc.pricePerPackUnit,
            sourcePurchaseId: decision.id,
            status: severity === "VENCIDO" ? "VENCIDO" : "ATIVO",
          },
        });
        await tx.stockMovement.create({
          data: {
            itemId: it.itemId,
            lotId: lot.id,
            type: "ENTRADA",
            quantityDelta: totalUnits,
            reason: `Compra do Mês (${decision.id.slice(0, 8)})`,
          },
        });
        lotCreatedId = lot.id;
      }

      await tx.purchaseDecisionItem.create({
        data: {
          decisionId: decision.id,
          itemId: it.itemId,
          storeId: it.storeId,
          priceEntryId: priceEntry.id,
          quantityPacks: it.quantityPacks,
          unitsPerPack: it.unitsPerPack,
          unitPriceBrl: calc.pricePerDose,
          subtotalBrl: it.subtotalBrl,
          shippingMode: it.shippingMode,
          lotCreatedId,
        },
      });
    }

    return decision.id;
  });

  return { ok: true as const, id: decisionId };
}

export async function receivePendingDecision(decisionId: string, raw: unknown) {
  const parsed = receiveDecisionSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false as const,
      status: 400 as const,
      message: parsed.error.issues[0]?.message ?? "Dados de recebimento inválidos.",
    };
  }

  await ensureSqlitePragmas();
  const decision = await prisma.purchaseDecision.findUnique({
    where: { id: decisionId },
    include: { items: true },
  });
  if (!decision) {
    return { ok: false as const, status: 404 as const, message: "Pedido não encontrado." };
  }
  if (decision.fulfillmentStatus === "RECEBIDO") {
    return {
      ok: false as const,
      status: 400 as const,
      message: "Este pedido já foi marcado como recebido.",
    };
  }

  const todayLocal = getLocalDateString();
  const itemById = new Map(decision.items.map((i) => [i.id, i]));

  await prisma.$transaction(async (tx) => {
    for (const reqItem of parsed.data.items) {
      const decItem = itemById.get(reqItem.decisionItemId);
      if (!decItem || decItem.lotCreatedId) continue;

      const expStr = reqItem.expiryDate.slice(0, 10);
      const totalUnits = decItem.unitsPerPack * decItem.quantityPacks;
      const { severity } = classifyExpirySeverity(expStr, todayLocal);

      const lot = await tx.stockLot.create({
        data: {
          itemId: decItem.itemId,
          lotCode: reqItem.lotCode ?? null,
          expiryDate: parseLocalDateToUtcMidnight(expStr),
          initialQuantity: totalUnits,
          remainingQuantity: totalUnits,
          unitCost: decItem.unitPriceBrl,
          sourcePurchaseId: decision.id,
          status: severity === "VENCIDO" ? "VENCIDO" : "ATIVO",
        },
      });
      await tx.stockMovement.create({
        data: {
          itemId: decItem.itemId,
          lotId: lot.id,
          type: "ENTRADA",
          quantityDelta: totalUnits,
          reason: `Recebimento pedido ${decision.id.slice(0, 8)}`,
        },
      });
      await tx.purchaseDecisionItem.update({
        where: { id: decItem.id },
        data: { lotCreatedId: lot.id },
      });
    }

    await tx.purchaseDecision.update({
      where: { id: decisionId },
      data: { fulfillmentStatus: "RECEBIDO" },
    });
  });

  return { ok: true as const };
}

export async function listPurchaseDecisionsAndInsights() {
  await ensureSqlitePragmas();
  const decisions = await prisma.purchaseDecision.findMany({
    orderBy: { decidedAt: "desc" },
    take: 50,
    include: {
      items: {
        include: {
          item: { select: { name: true } },
          store: { select: { name: true } },
        },
      },
    },
  });

  const totalSpentBrl =
    Math.round(decisions.reduce((acc, d) => acc + d.actualTotalBrl, 0) * 100) /
    100;
  const totalEstimatedSavingsBrl =
    Math.round(
      decisions.reduce((acc, d) => acc + d.estimatedSavingsBrl, 0) * 100
    ) / 100;
  const followedRecommendedCount = decisions.filter(
    (d) => d.chosenStrategy === d.recommendedStrategy
  ).length;
  const adherencePct =
    decisions.length > 0
      ? Math.round((followedRecommendedCount / decisions.length) * 100)
      : 100;
  const pendingDeliveries = decisions.filter(
    (d) => d.fulfillmentStatus === "PENDENTE_ENTREGA"
  );

  return {
    summary: {
      decisionsCount: decisions.length,
      totalSpentBrl,
      totalEstimatedSavingsBrl,
      adherencePct,
      pendingDeliveriesCount: pendingDeliveries.length,
    },
    pendingDeliveries: pendingDeliveries.map((d) => ({
      id: d.id,
      decidedAt: d.decidedAt.toISOString(),
      actualTotalBrl: d.actualTotalBrl,
      items: d.items.map((it) => ({
        id: it.id,
        itemId: it.itemId,
        itemName: it.item.name,
        storeName: it.store.name,
        quantityPacks: it.quantityPacks,
        unitsPerPack: it.unitsPerPack,
      })),
    })),
    decisions: decisions.map((d) => ({
      id: d.id,
      decidedAt: d.decidedAt.toISOString(),
      horizonDays: d.horizonDays,
      recommendedStrategy: d.recommendedStrategy,
      recommendedTotalBrl: d.recommendedTotalBrl,
      chosenStrategy: d.chosenStrategy,
      actualTotalBrl: d.actualTotalBrl,
      actualShippingBrl: d.actualShippingBrl,
      estimatedSavingsBrl: d.estimatedSavingsBrl,
      overrideReason: d.overrideReason,
      fulfillmentStatus: d.fulfillmentStatus,
      items: d.items.map((it) => ({
        id: it.id,
        itemName: it.item.name,
        storeName: it.store.name,
        quantityPacks: it.quantityPacks,
        unitsPerPack: it.unitsPerPack,
        subtotalBrl: it.subtotalBrl,
        shippingMode: it.shippingMode,
      })),
    })),
  };
}
