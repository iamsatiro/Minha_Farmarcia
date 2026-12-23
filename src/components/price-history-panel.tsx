"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Ban,
  Download,
  ExternalLink,
  Plus,
  TrendingDown,
  Upload,
} from "lucide-react";
import {
  computeItemPriceStats,
  computeUnitPrices,
  ENTRY_KINDS,
} from "@/lib/prices/math";
import type { PriceEntryDto } from "@/lib/prices/prices";

interface ItemOption {
  id: string;
  name: string;
  dosageValue: number | null;
}

interface StoreOption {
  id: string;
  name: string;
}

interface PriceHistoryPanelProps {
  initialEntries: PriceEntryDto[];
  items: ItemOption[];
  stores: StoreOption[];
  fixedItemId?: string;
}

export function PriceHistoryPanel({
  initialEntries,
  items,
  stores,
  fixedItemId,
}: PriceHistoryPanelProps) {
  const router = useRouter();
  const [entries, setEntries] = useState<PriceEntryDto[]>(initialEntries);
  const [periodDays, setPeriodDays] = useState<string>("all");
  const [includeVoided, setIncludeVoided] = useState(false);

  // Form state
  const [itemId, setItemId] = useState(fixedItemId || items[0]?.id || "");
  const [storeId, setStoreId] = useState(stores[0]?.id || "");
  const [entryKind, setEntryKind] = useState<string>("COTACAO");
  const [totalPriceBrl, setTotalPriceBrl] = useState("");
  const [quantityPerPack, setQuantityPerPack] = useState("30");
  const [packCount, setPackCount] = useState("1");
  const [dosesPerUnit, setDosesPerUnit] = useState("1");
  const [productUrl, setProductUrl] = useState("");
  const [observedAt, setObservedAt] = useState("");

  // CSV state
  const [showCsv, setShowCsv] = useState(false);
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [csvReport, setCsvReport] = useState<{
    importedCount: number;
    failedCount: number;
    errors: { line: number; message: string }[];
  } | null>(null);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const selectedItem = useMemo(
    () => items.find((i) => i.id === itemId),
    [items, itemId]
  );

  const filteredEntries = useMemo(() => {
    const now = Date.now();
    const daysNum = periodDays === "all" ? null : Number(periodDays);
    return entries.filter((e) => {
      if (!includeVoided && e.isVoided) return false;
      if (fixedItemId && e.itemId !== fixedItemId) return false;
      if (daysNum && now - new Date(e.observedAt).getTime() > daysNum * 86_400_000) {
        return false;
      }
      return true;
    });
  }, [entries, includeVoided, fixedItemId, periodDays]);

  const stats = useMemo(
    () => computeItemPriceStats(filteredEntries),
    [filteredEntries]
  );

  const livePreview = useMemo(() => {
    const total = Number(totalPriceBrl);
    const qty = Number(quantityPerPack);
    const packs = Number(packCount) || 1;
    const doses = Number(dosesPerUnit) || 1;
    if (!Number.isFinite(total) || total <= 0 || !Number.isFinite(qty) || qty <= 0) {
      return null;
    }
    return computeUnitPrices({
      totalPriceBrl: total,
      quantityPerPack: qty,
      packCount: packs,
      dosesPerUnit: doses,
      itemDosageValue: selectedItem?.dosageValue,
    });
  }, [totalPriceBrl, quantityPerPack, packCount, dosesPerUnit, selectedItem]);

  const extremePriceWarning = useMemo(() => {
    if (!livePreview || !stats.averagePaidPerDose || stats.averagePaidPerDose <= 0) {
      return null;
    }
    const ratio = livePreview.pricePerDose / stats.averagePaidPerDose;
    if (ratio > 5 || ratio < 0.2) {
      return `Atenção: R$ ${livePreview.pricePerDose.toFixed(4)}/dose difere bastante da sua média paga (R$ ${stats.averagePaidPerDose.toFixed(4)}). Confira se a quantidade/caixas está correta.`;
    }
    return null;
  }, [livePreview, stats.averagePaidPerDose]);

  async function reloadEntries() {
    const url = fixedItemId
      ? `/api/prices?itemId=${fixedItemId}&includeVoided=true`
      : `/api/prices?includeVoided=true`;
    const res = await fetch(url, { cache: "no-store" });
    if (res.ok) {
      const data = (await res.json()) as { entries: PriceEntryDto[] };
      setEntries(data.entries);
    }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    setBusy(true);
    try {
      const res = await fetch("/api/prices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          itemId,
          storeId,
          entryKind,
          source: "MANUAL",
          totalPriceBrl: Number(totalPriceBrl),
          quantityPerPack: Number(quantityPerPack),
          packCount: Number(packCount) || 1,
          dosesPerUnit: Number(dosesPerUnit) || 1,
          productUrl: productUrl.trim() || null,
          observedAt: observedAt || undefined,
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(body.error ?? "Erro ao registrar cotação.");
        return;
      }
      setTotalPriceBrl("");
      setProductUrl("");
      setFeedback("Preço registrado no histórico imutável.");
      await reloadEntries();
      router.refresh();
    } catch {
      setError("Falha de comunicação ao registrar preço.");
    } finally {
      setBusy(false);
    }
  }

  async function handleVoid(entry: PriceEntryDto) {
    const reason = window.prompt(
      `Motivo para invalidar este registro (${entry.storeName} - R$ ${entry.totalPriceBrl.toFixed(2)}):`
    );
    if (!reason || !reason.trim()) return;

    setError(null);
    setFeedback(null);
    setBusy(true);
    try {
      const res = await fetch(`/api/prices/${entry.id}/void`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ voidReason: reason.trim() }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(body.error ?? "Erro ao invalidar registro.");
        return;
      }
      setFeedback("Registro invalidado logicamente.");
      await reloadEntries();
      router.refresh();
    } catch {
      setError("Falha de comunicação ao invalidar registro.");
    } finally {
      setBusy(false);
    }
  }

  async function handleCsvUpload(e: React.FormEvent) {
    e.preventDefault();
    if (!csvFile) {
      setError("Selecione um arquivo CSV (separador ';').");
      return;
    }
    setError(null);
    setFeedback(null);
    setCsvReport(null);
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append("file", csvFile);
      const res = await fetch("/api/prices/import", {
        method: "POST",
        body: fd,
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(body.error ?? "Falha ao importar CSV.");
        return;
      }
      setCsvReport(body);
      setCsvFile(null);
      await reloadEntries();
      router.refresh();
    } catch {
      setError("Falha de comunicação na importação CSV.");
    } finally {
      setBusy(false);
    }
  }

  function downloadCsvTemplate() {
    const header =
      "item;loja;tipo;preco_total;qtd_embalagem;qtd_caixas;doses_por_unidade;url;data\n";
    const sampleItem = selectedItem?.name || "Nome do Item";
    const sampleStore = stores[0]?.name || "Drogasil";
    const sample = `${sampleItem};${sampleStore};COTACAO;90,00;60;3;1;https://www.drogasil.com.br;2026-12-22\n`;
    const blob = new Blob(["\uFEFF" + header + sample], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "modelo-cotacoes.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  const maxDosePrice = Math.max(
    ...filteredEntries.map((e) => e.pricePerDose),
    0.0001
  );

  return (
    <div className="space-y-6">
      {/* Stats */}
      <div className="grid gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs text-slate-500">Valor médio pago</p>
          <p className="mt-1 text-lg font-semibold text-slate-900 dark:text-slate-100">
            {stats.averagePaidPerDose !== null
              ? `R$ ${stats.averagePaidPerDose.toFixed(4)}/dose`
              : "—"}
          </p>
          <p className="text-[11px] text-slate-400">{stats.paidCount} compra(s)</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs text-slate-500">Menor histórico</p>
          <p className="mt-1 text-lg font-semibold text-emerald-700 dark:text-emerald-400">
            {stats.lowestPerDose !== null
              ? `R$ ${stats.lowestPerDose.toFixed(4)}/dose`
              : "—"}
          </p>
          <p className="truncate text-[11px] text-slate-400">
            {stats.lowestStoreName || "Sem histórico"}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs text-slate-500">Último registro</p>
          <p className="mt-1 text-lg font-semibold text-slate-900 dark:text-slate-100">
            {stats.latestPerDose !== null
              ? `R$ ${stats.latestPerDose.toFixed(4)}/dose`
              : "—"}
          </p>
          <p className="text-[11px] text-slate-400">
            {stats.totalValidCount} registro(s) válido(s)
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs text-slate-500">Desvio vs. média paga</p>
          <p
            className={`mt-1 text-lg font-semibold ${
              stats.deviationVsAvgPaidPct !== null &&
              stats.deviationVsAvgPaidPct <= 0
                ? "text-emerald-700 dark:text-emerald-400"
                : "text-amber-700 dark:text-amber-400"
            }`}
          >
            {stats.deviationVsAvgPaidPct !== null
              ? `${stats.deviationVsAvgPaidPct > 0 ? "+" : ""}${stats.deviationVsAvgPaidPct}%`
              : "—"}
          </p>
          <p className="text-[11px] text-slate-400">Último vs. histórico pago</p>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200"
        >
          {error}
        </div>
      )}

      {feedback && (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200"
        >
          {feedback}
        </div>
      )}

      {/* Registrar Preço */}
      <form
        onSubmit={handleCreate}
        className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
            <TrendingDown className="h-4 w-4 text-teal-600" aria-hidden="true" />
            <span>Registrar cotação ou compra paga (imutável)</span>
          </h3>
          <button
            type="button"
            onClick={() => setShowCsv((p) => !p)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>{showCsv ? "Ocultar CSV" : "Importar CSV (;)"}</span>
          </button>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {!fixedItemId && (
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                Item *
              </label>
              <select
                value={itemId}
                onChange={(e) => setItemId(e.target.value)}
                required
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              >
                {items.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              Loja *
            </label>
            <select
              value={storeId}
              onChange={(e) => setStoreId(e.target.value)}
              required
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            >
              {stores.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              Tipo *
            </label>
            <select
              value={entryKind}
              onChange={(e) => setEntryKind(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            >
              {ENTRY_KINDS.map((k) => (
                <option key={k} value={k}>
                  {k === "PAGO" ? "Compra Paga (PAGO)" : "Cotação (COTACAO)"}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              Preço total (R$) *
            </label>
            <input
              type="number"
              step="0.01"
              min="0.01"
              required
              value={totalPriceBrl}
              onChange={(e) => setTotalPriceBrl(e.target.value)}
              placeholder="90.00"
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              Qtd. por caixa/frasco *
            </label>
            <input
              type="number"
              step="any"
              min="0.001"
              required
              value={quantityPerPack}
              onChange={(e) => setQuantityPerPack(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              Nº de caixas (kit)
            </label>
            <input
              type="number"
              min="1"
              step="1"
              value={packCount}
              onChange={(e) => setPackCount(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              Doses por unidade
            </label>
            <input
              type="number"
              step="0.001"
              min="0.001"
              value={dosesPerUnit}
              onChange={(e) => setDosesPerUnit(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              Data (opcional)
            </label>
            <input
              type="date"
              value={observedAt}
              onChange={(e) => setObservedAt(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              Link do produto (http/https)
            </label>
            <input
              type="url"
              value={productUrl}
              onChange={(e) => setProductUrl(e.target.value)}
              placeholder="https://..."
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
        </div>

        {livePreview && (
          <div className="rounded-xl bg-teal-50/70 px-4 py-2.5 text-xs text-teal-900 dark:bg-teal-950/40 dark:text-teal-200">
            Prévia: <strong>R$ {livePreview.pricePerDose.toFixed(4)} / dose</strong>{" "}
            (R$ {livePreview.pricePerPackUnit.toFixed(4)} / un)
            {livePreview.unitPriceNormalized !== null
              ? ` · Normalizado: R$ ${livePreview.unitPriceNormalized.toFixed(6)}/un-dosagem`
              : ""}
          </div>
        )}

        {extremePriceWarning && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-200">
            {extremePriceWarning}
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={busy || items.length === 0 || stores.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-medium text-white hover:bg-teal-700 disabled:opacity-50"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Registrar preço</span>
          </button>
        </div>
      </form>

      {showCsv && (
        <form
          onSubmit={handleCsvUpload}
          className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Importar cotações via CSV (separador ;)
            </h4>
            <button
              type="button"
              onClick={downloadCsvTemplate}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-teal-700 hover:underline dark:text-teal-300"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Baixar modelo CSV (;)</span>
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <input
              type="file"
              accept=".csv,text/csv"
              onChange={(e) => setCsvFile(e.target.files?.[0] ?? null)}
              className="text-xs"
            />
            <button
              type="submit"
              disabled={busy}
              className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-medium text-white dark:bg-teal-600"
            >
              Importar lote
            </button>
          </div>
          {csvReport && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs dark:border-slate-700 dark:bg-slate-950">
              <p>
                Importadas: <strong>{csvReport.importedCount}</strong> · Erros:{" "}
                <strong>{csvReport.failedCount}</strong>
              </p>
              {csvReport.errors.length > 0 && (
                <ul className="mt-2 space-y-1 text-rose-700 dark:text-rose-400">
                  {csvReport.errors.map((err, idx) => (
                    <li key={idx}>
                      Linha {err.line}: {err.message}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </form>
      )}

      {/* Filtros + Série Temporal */}
      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Histórico e Série Temporal ({filteredEntries.length})
          </h3>
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <select
              aria-label="Filtrar período"
              value={periodDays}
              onChange={(e) => setPeriodDays(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 dark:border-slate-700 dark:bg-slate-950"
            >
              <option value="30">Últimos 30d</option>
              <option value="90">Últimos 90d</option>
              <option value="180">Últimos 6m</option>
              <option value="365">Últimos 12m</option>
              <option value="all">Tudo</option>
            </select>
            <label className="inline-flex cursor-pointer items-center gap-1.5 text-slate-600 dark:text-slate-400">
              <input
                type="checkbox"
                checked={includeVoided}
                onChange={(e) => setIncludeVoided(e.target.checked)}
              />
              <span>Mostrar invalidados</span>
            </label>
          </div>
        </div>

        {filteredEntries.length === 0 ? (
          <p className="text-xs text-slate-500">
            Nenhuma cotação ou compra registrada neste período.
          </p>
        ) : (
          <div className="space-y-2">
            {filteredEntries.map((entry) => {
              const barWidth = Math.max(
                8,
                Math.round((entry.pricePerDose / maxDosePrice) * 100)
              );
              return (
                <div
                  key={entry.id}
                  className={`rounded-xl border p-3 text-xs ${
                    entry.isVoided
                      ? "border-slate-200/60 opacity-60 dark:border-slate-800/60"
                      : "border-slate-100 dark:border-slate-800"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-slate-900 dark:text-slate-100">
                        {!fixedItemId ? `${entry.itemName} · ` : ""}
                        {entry.storeName}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                          entry.entryKind === "PAGO"
                            ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                            : "bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300"
                        }`}
                      >
                        {entry.entryKind}
                      </span>
                      <span className="text-slate-400">{entry.source}</span>
                      {entry.isVoided && (
                        <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[11px] text-rose-800">
                          Invalidado: {entry.voidReason}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-slate-900 dark:text-slate-100">
                        R$ {entry.pricePerDose.toFixed(4)}/dose
                      </span>
                      <span className="text-slate-500">
                        (R$ {entry.totalPriceBrl.toFixed(2)} /{" "}
                        {entry.packCount}x{entry.quantityPerPack})
                      </span>
                      {entry.productUrl && (
                        <a
                          href={entry.productUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label="Abrir oferta na loja"
                          className="text-teal-700 hover:underline dark:text-teal-300"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )}
                      {!entry.isVoided && (
                        <button
                          type="button"
                          onClick={() => handleVoid(entry)}
                          title="Invalidar registro"
                          className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Ban className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="mt-2 flex items-center gap-2">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className={`h-full rounded-full ${
                          entry.entryKind === "PAGO"
                            ? "bg-emerald-500"
                            : "bg-teal-500"
                        }`}
                        style={{ width: `${barWidth}%` }}
                      />
                    </div>
                    <span className="text-[11px] text-slate-400">
                      {entry.observedAt.slice(0, 10)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
