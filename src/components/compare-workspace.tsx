"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  BookmarkCheck,
  CheckCircle2,
  FlaskConical,
  Scale,
  Sparkles,
  Trash2,
} from "lucide-react";
import { ClinicalDisclaimer } from "@/components/clinical-disclaimer";

interface ItemOption {
  id: string;
  name: string;
  activeIngredient: string;
  dosageValue: number | null;
  dosageUnit: string | null;
  category: string;
}

interface MedicationsCompareResponse {
  target: {
    id: string;
    name: string;
    activeIngredient: string;
    dosageValue: number | null;
    dosageUnit: string | null;
  };
  referenceBaselinePerDose: number | null;
  options: Array<{
    itemId: string;
    name: string;
    brand: string | null;
    drugType: string;
    dosageValue: number | null;
    dosageUnit: string | null;
    latestPerDose: number | null;
    averagePaidPerDose: number | null;
    lowestPerDose: number | null;
    lowestStoreName: string | null;
    isStaleQuote: boolean;
    monthlySavingsBrl: number | null;
    savingsPct: number | null;
  }>;
}

interface CombinationsCompareResponse {
  tolerancePctUsed: number;
  approvedCombinations: Array<{
    id: string;
    label: string;
    totalDosageValue: number;
    dosageUnit: string;
    deviationPct: number;
    approvedByNote: string | null;
    isActive: boolean;
    totalCostPerDose: number | null;
  }>;
  automaticSuggestions: Array<{
    key: string;
    label: string;
    totalDosageInTargetUnit: number;
    targetUnit: string;
    deviationPct: number;
    totalCostPerDose: number;
    isStaleQuote: boolean;
    parts: Array<{
      itemId: string;
      itemName: string;
      quantityPerDose: number;
      partCostPerDose: number;
      storeName: string;
    }>;
  }>;
  missingPriceItems: Array<{ id: string; name: string }>;
}

interface VitaminsCompareResponse {
  availableNutrients: Array<{ key: string; label: string }>;
  selectedNutrient: { key: string; label: string } | null;
  scaleLabel: string;
  rankedItems: Array<{
    itemId: string;
    itemName: string;
    storeName: string;
    amountPerDose: number;
    amountUnit: string;
    pricePerDose: number;
    scaledPriceBrl: number;
    scaleLabel: string;
    dailyValuePct: number | null;
    servingSizeLabel: string | null;
    otherNutrients: Array<{
      displayName: string;
      amountPerDose: number | null;
      amountUnit: string | null;
      dailyValuePct: number | null;
    }>;
  }>;
}

interface CompareWorkspaceProps {
  items: ItemOption[];
  defaultTolerancePct: number;
  initialVitamins: VitaminsCompareResponse;
}

export function CompareWorkspace({
  items,
  defaultTolerancePct,
  initialVitamins,
}: CompareWorkspaceProps) {
  const [tab, setTab] = useState<"meds" | "vitamins">("meds");
  const [targetItemId, setTargetItemId] = useState(items[0]?.id ?? "");
  const [toleranceInput, setToleranceInput] = useState(
    String(defaultTolerancePct)
  );
  const [medsData, setMedsData] = useState<MedicationsCompareResponse | null>(
    null
  );
  const [combData, setCombData] = useState<CombinationsCompareResponse | null>(
    null
  );
  const [vitData, setVitData] =
    useState<VitaminsCompareResponse>(initialVitamins);
  const [selectedNutrientKey, setSelectedNutrientKey] = useState(
    initialVitamins.selectedNutrient?.key ?? ""
  );
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function loadMedicationComparison(id: string, tol: string) {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const [mRes, cRes] = await Promise.all([
        fetch(`/api/compare/medications?targetItemId=${id}`, {
          cache: "no-store",
        }),
        fetch(
          `/api/compare/combinations?targetItemId=${id}&tolerancePct=${encodeURIComponent(tol)}`,
          { cache: "no-store" }
        ),
      ]);
      if (mRes.ok) setMedsData(await mRes.json());
      if (cRes.ok) setCombData(await cRes.json());
    } catch {
      setError("Erro ao calcular comparações.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (tab === "meds" && targetItemId) {
      loadMedicationComparison(targetItemId, toleranceInput);
    }
  }, [tab, targetItemId, toleranceInput]);

  async function handleSelectNutrient(key: string) {
    setSelectedNutrientKey(key);
    setLoading(true);
    try {
      const res = await fetch(
        `/api/compare/vitamins?nutrientName=${encodeURIComponent(key)}`,
        { cache: "no-store" }
      );
      if (res.ok) setVitData(await res.json());
    } finally {
      setLoading(false);
    }
  }

  async function handleSaveApprovedCombination(
    sug: CombinationsCompareResponse["automaticSuggestions"][number]
  ) {
    setFeedback(null);
    setError(null);
    const note = window.prompt(
      `Nota opcional de validação médica/farmacêutica para "${sug.label}":`
    );
    const res = await fetch("/api/combinations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        targetItemId,
        label: sug.label,
        approvedByNote: note || null,
        parts: sug.parts.map((p) => ({
          componentItemId: p.itemId,
          quantityPerDose: p.quantityPerDose,
        })),
      }),
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      setError(body.error ?? "Erro ao salvar combinação.");
      return;
    }
    setFeedback(`Combinação "${sug.label}" salva como pré-aprovada.`);
    await loadMedicationComparison(targetItemId, toleranceInput);
  }

  async function handleDeleteApproved(id: string) {
    await fetch(`/api/combinations/${id}`, { method: "DELETE" });
    await loadMedicationComparison(targetItemId, toleranceInput);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
        <button
          type="button"
          onClick={() => setTab("meds")}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition ${
            tab === "meds"
              ? "bg-teal-600 text-white"
              : "bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
          }`}
        >
          <Scale className="h-4 w-4" aria-hidden="true" />
          <span>Medicamentos & Combinações</span>
        </button>

        <button
          type="button"
          onClick={() => setTab("vitamins")}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition ${
            tab === "vitamins"
              ? "bg-teal-600 text-white"
              : "bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
          }`}
        >
          <FlaskConical className="h-4 w-4" aria-hidden="true" />
          <span>Vitaminas & Suplementos</span>
        </button>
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

      {tab === "meds" ? (
        <div className="space-y-6">
          <ClinicalDisclaimer />

          <div className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-5 sm:grid-cols-[1fr_180px] dark:border-slate-800 dark:bg-slate-900">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                Medicamento alvo
              </label>
              <select
                value={targetItemId}
                onChange={(e) => setTargetItemId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              >
                {items.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.name} ({i.activeIngredient}
                    {i.dosageValue ? ` ${i.dosageValue}${i.dosageUnit ?? ""}` : ""})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                Tolerância simulação (%)
              </label>
              <input
                type="number"
                min="0"
                max="50"
                step="0.5"
                value={toleranceInput}
                onChange={(e) => setToleranceInput(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
          </div>

          {loading && (
            <p className="text-xs text-slate-500">Calculando comparações...</p>
          )}

          {/* Referência vs Genéricos/Similares */}
          {medsData && (
            <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Referência vs. Genéricos / Similares vinculados
              </h2>
              {medsData.options.length === 0 ? (
                <p className="text-xs text-slate-500">
                  Nenhum equivalente vinculado.
                </p>
              ) : (
                <div className="grid gap-3 md:grid-cols-2">
                  {medsData.options.map((opt) => (
                    <div
                      key={opt.itemId}
                      className="rounded-xl border border-slate-100 p-4 text-xs dark:border-slate-800"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <Link
                            href={`/itens/${opt.itemId}`}
                            className="text-sm font-semibold text-slate-900 hover:text-teal-700 dark:text-slate-100"
                          >
                            {opt.name}
                          </Link>
                          <p className="text-slate-500">
                            {opt.drugType}
                            {opt.brand ? ` · ${opt.brand}` : ""}
                          </p>
                        </div>
                        {opt.isStaleQuote && (
                          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-800">
                            Cotação antiga (&gt;60d)
                          </span>
                        )}
                      </div>

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                        <span>
                          Menor preço:{" "}
                          <strong>
                            {opt.lowestPerDose !== null
                              ? `R$ ${opt.lowestPerDose.toFixed(4)}/dose (${opt.lowestStoreName})`
                              : "Sem cotação"}
                          </strong>
                        </span>
                        {opt.savingsPct !== null && opt.monthlySavingsBrl !== null && (
                          <span
                            className={`font-semibold ${
                              opt.savingsPct > 0
                                ? "text-emerald-700 dark:text-emerald-400"
                                : "text-rose-700"
                            }`}
                          >
                            {opt.savingsPct > 0 ? "-" : "+"}
                            {Math.abs(opt.savingsPct)}% (R${" "}
                            {opt.monthlySavingsBrl.toFixed(2)}/mês)
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* Combinações Pré-aprovadas & Automáticas */}
          {combData && (
            <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
                  <Sparkles className="h-4 w-4 text-teal-600" />
                  <span>
                    Combinações de dosagens (±{combData.tolerancePctUsed}%)
                  </span>
                </h2>
              </div>

              {combData.approvedCombinations.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                    Combinações Pré-aprovadas
                  </p>
                  <div className="grid gap-3 md:grid-cols-2">
                    {combData.approvedCombinations.map((ac) => (
                      <div
                        key={ac.id}
                        className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 text-xs dark:border-emerald-900/50 dark:bg-emerald-950/20"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                              <BookmarkCheck className="h-3 w-3" />
                              Pré-aprovada
                            </span>
                            <p className="mt-1.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
                              {ac.label} = {ac.totalDosageValue}
                              {ac.dosageUnit} ({ac.deviationPct > 0 ? "+" : ""}
                              {ac.deviationPct}%)
                            </p>
                            {ac.approvedByNote && (
                              <p className="mt-0.5 text-slate-600 dark:text-slate-400">
                                Nota: {ac.approvedByNote}
                              </p>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => handleDeleteApproved(ac.id)}
                            aria-label="Excluir combinação"
                            className="rounded p-1 text-slate-400 hover:text-rose-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                        <p className="mt-2 font-semibold text-slate-900 dark:text-slate-100">
                          {ac.totalCostPerDose !== null
                            ? `R$ ${ac.totalCostPerDose.toFixed(4)} / dose`
                            : "Alguma parte está sem cotação"}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Sugestões automáticas ({combData.automaticSuggestions.length})
                </p>
                {combData.automaticSuggestions.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    Nenhuma combinação alternativa encontrada dentro de ±
                    {combData.tolerancePctUsed}%.
                  </p>
                ) : (
                  <div className="grid gap-3 md:grid-cols-2">
                    {combData.automaticSuggestions.map((sug) => (
                      <div
                        key={sug.key}
                        className="flex flex-col justify-between rounded-xl border border-slate-200 p-4 text-xs dark:border-slate-800"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                              {sug.label}
                            </span>
                            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                              {sug.totalDosageInTargetUnit}
                              {sug.targetUnit} (
                              {sug.deviationPct > 0 ? "+" : ""}
                              {sug.deviationPct}%)
                            </span>
                          </div>
                          <ul className="mt-2 space-y-1 text-slate-600 dark:text-slate-400">
                            {sug.parts.map((p) => (
                              <li key={p.itemId}>
                                {p.quantityPerDose}x {p.itemName} — R${" "}
                                {p.partCostPerDose.toFixed(4)} ({p.storeName})
                              </li>
                            ))}
                          </ul>
                        </div>

                        <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 dark:border-slate-800">
                          <span className="font-semibold text-teal-700 dark:text-teal-300">
                            Total: R$ {sug.totalCostPerDose.toFixed(4)} / dose
                          </span>
                          <button
                            type="button"
                            onClick={() => handleSaveApprovedCombination(sug)}
                            className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 font-medium text-white hover:bg-slate-800 dark:bg-teal-600"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>Pré-aprovar</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {combData.missingPriceItems.length > 0 && (
                <p className="text-xs text-slate-500">
                  Apresentações sem cotação (fora do ranking):{" "}
                  {combData.missingPriceItems.map((m) => m.name).join(", ")}.{" "}
                  <Link href="/cotacoes" className="text-teal-700 underline">
                    Registrar cotações
                  </Link>
                </p>
              )}
            </section>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              Selecionar nutriente
            </label>
            <select
              value={selectedNutrientKey}
              onChange={(e) => handleSelectNutrient(e.target.value)}
              className="mt-1 w-full max-w-md rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            >
              {vitData.availableNutrients.length === 0 && (
                <option value="">Nenhum nutriente cadastrado ainda</option>
              )}
              {vitData.availableNutrients.map((n) => (
                <option key={n.key} value={n.key}>
                  {n.label}
                </option>
              ))}
            </select>
          </div>

          {vitData.rankedItems.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-xs text-slate-500 dark:border-slate-700 dark:bg-slate-900">
              Cadastre nutrientes nas vitaminas/suplementos (em{" "}
              <Link href="/itens" className="text-teal-700 underline">
                /itens
              </Link>
              ) e registre ao menos uma cotação para comparar por{" "}
              <strong>R$ / unidade do nutriente</strong>.
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {vitData.rankedItems.map((vit, idx) => (
                <article
                  key={vit.itemId}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-teal-800 dark:bg-teal-950/60 dark:text-teal-300">
                        #{idx + 1} melhor custo-benefício
                      </span>
                      <h3 className="mt-2 text-base font-semibold text-slate-900 dark:text-slate-100">
                        <Link href={`/itens/${vit.itemId}`} className="hover:underline">
                          {vit.itemName}
                        </Link>
                      </h3>
                      <p className="text-xs text-slate-500">
                        {vit.amountPerDose} {vit.amountUnit}/dose · {vit.storeName}
                      </p>
                    </div>

                    <div className="text-right">
                      <p className="text-base font-bold text-emerald-700 dark:text-emerald-400">
                        R$ {vit.scaledPriceBrl.toFixed(2)}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        por {vit.scaleLabel}
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-3 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-400">
                    <span>
                      Secundário: <strong>R$ {vit.pricePerDose.toFixed(4)}/dose</strong>
                    </span>
                    {vit.dailyValuePct !== null && (
                      <span>%VD: {vit.dailyValuePct}%</span>
                    )}
                  </div>

                  {vit.otherNutrients.length > 0 && (
                    <details className="mt-2 text-xs text-slate-500">
                      <summary className="cursor-pointer font-medium text-slate-700 dark:text-slate-300">
                        Outros nutrientes do rótulo ({vit.otherNutrients.length})
                      </summary>
                      <ul className="mt-1.5 space-y-0.5 pl-3">
                        {vit.otherNutrients.map((on, i) => (
                          <li key={i}>
                            {on.displayName}: {on.amountPerDose} {on.amountUnit}
                            {on.dailyValuePct !== null
                              ? ` (${on.dailyValuePct}% VD)`
                              : ""}
                          </li>
                        ))}
                      </ul>
                    </details>
                  )}
                </article>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
