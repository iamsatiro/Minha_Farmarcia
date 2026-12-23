"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import type {
  AiConfidenceLevel,
  AiExtractionMode,
  CotacaoPrintData,
  NotaFiscalData,
  ReceitaData,
  RotuloVdData,
} from "@/lib/ai/schemas";

export interface AiOptionItem {
  id: string;
  name: string;
  profileId?: string;
}

export interface AiOptionStore {
  id: string;
  name: string;
}

export interface AiOptionProfile {
  id: string;
  name: string;
}

interface AiExtractModalProps {
  mode: AiExtractionMode;
  buttonLabel?: string;
  items?: AiOptionItem[];
  stores?: AiOptionStore[];
  profiles?: AiOptionProfile[];
  fixedItemId?: string;
}

interface EditableReceiptLine {
  productName: string;
  itemId: string;
  quantityPacks: string;
  unitsPerPack: string;
  totalPriceBrl: string;
  lotCode: string;
  expiryDate: string;
}

interface EditableNutrientRow {
  displayName: string;
  amountPerDose: string;
  amountUnit: string;
  dailyValuePct: string;
  servingSizeLabel: string;
}

const MODE_LABELS: Record<AiExtractionMode, string> = {
  COTACAO_PRINT: "Extrair Cotação (Print)",
  NOTA_FISCAL: "Importar Nota Fiscal",
  ROTULO_VD: "Extrair Rótulo (%VD)",
  RECEITA: "Extrair Metadados da Receita",
};

function confidenceBadgeClass(c: AiConfidenceLevel): string {
  if (c === "ALTA") {
    return "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300";
  }
  if (c === "BAIXA") {
    return "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300";
  }
  return "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300";
}

function matchStoreId(storeName: string, stores: AiOptionStore[]): string {
  const norm = storeName.toLowerCase().replace(/_/g, " ");
  const found = stores.find((s) =>
    s.name.toLowerCase().includes(norm) || norm.includes(s.name.toLowerCase())
  );
  return found?.id ?? stores[0]?.id ?? "";
}

export function AiExtractModal({
  mode,
  buttonLabel,
  items = [],
  stores = [],
  profiles = [],
  fixedItemId,
}: AiExtractModalProps) {
  const router = useRouter();
  const [aiEnabled, setAiEnabled] = useState<boolean | null>(null);
  const [aiModel, setAiModel] = useState<string>("gemini-2.5-flash");
  const [open, setOpen] = useState(false);

  const [file, setFile] = useState<File | null>(null);
  const [extracting, setExtracting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [confidence, setConfidence] = useState<AiConfidenceLevel | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [extractedReady, setExtractedReady] = useState(false);

  // COTACAO_PRINT state
  const [cotItemId, setCotItemId] = useState(fixedItemId ?? items[0]?.id ?? "");
  const [cotStoreId, setCotStoreId] = useState(stores[0]?.id ?? "");
  const [cotPriceBrl, setCotPriceBrl] = useState("");
  const [cotDoseCount, setCotDoseCount] = useState("30");
  const [cotNotes, setCotNotes] = useState("");

  // NOTA_FISCAL state
  const [nfStoreId, setNfStoreId] = useState(stores[0]?.id ?? "");
  const [nfPurchaseDate, setNfPurchaseDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [nfLines, setNfLines] = useState<EditableReceiptLine[]>([]);

  // ROTULO_VD state
  const [vdRows, setVdRows] = useState<EditableNutrientRow[]>([]);

  // RECEITA state
  const [recProfileId, setRecProfileId] = useState(profiles[0]?.id ?? "");
  const [recTitle, setRecTitle] = useState("");
  const [recDoctor, setRecDoctor] = useState("");
  const [recIssuedAt, setRecIssuedAt] = useState("");
  const [recExpiresAt, setRecExpiresAt] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/ai/status", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        setAiEnabled(Boolean(data.enabled));
        if (data.model) setAiModel(String(data.model));
      })
      .catch(() => {
        if (active) setAiEnabled(false);
      });
    return () => {
      active = false;
    };
  }, []);

  function resetModalState() {
    setFile(null);
    setError(null);
    setSuccessMsg(null);
    setConfidence(null);
    setWarnings([]);
    setExtractedReady(false);
  }

  async function handleExtract() {
    if (!file) {
      setError("Selecione uma imagem (JPG, PNG, WebP) ou PDF de até 10 MB.");
      return;
    }
    setError(null);
    setSuccessMsg(null);
    setExtracting(true);
    try {
      const form = new FormData();
      form.set("mode", mode);
      form.set("file", file);

      const res = await fetch("/api/ai/extract", {
        method: "POST",
        body: form,
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(body.error ?? "Falha ao extrair dados com a Gemini API.");
        return;
      }

      setConfidence(body.confidence ?? "MEDIA");
      setWarnings(Array.isArray(body.warnings) ? body.warnings : []);
      setExtractedReady(true);

      if (mode === "COTACAO_PRINT") {
        const d = body.data as CotacaoPrintData;
        setCotItemId(fixedItemId ?? items[0]?.id ?? "");
        setCotStoreId(matchStoreId(d.store_name, stores));
        setCotPriceBrl(String(d.price_brl ?? ""));
        setCotDoseCount(String(d.dose_count ?? 30));
        setCotNotes(
          [d.product_name, d.brand, d.presentation_text]
            .filter(Boolean)
            .join(" · ")
        );
      } else if (mode === "NOTA_FISCAL") {
        const d = body.data as NotaFiscalData;
        setNfStoreId(matchStoreId(d.store_name, stores));
        setNfPurchaseDate(
          d.purchase_date ?? new Date().toISOString().slice(0, 10)
        );
        const defaultExp = new Date(Date.now() + 365 * 86400 * 1000)
          .toISOString()
          .slice(0, 10);
        setNfLines(
          d.items.map((line) => ({
            productName: line.product_name,
            itemId: fixedItemId ?? "",
            quantityPacks: String(Math.max(1, Math.round(line.quantity || 1))),
            unitsPerPack: "30",
            totalPriceBrl: String(line.total_price_brl ?? 0),
            lotCode: line.lot_code ?? "",
            expiryDate: line.expiry_date ?? defaultExp,
          }))
        );
      } else if (mode === "ROTULO_VD") {
        const d = body.data as RotuloVdData;
        setVdRows(
          d.nutrients.map((n) => ({
            displayName: n.nutrient_name,
            amountPerDose: n.amount !== null && n.amount !== undefined ? String(n.amount) : "",
            amountUnit: n.unit ?? "mg",
            dailyValuePct:
              n.vd_percent !== null && n.vd_percent !== undefined
                ? String(n.vd_percent)
                : "",
            servingSizeLabel: d.serving_size_text ?? "",
          }))
        );
      } else if (mode === "RECEITA") {
        const d = body.data as ReceitaData;
        setRecProfileId(profiles[0]?.id ?? "");
        const firstMed = d.medications[0]?.name ?? "Receita Médica";
        setRecTitle(firstMed);
        setRecDoctor(
          [d.doctor_name, d.crm].filter(Boolean).join(" · ")
        );
        setRecIssuedAt(d.issued_at ?? "");
        setRecExpiresAt(d.valid_until ?? "");
      }
    } catch {
      setError("Erro de comunicação ao chamar /api/ai/extract.");
    } finally {
      setExtracting(false);
    }
  }

  async function handleConfirmSave(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      if (mode === "COTACAO_PRINT") {
        const res = await fetch("/api/prices", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            itemId: cotItemId,
            storeId: cotStoreId,
            entryKind: "COTACAO",
            source: "GEMINI_VISION",
            totalPriceBrl: Number(cotPriceBrl),
            quantityPerPack: Number(cotDoseCount) || 1,
            packCount: 1,
            dosesPerUnit: 1,
            notes: cotNotes || "Extraído via Gemini Vision",
          }),
        });
        const body = await res.json().catch(() => ({}));
        if (!res.ok) {
          setError(body.error ?? "Erro ao salvar cotação.");
          return;
        }
        setSuccessMsg("Cotação salva com sucesso!");
      } else if (mode === "NOTA_FISCAL") {
        const linked = nfLines.filter((l) => l.itemId.trim().length > 0);
        if (linked.length === 0) {
          setError("Vincule ao menos uma linha a um Item cadastrado ou feche para descartar.");
          return;
        }
        const res = await fetch("/api/ai/confirm-receipt", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            storeId: nfStoreId,
            purchaseDate: nfPurchaseDate,
            lines: linked.map((l) => ({
              itemId: l.itemId,
              quantityPacks: Math.max(1, Number.parseInt(l.quantityPacks, 10) || 1),
              unitsPerPack: Math.max(1, Number(l.unitsPerPack) || 1),
              totalPriceBrl: Math.max(0, Number(l.totalPriceBrl) || 0),
              lotCode: l.lotCode || null,
              expiryDate: l.expiryDate,
            })),
          }),
        });
        const body = await res.json().catch(() => ({}));
        if (!res.ok) {
          setError(body.error ?? "Erro ao salvar nota fiscal.");
          return;
        }
        setSuccessMsg(
          `Salvo: ${body.createdLots} lote(s) e ${body.createdPriceEntries} cotação(ões).`
        );
      } else if (mode === "ROTULO_VD") {
        if (!fixedItemId) {
          setError("Item não identificado.");
          return;
        }
        for (const row of vdRows) {
          if (!row.displayName.trim()) continue;
          const res = await fetch("/api/nutrients", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              itemId: fixedItemId,
              displayName: row.displayName.trim(),
              amountPerDose: row.amountPerDose ? Number(row.amountPerDose) : null,
              amountUnit: row.amountUnit.trim() || null,
              dailyValuePct: row.dailyValuePct ? Number(row.dailyValuePct) : null,
              servingSizeLabel: row.servingSizeLabel.trim() || null,
            }),
          });
          if (!res.ok) {
            const b = await res.json().catch(() => ({}));
            setError(b.error ?? `Erro ao salvar nutriente ${row.displayName}.`);
            return;
          }
        }
        setSuccessMsg("Nutrientes (%VD) salvos com sucesso!");
      } else if (mode === "RECEITA") {
        if (!file) {
          setError("Arquivo da receita ausente.");
          return;
        }
        const form = new FormData();
        form.set("file", file);
        form.set("profileId", recProfileId);
        form.set("title", recTitle.trim() || "Receita Médica");
        if (recDoctor.trim()) form.set("prescriberName", recDoctor.trim());
        if (recIssuedAt) form.set("issuedAt", recIssuedAt);
        if (recExpiresAt) form.set("expiresAt", recExpiresAt);

        const res = await fetch("/api/prescriptions", {
          method: "POST",
          body: form,
        });
        const body = await res.json().catch(() => ({}));
        if (!res.ok) {
          setError(body.message ?? body.error ?? "Erro ao salvar receita.");
          return;
        }
        setSuccessMsg("Receita salva no cofre com sucesso!");
      }

      router.refresh();
      setTimeout(() => {
        setOpen(false);
        resetModalState();
      }, 900);
    } catch {
      setError("Erro de rede ao salvar revisão.");
    } finally {
      setSaving(false);
    }
  }

  const disabled = aiEnabled === false;

  return (
    <>
      <div className="inline-flex flex-col items-start gap-1">
        <button
          type="button"
          disabled={disabled}
          onClick={() => {
            resetModalState();
            setOpen(true);
          }}
          title={
            disabled
              ? "Configure GEMINI_API_KEY no .env para habilitar a extração por IA"
              : `Extrair dados com ${aiModel}`
          }
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50 px-3.5 py-2 text-xs font-medium text-teal-800 transition hover:bg-teal-100 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-400 dark:border-teal-800 dark:bg-teal-950/40 dark:text-teal-200 dark:hover:bg-teal-900/50 dark:disabled:border-slate-800 dark:disabled:bg-slate-900 dark:disabled:text-slate-600"
        >
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          <span>{buttonLabel ?? "Extrair com IA (Gemini)"}</span>
        </button>
        {disabled && (
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            Configure <code>GEMINI_API_KEY</code> no <code>.env</code> para ativar.
          </span>
        )}
      </div>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-3 dark:border-slate-800">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  {MODE_LABELS[mode]}
                </h2>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Envio sob demanda para Gemini API ({aiModel}). Imagens de extração não são armazenadas no servidor.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-200">
                  <Upload className="h-4 w-4 text-teal-600" />
                  <span>{file ? file.name : "Selecionar JPG, PNG, WebP ou PDF (máx. 10 MB)"}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,application/pdf"
                    className="hidden"
                    onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                  />
                </label>

                <button
                  type="button"
                  disabled={!file || extracting}
                  onClick={handleExtract}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-medium text-white hover:bg-teal-700 disabled:opacity-50"
                >
                  {extracting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Sparkles className="h-4 w-4" />
                  )}
                  <span>{extracting ? "Extraindo..." : "Extrair com IA (Gemini)"}</span>
                </button>
              </div>

              {error && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-200">
                  {error}
                </div>
              )}

              {successMsg && (
                <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>{successMsg}</span>
                </div>
              )}

              {extractedReady && (
                <form onSubmit={handleConfirmSave} className="space-y-4 border-t border-slate-200 pt-4 dark:border-slate-800">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                      Revise e ajuste os campos antes de salvar:
                    </span>
                    {confidence && (
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${confidenceBadgeClass(confidence)}`}
                      >
                        Confiança: {confidence}
                      </span>
                    )}
                  </div>

                  {warnings.length > 0 && (
                    <div className="space-y-1 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
                      <div className="flex items-center gap-1.5 font-semibold">
                        <AlertTriangle className="h-3.5 w-3.5" />
                        <span>Avisos da extração</span>
                      </div>
                      <ul className="list-disc space-y-0.5 pl-4">
                        {warnings.map((w, idx) => (
                          <li key={idx}>{w}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {mode === "COTACAO_PRINT" && (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <label className="space-y-1 text-xs">
                        <span className="font-medium text-slate-700 dark:text-slate-300">Item</span>
                        <select
                          value={cotItemId}
                          onChange={(e) => setCotItemId(e.target.value)}
                          required
                          className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                        >
                          {items.map((it) => (
                            <option key={it.id} value={it.id}>{it.name}</option>
                          ))}
                        </select>
                      </label>
                      <label className="space-y-1 text-xs">
                        <span className="font-medium text-slate-700 dark:text-slate-300">Loja</span>
                        <select
                          value={cotStoreId}
                          onChange={(e) => setCotStoreId(e.target.value)}
                          required
                          className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                        >
                          {stores.map((st) => (
                            <option key={st.id} value={st.id}>{st.name}</option>
                          ))}
                        </select>
                      </label>
                      <label className="space-y-1 text-xs">
                        <span className="font-medium text-slate-700 dark:text-slate-300">Preço Total (R$)</span>
                        <input
                          type="number"
                          step="0.01"
                          required
                          value={cotPriceBrl}
                          onChange={(e) => setCotPriceBrl(e.target.value)}
                          className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                        />
                      </label>
                      <label className="space-y-1 text-xs">
                        <span className="font-medium text-slate-700 dark:text-slate-300">Doses / Unidades</span>
                        <input
                          type="number"
                          step="1"
                          min="1"
                          required
                          value={cotDoseCount}
                          onChange={(e) => setCotDoseCount(e.target.value)}
                          className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                        />
                      </label>
                      <label className="space-y-1 text-xs sm:col-span-2">
                        <span className="font-medium text-slate-700 dark:text-slate-300">Observações</span>
                        <input
                          type="text"
                          value={cotNotes}
                          onChange={(e) => setCotNotes(e.target.value)}
                          className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                        />
                      </label>
                    </div>
                  )}

                  {mode === "NOTA_FISCAL" && (
                    <div className="space-y-3">
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <label className="space-y-1 text-xs">
                          <span className="font-medium text-slate-700 dark:text-slate-300">Loja</span>
                          <select
                            value={nfStoreId}
                            onChange={(e) => setNfStoreId(e.target.value)}
                            required
                            className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                          >
                            {stores.map((st) => (
                              <option key={st.id} value={st.id}>{st.name}</option>
                            ))}
                          </select>
                        </label>
                        <label className="space-y-1 text-xs">
                          <span className="font-medium text-slate-700 dark:text-slate-300">Data da Compra</span>
                          <input
                            type="date"
                            value={nfPurchaseDate}
                            onChange={(e) => setNfPurchaseDate(e.target.value)}
                            className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                          />
                        </label>
                      </div>
                      <div className="space-y-2">
                        {nfLines.map((line, idx) => (
                          <div
                            key={idx}
                            className="grid grid-cols-1 gap-2 rounded-xl border border-slate-200 p-2.5 text-xs sm:grid-cols-6 dark:border-slate-800"
                          >
                            <div className="sm:col-span-2">
                              <div className="mb-1 font-medium text-slate-700 dark:text-slate-300">
                                {line.productName}
                              </div>
                              <select
                                value={line.itemId}
                                onChange={(e) => {
                                  const next = [...nfLines];
                                  next[idx] = { ...line, itemId: e.target.value };
                                  setNfLines(next);
                                }}
                                className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-800"
                              >
                                <option value="">Ignorar esta linha</option>
                                {items.map((it) => (
                                  <option key={it.id} value={it.id}>{it.name}</option>
                                ))}
                              </select>
                            </div>
                            <input
                              type="number"
                              min="1"
                              placeholder="Qtd emb."
                              value={line.quantityPacks}
                              onChange={(e) => {
                                const next = [...nfLines];
                                next[idx] = { ...line, quantityPacks: e.target.value };
                                setNfLines(next);
                              }}
                              className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-800"
                            />
                            <input
                              type="number"
                              min="1"
                              placeholder="Unid/emb"
                              value={line.unitsPerPack}
                              onChange={(e) => {
                                const next = [...nfLines];
                                next[idx] = { ...line, unitsPerPack: e.target.value };
                                setNfLines(next);
                              }}
                              className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-800"
                            />
                            <input
                              type="number"
                              step="0.01"
                              placeholder="Total R$"
                              value={line.totalPriceBrl}
                              onChange={(e) => {
                                const next = [...nfLines];
                                next[idx] = { ...line, totalPriceBrl: e.target.value };
                                setNfLines(next);
                              }}
                              className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-800"
                            />
                            <input
                              type="date"
                              value={line.expiryDate}
                              onChange={(e) => {
                                const next = [...nfLines];
                                next[idx] = { ...line, expiryDate: e.target.value };
                                setNfLines(next);
                              }}
                              className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-800"
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {mode === "ROTULO_VD" && (
                    <div className="space-y-2">
                      {vdRows.map((row, idx) => (
                        <div key={idx} className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                          <input
                            type="text"
                            value={row.displayName}
                            placeholder="Nutriente"
                            onChange={(e) => {
                              const next = [...vdRows];
                              next[idx] = { ...row, displayName: e.target.value };
                              setVdRows(next);
                            }}
                            className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-800"
                          />
                          <input
                            type="number"
                            step="any"
                            value={row.amountPerDose}
                            placeholder="Qtd"
                            onChange={(e) => {
                              const next = [...vdRows];
                              next[idx] = { ...row, amountPerDose: e.target.value };
                              setVdRows(next);
                            }}
                            className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-800"
                          />
                          <input
                            type="text"
                            value={row.amountUnit}
                            placeholder="Unidade (UI/mg/mcg)"
                            onChange={(e) => {
                              const next = [...vdRows];
                              next[idx] = { ...row, amountUnit: e.target.value };
                              setVdRows(next);
                            }}
                            className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-800"
                          />
                          <input
                            type="number"
                            step="any"
                            value={row.dailyValuePct}
                            placeholder="%VD"
                            onChange={(e) => {
                              const next = [...vdRows];
                              next[idx] = { ...row, dailyValuePct: e.target.value };
                              setVdRows(next);
                            }}
                            className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-800"
                          />
                        </div>
                      ))}
                    </div>
                  )}

                  {mode === "RECEITA" && (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <label className="space-y-1 text-xs">
                        <span className="font-medium text-slate-700 dark:text-slate-300">Perfil</span>
                        <select
                          value={recProfileId}
                          onChange={(e) => setRecProfileId(e.target.value)}
                          required
                          className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                        >
                          {profiles.map((p) => (
                            <option key={p.id} value={p.id}>{p.name}</option>
                          ))}
                        </select>
                      </label>
                      <label className="space-y-1 text-xs">
                        <span className="font-medium text-slate-700 dark:text-slate-300">Título / Medicamento</span>
                        <input
                          type="text"
                          required
                          value={recTitle}
                          onChange={(e) => setRecTitle(e.target.value)}
                          className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                        />
                      </label>
                      <label className="space-y-1 text-xs sm:col-span-2">
                        <span className="font-medium text-slate-700 dark:text-slate-300">Prescritor / CRM</span>
                        <input
                          type="text"
                          value={recDoctor}
                          onChange={(e) => setRecDoctor(e.target.value)}
                          className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                        />
                      </label>
                      <label className="space-y-1 text-xs">
                        <span className="font-medium text-slate-700 dark:text-slate-300">Emissão</span>
                        <input
                          type="date"
                          value={recIssuedAt}
                          onChange={(e) => setRecIssuedAt(e.target.value)}
                          className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                        />
                      </label>
                      <label className="space-y-1 text-xs">
                        <span className="font-medium text-slate-700 dark:text-slate-300">Validade</span>
                        <input
                          type="date"
                          value={recExpiresAt}
                          onChange={(e) => setRecExpiresAt(e.target.value)}
                          className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                        />
                      </label>
                    </div>
                  )}

                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setOpen(false);
                        resetModalState();
                      }}
                      className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                    >
                      Descartar
                    </button>
                    <button
                      type="submit"
                      disabled={saving}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-medium text-white hover:bg-teal-700 disabled:opacity-50"
                    >
                      {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                      <span>Confirmar e Salvar</span>
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
