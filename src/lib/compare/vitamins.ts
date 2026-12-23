import "server-only";
import { z } from "zod";
import { prisma, ensureSqlitePragmas } from "@/lib/db";
import {
  normalizeTextKey,
  rankVitaminsByNutrientUnit,
} from "./units";

export const createNutrientSchema = z.object({
  itemId: z.string().trim().min(1, "Item obrigatório."),
  displayName: z
    .string()
    .trim()
    .min(1, "Informe o nome do nutriente.")
    .max(80),
  amountPerDose: z.coerce
    .number()
    .positive("Informe a quantidade por dose (> 0).")
    .nullable()
    .optional(),
  amountUnit: z
    .string()
    .trim()
    .max(20)
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null)),
  dailyValuePct: z.preprocess(
    (v) => (v === "" || v === undefined || v === null ? null : v),
    z.coerce.number().min(0).nullable().optional()
  ),
  servingSizeLabel: z
    .string()
    .trim()
    .max(60)
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null)),
});

export async function listItemNutrients(itemId: string) {
  await ensureSqlitePragmas();
  const rows = await prisma.vitaminNutrient.findMany({
    where: { itemId },
    orderBy: { displayName: "asc" },
  });
  return rows.map((r) => ({
    id: r.id,
    itemId: r.itemId,
    nutrientName: r.nutrientName,
    displayName: r.displayName,
    amountPerDose: r.amountPerDose,
    amountUnit: r.amountUnit,
    dailyValuePct: r.dailyValuePct,
    servingSizeLabel: r.servingSizeLabel,
  }));
}

export async function createItemNutrient(raw: unknown) {
  const parsed = createNutrientSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false as const,
      status: 400 as const,
      message: parsed.error.issues[0]?.message ?? "Dados do nutriente inválidos.",
    };
  }

  await ensureSqlitePragmas();
  const item = await prisma.item.findUnique({ where: { id: parsed.data.itemId } });
  if (!item) {
    return { ok: false as const, status: 404 as const, message: "Item não encontrado." };
  }

  const created = await prisma.vitaminNutrient.create({
    data: {
      itemId: parsed.data.itemId,
      nutrientName: normalizeTextKey(parsed.data.displayName),
      displayName: parsed.data.displayName,
      amountPerDose: parsed.data.amountPerDose ?? null,
      amountUnit: parsed.data.amountUnit ?? null,
      dailyValuePct: parsed.data.dailyValuePct ?? null,
      servingSizeLabel: parsed.data.servingSizeLabel ?? null,
    },
  });

  return { ok: true as const, id: created.id };
}

export async function deleteItemNutrient(id: string) {
  await ensureSqlitePragmas();
  const existing = await prisma.vitaminNutrient.findUnique({ where: { id } });
  if (!existing) {
    return { ok: false as const, status: 404 as const, message: "Nutriente não encontrado." };
  }
  await prisma.vitaminNutrient.delete({ where: { id } });
  return { ok: true as const };
}

export async function compareVitaminsByNutrient(nutrientKeyRaw?: string | null) {
  await ensureSqlitePragmas();
  const allNutrients = await prisma.vitaminNutrient.findMany({
    where: { item: { isArchived: false } },
    include: {
      item: {
        include: {
          priceEntries: {
            where: { isVoided: false },
            orderBy: { pricePerDose: "asc" },
            take: 1,
            include: { store: { select: { name: true } } },
          },
          vitaminNutrients: {
            orderBy: { displayName: "asc" },
          },
        },
      },
    },
  });

  const availableMap = new Map<string, string>();
  for (const n of allNutrients) {
    if (!availableMap.has(n.nutrientName)) {
      availableMap.set(n.nutrientName, n.displayName);
    }
  }
  const availableNutrients = Array.from(availableMap.entries())
    .map(([key, label]) => ({ key, label }))
    .sort((a, b) => a.label.localeCompare(b.label));

  const selectedKey =
    nutrientKeyRaw && availableMap.has(nutrientKeyRaw)
      ? nutrientKeyRaw
      : availableNutrients[0]?.key ?? null;

  if (!selectedKey) {
    return {
      availableNutrients,
      selectedNutrient: null,
      scaleLabel: "",
      rankedItems: [],
    };
  }

  const matching = allNutrients.filter((n) => n.nutrientName === selectedKey);
  const rankInputs = matching
    .map((n) => {
      const bestPrice = n.item.priceEntries[0];
      if (!bestPrice || !n.amountPerDose || !n.amountUnit) return null;
      return {
        itemId: n.itemId,
        itemName: n.item.name,
        amountPerDose: n.amountPerDose,
        amountUnit: n.amountUnit,
        pricePerDose: bestPrice.pricePerDose,
        dailyValuePct: n.dailyValuePct,
      };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const { scaleLabel, ranked } = rankVitaminsByNutrientUnit(rankInputs);

  const rankedItems = ranked.map((r) => {
    const row = matching.find((m) => m.itemId === r.itemId)!;
    const bestPrice = row.item.priceEntries[0]!;
    return {
      ...r,
      storeName: bestPrice.store.name,
      servingSizeLabel: row.servingSizeLabel,
      otherNutrients: row.item.vitaminNutrients
        .filter((on) => on.nutrientName !== selectedKey)
        .map((on) => ({
          displayName: on.displayName,
          amountPerDose: on.amountPerDose,
          amountUnit: on.amountUnit,
          dailyValuePct: on.dailyValuePct,
        })),
    };
  });

  return {
    availableNutrients,
    selectedNutrient: {
      key: selectedKey,
      label: availableMap.get(selectedKey) ?? selectedKey,
    },
    scaleLabel,
    rankedItems,
  };
}
