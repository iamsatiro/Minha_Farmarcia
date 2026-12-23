export function normalizeTextKey(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function normalizeIngredient(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

export function roundFixed4(value: number): number {
  return Math.round(value * 10000) / 10000;
}

export type UnitFamily = "MASS" | "UI" | "OTHER";

export interface CanonicalDosage {
  family: UnitFamily;
  canonicalUnit: string;
  canonicalValue: number; // for MASS -> mcg; for UI -> ui
}

export function toCanonicalDosage(
  value: number,
  unit: string | null | undefined
): CanonicalDosage | null {
  if (!Number.isFinite(value) || value <= 0 || !unit) return null;
  const u = unit.trim().toLowerCase();

  if (u === "mcg" || u === "µg" || u === "ug") {
    return { family: "MASS", canonicalUnit: "mcg", canonicalValue: roundFixed4(value) };
  }
  if (u === "mg") {
    return {
      family: "MASS",
      canonicalUnit: "mcg",
      canonicalValue: roundFixed4(value * 1000),
    };
  }
  if (u === "g") {
    return {
      family: "MASS",
      canonicalUnit: "mcg",
      canonicalValue: roundFixed4(value * 1_000_000),
    };
  }
  if (u === "ui" || u === "iu") {
    return {
      family: "UI",
      canonicalUnit: "UI",
      canonicalValue: roundFixed4(value),
    };
  }

  return {
    family: "OTHER",
    canonicalUnit: u,
    canonicalValue: roundFixed4(value),
  };
}

export function fromCanonicalMass(mcgValue: number, targetUnit: string): number {
  const u = targetUnit.trim().toLowerCase();
  if (u === "mg") return roundFixed4(mcgValue / 1000);
  if (u === "g") return roundFixed4(mcgValue / 1_000_000);
  return roundFixed4(mcgValue);
}

export function chooseReadableNutrientScale(
  family: UnitFamily,
  canonicalAmounts: number[],
  fallbackUnit: string
): { scaleFactorFromCanonical: number; scaleLabel: string } {
  if (canonicalAmounts.length === 0) {
    return { scaleFactorFromCanonical: 1, scaleLabel: `1 ${fallbackUnit}` };
  }

  const avg =
    canonicalAmounts.reduce((acc, v) => acc + v, 0) / canonicalAmounts.length;

  if (family === "UI") {
    if (avg >= 200) {
      return { scaleFactorFromCanonical: 1000, scaleLabel: "1.000 UI" };
    }
    return { scaleFactorFromCanonical: 1, scaleLabel: "1 UI" };
  }

  if (family === "MASS") {
    // canonical is mcg
    if (avg >= 500_000) {
      // >= 500 mg -> show per 1 g (1_000_000 mcg)
      return { scaleFactorFromCanonical: 1_000_000, scaleLabel: "1 g" };
    }
    if (avg >= 50_000) {
      // >= 50 mg -> show per 100 mg (100_000 mcg)
      return { scaleFactorFromCanonical: 100_000, scaleLabel: "100 mg" };
    }
    if (avg >= 1000) {
      // >= 1 mg -> show per 1 mg (1_000 mcg)
      return { scaleFactorFromCanonical: 1000, scaleLabel: "1 mg" };
    }
    if (avg >= 50) {
      return { scaleFactorFromCanonical: 100, scaleLabel: "100 mcg" };
    }
    return { scaleFactorFromCanonical: 1, scaleLabel: "1 mcg" };
  }

  return { scaleFactorFromCanonical: 1, scaleLabel: `1 ${fallbackUnit}` };
}

export interface VitaminRankInput {
  itemId: string;
  itemName: string;
  amountPerDose: number;
  amountUnit: string;
  pricePerDose: number;
  dailyValuePct: number | null;
}

export function rankVitaminsByNutrientUnit(inputs: VitaminRankInput[]) {
  const converted = inputs
    .map((inp) => {
      if (inp.pricePerDose <= 0) return null;
      const canon = toCanonicalDosage(inp.amountPerDose, inp.amountUnit);
      if (!canon || canon.canonicalValue <= 0) return null;
      return {
        ...inp,
        family: canon.family,
        canonicalUnit: canon.canonicalUnit,
        canonicalAmount: canon.canonicalValue,
        pricePerCanonicalUnit: inp.pricePerDose / canon.canonicalValue,
      };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  if (converted.length === 0) {
    return { scaleLabel: "", ranked: [] };
  }

  // Group by dominant family (first item)
  const dominantFamily = converted[0].family;
  const compatible = converted.filter((c) => c.family === dominantFamily);
  const { scaleFactorFromCanonical, scaleLabel } = chooseReadableNutrientScale(
    dominantFamily,
    compatible.map((c) => c.canonicalAmount),
    compatible[0].canonicalUnit
  );

  const ranked = [...compatible]
    .sort((a, b) => {
      const diff = a.pricePerCanonicalUnit - b.pricePerCanonicalUnit;
      if (Math.abs(diff) > 1e-12) return diff;
      return a.itemId.localeCompare(b.itemId);
    })
    .map((c) => ({
      itemId: c.itemId,
      itemName: c.itemName,
      amountPerDose: c.amountPerDose,
      amountUnit: c.amountUnit,
      pricePerDose: roundFixed4(c.pricePerDose),
      scaledPriceBrl: roundFixed4(
        c.pricePerCanonicalUnit * scaleFactorFromCanonical
      ),
      scaleLabel,
      dailyValuePct: c.dailyValuePct,
      pricePerCanonicalUnit: c.pricePerCanonicalUnit,
    }));

  return { scaleLabel, ranked };
}
