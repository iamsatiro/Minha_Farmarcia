export const ENTRY_KINDS = ["COTACAO", "PAGO"] as const;
export type EntryKind = (typeof ENTRY_KINDS)[number];

export const PRICE_SOURCES = [
  "MANUAL",
  "CSV",
  "GEMINI_VISION",
  "API_INGEST",
] as const;
export type PriceSource = (typeof PRICE_SOURCES)[number];

export function roundPrice4(value: number): number {
  return Math.round(value * 10000) / 10000;
}

export function roundPrice6(value: number): number {
  return Math.round(value * 1_000_000) / 1_000_000;
}

export function isValidHttpOrHttpsUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function computeUnitPrices(params: {
  totalPriceBrl: number;
  quantityPerPack: number;
  packCount?: number;
  dosesPerUnit?: number;
  itemDosageValue?: number | null;
}) {
  const packCount = params.packCount && params.packCount >= 1 ? params.packCount : 1;
  const dosesPerUnit =
    params.dosesPerUnit && params.dosesPerUnit > 0 ? params.dosesPerUnit : 1;
  const totalUnits = params.quantityPerPack * packCount;
  if (totalUnits <= 0 || params.totalPriceBrl <= 0) {
    return {
      pricePerPackUnit: 0,
      pricePerDose: 0,
      unitPriceNormalized: null as number | null,
    };
  }

  const pricePerPackUnit = roundPrice4(params.totalPriceBrl / totalUnits);
  const pricePerDose = roundPrice4(pricePerPackUnit / dosesPerUnit);
  const unitPriceNormalized =
    params.itemDosageValue && params.itemDosageValue > 0
      ? roundPrice6(pricePerPackUnit / params.itemDosageValue)
      : null;

  return {
    pricePerPackUnit,
    pricePerDose,
    unitPriceNormalized,
  };
}

export interface PriceEntryForStats {
  entryKind: string;
  pricePerDose: number;
  observedAt: string;
  createdAt: string;
  storeName: string;
  isVoided: boolean;
}

export interface ItemPriceStats {
  totalValidCount: number;
  paidCount: number;
  averagePaidPerDose: number | null;
  averageQuotedPerDose: number | null;
  lowestPerDose: number | null;
  lowestStoreName: string | null;
  latestPerDose: number | null;
  deviationVsAvgPaidPct: number | null;
}

export function computeItemPriceStats(
  entries: PriceEntryForStats[]
): ItemPriceStats {
  const valid = entries.filter((e) => !e.isVoided);
  if (valid.length === 0) {
    return {
      totalValidCount: 0,
      paidCount: 0,
      averagePaidPerDose: null,
      averageQuotedPerDose: null,
      lowestPerDose: null,
      lowestStoreName: null,
      latestPerDose: null,
      deviationVsAvgPaidPct: null,
    };
  }

  const paid = valid.filter((e) => e.entryKind === "PAGO");
  const quoted = valid.filter((e) => e.entryKind === "COTACAO");

  const averagePaidPerDose =
    paid.length > 0
      ? roundPrice4(
          paid.reduce((acc, e) => acc + e.pricePerDose, 0) / paid.length
        )
      : null;

  const averageQuotedPerDose =
    quoted.length > 0
      ? roundPrice4(
          quoted.reduce((acc, e) => acc + e.pricePerDose, 0) / quoted.length
        )
      : null;

  let lowest = valid[0];
  for (const entry of valid) {
    if (entry.pricePerDose < lowest.pricePerDose) {
      lowest = entry;
    }
  }

  const sortedByTime = [...valid].sort((a, b) => {
    const tDiff =
      new Date(b.observedAt).getTime() - new Date(a.observedAt).getTime();
    if (tDiff !== 0) return tDiff;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  const latest = sortedByTime[0];
  const deviationVsAvgPaidPct =
    averagePaidPerDose && averagePaidPerDose > 0
      ? Math.round(
          ((latest.pricePerDose - averagePaidPerDose) / averagePaidPerDose) *
            1000
        ) / 10
      : null;

  return {
    totalValidCount: valid.length,
    paidCount: paid.length,
    averagePaidPerDose,
    averageQuotedPerDose,
    lowestPerDose: lowest.pricePerDose,
    lowestStoreName: lowest.storeName,
    latestPerDose: latest.pricePerDose,
    deviationVsAvgPaidPct,
  };
}

export function parseDecimalBrOrEn(raw: string): number {
  const cleaned = raw.trim().replace(/^R\$\s*/i, "");
  // If both . and , exist, assume . is thousands and , is decimal (1.234,56)
  if (cleaned.includes(",") && cleaned.includes(".")) {
    return Number(cleaned.replace(/\./g, "").replace(",", "."));
  }
  if (cleaned.includes(",")) {
    return Number(cleaned.replace(",", "."));
  }
  return Number(cleaned);
}

export function parseSemicolonCsvLine(line: string): string[] {
  const cells: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ";" && !inQuotes) {
      cells.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
}
