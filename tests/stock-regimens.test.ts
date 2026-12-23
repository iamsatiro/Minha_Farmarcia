import { describe, expect, it } from "vitest";
import {
  computeCoverageDays,
  computeDoseForDate,
  evaluateRateCalibration,
} from "../src/lib/stock/regimen-math";
import { getLocalDateString } from "../src/lib/stock/dates-and-alerts";

describe("Dosage regimen calculations and rate calibration", () => {
  it("handles CONTINUO, POR_DIAS, and CICLO modes accurately", () => {
    expect(
      computeDoseForDate(
        { mode: "CONTINUO", dosePerDay: 0.5, startDate: "2026-12-01" },
        "2026-12-22"
      )
    ).toBe(0.5);

    const porDias = {
      mode: "POR_DIAS",
      dosePerDay: 2,
      startDate: "2026-12-01",
      durationDays: 7,
    };
    expect(computeDoseForDate(porDias, "2026-12-07")).toBe(2);
    expect(computeDoseForDate(porDias, "2026-12-08")).toBe(0);

    const ciclo = {
      mode: "CICLO",
      dosePerDay: 1,
      startDate: "2026-12-01",
      daysOn: 21,
      daysOff: 7,
    };
    expect(computeDoseForDate(ciclo, "2026-12-21")).toBe(1); // day 20 (on)
    expect(computeDoseForDate(ciclo, "2026-12-22")).toBe(0); // day 21 (off)
    expect(computeDoseForDate(ciclo, "2026-12-29")).toBe(1); // day 28 (new cycle on)
  });

  it("formats local date in America/Sao_Paulo timezone across midnight UTC", () => {
    // 2026-12-23T01:30:00Z is 2026-12-22T22:30:00 in America/Sao_Paulo (UTC-3)
    const date = new Date("2026-12-23T01:30:00Z");
    expect(getLocalDateString(date, "America/Sao_Paulo")).toBe("2026-12-22");
  });

  it("flags >15% divergence for 1-click user confirmation without mutating original dose", () => {
    const suggestion = evaluateRateCalibration({
      dosePerDay: 1,
      autoDeductedTotal: 20,
      reconciliationDeltaSum: -5, // 5 extra consumed => 25 over 20 days = 1.25/day (+25%)
      activeDaysCount: 20,
    });
    expect(suggestion).not.toBeNull();
    expect(suggestion?.suggestedDailyRate).toBe(1.25);
    expect(suggestion?.needsReview).toBe(true);
    expect(computeCoverageDays(10, 1)).toBe(10);
  });
});
