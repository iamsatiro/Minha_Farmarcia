import "server-only";
import { prisma, ensureSqlitePragmas } from "@/lib/db";
import { getAppConfig } from "@/lib/config/app-config";
import {
  classifyExpirySeverity,
  getLocalDateString,
  roundQty,
  type ExpirySeverity,
} from "./dates-and-alerts";
import {
  computeCoverageDays,
  computeExpectedAverageDailyRate,
} from "./regimen-math";
import { syncExpiredLotsForItem } from "./lots";

export type AlertType = ExpirySeverity | "ESTOQUE_MINIMO";

export interface StockAlertEntry {
  itemId: string;
  itemName: string;
  profileId: string;
  profileName: string;
  activeBalance: number;
  minStockUnits: number;
  coverageDays: number | null;
  alertType: AlertType;
  lotId: string | null;
  lotCode: string | null;
  expiryDate: string | null;
  daysRemaining: number | null;
}

export interface ItemStockSummary {
  itemId: string;
  activeBalance: number;
  coverageDays: number | null;
  worstSeverity: ExpirySeverity;
  isBelowMinimum: boolean;
}

export async function getStockAlertsAndCoverage(filters?: {
  profileId?: string | null;
  severity?: string | null;
}) {
  await ensureSqlitePragmas();
  const todayLocal = getLocalDateString();
  await syncExpiredLotsForItem(undefined, todayLocal);

  const cfg = await getAppConfig();
  const thresholds = {
    criticalDays: cfg.expiryAlertCriticalDays,
    warningDays: cfg.expiryAlertWarningDays,
    infoDays: cfg.expiryAlertInfoDays,
  };

  const items = await prisma.item.findMany({
    where: {
      isArchived: false,
      ...(filters?.profileId ? { profileId: filters.profileId } : {}),
    },
    include: {
      profile: { select: { name: true } },
      lots: {
        where: {
          status: { in: ["ATIVO", "VENCIDO"] },
          remainingQuantity: { gt: 0 },
        },
        orderBy: [{ expiryDate: "asc" }, { createdAt: "asc" }],
      },
      regimens: {
        where: { isActive: true },
        take: 1,
        orderBy: { createdAt: "desc" },
      },
    },
    orderBy: { name: "asc" },
  });

  const alerts: StockAlertEntry[] = [];
  const itemSummaries: Record<string, ItemStockSummary> = {};
  const counts = {
    VENCIDO: 0,
    CRITICO: 0,
    ATENCAO: 0,
    INFORMATIVO: 0,
    ESTOQUE_MINIMO: 0,
  };

  for (const item of items) {
    const activeLots = item.lots.filter((l) => l.status === "ATIVO");
    const activeBalance = roundQty(
      activeLots.reduce((acc, l) => acc + l.remainingQuantity, 0)
    );
    const regimen = item.regimens[0] ?? null;
    const dailyRate = regimen ? computeExpectedAverageDailyRate(regimen) : 0;
    const coverageDays = computeCoverageDays(activeBalance, dailyRate);

    let worstSeverity: ExpirySeverity = "OK";
    const severityRank: Record<ExpirySeverity, number> = {
      VENCIDO: 4,
      CRITICO: 3,
      ATENCAO: 2,
      INFORMATIVO: 1,
      OK: 0,
    };

    for (const lot of item.lots) {
      const { severity, daysRemaining } = classifyExpirySeverity(
        lot.expiryDate,
        todayLocal,
        thresholds
      );
      if (severityRank[severity] > severityRank[worstSeverity]) {
        worstSeverity = severity;
      }

      if (severity !== "OK") {
        counts[severity]++;
        if (!filters?.severity || filters.severity === severity) {
          alerts.push({
            itemId: item.id,
            itemName: item.name,
            profileId: item.profileId,
            profileName: item.profile.name,
            activeBalance,
            minStockUnits: item.minStockUnits,
            coverageDays,
            alertType: severity,
            lotId: lot.id,
            lotCode: lot.lotCode,
            expiryDate: lot.expiryDate.toISOString().slice(0, 10),
            daysRemaining,
          });
        }
      }
    }

    const isBelowMinimum =
      (item.minStockUnits > 0 && activeBalance <= item.minStockUnits) ||
      (coverageDays !== null && coverageDays <= 7 && item.lots.length > 0);

    if (isBelowMinimum) {
      counts.ESTOQUE_MINIMO++;
      if (!filters?.severity || filters.severity === "ESTOQUE_MINIMO") {
        alerts.push({
          itemId: item.id,
          itemName: item.name,
          profileId: item.profileId,
          profileName: item.profile.name,
          activeBalance,
          minStockUnits: item.minStockUnits,
          coverageDays,
          alertType: "ESTOQUE_MINIMO",
          lotId: activeLots[0]?.id ?? null,
          lotCode: activeLots[0]?.lotCode ?? null,
          expiryDate: activeLots[0]?.expiryDate.toISOString().slice(0, 10) ?? null,
          daysRemaining: null,
        });
      }
    }

    itemSummaries[item.id] = {
      itemId: item.id,
      activeBalance,
      coverageDays,
      worstSeverity,
      isBelowMinimum,
    };
  }

  return { counts, alerts, itemSummaries };
}
