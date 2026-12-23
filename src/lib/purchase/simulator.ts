import "server-only";
import { z } from "zod";
import { prisma, ensureSqlitePragmas } from "@/lib/db";
import { getAppConfig } from "@/lib/config/app-config";
import { getStockAlertsAndCoverage } from "@/lib/stock/alerts";
import { computeExpectedAverageDailyRate } from "@/lib/stock/regimen-math";
import { classifyBuyTiming } from "./buy-timing";
import {
  solvePurchaseBasket,
  type SolverItemInput,
  type SolverQuoteOption,
  type SolverStoreOverride,
} from "./solver";

export async function suggestPurchaseItems(horizonDays = 30) {
  await ensureSqlitePragmas();
  const [stockData, items, cfg] = await Promise.all([
    getStockAlertsAndCoverage(),
    prisma.item.findMany({
      where: { isArchived: false },
      include: {
        profile: { select: { name: true } },
        regimens: {
          where: { isActive: true },
          take: 1,
          orderBy: { createdAt: "desc" },
        },
        priceEntries: {
          where: { isVoided: false },
          orderBy: [{ observedAt: "desc" }, { createdAt: "desc" }],
          take: 20,
        },
        approvedCombinations: {
          where: { isActive: true },
          include: {
            parts: { include: { componentItem: { select: { name: true } } } },
          },
        },
      },
      orderBy: { name: "asc" },
    }),
    getAppConfig(),
  ]);

  const suggested: Array<{
    itemId: string;
    itemName: string;
    profileName: string;
    activeBalance: number;
    coverageDays: number | null;
    recommendedUnits: number;
    signal: "COMPRAR_AGORA" | "BOM_PRECO" | "AGUARDAR";
    signalReason: string;
    isUrgent: boolean;
    hasApprovedCombination: boolean;
  }> = [];

  for (const item of items) {
    const summary = stockData.itemSummaries[item.id];
    const activeBalance = summary?.activeBalance ?? 0;
    const coverageDays = summary?.coverageDays ?? null;
    const isBelowMinimum = summary?.isBelowMinimum ?? false;

    const regimen = item.regimens[0] ?? null;
    const dailyRate = regimen ? computeExpectedAverageDailyRate(regimen) : 0;

    const needsRestock =
      isBelowMinimum ||
      (coverageDays !== null && coverageDays < horizonDays) ||
      (item.minStockUnits > 0 && activeBalance <= item.minStockUnits);

    const paid = item.priceEntries.filter((e) => e.entryKind === "PAGO");
    const avgPaid =
      paid.length > 0
        ? paid.reduce((acc, e) => acc + e.pricePerDose, 0) / paid.length
        : null;
    let lowestRecent: number | null = null;
    for (const p of item.priceEntries) {
      if (lowestRecent === null || p.pricePerDose < lowestRecent) {
        lowestRecent = p.pricePerDose;
      }
    }

    const timing = classifyBuyTiming({
      coverageDays,
      isBelowMinimum,
      lowestRecentPerDose: lowestRecent,
      averagePaidPerDose: avgPaid,
    });

    const targetUnits =
      dailyRate > 0
        ? Math.max(1, Math.ceil(horizonDays * dailyRate - activeBalance))
        : Math.max(1, Math.ceil(item.minStockUnits - activeBalance));

    if (needsRestock || timing.signal === "BOM_PRECO") {
      suggested.push({
        itemId: item.id,
        itemName: item.name,
        profileName: item.profile.name,
        activeBalance,
        coverageDays,
        recommendedUnits: Math.max(1, targetUnits),
        signal: timing.signal,
        signalReason: timing.reason,
        isUrgent: needsRestock,
        hasApprovedCombination: item.approvedCombinations.length > 0,
      });
    }
  }

  return {
    defaultCep: cfg.defaultCep,
    horizonDays,
    suggested,
  };
}

export const runSimulationSchema = z.object({
  items: z
    .array(
      z.object({
        itemId: z.string().trim().min(1),
        unitsNeeded: z.coerce.number().positive(),
      })
    )
    .min(1, "Adicione ao menos 1 item na simulação."),
  storeOverrides: z
    .record(
      z.string(),
      z.object({
        pickup: z.boolean().optional(),
        shippingBrl: z.coerce.number().min(0).optional(),
      })
    )
    .optional(),
});

export async function runPurchaseSimulation(raw: unknown) {
  const parsed = runSimulationSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false as const,
      status: 400 as const,
      message: parsed.error.issues[0]?.message ?? "Dados da simulação inválidos.",
    };
  }

  await ensureSqlitePragmas();
  const itemIds = parsed.data.items.map((i) => i.itemId);
  const [stores, dbItems] = await Promise.all([
    prisma.store.findMany({
      where: { isActive: true },
      orderBy: { name: "asc" },
    }),
    prisma.item.findMany({
      where: { id: { in: itemIds } },
      include: {
        priceEntries: {
          where: { isVoided: false },
          orderBy: [{ observedAt: "desc" }, { createdAt: "desc" }],
        },
      },
    }),
  ]);

  const itemMap = new Map(dbItems.map((i) => [i.id, i]));
  const solverItems: SolverItemInput[] = [];

  for (const reqItem of parsed.data.items) {
    const dbItem = itemMap.get(reqItem.itemId);
    if (!dbItem) continue;

    // Best (lowest pricePerDose) valid quote per store
    const quotesByStore: Record<string, SolverQuoteOption> = {};
    for (const p of dbItem.priceEntries) {
      const existing = quotesByStore[p.storeId];
      if (!existing || p.pricePerDose < existing.unitPriceBrl) {
        quotesByStore[p.storeId] = {
          storeId: p.storeId,
          priceEntryId: p.id,
          unitPriceBrl: p.pricePerDose,
          unitsPerPack: p.quantityPerPack * p.packCount,
          packPriceBrl: p.totalPriceBrl,
          productUrl: p.productUrl,
        };
      }
    }

    solverItems.push({
      itemId: dbItem.id,
      itemName: dbItem.name,
      unitsNeeded: reqItem.unitsNeeded,
      quotesByStore,
    });
  }

  const solverResult = solvePurchaseBasket({
    items: solverItems,
    stores: stores.map((s) => ({
      id: s.id,
      name: s.name,
      defaultShippingBrl: s.defaultShippingBrl,
      freeShippingThresholdBrl: s.freeShippingThresholdBrl,
      supportsFreePickup: s.supportsFreePickup,
    })),
    storeOverrides: parsed.data.storeOverrides as
      | Record<string, SolverStoreOverride>
      | undefined,
  });

  return { ok: true as const, ...solverResult };
}
