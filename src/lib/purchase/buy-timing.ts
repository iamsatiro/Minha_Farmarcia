export type BuyTimingSignal = "COMPRAR_AGORA" | "BOM_PRECO" | "AGUARDAR";

export function classifyBuyTiming(params: {
  coverageDays: number | null;
  isBelowMinimum: boolean;
  lowestRecentPerDose: number | null;
  averagePaidPerDose: number | null;
}): { signal: BuyTimingSignal; reason: string } {
  if (
    params.isBelowMinimum ||
    (params.coverageDays !== null && params.coverageDays <= 15)
  ) {
    return {
      signal: "COMPRAR_AGORA",
      reason:
        params.coverageDays !== null
          ? `Cobertura baixa (${params.coverageDays}d restante(s))`
          : "Abaixo do estoque mínimo",
    };
  }

  if (
    params.lowestRecentPerDose !== null &&
    params.averagePaidPerDose !== null &&
    params.averagePaidPerDose > 0 &&
    params.lowestRecentPerDose <= params.averagePaidPerDose * 0.9
  ) {
    const discPct = Math.round(
      ((params.averagePaidPerDose - params.lowestRecentPerDose) /
        params.averagePaidPerDose) *
        100
    );
    return {
      signal: "BOM_PRECO",
      reason: `${discPct}% abaixo da média histórica paga`,
    };
  }

  return {
    signal: "AGUARDAR",
    reason:
      params.coverageDays !== null
        ? `Cobertura confortável (${params.coverageDays}d)`
        : "Sem urgência de reposição",
  };
}
