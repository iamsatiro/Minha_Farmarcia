import "server-only";
import { prisma, ensureSqlitePragmas } from "@/lib/db";
import {
  computeUnitPrices,
  ENTRY_KINDS,
  isValidHttpOrHttpsUrl,
  parseDecimalBrOrEn,
  parseSemicolonCsvLine,
  roundPrice4,
} from "./math";

export interface CsvImportRowError {
  line: number;
  message: string;
}

export interface CsvImportResult {
  importedCount: number;
  failedCount: number;
  errors: CsvImportRowError[];
}

export async function importPricesFromCsv(
  csvRaw: string
): Promise<
  | { ok: true; result: CsvImportResult }
  | { ok: false; status: 400; message: string }
> {
  const text = csvRaw.replace(/^\uFEFF/, "").trim();
  if (!text) {
    return { ok: false, status: 400, message: "O arquivo CSV está vazio." };
  }

  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length < 2) {
    return {
      ok: false,
      status: 400,
      message: "O CSV deve conter cabeçalho e pelo menos uma linha de dados.",
    };
  }

  const headerCells = parseSemicolonCsvLine(lines[0]).map((h) =>
    h.toLowerCase().trim()
  );
  if (!headerCells.includes("item") || !headerCells.includes("loja")) {
    return {
      ok: false,
      status: 400,
      message:
        "Cabeçalho inválido. Use separador ';' com colunas: item;loja;tipo;preco_total;qtd_embalagem;qtd_caixas;doses_por_unidade;url;data",
    };
  }

  const colIdx = (name: string) => headerCells.indexOf(name);
  const idxItem = colIdx("item");
  const idxStore = colIdx("loja");
  const idxKind = colIdx("tipo");
  const idxPrice = colIdx("preco_total");
  const idxQty = colIdx("qtd_embalagem");
  const idxPacks = colIdx("qtd_caixas");
  const idxDoses = colIdx("doses_por_unidade");
  const idxUrl = colIdx("url");
  const idxDate = colIdx("data");

  await ensureSqlitePragmas();
  const [allItems, allStores] = await Promise.all([
    prisma.item.findMany({
      select: { id: true, name: true, dosageValue: true },
    }),
    prisma.store.findMany({
      select: { id: true, name: true, slug: true },
    }),
  ]);

  const itemByKey = new Map<string, { id: string; dosageValue: number | null }>();
  for (const it of allItems) {
    itemByKey.set(it.id.toLowerCase(), it);
    itemByKey.set(it.name.toLowerCase().trim(), it);
  }

  const storeByKey = new Map<string, { id: string }>();
  for (const st of allStores) {
    storeByKey.set(st.id.toLowerCase(), st);
    storeByKey.set(st.slug.toLowerCase(), st);
    storeByKey.set(st.name.toLowerCase().trim(), st);
  }

  const errors: CsvImportRowError[] = [];
  const toInsert: Array<{
    itemId: string;
    storeId: string;
    entryKind: string;
    source: string;
    observedAt: Date;
    totalPriceBrl: number;
    quantityPerPack: number;
    packCount: number;
    dosesPerUnit: number;
    pricePerPackUnit: number;
    pricePerDose: number;
    unitPriceNormalized: number | null;
    productUrl: string | null;
  }> = [];

  for (let i = 1; i < lines.length; i++) {
    const lineNum = i + 1;
    const cells = parseSemicolonCsvLine(lines[i]);

    const itemKey = (cells[idxItem] ?? "").toLowerCase().trim();
    const storeKey = (cells[idxStore] ?? "").toLowerCase().trim();
    const item = itemByKey.get(itemKey);
    const store = storeByKey.get(storeKey);

    if (!item) {
      errors.push({ line: lineNum, message: `Item não encontrado: "${cells[idxItem] ?? ""}".` });
      continue;
    }
    if (!store) {
      errors.push({ line: lineNum, message: `Loja não encontrada: "${cells[idxStore] ?? ""}".` });
      continue;
    }

    const rawKind =
      idxKind >= 0 && cells[idxKind]
        ? cells[idxKind].toUpperCase().trim()
        : "COTACAO";
    if (!ENTRY_KINDS.includes(rawKind as "COTACAO" | "PAGO")) {
      errors.push({ line: lineNum, message: `Tipo inválido "${rawKind}" (use COTACAO ou PAGO).` });
      continue;
    }

    const totalPrice = idxPrice >= 0 ? parseDecimalBrOrEn(cells[idxPrice] ?? "") : NaN;
    if (!Number.isFinite(totalPrice) || totalPrice <= 0) {
      errors.push({ line: lineNum, message: "Preço total deve ser maior que zero." });
      continue;
    }

    const qtyPerPack = idxQty >= 0 ? parseDecimalBrOrEn(cells[idxQty] ?? "") : NaN;
    if (!Number.isFinite(qtyPerPack) || qtyPerPack <= 0) {
      errors.push({ line: lineNum, message: "Quantidade por embalagem deve ser maior que zero." });
      continue;
    }

    const packCount =
      idxPacks >= 0 && cells[idxPacks]
        ? Math.trunc(parseDecimalBrOrEn(cells[idxPacks]))
        : 1;
    if (!Number.isFinite(packCount) || packCount < 1) {
      errors.push({ line: lineNum, message: "Quantidade de caixas deve ser >= 1." });
      continue;
    }

    const dosesPerUnit =
      idxDoses >= 0 && cells[idxDoses]
        ? parseDecimalBrOrEn(cells[idxDoses])
        : 1;
    if (!Number.isFinite(dosesPerUnit) || dosesPerUnit <= 0) {
      errors.push({ line: lineNum, message: "Doses por unidade deve ser > 0." });
      continue;
    }

    const rawUrl = idxUrl >= 0 ? (cells[idxUrl] ?? "").trim() : "";
    if (rawUrl && !isValidHttpOrHttpsUrl(rawUrl)) {
      errors.push({ line: lineNum, message: "URL inválida (use http:// ou https://)." });
      continue;
    }

    const rawDate = idxDate >= 0 ? (cells[idxDate] ?? "").trim() : "";
    const observedAt = rawDate ? new Date(rawDate) : new Date();
    if (Number.isNaN(observedAt.getTime())) {
      errors.push({ line: lineNum, message: `Data inválida: "${rawDate}".` });
      continue;
    }

    const calc = computeUnitPrices({
      totalPriceBrl: totalPrice,
      quantityPerPack: qtyPerPack,
      packCount,
      dosesPerUnit,
      itemDosageValue: item.dosageValue,
    });

    toInsert.push({
      itemId: item.id,
      storeId: store.id,
      entryKind: rawKind,
      source: "CSV",
      observedAt,
      totalPriceBrl: roundPrice4(totalPrice),
      quantityPerPack: qtyPerPack,
      packCount,
      dosesPerUnit,
      pricePerPackUnit: calc.pricePerPackUnit,
      pricePerDose: calc.pricePerDose,
      unitPriceNormalized: calc.unitPriceNormalized,
      productUrl: rawUrl || null,
    });
  }

  if (toInsert.length > 0) {
    await prisma.$transaction(async (tx) => {
      for (const row of toInsert) {
        await tx.priceEntry.create({ data: row });
      }
    });
  }

  return {
    ok: true,
    result: {
      importedCount: toInsert.length,
      failedCount: errors.length,
      errors,
    },
  };
}
