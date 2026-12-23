import {
  fromCanonicalMass,
  normalizeIngredient,
  roundFixed4,
  toCanonicalDosage,
} from "./units";

export interface CombinationCandidate {
  id: string;
  name: string;
  activeIngredient: string;
  dosageValue: number;
  dosageUnit: string;
  allowHalfPill: boolean;
  pricePerDose: number;
  storeName: string;
  observedAt: string;
}

export interface CombinationPartSuggestion {
  itemId: string;
  itemName: string;
  quantityPerDose: number;
  dosageValue: number;
  dosageUnit: string;
  partCostPerDose: number;
  storeName: string;
}

export interface CombinationSuggestion {
  key: string;
  label: string;
  parts: CombinationPartSuggestion[];
  totalDosageInTargetUnit: number;
  targetUnit: string;
  deviationPct: number;
  totalCostPerDose: number;
}

export function generateDosageCombinations(params: {
  targetItemId: string;
  targetIngredient: string;
  targetDosageValue: number;
  targetDosageUnit: string;
  tolerancePct: number;
  candidates: CombinationCandidate[];
  maxParts?: number;
  maxCandidates?: number;
}): CombinationSuggestion[] {
  const targetCanon = toCanonicalDosage(
    params.targetDosageValue,
    params.targetDosageUnit
  );
  if (!targetCanon || params.tolerancePct < 0) {
    return [];
  }

  const targetIng = normalizeIngredient(params.targetIngredient);
  const maxParts = Math.min(3, Math.max(1, params.maxParts ?? 3));
  const maxCandidates = Math.min(20, Math.max(1, params.maxCandidates ?? 20));

  const validCandidates = params.candidates
    .map((c) => {
      if (normalizeIngredient(c.activeIngredient) !== targetIng) return null;
      if (c.pricePerDose <= 0) return null;
      const canon = toCanonicalDosage(c.dosageValue, c.dosageUnit);
      if (!canon || canon.family !== targetCanon.family) return null;
      if (
        canon.family === "OTHER" &&
        canon.canonicalUnit !== targetCanon.canonicalUnit
      ) {
        return null;
      }
      return {
        ...c,
        canonicalValue: canon.canonicalValue,
      };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null)
    .sort((a, b) => a.pricePerDose - b.pricePerDose)
    .slice(0, maxCandidates);

  const minTarget =
    targetCanon.canonicalValue * (1 - params.tolerancePct / 100);
  const maxTarget =
    targetCanon.canonicalValue * (1 + params.tolerancePct / 100);

  const results: CombinationSuggestion[] = [];
  const seenKeys = new Set<string>();

  function getMultipliers(c: { allowHalfPill: boolean }): number[] {
    return c.allowHalfPill ? [0.5, 1, 1.5, 2] : [1, 2];
  }

  function tryRecord(
    picked: Array<{
      cand: (typeof validCandidates)[number];
      qty: number;
    }>
  ) {
    // Skip exact 1x of the target item itself
    if (
      picked.length === 1 &&
      picked[0].cand.id === params.targetItemId &&
      picked[0].qty === 1
    ) {
      return;
    }

    const totalCanon = roundFixed4(
      picked.reduce((acc, p) => acc + p.cand.canonicalValue * p.qty, 0)
    );

    if (totalCanon < minTarget - 1e-6 || totalCanon > maxTarget + 1e-6) {
      return;
    }

    const totalCostPerDose = roundFixed4(
      picked.reduce((acc, p) => acc + p.cand.pricePerDose * p.qty, 0)
    );
    const deviationPct =
      Math.round(
        ((totalCanon - targetCanon!.canonicalValue) /
          targetCanon!.canonicalValue) *
          10000
      ) / 100;

    const sortedParts = [...picked].sort((a, b) =>
      a.cand.id.localeCompare(b.cand.id)
    );
    const key = sortedParts
      .map((p) => `${p.cand.id}:${p.qty}`)
      .join("|");
    if (seenKeys.has(key)) return;
    seenKeys.add(key);

    const totalInTargetUnit =
      targetCanon!.family === "MASS"
        ? fromCanonicalMass(totalCanon, params.targetDosageUnit)
        : roundFixed4(totalCanon);

    const label = sortedParts
      .map((p) =>
        p.qty === 1
          ? `${p.cand.dosageValue}${p.cand.dosageUnit}`
          : `${p.qty}x ${p.cand.dosageValue}${p.cand.dosageUnit}`
      )
      .join(" + ");

    results.push({
      key,
      label,
      parts: sortedParts.map((p) => ({
        itemId: p.cand.id,
        itemName: p.cand.name,
        quantityPerDose: p.qty,
        dosageValue: p.cand.dosageValue,
        dosageUnit: p.cand.dosageUnit,
        partCostPerDose: roundFixed4(p.cand.pricePerDose * p.qty),
        storeName: p.cand.storeName,
      })),
      totalDosageInTargetUnit: totalInTargetUnit,
      targetUnit: params.targetDosageUnit,
      deviationPct,
      totalCostPerDose,
    });
  }

  // 1-part combinations
  for (let i = 0; i < validCandidates.length; i++) {
    const c1 = validCandidates[i];
    for (const q1 of getMultipliers(c1)) {
      tryRecord([{ cand: c1, qty: q1 }]);
    }
  }

  // 2-part combinations
  if (maxParts >= 2) {
    for (let i = 0; i < validCandidates.length; i++) {
      const c1 = validCandidates[i];
      for (let j = i + 1; j < validCandidates.length; j++) {
        const c2 = validCandidates[j];
        for (const q1 of getMultipliers(c1)) {
          for (const q2 of getMultipliers(c2)) {
            tryRecord([
              { cand: c1, qty: q1 },
              { cand: c2, qty: q2 },
            ]);
          }
        }
      }
    }
  }

  // 3-part combinations
  if (maxParts >= 3) {
    for (let i = 0; i < validCandidates.length; i++) {
      const c1 = validCandidates[i];
      for (let j = i + 1; j < validCandidates.length; j++) {
        const c2 = validCandidates[j];
        for (let k = j + 1; k < validCandidates.length; k++) {
          const c3 = validCandidates[k];
          for (const q1 of getMultipliers(c1)) {
            for (const q2 of getMultipliers(c2)) {
              for (const q3 of getMultipliers(c3)) {
                tryRecord([
                  { cand: c1, qty: q1 },
                  { cand: c2, qty: q2 },
                  { cand: c3, qty: q3 },
                ]);
              }
            }
          }
        }
      }
    }
  }

  return results.sort((a, b) => {
    if (a.totalCostPerDose !== b.totalCostPerDose) {
      return a.totalCostPerDose - b.totalCostPerDose;
    }
    const devDiff = Math.abs(a.deviationPct) - Math.abs(b.deviationPct);
    if (devDiff !== 0) return devDiff;
    if (a.parts.length !== b.parts.length) {
      return a.parts.length - b.parts.length;
    }
    return a.key.localeCompare(b.key);
  });
}
