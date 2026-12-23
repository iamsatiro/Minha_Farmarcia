import { describe, expect, it } from "vitest";
import { classifyBuyTiming } from "../src/lib/purchase/buy-timing";

describe("Buy timing classification", () => {
  it("classifies COMPRAR_AGORA, BOM_PRECO, and AGUARDAR accurately", () => {
    expect(
      classifyBuyTiming({
        coverageDays: 10,
        isBelowMinimum: false,
        lowestRecentPerDose: 2.0,
        averagePaidPerDose: 1.0,
      }).signal
    ).toBe("COMPRAR_AGORA");

    expect(
      classifyBuyTiming({
        coverageDays: 45,
        isBelowMinimum: false,
        lowestRecentPerDose: 0.88,
        averagePaidPerDose: 1.0,
      }).signal
    ).toBe("BOM_PRECO");

    expect(
      classifyBuyTiming({
        coverageDays: 60,
        isBelowMinimum: false,
        lowestRecentPerDose: 1.15,
        averagePaidPerDose: 1.0,
      }).signal
    ).toBe("AGUARDAR");
  });
});
