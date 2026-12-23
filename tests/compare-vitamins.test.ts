import { describe, expect, it } from "vitest";
import { rankVitaminsByNutrientUnit } from "../src/lib/compare/units";

describe("Vitamin ranking by R$ per nutrient unit", () => {
  it("ranks by R$ per normalized nutrient unit with readable scale and keeps R$/dose secondary", () => {
    const result = rankVitaminsByNutrientUnit([
      {
        itemId: "vit-b",
        itemName: "Vitamina D 1000 UI",
        amountPerDose: 1000,
        amountUnit: "UI",
        pricePerDose: 0.8,
        dailyValuePct: 200,
      },
      {
        itemId: "vit-a",
        itemName: "Vitamina D 2000 UI",
        amountPerDose: 2000,
        amountUnit: "UI",
        pricePerDose: 1.0,
        dailyValuePct: null, // %VD optional/null must not break ranking
      },
    ]);

    expect(result.scaleLabel).toBe("1.000 UI");
    expect(result.ranked.map((r) => r.itemId)).toEqual(["vit-a", "vit-b"]);
    expect(result.ranked[0].scaledPriceBrl).toBe(0.5);
    expect(result.ranked[0].pricePerDose).toBe(1.0);
    expect(result.ranked[1].scaledPriceBrl).toBe(0.8);
  });

  it("normalizes g and mg seamlessly before ranking", () => {
    const result = rankVitaminsByNutrientUnit([
      {
        itemId: "mag-g",
        itemName: "Magnésio 0,5g",
        amountPerDose: 0.5,
        amountUnit: "g",
        pricePerDose: 1.0,
        dailyValuePct: 120,
      },
      {
        itemId: "mag-mg",
        itemName: "Magnésio 250mg",
        amountPerDose: 250,
        amountUnit: "mg",
        pricePerDose: 0.8,
        dailyValuePct: 60,
      },
    ]);

    expect(result.ranked.map((r) => r.itemId)).toEqual(["mag-g", "mag-mg"]);
  });
});
