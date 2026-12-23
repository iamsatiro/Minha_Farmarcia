import { describe, expect, it } from "vitest";
import { generateDosageCombinations } from "../src/lib/compare/combination-engine";
import { toCanonicalDosage } from "../src/lib/compare/units";

describe("Dosage combination engine & unit conversion", () => {
  it("converts mg/g/mcg accurately and finds 150mcg + 37.5mcg for 188mcg", () => {
    expect(toCanonicalDosage(0.15, "mg")?.canonicalValue).toBe(150);

    const suggestions = generateDosageCombinations({
      targetItemId: "item-188",
      targetIngredient: "Levotiroxina Sódica",
      targetDosageValue: 188,
      targetDosageUnit: "mcg",
      tolerancePct: 5,
      candidates: [
        {
          id: "item-150",
          name: "Levotiroxina 150mcg",
          activeIngredient: "Levotiroxina sodica",
          dosageValue: 0.15,
          dosageUnit: "mg", // tests mg -> mcg conversion!
          allowHalfPill: false,
          pricePerDose: 1.0,
          storeName: "Drogasil",
          observedAt: "2026-12-20T00:00:00Z",
        },
        {
          id: "item-37-5",
          name: "Levotiroxina 37,5mcg",
          activeIngredient: "Levotiroxina sódica",
          dosageValue: 37.5,
          dosageUnit: "mcg",
          allowHalfPill: false,
          pricePerDose: 0.5,
          storeName: "Pague Menos",
          observedAt: "2026-12-20T00:00:00Z",
        },
      ],
    });

    expect(suggestions.length).toBeGreaterThan(0);
    const match = suggestions.find((s) => s.parts.length === 2);
    expect(match).toBeDefined();
    expect(match?.totalDosageInTargetUnit).toBe(187.5);
    expect(match?.deviationPct).toBe(-0.27);
    expect(match?.totalCostPerDose).toBe(1.5);
  });

  it("respects 0% tolerance and allowHalfPill=false", () => {
    const zeroTol = generateDosageCombinations({
      targetItemId: "item-188",
      targetIngredient: "Levotiroxina",
      targetDosageValue: 188,
      targetDosageUnit: "mcg",
      tolerancePct: 0,
      candidates: [
        {
          id: "item-150",
          name: "150mcg",
          activeIngredient: "Levotiroxina",
          dosageValue: 150,
          dosageUnit: "mcg",
          allowHalfPill: false,
          pricePerDose: 1.0,
          storeName: "Drogasil",
          observedAt: "2026-12-20T00:00:00Z",
        },
        {
          id: "item-37-5",
          name: "37.5mcg",
          activeIngredient: "Levotiroxina",
          dosageValue: 37.5,
          dosageUnit: "mcg",
          allowHalfPill: false,
          pricePerDose: 0.5,
          storeName: "Drogasil",
          observedAt: "2026-12-20T00:00:00Z",
        },
      ],
    });
    expect(zeroTol).toEqual([]);

    const noHalf = generateDosageCombinations({
      targetItemId: "item-50",
      targetIngredient: "Teste",
      targetDosageValue: 50,
      targetDosageUnit: "mg",
      tolerancePct: 5,
      candidates: [
        {
          id: "item-100",
          name: "100mg",
          activeIngredient: "Teste",
          dosageValue: 100,
          dosageUnit: "mg",
          allowHalfPill: false,
          pricePerDose: 1.0,
          storeName: "Drogasil",
          observedAt: "2026-12-20T00:00:00Z",
        },
      ],
    });
    expect(noHalf).toEqual([]);
  });
});
