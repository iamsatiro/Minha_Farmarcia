import "server-only";
import { z } from "zod";
import { prisma, ensureSqlitePragmas } from "@/lib/db";
import { getLocalDateString, roundQty } from "./dates-and-alerts";
import {
  computeExpectedAverageDailyRate,
  evaluateRateCalibration,
  REGIMEN_MODES,
  type RateCalibrationSuggestion,
} from "./regimen-math";

export const createRegimenSchema = z
  .object({
    itemId: z.string().trim().min(1, "Selecione um item."),
    mode: z.enum(REGIMEN_MODES, {
      message: "Modo de posologia inválido.",
    }),
    dosePerDay: z.coerce
      .number()
      .positive("A dose diária deve ser maior que zero.")
      .max(1000, "Dose diária inválida."),
    startDate: z
      .string()
      .trim()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Data inicial deve estar no formato AAAA-MM-DD.")
      .optional(),
    durationDays: z.coerce.number().int().positive().nullable().optional(),
    daysOn: z.coerce.number().int().positive().nullable().optional(),
    daysOff: z.coerce.number().int().min(0).nullable().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.mode === "POR_DIAS" && (!data.durationDays || data.durationDays <= 0)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["durationDays"],
        message: "Informe a duração em dias para o modo POR_DIAS.",
      });
    }
    if (data.mode === "CICLO") {
      if (!data.daysOn || data.daysOn <= 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["daysOn"],
          message: "Informe os dias ativos (ON) para o modo CICLO.",
        });
      }
      if (data.daysOff === undefined || data.daysOff === null || data.daysOff < 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["daysOff"],
          message: "Informe os dias de pausa (OFF) para o modo CICLO.",
        });
      }
    }
  });

export interface ActiveRegimenDto {
  id: string;
  itemId: string;
  mode: string;
  dosePerDay: number;
  startDate: string;
  durationDays: number | null;
  daysOn: number | null;
  daysOff: number | null;
  effectiveDailyRate: number | null;
  expectedDailyRate: number;
  lastDeductedDate: string | null;
  isActive: boolean;
  calibration: RateCalibrationSuggestion | null;
}

export async function getActiveRegimenWithCalibration(
  itemId: string
): Promise<ActiveRegimenDto | null> {
  await ensureSqlitePragmas();
  const regimen = await prisma.dosageRegimen.findFirst({
    where: { itemId, isActive: true },
    orderBy: { createdAt: "desc" },
  });
  if (!regimen) return null;

  const since = new Date(Date.now() - 90 * 86_400_000);
  const movements = await prisma.stockMovement.findMany({
    where: {
      itemId,
      createdAt: { gte: since },
      type: { in: ["BAIXA_AUTO", "CONCILIACAO"] },
    },
    select: { type: true, quantityDelta: true, referenceDate: true },
  });

  const autoMovements = movements.filter((m) => m.type === "BAIXA_AUTO");
  const reconciliationMovements = movements.filter((m) => m.type === "CONCILIACAO");

  const autoDeductedTotal = autoMovements.reduce(
    (acc, m) => acc + Math.abs(m.quantityDelta),
    0
  );
  const reconciliationDeltaSum = reconciliationMovements.reduce(
    (acc, m) => acc + m.quantityDelta,
    0
  );
  const activeDaysCount = new Set(
    autoMovements.map((m) => m.referenceDate).filter(Boolean)
  ).size;

  const calibration =
    reconciliationMovements.length > 0 && activeDaysCount > 0
      ? evaluateRateCalibration({
          dosePerDay: regimen.dosePerDay,
          autoDeductedTotal,
          reconciliationDeltaSum,
          activeDaysCount,
        })
      : null;

  return {
    id: regimen.id,
    itemId: regimen.itemId,
    mode: regimen.mode,
    dosePerDay: roundQty(regimen.dosePerDay),
    startDate: regimen.startDate,
    durationDays: regimen.durationDays,
    daysOn: regimen.daysOn,
    daysOff: regimen.daysOff,
    effectiveDailyRate: regimen.effectiveDailyRate
      ? roundQty(regimen.effectiveDailyRate)
      : null,
    expectedDailyRate: computeExpectedAverageDailyRate(regimen),
    lastDeductedDate: regimen.lastDeductedDate,
    isActive: regimen.isActive,
    calibration,
  };
}

export async function upsertDosageRegimen(raw: unknown) {
  const parsed = createRegimenSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false as const,
      status: 400 as const,
      message: parsed.error.issues[0]?.message ?? "Posologia inválida.",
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

  const startDate = parsed.data.startDate ?? getLocalDateString();
  const dosePerDay = roundQty(parsed.data.dosePerDay);

  const created = await prisma.$transaction(async (tx) => {
    await tx.dosageRegimen.updateMany({
      where: { itemId: parsed.data.itemId, isActive: true },
      data: { isActive: false },
    });

    return tx.dosageRegimen.create({
      data: {
        itemId: parsed.data.itemId,
        mode: parsed.data.mode,
        dosePerDay,
        startDate,
        durationDays:
          parsed.data.mode === "POR_DIAS" ? (parsed.data.durationDays ?? null) : null,
        daysOn: parsed.data.mode === "CICLO" ? (parsed.data.daysOn ?? null) : null,
        daysOff: parsed.data.mode === "CICLO" ? (parsed.data.daysOff ?? null) : null,
        isActive: true,
      },
    });
  });

  return { ok: true as const, id: created.id };
}

export async function deactivateRegimen(id: string) {
  await ensureSqlitePragmas();
  const existing = await prisma.dosageRegimen.findUnique({ where: { id } });
  if (!existing) {
    return { ok: false as const, status: 404 as const, message: "Posologia não encontrada." };
  }
  await prisma.dosageRegimen.update({
    where: { id },
    data: { isActive: false },
  });
  return { ok: true as const };
}

export async function confirmRegimenEffectiveRate(id: string, rawRate?: unknown) {
  await ensureSqlitePragmas();
  const existing = await prisma.dosageRegimen.findUnique({ where: { id } });
  if (!existing) {
    return { ok: false as const, status: 404 as const, message: "Posologia não encontrada." };
  }

  let nextRate: number | null = null;
  if (typeof rawRate === "number" && rawRate > 0) {
    nextRate = roundQty(rawRate);
  } else {
    const active = await getActiveRegimenWithCalibration(existing.itemId);
    nextRate = active?.calibration?.suggestedDailyRate ?? null;
  }

  if (!nextRate || nextRate <= 0) {
    return {
      ok: false as const,
      status: 400 as const,
      message: "Nenhuma taxa efetiva sugerida disponível para confirmar.",
    };
  }

  await prisma.dosageRegimen.update({
    where: { id },
    data: { effectiveDailyRate: nextRate },
  });

  return { ok: true as const, effectiveDailyRate: nextRate };
}
