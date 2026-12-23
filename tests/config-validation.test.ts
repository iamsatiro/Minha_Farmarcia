import { describe, expect, it } from "vitest";
import { validateMergedAppConfig } from "@/lib/config/app-config";

const baseConfig = {
  defaultCep: null,
  expiryAlertCriticalDays: 30,
  expiryAlertWarningDays: 60,
  expiryAlertInfoDays: 90,
  dosageTolerancePct: 5,
};

describe("config/app-config validation", () => {
  it("normalizes CEP with mask and accepts empty string as null", () => {
    const withMask = validateMergedAppConfig(baseConfig, {
      defaultCep: "01001-000",
    });
    expect(withMask.valid).toBe(true);
    expect(withMask.data?.defaultCep).toBe("01001000");

    const cleared = validateMergedAppConfig(
      { ...baseConfig, defaultCep: "01001000" },
      { defaultCep: "" }
    );
    expect(cleared.valid).toBe(true);
    expect(cleared.data?.defaultCep).toBeNull();
  });

  it("rejects invalid CEP and unknown fields", () => {
    const badCep = validateMergedAppConfig(baseConfig, { defaultCep: "12345" });
    expect(badCep.valid).toBe(false);
    expect(badCep.issues[0]?.field).toBe("defaultCep");

    const extra = validateMergedAppConfig(baseConfig, { unknownField: true });
    expect(extra.valid).toBe(false);
  });

  it("enforces strictly ascending expiry alert windows up to 365 days", () => {
    const badOrder1 = validateMergedAppConfig(baseConfig, {
      expiryAlertCriticalDays: 60,
      expiryAlertWarningDays: 60,
    });
    expect(badOrder1.valid).toBe(false);

    const badOrder2 = validateMergedAppConfig(baseConfig, {
      expiryAlertWarningDays: 95,
      expiryAlertInfoDays: 90,
    });
    expect(badOrder2.valid).toBe(false);

    const overYear = validateMergedAppConfig(baseConfig, {
      expiryAlertInfoDays: 400,
    });
    expect(overYear.valid).toBe(false);
  });

  it("validates dosage tolerance bounds (0..50%)", () => {
    expect(validateMergedAppConfig(baseConfig, { dosageTolerancePct: 0 }).valid).toBe(true);
    expect(validateMergedAppConfig(baseConfig, { dosageTolerancePct: 50 }).valid).toBe(true);
    expect(validateMergedAppConfig(baseConfig, { dosageTolerancePct: -1 }).valid).toBe(false);
    expect(validateMergedAppConfig(baseConfig, { dosageTolerancePct: 51 }).valid).toBe(false);
  });
});
