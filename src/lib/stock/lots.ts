import "server-only";
import { z } from "zod";
import { prisma, ensureSqlitePragmas } from "@/lib/db";
import { getAppConfig } from "@/lib/config/app-config";
import {
  classifyExpirySeverity,
  getLocalDateString,
  parseLocalDateToUtcMidnight,
  planFefoConsumption,
  roundQty,
  type ExpirySeverity,
} from "./dates-and-alerts";

export const createLotSchema = z.object({
  itemId: z.string().trim().min(1, "Selecione um item."),
  lotCode: z
    .string()
    .trim()
    .max(60, "Código do lote deve ter no máximo 60 caracteres.")
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null)),
  expiryDate: z
    .string()
    .trim()
    .min(10, "Informe a data de validade.")
    .refine(
      (v) => !Number.isNaN(new Date(v.slice(0, 10) + "T00:00:00Z").getTime()),
      "Data de validade inválida."
    ),
  quantity: z.coerce
    .number()
    .positive("A quantidade deve ser maior que zero.")
    .max(100000, "Quantidade máxima excedida."),
  unitCost: z.preprocess(
    (v) => (v === "" || v === undefined || v === null ? null : v),
    z.coerce.number().min(0, "Custo unitário não pode ser negativo.").nullable()
  ),
});

export const patchLotSchema = z.object({
  lotCode: z
    .string()
    .trim()
    .max(60)
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null)),
  expiryDate: z.string().trim().min(10).optional(),
  unitCost: z.preprocess(
    (v) => (v === "" || v === undefined ? undefined : v),
    z.coerce.number().min(0).nullable().optional()
  ),
  action: z.enum(["BAIXA_MANUAL", "DESCARTE"]).optional(),
  quantity: z.coerce.number().positive().optional(),
  reason: z
    .string()
    .trim()
    .max(200)
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null)),
});

export const reconcileSchema = z.object({
  itemId: z.string().trim().min(1, "Item obrigatório."),
  physicalCount: z.coerce
    .number()
    .min(0, "A contagem física não pode ser negativa.")
    .max(100000, "Quantidade inválida."),
  reason: z
    .string()
    .trim()
    .max(200)
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null)),
});

export interface StockLotDto {
  id: string;
  itemId: string;
  lotCode: string | null;
  expiryDate: string;
  initialQuantity: number;
  remainingQuantity: number;
  unitCost: number | null;
  status: string;
  expirySeverity: ExpirySeverity;
  daysRemaining: number;
  isFefoPriority: boolean;
  createdAt: string;
}

export async function syncExpiredLotsForItem(
  itemId?: string,
  todayLocal: string = getLocalDateString()
) {
  const cutoff = parseLocalDateToUtcMidnight(todayLocal);
  // Expiry date <= today means expired (0 days remaining)
  const nextDay = new Date(cutoff.getTime() + 86_400_000);
  await prisma.stockLot.updateMany({
    where: {
      ...(itemId ? { itemId } : {}),
      status: "ATIVO",
      expiryDate: { lt: nextDay },
    },
    data: { status: "VENCIDO" },
  });
}

export async function listItemLots(
  itemId: string,
  includeInactive = true
): Promise<StockLotDto[]> {
  await ensureSqlitePragmas();
  const todayLocal = getLocalDateString();
  await syncExpiredLotsForItem(itemId, todayLocal);

  const cfg = await getAppConfig();
  const thresholds = {
    criticalDays: cfg.expiryAlertCriticalDays,
    warningDays: cfg.expiryAlertWarningDays,
    infoDays: cfg.expiryAlertInfoDays,
  };

  const rows = await prisma.stockLot.findMany({
    where: {
      itemId,
      ...(includeInactive ? {} : { status: "ATIVO", remainingQuantity: { gt: 0 } }),
    },
    orderBy: [{ expiryDate: "asc" }, { createdAt: "asc" }],
  });

  const firstActiveId =
    rows.find((r) => r.status === "ATIVO" && r.remainingQuantity > 0)?.id ?? null;

  return rows.map((row) => {
    const { severity, daysRemaining } = classifyExpirySeverity(
      row.expiryDate,
      todayLocal,
      thresholds
    );
    return {
      id: row.id,
      itemId: row.itemId,
      lotCode: row.lotCode,
      expiryDate: row.expiryDate.toISOString().slice(0, 10),
      initialQuantity: roundQty(row.initialQuantity),
      remainingQuantity: roundQty(row.remainingQuantity),
      unitCost: row.unitCost,
      status: row.status,
      expirySeverity: severity,
      daysRemaining,
      isFefoPriority: row.id === firstActiveId,
      createdAt: row.createdAt.toISOString(),
    };
  });
}

export async function createStockLot(raw: unknown) {
  const parsed = createLotSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false as const,
      status: 400 as const,
      message: parsed.error.issues[0]?.message ?? "Dados do lote inválidos.",
    };
  }

  await ensureSqlitePragmas();
  const item = await prisma.item.findUnique({ where: { id: parsed.data.itemId } });
  if (!item) {
    return {
      ok: false as const,
      status: 404 as const,
      message: "Item não encontrado.",
    };
  }

  const expiryStr = parsed.data.expiryDate.slice(0, 10);
  const expiryDate = parseLocalDateToUtcMidnight(expiryStr);
  const todayLocal = getLocalDateString();
  const { severity } = classifyExpirySeverity(expiryStr, todayLocal);
  const qty = roundQty(parsed.data.quantity);

  const created = await prisma.$transaction(async (tx) => {
    const lot = await tx.stockLot.create({
      data: {
        itemId: parsed.data.itemId,
        lotCode: parsed.data.lotCode,
        expiryDate,
        initialQuantity: qty,
        remainingQuantity: qty,
        unitCost: parsed.data.unitCost,
        status: severity === "VENCIDO" ? "VENCIDO" : "ATIVO",
      },
    });

    await tx.stockMovement.create({
      data: {
        itemId: parsed.data.itemId,
        lotId: lot.id,
        type: "ENTRADA",
        quantityDelta: qty,
        reason: parsed.data.lotCode
          ? `Entrada lote ${parsed.data.lotCode}`
          : "Entrada de lote",
      },
    });

    return lot;
  });

  return { ok: true as const, id: created.id };
}

export async function updateOrConsumeLot(lotId: string, raw: unknown) {
  const parsed = patchLotSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false as const,
      status: 400 as const,
      message: parsed.error.issues[0]?.message ?? "Dados inválidos.",
    };
  }

  await ensureSqlitePragmas();
  const existing = await prisma.stockLot.findUnique({ where: { id: lotId } });
  if (!existing) {
    return {
      ok: false as const,
      status: 404 as const,
      message: "Lote não encontrado.",
    };
  }

  if (parsed.data.action === "DESCARTE") {
    const discardedQty = roundQty(existing.remainingQuantity);
    await prisma.$transaction(async (tx) => {
      await tx.stockLot.update({
        where: { id: lotId },
        data: { remainingQuantity: 0, status: "DESCARTADO" },
      });
      if (discardedQty > 0) {
        await tx.stockMovement.create({
          data: {
            itemId: existing.itemId,
            lotId,
            type: "DESCARTE",
            quantityDelta: -discardedQty,
            reason: parsed.data.reason ?? "Descarte manual de lote",
          },
        });
      }
    });
    return { ok: true as const };
  }

  if (parsed.data.action === "BAIXA_MANUAL") {
    const qty = roundQty(parsed.data.quantity ?? 0);
    if (qty <= 0) {
      return {
        ok: false as const,
        status: 400 as const,
        message: "Informe quantidade maior que zero para baixa manual.",
      };
    }
    if (existing.status !== "ATIVO" || existing.remainingQuantity <= 0) {
      return {
        ok: false as const,
        status: 400 as const,
        message: "Este lote não possui saldo ativo disponível.",
      };
    }
    const take = roundQty(Math.min(existing.remainingQuantity, qty));
    const newRemaining = roundQty(Math.max(0, existing.remainingQuantity - take));

    await prisma.$transaction(async (tx) => {
      await tx.stockLot.update({
        where: { id: lotId },
        data: {
          remainingQuantity: newRemaining,
          status: newRemaining <= 0 ? "ESGOTADO" : "ATIVO",
        },
      });
      await tx.stockMovement.create({
        data: {
          itemId: existing.itemId,
          lotId,
          type: "BAIXA_MANUAL",
          quantityDelta: -take,
          reason: parsed.data.reason ?? "Baixa manual",
        },
      });
    });
    return { ok: true as const };
  }

  // Metadata update
  const nextExpiry = parsed.data.expiryDate
    ? parseLocalDateToUtcMidnight(parsed.data.expiryDate.slice(0, 10))
    : undefined;
  let nextStatus = existing.status;
  if (nextExpiry && existing.remainingQuantity > 0 && existing.status !== "DESCARTADO") {
    const { severity } = classifyExpirySeverity(nextExpiry, getLocalDateString());
    nextStatus = severity === "VENCIDO" ? "VENCIDO" : "ATIVO";
  }

  await prisma.stockLot.update({
    where: { id: lotId },
    data: {
      ...(parsed.data.lotCode !== undefined ? { lotCode: parsed.data.lotCode } : {}),
      ...(nextExpiry ? { expiryDate: nextExpiry, status: nextStatus } : {}),
      ...(parsed.data.unitCost !== undefined ? { unitCost: parsed.data.unitCost } : {}),
    },
  });

  return { ok: true as const };
}

export async function reconcileItemStock(raw: unknown) {
  const parsed = reconcileSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false as const,
      status: 400 as const,
      message: parsed.error.issues[0]?.message ?? "Contagem física inválida.",
    };
  }

  await ensureSqlitePragmas();
  const { itemId, reason } = parsed.data;
  const physicalCount = roundQty(parsed.data.physicalCount);

  const item = await prisma.item.findUnique({ where: { id: itemId } });
  if (!item) {
    return {
      ok: false as const,
      status: 404 as const,
      message: "Item não encontrado.",
    };
  }

  const todayLocal = getLocalDateString();
  await syncExpiredLotsForItem(itemId, todayLocal);

  const result = await prisma.$transaction(async (tx) => {
    const activeLots = await tx.stockLot.findMany({
      where: { itemId, status: "ATIVO", remainingQuantity: { gt: 0 } },
      orderBy: [{ expiryDate: "asc" }, { createdAt: "asc" }],
    });

    const virtualBalance = roundQty(
      activeLots.reduce((acc, l) => acc + l.remainingQuantity, 0)
    );
    const delta = roundQty(physicalCount - virtualBalance);

    if (delta === 0) {
      return { delta: 0, newBalance: virtualBalance, movementsCount: 0 };
    }

    let movementsCount = 0;

    if (delta < 0) {
      const plan = planFefoConsumption(activeLots, Math.abs(delta));
      for (const alloc of plan.allocations) {
        await tx.stockLot.update({
          where: { id: alloc.lotId },
          data: {
            remainingQuantity: alloc.newRemaining,
            status: alloc.newStatus,
          },
        });
        await tx.stockMovement.create({
          data: {
            itemId,
            lotId: alloc.lotId,
            type: "CONCILIACAO",
            quantityDelta: -alloc.consumed,
            reason: reason ?? `Conciliação rápida (contagem: ${physicalCount})`,
          },
        });
        movementsCount++;
      }
    } else {
      // Positive adjustment: credit most recent active lot (furthest expiry) or create adjustment lot
      const targetLot = activeLots[activeLots.length - 1] ?? null;
      if (targetLot) {
        const updatedRem = roundQty(targetLot.remainingQuantity + delta);
        await tx.stockLot.update({
          where: { id: targetLot.id },
          data: {
            remainingQuantity: updatedRem,
            initialQuantity: Math.max(targetLot.initialQuantity, updatedRem),
          },
        });
        await tx.stockMovement.create({
          data: {
            itemId,
            lotId: targetLot.id,
            type: "CONCILIACAO",
            quantityDelta: delta,
            reason: reason ?? `Conciliação rápida (contagem: ${physicalCount})`,
          },
        });
        movementsCount++;
      } else {
        // Fallback: create an active lot valid for +180 days if user counted physical units with no active lot
        const fallbackExp = parseLocalDateToUtcMidnight(
          new Date(Date.now() + 180 * 86_400_000).toISOString().slice(0, 10)
        );
        const createdLot = await tx.stockLot.create({
          data: {
            itemId,
            lotCode: "AJUSTE",
            expiryDate: fallbackExp,
            initialQuantity: delta,
            remainingQuantity: delta,
            status: "ATIVO",
          },
        });
        await tx.stockMovement.create({
          data: {
            itemId,
            lotId: createdLot.id,
            type: "CONCILIACAO",
            quantityDelta: delta,
            reason: reason ?? `Conciliação rápida (contagem: ${physicalCount})`,
          },
        });
        movementsCount++;
      }
    }

    return { delta, newBalance: physicalCount, movementsCount };
  });

  return { ok: true as const, ...result };
}

export async function listItemMovements(itemId: string, limit = 30) {
  await ensureSqlitePragmas();
  const rows = await prisma.stockMovement.findMany({
    where: { itemId },
    orderBy: { createdAt: "desc" },
    take: limit,
    include: {
      lot: { select: { lotCode: true, expiryDate: true } },
    },
  });

  return rows.map((r) => ({
    id: r.id,
    itemId: r.itemId,
    lotId: r.lotId,
    lotCode: r.lot?.lotCode ?? null,
    type: r.type,
    quantityDelta: roundQty(r.quantityDelta),
    referenceDate: r.referenceDate,
    reason: r.reason,
    createdAt: r.createdAt.toISOString(),
  }));
}
