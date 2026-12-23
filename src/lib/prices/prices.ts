import "server-only";
import { z } from "zod";
import { prisma, ensureSqlitePragmas } from "@/lib/db";
import {
  computeItemPriceStats,
  computeUnitPrices,
  ENTRY_KINDS,
  isValidHttpOrHttpsUrl,
  PRICE_SOURCES,
  roundPrice4,
} from "./math";

function emptyToNull(v: unknown): unknown {
  if (v === undefined) return undefined;
  if (v === null) return null;
  if (typeof v === "string" && v.trim() === "") return null;
  return typeof v === "string" ? v.trim() : v;
}

const optionalProductUrlSchema = z.preprocess(
  emptyToNull,
  z
    .string()
    .refine(isValidHttpOrHttpsUrl, "URL do produto deve iniciar com http:// ou https://.")
    .nullable()
);

export const priceEntryCreateSchema = z.object({
  itemId: z.string().trim().min(1, "Selecione um item."),
  storeId: z.string().trim().min(1, "Selecione uma loja."),
  entryKind: z.enum(ENTRY_KINDS).optional().default("COTACAO"),
  source: z.enum(PRICE_SOURCES).optional().default("MANUAL"),
  observedAt: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v && v.length > 0 ? new Date(v) : new Date()))
    .refine((d) => !Number.isNaN(d.getTime()), "Data inválida."),
  totalPriceBrl: z.coerce
    .number()
    .positive("O preço total em R$ deve ser maior que zero.")
    .max(1_000_000, "Preço inválido."),
  shippingItemBrl: z.preprocess(
    emptyToNull,
    z.coerce.number().min(0).nullable().optional()
  ),
  currencyOriginal: z.preprocess(
    emptyToNull,
    z.string().max(10).nullable().optional()
  ),
  priceOriginal: z.preprocess(
    emptyToNull,
    z.coerce.number().positive().nullable().optional()
  ),
  fxRateUsed: z.preprocess(
    emptyToNull,
    z.coerce.number().positive().nullable().optional()
  ),
  quantityPerPack: z.coerce
    .number()
    .positive("A quantidade por embalagem deve ser maior que zero."),
  packCount: z.coerce
    .number()
    .int()
    .min(1, "Número de caixas deve ser pelo menos 1.")
    .optional()
    .default(1),
  dosesPerUnit: z.coerce
    .number()
    .positive("Doses por unidade deve ser maior que zero.")
    .optional()
    .default(1),
  productUrl: optionalProductUrlSchema.optional().default(null),
  externalRef: z.preprocess(
    emptyToNull,
    z.string().max(120).nullable().optional()
  ),
  notes: z.preprocess(
    emptyToNull,
    z.string().max(500).nullable().optional()
  ),
});

export interface PriceEntryDto {
  id: string;
  itemId: string;
  itemName: string;
  storeId: string;
  storeName: string;
  entryKind: string;
  source: string;
  observedAt: string;
  totalPriceBrl: number;
  shippingItemBrl: number | null;
  currencyOriginal: string | null;
  priceOriginal: number | null;
  fxRateUsed: number | null;
  quantityPerPack: number;
  packCount: number;
  dosesPerUnit: number;
  pricePerPackUnit: number;
  pricePerDose: number;
  unitPriceNormalized: number | null;
  productUrl: string | null;
  externalRef: string | null;
  isVoided: boolean;
  voidReason: string | null;
  notes: string | null;
  createdAt: string;
}

export async function listPriceEntries(filters?: {
  itemId?: string | null;
  storeId?: string | null;
  days?: number | null;
  includeVoided?: boolean;
  limit?: number;
}) {
  await ensureSqlitePragmas();
  const where: Record<string, unknown> = {};
  if (filters?.itemId) where.itemId = filters.itemId;
  if (filters?.storeId) where.storeId = filters.storeId;
  if (!filters?.includeVoided) where.isVoided = false;
  if (filters?.days && filters.days > 0) {
    where.observedAt = {
      gte: new Date(Date.now() - filters.days * 86_400_000),
    };
  }

  const rows = await prisma.priceEntry.findMany({
    where,
    orderBy: [{ observedAt: "desc" }, { createdAt: "desc" }],
    take: filters?.limit ?? 200,
    include: {
      item: { select: { name: true } },
      store: { select: { name: true } },
    },
  });

  const entries: PriceEntryDto[] = rows.map((r) => ({
    id: r.id,
    itemId: r.itemId,
    itemName: r.item.name,
    storeId: r.storeId,
    storeName: r.store.name,
    entryKind: r.entryKind,
    source: r.source,
    observedAt: r.observedAt.toISOString(),
    totalPriceBrl: roundPrice4(r.totalPriceBrl),
    shippingItemBrl: r.shippingItemBrl,
    currencyOriginal: r.currencyOriginal,
    priceOriginal: r.priceOriginal,
    fxRateUsed: r.fxRateUsed,
    quantityPerPack: r.quantityPerPack,
    packCount: r.packCount,
    dosesPerUnit: r.dosesPerUnit,
    pricePerPackUnit: roundPrice4(r.pricePerPackUnit),
    pricePerDose: roundPrice4(r.pricePerDose),
    unitPriceNormalized: r.unitPriceNormalized,
    productUrl: r.productUrl,
    externalRef: r.externalRef,
    isVoided: r.isVoided,
    voidReason: r.voidReason,
    notes: r.notes,
    createdAt: r.createdAt.toISOString(),
  }));

  const stats = computeItemPriceStats(entries);
  return { entries, stats };
}

export async function createPriceEntry(raw: unknown) {
  const parsed = priceEntryCreateSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false as const,
      status: 400 as const,
      message: parsed.error.issues[0]?.message ?? "Dados da cotação inválidos.",
    };
  }

  await ensureSqlitePragmas();
  const [item, store] = await Promise.all([
    prisma.item.findUnique({
      where: { id: parsed.data.itemId },
      select: { id: true, dosageValue: true },
    }),
    prisma.store.findUnique({
      where: { id: parsed.data.storeId },
      select: { id: true },
    }),
  ]);

  if (!item) {
    return { ok: false as const, status: 404 as const, message: "Item não encontrado." };
  }
  if (!store) {
    return { ok: false as const, status: 404 as const, message: "Loja não encontrada." };
  }

  // Idempotency check if externalRef is provided
  if (parsed.data.externalRef) {
    const existingRef = await prisma.priceEntry.findFirst({
      where: {
        storeId: parsed.data.storeId,
        externalRef: parsed.data.externalRef,
      },
      select: { id: true },
    });
    if (existingRef) {
      return { ok: true as const, id: existingRef.id, deduplicated: true };
    }
  }

  const calc = computeUnitPrices({
    totalPriceBrl: parsed.data.totalPriceBrl,
    quantityPerPack: parsed.data.quantityPerPack,
    packCount: parsed.data.packCount,
    dosesPerUnit: parsed.data.dosesPerUnit,
    itemDosageValue: item.dosageValue,
  });

  const created = await prisma.priceEntry.create({
    data: {
      itemId: parsed.data.itemId,
      storeId: parsed.data.storeId,
      entryKind: parsed.data.entryKind,
      source: parsed.data.source,
      observedAt: parsed.data.observedAt,
      totalPriceBrl: roundPrice4(parsed.data.totalPriceBrl),
      shippingItemBrl: parsed.data.shippingItemBrl ?? null,
      currencyOriginal: parsed.data.currencyOriginal ?? null,
      priceOriginal: parsed.data.priceOriginal ?? null,
      fxRateUsed: parsed.data.fxRateUsed ?? null,
      quantityPerPack: parsed.data.quantityPerPack,
      packCount: parsed.data.packCount,
      dosesPerUnit: parsed.data.dosesPerUnit,
      pricePerPackUnit: calc.pricePerPackUnit,
      pricePerDose: calc.pricePerDose,
      unitPriceNormalized: calc.unitPriceNormalized,
      productUrl: parsed.data.productUrl ?? null,
      externalRef: parsed.data.externalRef ?? null,
      notes: parsed.data.notes ?? null,
    },
  });

  return { ok: true as const, id: created.id, deduplicated: false };
}

export async function voidPriceEntry(id: string, voidReasonRaw: unknown) {
  const voidReason =
    typeof voidReasonRaw === "string" ? voidReasonRaw.trim() : "";
  if (!voidReason) {
    return {
      ok: false as const,
      status: 400 as const,
      message: "Informe o motivo da invalidação.",
    };
  }

  await ensureSqlitePragmas();
  const existing = await prisma.priceEntry.findUnique({ where: { id } });
  if (!existing) {
    return {
      ok: false as const,
      status: 404 as const,
      message: "Registro de preço não encontrado.",
    };
  }

  await prisma.priceEntry.update({
    where: { id },
    data: { isVoided: true, voidReason: voidReason.slice(0, 200) },
  });

  return { ok: true as const };
}
