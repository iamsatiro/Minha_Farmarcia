import "server-only";
import { prisma, ensureSqlitePragmas } from "@/lib/db";
import { roundFixed4 } from "./units";

const STALE_DAYS = 60;

function isStaleObservedAt(observedAt: Date): boolean {
  return Date.now() - observedAt.getTime() > STALE_DAYS * 86_400_000;
}

export interface ComparedMedicationOption {
  itemId: string;
  name: string;
  brand: string | null;
  drugType: string;
  dosageValue: number | null;
  dosageUnit: string | null;
  latestPerDose: number | null;
  averagePaidPerDose: number | null;
  lowestPerDose: number | null;
  lowestStoreName: string | null;
  latestStoreName: string | null;
  latestObservedAt: string | null;
  isStaleQuote: boolean;
  monthlySavingsBrl: number | null;
  savingsPct: number | null;
}

export async function compareMedicationsForTarget(targetItemId: string) {
  await ensureSqlitePragmas();

  const target = await prisma.item.findUnique({
    where: { id: targetItemId },
    include: {
      referenceItem: true,
    },
  });
  if (!target) return null;

  // Root reference item: either target itself or target.referenceItem
  const rootRefId = target.referenceItemId ?? target.id;
  const relatedItems = await prisma.item.findMany({
    where: {
      isArchived: false,
      OR: [{ id: rootRefId }, { referenceItemId: rootRefId }],
    },
    include: {
      priceEntries: {
        where: { isVoided: false },
        orderBy: [{ observedAt: "desc" }, { createdAt: "desc" }],
        include: { store: { select: { name: true } } },
      },
    },
  });

  function buildOption(
    item: (typeof relatedItems)[number],
    baselinePerDose: number | null
  ): ComparedMedicationOption {
    const valid = item.priceEntries;
    const latest = valid[0] ?? null;
    const paid = valid.filter((e) => e.entryKind === "PAGO");
    const avgPaid =
      paid.length > 0
        ? roundFixed4(
            paid.reduce((acc, e) => acc + e.pricePerDose, 0) / paid.length
          )
        : null;

    let lowest = valid[0] ?? null;
    for (const e of valid) {
      if (lowest && e.pricePerDose < lowest.pricePerDose) lowest = e;
    }

    const activePrice = lowest?.pricePerDose ?? latest?.pricePerDose ?? null;
    let monthlySavingsBrl: number | null = null;
    let savingsPct: number | null = null;

    if (
      baselinePerDose &&
      baselinePerDose > 0 &&
      activePrice !== null &&
      item.id !== rootRefId
    ) {
      monthlySavingsBrl = Math.round((baselinePerDose - activePrice) * 30 * 100) / 100;
      savingsPct =
        Math.round(((baselinePerDose - activePrice) / baselinePerDose) * 1000) /
        10;
    }

    return {
      itemId: item.id,
      name: item.name,
      brand: item.brand,
      drugType: item.drugType,
      dosageValue: item.dosageValue,
      dosageUnit: item.dosageUnit,
      latestPerDose: latest ? roundFixed4(latest.pricePerDose) : null,
      averagePaidPerDose: avgPaid,
      lowestPerDose: lowest ? roundFixed4(lowest.pricePerDose) : null,
      lowestStoreName: lowest?.store.name ?? null,
      latestStoreName: latest?.store.name ?? null,
      latestObservedAt: latest ? latest.observedAt.toISOString() : null,
      isStaleQuote: latest ? isStaleObservedAt(latest.observedAt) : false,
      monthlySavingsBrl,
      savingsPct,
    };
  }

  const rootItem = relatedItems.find((i) => i.id === rootRefId) ?? null;
  const rootOpt = rootItem ? buildOption(rootItem, null) : null;
  const baseline =
    rootOpt?.averagePaidPerDose ??
    rootOpt?.lowestPerDose ??
    rootOpt?.latestPerDose ??
    null;

  const options = relatedItems
    .map((item) => buildOption(item, baseline))
    .sort((a, b) => {
      const pa = a.lowestPerDose ?? Number.POSITIVE_INFINITY;
      const pb = b.lowestPerDose ?? Number.POSITIVE_INFINITY;
      return pa - pb;
    });

  return {
    target: {
      id: target.id,
      name: target.name,
      activeIngredient: target.activeIngredient,
      dosageValue: target.dosageValue,
      dosageUnit: target.dosageUnit,
    },
    referenceBaselinePerDose: baseline,
    options,
  };
}
