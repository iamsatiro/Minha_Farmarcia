import { daysBetweenLocalDates, roundQty } from "./dates-and-alerts";

export const REGIMEN_MODES = ["CONTINUO", "POR_DIAS", "CICLO"] as const;
export type RegimenMode = (typeof REGIMEN_MODES)[number];

export interface RegimenRuleInput {
  mode: string;
  dosePerDay: number;
  startDate: string; // YYYY-MM-DD
  durationDays?: number | null;
  daysOn?: number | null;
  daysOff?: number | null;
  effectiveDailyRate?: number | null;
}

export function computeDoseForDate(
  regimen: RegimenRuleInput,
  referenceDate: string
): number {
  if (referenceDate < regimen.startDate) {
    return 0;
  }

  const diffDays = daysBetweenLocalDates(regimen.startDate, referenceDate);
  if (diffDays < 0) return 0;

  if (regimen.mode === "CONTINUO") {
    return roundQty(regimen.dosePerDay);
  }

  if (regimen.mode === "POR_DIAS") {
    const duration = regimen.durationDays ?? 0;
    if (duration <= 0 || diffDays >= duration) {
      return 0;
    }
    return roundQty(regimen.dosePerDay);
  }

  if (regimen.mode === "CICLO") {
    const on = regimen.daysOn ?? 0;
    const off = regimen.daysOff ?? 0;
    const cycleLen = on + off;
    if (on <= 0 || cycleLen <= 0) return 0;
    const pos = diffDays % cycleLen;
    return pos < on ? roundQty(regimen.dosePerDay) : 0;
  }

  return 0;
}

export function computeExpectedAverageDailyRate(
  regimen: RegimenRuleInput
): number {
  if (regimen.effectiveDailyRate && regimen.effectiveDailyRate > 0) {
    return roundQty(regimen.effectiveDailyRate);
  }
  if (regimen.mode === "CICLO") {
    const on = regimen.daysOn ?? 0;
    const off = regimen.daysOff ?? 0;
    const total = on + off;
    if (total > 0 && on > 0) {
      return roundQty((regimen.dosePerDay * on) / total);
    }
  }
  return roundQty(regimen.dosePerDay);
}

export function computeCoverageDays(
  activeStock: number,
  dailyRate: number
): number | null {
  if (dailyRate <= 0) return null;
  if (activeStock <= 0) return 0;
  return Math.floor(activeStock / dailyRate);
}

export interface RateCalibrationSuggestion {
  theoreticalDailyRate: number;
  suggestedDailyRate: number;
  divergencePct: number;
  needsReview: boolean;
}

export function evaluateRateCalibration(params: {
  dosePerDay: number;
  autoDeductedTotal: number;
  reconciliationDeltaSum: number;
  activeDaysCount: number;
}): RateCalibrationSuggestion | null {
  if (params.dosePerDay <= 0 || params.activeDaysCount <= 0) {
    return null;
  }

  // Negative reconciliation delta means more was actually consumed than auto-deducted
  // Positive reconciliation delta means less was actually consumed
  const actualConsumed = Math.max(
    0,
    params.autoDeductedTotal - params.reconciliationDeltaSum
  );
  const suggestedDailyRate = roundQty(actualConsumed / params.activeDaysCount);
  if (suggestedDailyRate <= 0) {
    return null;
  }

  const divergenceRatio =
    Math.abs(suggestedDailyRate - params.dosePerDay) / params.dosePerDay;
  const divergencePct = Math.round(divergenceRatio * 1000) / 10;

  return {
    theoreticalDailyRate: roundQty(params.dosePerDay),
    suggestedDailyRate,
    divergencePct,
    needsReview: divergenceRatio > 0.15,
  };
}
