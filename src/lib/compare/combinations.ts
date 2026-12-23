import "server-only";
import { z } from "zod";
import { prisma, ensureSqlitePragmas } from "@/lib/db";
import { getAppConfig } from "@/lib/config/app-config";
import {
  generateDosageCombinations,
  type CombinationCandidate,
} from "./combination-engine";
import {
  fromCanonicalMass,
  normalizeIngredient,
  roundFixed4,
  toCanonicalDosage,
} from "./units";

const STALE_DAYS = 60;

export const createCombinationSchema = z.object({
  targetItemId: z.string().trim().min(1, "Selecione o medicamento alvo."),
  label: z.string().trim().max(120).optional().nullable(),
  approvedByNote: z
    .string()
    .trim()
    .max(300)
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null)),
  parts: z
    .array(
      z.object({
        componentItemId: z.string().trim().min(1),
        quantityPerDose: z.coerce.number().positive(),
      })
    )
    .min(1, "Informe ao menos uma apresentação.")
    .max(3, "Máximo de 3 apresentações na combinação."),
});

export async function getCombinationsForTarget(
  targetItemId: string,
  toleranceOverride?: number | null
) {
  await ensureSqlitePragmas();
  const [target, cfg] = await Promise.all([
    prisma.item.findUnique({ where: { id: targetItemId } }),
    getAppConfig(),
  ]);
  if (!target) return null;

  const tolerancePct =
    toleranceOverride !== undefined && toleranceOverride !== null
      ? Math.max(0, toleranceOverride)
      : target.dosageTolerancePct ?? cfg.dosageTolerancePct;

  const allActiveItems = await prisma.item.findMany({
    where: { isArchived: false },
    include: {
      priceEntries: {
        where: { isVoided: false },
        orderBy: [{ observedAt: "desc" }, { createdAt: "desc" }],
        take: 10,
        include: { store: { select: { name: true } } },
      },
    },
  });

  const targetIng = normalizeIngredient(target.activeIngredient);
  const sameIngredient = allActiveItems.filter(
    (i) => normalizeIngredient(i.activeIngredient) === targetIng
  );

  const candidates: CombinationCandidate[] = [];
  const missingPriceItems: Array<{ id: string; name: string }> = [];

  for (const item of sameIngredient) {
    if (!item.dosageValue || !item.dosageUnit) continue;
    const validPrices = item.priceEntries;
    if (validPrices.length === 0) {
      missingPriceItems.push({ id: item.id, name: item.name });
      continue;
    }
    let best = validPrices[0];
    for (const p of validPrices) {
      if (p.pricePerDose < best.pricePerDose) best = p;
    }
    candidates.push({
      id: item.id,
      name: item.name,
      activeIngredient: item.activeIngredient,
      dosageValue: item.dosageValue,
      dosageUnit: item.dosageUnit,
      allowHalfPill: item.allowHalfPill,
      pricePerDose: roundFixed4(best.pricePerDose),
      storeName: best.store.name,
      observedAt: best.observedAt.toISOString(),
    });
  }

  const automaticSuggestions =
    target.dosageValue && target.dosageUnit
      ? generateDosageCombinations({
          targetItemId: target.id,
          targetIngredient: target.activeIngredient,
          targetDosageValue: target.dosageValue,
          targetDosageUnit: target.dosageUnit,
          tolerancePct,
          candidates,
        }).map((sug) => {
          const isStale = sug.parts.some((p) => {
            const cand = candidates.find((c) => c.id === p.itemId);
            if (!cand) return false;
            return (
              Date.now() - new Date(cand.observedAt).getTime() >
              STALE_DAYS * 86_400_000
            );
          });
          return { ...sug, isStaleQuote: isStale };
        })
      : [];

  const saved = await prisma.approvedCombination.findMany({
    where: { targetItemId },
    orderBy: [{ isActive: "desc" }, { createdAt: "desc" }],
    include: {
      parts: {
        include: {
          componentItem: {
            include: {
              priceEntries: {
                where: { isVoided: false },
                orderBy: { pricePerDose: "asc" },
                take: 1,
                include: { store: { select: { name: true } } },
              },
            },
          },
        },
      },
    },
  });

  const approvedCombinations = saved.map((c) => {
    let totalCostPerDose: number | null = 0;
    const parts = c.parts.map((pt) => {
      const best = pt.componentItem.priceEntries[0] ?? null;
      if (!best) totalCostPerDose = null;
      else if (totalCostPerDose !== null) {
        totalCostPerDose = roundFixed4(
          totalCostPerDose + best.pricePerDose * pt.quantityPerDose
        );
      }
      return {
        itemId: pt.componentItemId,
        itemName: pt.componentItem.name,
        quantityPerDose: pt.quantityPerDose,
        dosageValue: pt.componentItem.dosageValue,
        dosageUnit: pt.componentItem.dosageUnit,
        storeName: best?.store.name ?? null,
      };
    });

    return {
      id: c.id,
      targetItemId: c.targetItemId,
      label: c.label,
      totalDosageValue: c.totalDosageValue,
      dosageUnit: c.dosageUnit,
      deviationPct: c.deviationPct,
      approvedByNote: c.approvedByNote,
      isActive: c.isActive,
      totalCostPerDose,
      parts,
      createdAt: c.createdAt.toISOString(),
    };
  });

  return {
    target: {
      id: target.id,
      name: target.name,
      activeIngredient: target.activeIngredient,
      dosageValue: target.dosageValue,
      dosageUnit: target.dosageUnit,
    },
    tolerancePctUsed: tolerancePct,
    approvedCombinations,
    automaticSuggestions,
    missingPriceItems,
  };
}

export async function createApprovedCombination(raw: unknown) {
  const parsed = createCombinationSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false as const,
      status: 400 as const,
      message: parsed.error.issues[0]?.message ?? "Dados da combinação inválidos.",
    };
  }

  await ensureSqlitePragmas();
  const target = await prisma.item.findUnique({
    where: { id: parsed.data.targetItemId },
  });
  if (!target || !target.dosageValue || !target.dosageUnit) {
    return {
      ok: false as const,
      status: 400 as const,
      message: "Medicamento alvo não encontrado ou sem dosagem cadastrada.",
    };
  }

  const targetCanon = toCanonicalDosage(target.dosageValue, target.dosageUnit);
  if (!targetCanon) {
    return {
      ok: false as const,
      status: 400 as const,
      message: "Unidade de dosagem do item alvo inválida.",
    };
  }

  const targetIng = normalizeIngredient(target.activeIngredient);
  const compIds = parsed.data.parts.map((p) => p.componentItemId);
  const compItems = await prisma.item.findMany({
    where: { id: { in: compIds } },
  });
  const compMap = new Map(compItems.map((i) => [i.id, i]));

  let totalCanon = 0;
  const labelParts: string[] = [];

  for (const part of parsed.data.parts) {
    const comp = compMap.get(part.componentItemId);
    if (!comp) {
      return {
        ok: false as const,
        status: 400 as const,
        message: "Apresentação componente não encontrada.",
      };
    }
    if (normalizeIngredient(comp.activeIngredient) !== targetIng) {
      return {
        ok: false as const,
        status: 400 as const,
        message:
          "Combinações só podem unir itens com o mesmo princípio ativo.",
      };
    }
    const compCanon = toCanonicalDosage(comp.dosageValue ?? 0, comp.dosageUnit);
    if (!compCanon || compCanon.family !== targetCanon.family) {
      return {
        ok: false as const,
        status: 400 as const,
        message: "Unidades de dosagem incompatíveis na combinação.",
      };
    }
    totalCanon += compCanon.canonicalValue * part.quantityPerDose;
    labelParts.push(
      part.quantityPerDose === 1
        ? `${comp.dosageValue}${comp.dosageUnit}`
        : `${part.quantityPerDose}x ${comp.dosageValue}${comp.dosageUnit}`
    );
  }

  const totalDosageValue =
    targetCanon.family === "MASS"
      ? fromCanonicalMass(totalCanon, target.dosageUnit)
      : roundFixed4(totalCanon);
  const deviationPct =
    Math.round(
      ((totalCanon - targetCanon.canonicalValue) / targetCanon.canonicalValue) *
        10000
    ) / 100;

  const created = await prisma.approvedCombination.create({
    data: {
      targetItemId: target.id,
      label: parsed.data.label?.trim() || labelParts.join(" + "),
      totalDosageValue,
      dosageUnit: target.dosageUnit,
      deviationPct,
      approvedByNote: parsed.data.approvedByNote ?? null,
      parts: {
        create: parsed.data.parts.map((p) => ({
          componentItemId: p.componentItemId,
          quantityPerDose: p.quantityPerDose,
        })),
      },
    },
  });

  return { ok: true as const, id: created.id };
}
