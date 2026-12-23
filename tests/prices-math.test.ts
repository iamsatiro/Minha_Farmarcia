import { describe, expect, it } from "vitest";
import {
  computeItemPriceStats,
  computeUnitPrices,
  isValidHttpOrHttpsUrl,
} from "../src/lib/prices/math";

describe("Price normalization and paid average isolation", () => {
  it("computes pricePerPackUnit, pricePerDose, and unitPriceNormalized for 3x60 kit", () => {
    const res = computeUnitPrices({
      totalPriceBrl: 90,
      quantityPerPack: 60,
      packCount: 3,
      dosesPerUnit: 1,
      itemDosageValue: 150,
    });

    expect(res.pricePerPackUnit).toBe(0.5);
    expect(res.pricePerDose).toBe(0.5);
    expect(res.unitPriceNormalized).toBe(0.003333);
  });

  it("isolates averagePaidPerDose from COTACAO and voided entries", () => {
    const stats = computeItemPriceStats([
      {
        entryKind: "PAGO",
        pricePerDose: 1.0,
        observedAt: "2026-12-01T00:00:00Z",
        createdAt: "2026-12-01T00:00:00Z",
        storeName: "Drogasil",
        isVoided: false,
      },
      {
        entryKind: "PAGO",
        pricePerDose: 0.8,
        observedAt: "2026-12-10T00:00:00Z",
        createdAt: "2026-12-10T00:00:00Z",
        storeName: "Pague Menos",
        isVoided: false,
      },
      {
        entryKind: "COTACAO",
        pricePerDose: 2.0,
        observedAt: "2026-12-15T00:00:00Z",
        createdAt: "2026-12-15T00:00:00Z",
        storeName: "Amazon",
        isVoided: false,
      },
      {
        entryKind: "PAGO",
        pricePerDose: 0.1,
        observedAt: "2026-12-20T00:00:00Z",
        createdAt: "2026-12-20T00:00:00Z",
        storeName: "iHerb",
        isVoided: true,
      },
    ]);

    expect(stats.averagePaidPerDose).toBe(0.9);
    expect(stats.lowestPerDose).toBe(0.8);
    expect(stats.lowestStoreName).toBe("Pague Menos");
    expect(stats.totalValidCount).toBe(3);
  });

  it("validates http and https product URLs only", () => {
    expect(isValidHttpOrHttpsUrl("https://br.iherb.com/pr/test")).toBe(true);
    expect(isValidHttpOrHttpsUrl("javascript:alert(1)")).toBe(false);
  });
});
