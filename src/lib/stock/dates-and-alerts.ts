export type ExpirySeverity =
  | "VENCIDO"
  | "CRITICO"
  | "ATENCAO"
  | "INFORMATIVO"
  | "OK";

export interface ExpiryThresholds {
  criticalDays: number;
  warningDays: number;
  infoDays: number;
}

export const DEFAULT_EXPIRY_THRESHOLDS: ExpiryThresholds = {
  criticalDays: 30,
  warningDays: 60,
  infoDays: 90,
};

export function roundQty(value: number): number {
  return Math.round(value * 1000) / 1000;
}

export function resolveTimeZone(): string {
  const tz = process.env.TZ?.trim();
  return tz && tz.length > 0 ? tz : "America/Sao_Paulo";
}

export function getLocalDateString(
  date: Date = new Date(),
  timeZone: string = resolveTimeZone()
): string {
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(date);
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

export function parseLocalDateToUtcMidnight(dateStr: string): Date {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d, 0, 0, 0, 0));
}

export function addDaysToLocalDate(dateStr: string, days: number): string {
  const base = parseLocalDateToUtcMidnight(dateStr);
  base.setUTCDate(base.getUTCDate() + days);
  return base.toISOString().slice(0, 10);
}

export function daysBetweenLocalDates(fromStr: string, toStr: string): number {
  const from = parseLocalDateToUtcMidnight(fromStr).getTime();
  const to = parseLocalDateToUtcMidnight(toStr).getTime();
  return Math.round((to - from) / 86_400_000);
}

export function getExpiryDateString(expiryDate: Date | string): string {
  if (typeof expiryDate === "string") {
    return expiryDate.slice(0, 10);
  }
  return expiryDate.toISOString().slice(0, 10);
}

export function classifyExpirySeverity(
  expiryDate: Date | string,
  todayLocal: string = getLocalDateString(),
  thresholds: ExpiryThresholds = DEFAULT_EXPIRY_THRESHOLDS
): { severity: ExpirySeverity; daysRemaining: number } {
  const expStr = getExpiryDateString(expiryDate);
  const daysRemaining = daysBetweenLocalDates(todayLocal, expStr);

  if (daysRemaining <= 0) {
    return { severity: "VENCIDO", daysRemaining };
  }
  if (daysRemaining <= thresholds.criticalDays) {
    return { severity: "CRITICO", daysRemaining };
  }
  if (daysRemaining <= thresholds.warningDays) {
    return { severity: "ATENCAO", daysRemaining };
  }
  if (daysRemaining <= thresholds.infoDays) {
    return { severity: "INFORMATIVO", daysRemaining };
  }
  return { severity: "OK", daysRemaining };
}

export interface FefoLotCandidate {
  id: string;
  expiryDate: Date;
  createdAt: Date;
  remainingQuantity: number;
  status: string;
}

export interface FefoAllocation {
  lotId: string;
  consumed: number;
  newRemaining: number;
  newStatus: "ATIVO" | "ESGOTADO";
}

export function planFefoConsumption(
  lots: FefoLotCandidate[],
  amountToConsume: number
): {
  allocations: FefoAllocation[];
  totalConsumed: number;
  deficit: number;
} {
  const target = roundQty(Math.max(0, amountToConsume));
  if (target === 0) {
    return { allocations: [], totalConsumed: 0, deficit: 0 };
  }

  const eligible = [...lots]
    .filter((l) => l.status === "ATIVO" && l.remainingQuantity > 0)
    .sort((a, b) => {
      const expDiff = a.expiryDate.getTime() - b.expiryDate.getTime();
      if (expDiff !== 0) return expDiff;
      return a.createdAt.getTime() - b.createdAt.getTime();
    });

  let remainingNeeded = target;
  let totalConsumed = 0;
  const allocations: FefoAllocation[] = [];

  for (const lot of eligible) {
    if (remainingNeeded <= 0) break;
    const available = roundQty(lot.remainingQuantity);
    const take = roundQty(Math.min(available, remainingNeeded));
    if (take <= 0) continue;

    const newRemaining = roundQty(Math.max(0, available - take));
    allocations.push({
      lotId: lot.id,
      consumed: take,
      newRemaining,
      newStatus: newRemaining <= 0 ? "ESGOTADO" : "ATIVO",
    });

    totalConsumed = roundQty(totalConsumed + take);
    remainingNeeded = roundQty(remainingNeeded - take);
  }

  return {
    allocations,
    totalConsumed,
    deficit: roundQty(Math.max(0, target - totalConsumed)),
  };
}
