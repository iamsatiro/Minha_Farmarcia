import "server-only";
import { prisma, ensureSqlitePragmas } from "@/lib/db";
import {
  itemCreateSchema,
  itemPatchSchema,
  validateReferenceLink,
} from "./validation";

export interface ItemSummaryDto {
  id: string;
  profileId: string;
  profileName: string;
  profileIsPet: boolean;
  name: string;
  category: string;
  drugType: string;
  activeIngredient: string;
  brand: string | null;
  dosageValue: number | null;
  dosageUnit: string | null;
  presentation: string | null;
  referenceItemId: string | null;
  referenceItemName: string | null;
  anvisaLeafletUrl: string | null;
  minStockUnits: number;
  dosageTolerancePct: number | null;
  allowHalfPill: boolean;
  notes: string | null;
  isArchived: boolean;
  prescriptionsCount: number;
  createdAt: string;
  updatedAt: string;
}

export async function listItems(filters?: {
  profileId?: string | null;
  category?: string | null;
  archived?: "true" | "false" | "all";
  q?: string | null;
}): Promise<ItemSummaryDto[]> {
  await ensureSqlitePragmas();

  const archivedMode = filters?.archived ?? "false";
  const where: Record<string, unknown> = {};

  if (filters?.profileId) where.profileId = filters.profileId;
  if (filters?.category) where.category = filters.category;
  if (archivedMode === "false") where.isArchived = false;
  if (archivedMode === "true") where.isArchived = true;

  const q = filters?.q?.trim();
  if (q) {
    where.OR = [
      { name: { contains: q } },
      { activeIngredient: { contains: q } },
      { brand: { contains: q } },
    ];
  }

  const rows = await prisma.item.findMany({
    where,
    orderBy: [{ isArchived: "asc" }, { name: "asc" }],
    include: {
      profile: { select: { name: true, isPet: true } },
      referenceItem: { select: { name: true } },
      _count: { select: { prescriptions: true } },
    },
  });

  return rows.map((row) => ({
    id: row.id,
    profileId: row.profileId,
    profileName: row.profile.name,
    profileIsPet: row.profile.isPet,
    name: row.name,
    category: row.category,
    drugType: row.drugType,
    activeIngredient: row.activeIngredient,
    brand: row.brand,
    dosageValue: row.dosageValue,
    dosageUnit: row.dosageUnit,
    presentation: row.presentation,
    referenceItemId: row.referenceItemId,
    referenceItemName: row.referenceItem?.name ?? null,
    anvisaLeafletUrl: row.anvisaLeafletUrl,
    minStockUnits: row.minStockUnits,
    dosageTolerancePct: row.dosageTolerancePct,
    allowHalfPill: row.allowHalfPill,
    notes: row.notes,
    isArchived: row.isArchived,
    prescriptionsCount: row._count.prescriptions,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }));
}

export async function getItemDetail(id: string) {
  await ensureSqlitePragmas();
  const row = await prisma.item.findUnique({
    where: { id },
    include: {
      profile: true,
      referenceItem: {
        select: {
          id: true,
          name: true,
          brand: true,
          drugType: true,
          dosageValue: true,
          dosageUnit: true,
        },
      },
      equivalents: {
        where: { isArchived: false },
        select: {
          id: true,
          name: true,
          brand: true,
          drugType: true,
          dosageValue: true,
          dosageUnit: true,
        },
        orderBy: { name: "asc" },
      },
      prescriptions: {
        include: {
          prescription: {
            select: {
              id: true,
              title: true,
              prescriberName: true,
              issuedAt: true,
              expiresAt: true,
              isControlled: true,
              mimeType: true,
            },
          },
        },
      },
    },
  });

  if (!row) return null;

  return {
    id: row.id,
    profileId: row.profileId,
    profileName: row.profile.name,
    profileIsPet: row.profile.isPet,
    name: row.name,
    category: row.category,
    drugType: row.drugType,
    activeIngredient: row.activeIngredient,
    brand: row.brand,
    dosageValue: row.dosageValue,
    dosageUnit: row.dosageUnit,
    presentation: row.presentation,
    referenceItemId: row.referenceItemId,
    anvisaLeafletUrl: row.anvisaLeafletUrl,
    minStockUnits: row.minStockUnits,
    dosageTolerancePct: row.dosageTolerancePct,
    allowHalfPill: row.allowHalfPill,
    notes: row.notes,
    isArchived: row.isArchived,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    referenceItem: row.referenceItem,
    equivalents: row.equivalents,
    prescriptions: row.prescriptions.map((p) => ({
      ...p.prescription,
      issuedAt: p.prescription.issuedAt?.toISOString() ?? null,
      expiresAt: p.prescription.expiresAt?.toISOString() ?? null,
    })),
  };
}

export async function createItem(raw: unknown): Promise<
  | { ok: true; item: ItemSummaryDto }
  | { ok: false; status: 400; error: string; message: string }
> {
  const parsed = itemCreateSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      status: 400,
      error: "validation_error",
      message: parsed.error.issues[0]?.message ?? "Dados inválidos.",
    };
  }

  await ensureSqlitePragmas();
  const profile = await prisma.profile.findUnique({
    where: { id: parsed.data.profileId },
  });
  if (!profile) {
    return {
      ok: false,
      status: 400,
      error: "invalid_profile",
      message: "Perfil familiar não encontrado.",
    };
  }

  if (parsed.data.referenceItemId) {
    const refExists = await prisma.item.findUnique({
      where: { id: parsed.data.referenceItemId },
    });
    if (!refExists) {
      return {
        ok: false,
        status: 400,
        error: "invalid_reference",
        message: "Medicamento referência informado não existe.",
      };
    }
  }

  const created = await prisma.item.create({
    data: {
      profileId: parsed.data.profileId,
      name: parsed.data.name,
      category: parsed.data.category,
      drugType: parsed.data.drugType,
      activeIngredient: parsed.data.activeIngredient,
      brand: parsed.data.brand ?? null,
      dosageValue: parsed.data.dosageValue ?? null,
      dosageUnit: parsed.data.dosageUnit ?? null,
      presentation: parsed.data.presentation ?? null,
      referenceItemId: parsed.data.referenceItemId ?? null,
      anvisaLeafletUrl: parsed.data.anvisaLeafletUrl ?? null,
      minStockUnits: parsed.data.minStockUnits,
      dosageTolerancePct: parsed.data.dosageTolerancePct ?? null,
      allowHalfPill: parsed.data.allowHalfPill,
      notes: parsed.data.notes ?? null,
    },
    include: {
      profile: { select: { name: true, isPet: true } },
      referenceItem: { select: { name: true } },
      _count: { select: { prescriptions: true } },
    },
  });

  return {
    ok: true,
    item: {
      id: created.id,
      profileId: created.profileId,
      profileName: created.profile.name,
      profileIsPet: created.profile.isPet,
      name: created.name,
      category: created.category,
      drugType: created.drugType,
      activeIngredient: created.activeIngredient,
      brand: created.brand,
      dosageValue: created.dosageValue,
      dosageUnit: created.dosageUnit,
      presentation: created.presentation,
      referenceItemId: created.referenceItemId,
      referenceItemName: created.referenceItem?.name ?? null,
      anvisaLeafletUrl: created.anvisaLeafletUrl,
      minStockUnits: created.minStockUnits,
      dosageTolerancePct: created.dosageTolerancePct,
      allowHalfPill: created.allowHalfPill,
      notes: created.notes,
      isArchived: created.isArchived,
      prescriptionsCount: created._count.prescriptions,
      createdAt: created.createdAt.toISOString(),
      updatedAt: created.updatedAt.toISOString(),
    },
  };
}

export async function updateItem(
  id: string,
  raw: unknown
): Promise<
  | { ok: true; item: ItemSummaryDto }
  | { ok: false; status: 400 | 404; error: string; message: string }
> {
  const parsed = itemPatchSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      status: 400,
      error: "validation_error",
      message: parsed.error.issues[0]?.message ?? "Dados inválidos.",
    };
  }

  await ensureSqlitePragmas();
  const existing = await prisma.item.findUnique({ where: { id } });
  if (!existing) {
    return {
      ok: false,
      status: 404,
      error: "not_found",
      message: "Item não encontrado.",
    };
  }

  const refError = validateReferenceLink(id, parsed.data.referenceItemId);
  if (refError) {
    return {
      ok: false,
      status: 400,
      error: "circular_reference",
      message: refError,
    };
  }

  if (parsed.data.referenceItemId) {
    const refExists = await prisma.item.findUnique({
      where: { id: parsed.data.referenceItemId },
    });
    if (!refExists) {
      return {
        ok: false,
        status: 400,
        error: "invalid_reference",
        message: "Medicamento referência informado não existe.",
      };
    }
  }

  const updated = await prisma.item.update({
    where: { id },
    data: parsed.data,
    include: {
      profile: { select: { name: true, isPet: true } },
      referenceItem: { select: { name: true } },
      _count: { select: { prescriptions: true } },
    },
  });

  return {
    ok: true,
    item: {
      id: updated.id,
      profileId: updated.profileId,
      profileName: updated.profile.name,
      profileIsPet: updated.profile.isPet,
      name: updated.name,
      category: updated.category,
      drugType: updated.drugType,
      activeIngredient: updated.activeIngredient,
      brand: updated.brand,
      dosageValue: updated.dosageValue,
      dosageUnit: updated.dosageUnit,
      presentation: updated.presentation,
      referenceItemId: updated.referenceItemId,
      referenceItemName: updated.referenceItem?.name ?? null,
      anvisaLeafletUrl: updated.anvisaLeafletUrl,
      minStockUnits: updated.minStockUnits,
      dosageTolerancePct: updated.dosageTolerancePct,
      allowHalfPill: updated.allowHalfPill,
      notes: updated.notes,
      isArchived: updated.isArchived,
      prescriptionsCount: updated._count.prescriptions,
      createdAt: updated.createdAt.toISOString(),
      updatedAt: updated.updatedAt.toISOString(),
    },
  };
}
