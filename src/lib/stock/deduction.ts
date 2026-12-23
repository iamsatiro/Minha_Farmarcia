import "server-only";
import { prisma, ensureSqlitePragmas } from "@/lib/db";
import {
  addDaysToLocalDate,
  daysBetweenLocalDates,
  getLocalDateString,
  planFefoConsumption,
  roundQty,
} from "./dates-and-alerts";
import { syncExpiredLotsForItem } from "./lots";
import { computeDoseForDate } from "./regimen-math";

let lastLazyCheckedDate: string | null = null;

export interface DailyDeductionSummary {
  targetDate: string;
  processedRegimens: number;
  movementsCreated: number;
  ruptureAlerts: Array<{ itemId: string; referenceDate: string; deficit: number }>;
}

export async function runDailyDeduction(
  targetReferenceDate?: string
): Promise<DailyDeductionSummary> {
  await ensureSqlitePragmas();
  const targetDate = targetReferenceDate ?? getLocalDateString();

  // First mark expired lots up to targetDate
  await syncExpiredLotsForItem(undefined, targetDate);

  const regimens = await prisma.dosageRegimen.findMany({
    where: {
      isActive: true,
      item: { isArchived: false },
    },
    orderBy: { createdAt: "asc" },
  });

  let movementsCreated = 0;
  const ruptureAlerts: Array<{
    itemId: string;
    referenceDate: string;
    deficit: number;
  }> = [];

  for (const regimen of regimens) {
    if (regimen.startDate > targetDate) continue;

    // Determine first pending local date
    const firstPending = regimen.lastDeductedDate
      ? addDaysToLocalDate(regimen.lastDeductedDate, 1)
      : regimen.startDate;

    if (firstPending > targetDate) continue;

    // Cap catch-up window to 60 days to avoid runaway loops on very old startDates
    const span = daysBetweenLocalDates(firstPending, targetDate);
    const effectiveStart =
      span > 60 ? addDaysToLocalDate(targetDate, -60) : firstPending;

    let cursor = effectiveStart;
    while (cursor <= targetDate) {
      const dose = computeDoseForDate(regimen, cursor);

      if (dose > 0) {
        const result = await prisma.$transaction(async (tx) => {
          // Idempotency check inside transaction
          const already = await tx.stockMovement.findFirst({
            where: { regimenId: regimen.id, referenceDate: cursor },
            select: { id: true },
          });
          if (already) {
            return { created: 0, deficit: 0 };
          }

          const activeLots = await tx.stockLot.findMany({
            where: {
              itemId: regimen.itemId,
              status: "ATIVO",
              remainingQuantity: { gt: 0 },
            },
            orderBy: [{ expiryDate: "asc" }, { createdAt: "asc" }],
          });

          const plan = planFefoConsumption(activeLots, dose);
          let created = 0;

          if (plan.allocations.length > 0) {
            // Update each consumed lot; record BAIXA_AUTO movement on primary lot
            // with unique (regimenId, referenceDate)
            for (let i = 0; i < plan.allocations.length; i++) {
              const alloc = plan.allocations[i];
              await tx.stockLot.update({
                where: { id: alloc.lotId },
                data: {
                  remainingQuantity: alloc.newRemaining,
                  status: alloc.newStatus,
                },
              });

              if (i === 0) {
                await tx.stockMovement.create({
                  data: {
                    itemId: regimen.itemId,
                    lotId: alloc.lotId,
                    regimenId: regimen.id,
                    type: "BAIXA_AUTO",
                    quantityDelta: -plan.totalConsumed,
                    referenceDate: cursor,
                    reason:
                      plan.deficit > 0
                        ? `Baixa automática parcial (déficit ${roundQty(plan.deficit)})`
                        : "Baixa automática diária por posologia",
                  },
                });
                created++;
              }
            }
          } else {
            // Zero active stock: record 0-qty idempotency marker so we don't retry same day
            await tx.stockMovement.create({
              data: {
                itemId: regimen.itemId,
                lotId: null,
                regimenId: regimen.id,
                type: "BAIXA_AUTO",
                quantityDelta: 0,
                referenceDate: cursor,
                reason: `Ruptura de estoque (déficit ${dose})`,
              },
            });
            created++;
          }

          await tx.dosageRegimen.update({
            where: { id: regimen.id },
            data: { lastDeductedDate: cursor },
          });

          return { created, deficit: plan.deficit };
        }).catch((err: unknown) => {
          // Handle concurrent P2002 unique constraint gracefully
          if (
            typeof err === "object" &&
            err !== null &&
            "code" in err &&
            (err as { code?: string }).code === "P2002"
          ) {
            return { created: 0, deficit: 0 };
          }
          throw err;
        });

        movementsCreated += result.created;
        if (result.deficit > 0) {
          ruptureAlerts.push({
            itemId: regimen.itemId,
            referenceDate: cursor,
            deficit: result.deficit,
          });
        }
      } else {
        // Off-day in CICLO or finished POR_DIAS: advance lastDeductedDate
        await prisma.dosageRegimen.update({
          where: { id: regimen.id },
          data: { lastDeductedDate: cursor },
        });
      }

      cursor = addDaysToLocalDate(cursor, 1);
    }
  }

  lastLazyCheckedDate = targetDate;

  return {
    targetDate,
    processedRegimens: regimens.length,
    movementsCreated,
    ruptureAlerts,
  };
}

export async function ensureDailyDeductionUpToDate(): Promise<void> {
  if (process.env.AUTO_DEDUCT_ENABLED === "false") {
    return;
  }
  const todayLocal = getLocalDateString();
  if (lastLazyCheckedDate === todayLocal) {
    return;
  }
  await runDailyDeduction(todayLocal);
}
