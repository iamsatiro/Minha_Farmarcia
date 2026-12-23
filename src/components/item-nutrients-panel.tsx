"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { FlaskConical, Plus, Trash2 } from "lucide-react";

export interface NutrientDto {
  id: string;
  itemId: string;
  nutrientName: string;
  displayName: string;
  amountPerDose: number | null;
  amountUnit: string | null;
  dailyValuePct: number | null;
  servingSizeLabel: string | null;
}

interface ItemNutrientsPanelProps {
  itemId: string;
  initialNutrients: NutrientDto[];
}

export function ItemNutrientsPanel({
  itemId,
  initialNutrients,
}: ItemNutrientsPanelProps) {
  const router = useRouter();
  const [nutrients, setNutrients] = useState<NutrientDto[]>(initialNutrients);
  const [displayName, setDisplayName] = useState("");
  const [amountPerDose, setAmountPerDose] = useState("");
  const [amountUnit, setAmountUnit] = useState("UI");
  const [dailyValuePct, setDailyValuePct] = useState("");
  const [servingSizeLabel, setServingSizeLabel] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function reload() {
    const res = await fetch(`/api/nutrients?itemId=${itemId}`, {
      cache: "no-store",
    });
    if (res.ok) {
      setNutrients((await res.json()) as NutrientDto[]);
    }
  }

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res = await fetch("/api/nutrients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          itemId,
          displayName: displayName.trim(),
          amountPerDose: amountPerDose ? Number(amountPerDose) : null,
          amountUnit: amountUnit.trim() || null,
          dailyValuePct: dailyValuePct ? Number(dailyValuePct) : null,
          servingSizeLabel: servingSizeLabel.trim() || null,
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(body.error ?? "Erro ao adicionar nutriente.");
        return;
      }
      setDisplayName("");
      setAmountPerDose("");
      setDailyValuePct("");
      setServingSizeLabel("");
      await reload();
      router.refresh();
    } catch {
      setError("Falha de comunicação ao salvar nutriente.");
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(id: string) {
    setBusy(true);
    try {
      await fetch(`/api/nutrients/${id}`, { method: "DELETE" });
      await reload();
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
      <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
        <FlaskConical className="h-4 w-4 text-teal-600" aria-hidden="true" />
        <span>Tabela Nutricional por Porção (Vitaminas & Suplementos)</span>
      </h2>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200"
        >
          {error}
        </div>
      )}

      <form
        onSubmit={handleAdd}
        className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6 lg:items-end"
      >
        <div className="lg:col-span-2">
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
            Nutriente *
          </label>
          <input
            type="text"
            required
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="Ex.: Vitamina D3, Magnésio"
            className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-950"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
            Qtd/dose *
          </label>
          <input
            type="number"
            step="any"
            min="0.001"
            required
            value={amountPerDose}
            onChange={(e) => setAmountPerDose(e.target.value)}
            placeholder="2000"
            className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-950"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
            Unidade *
          </label>
          <select
            value={amountUnit}
            onChange={(e) => setAmountUnit(e.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-950"
          >
            <option value="UI">UI</option>
            <option value="mcg">mcg</option>
            <option value="mg">mg</option>
            <option value="g">g</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
            %VD (opcional)
          </label>
          <input
            type="number"
            step="any"
            min="0"
            value={dailyValuePct}
            onChange={(e) => setDailyValuePct(e.target.value)}
            placeholder="100"
            className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-950"
          />
        </div>
        <button
          type="submit"
          disabled={busy}
          className="inline-flex min-h-[34px] items-center justify-center gap-1 rounded-xl bg-teal-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-teal-700"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Adicionar</span>
        </button>
      </form>

      {nutrients.length === 0 ? (
        <p className="text-xs text-slate-500">
          Nenhum nutriente cadastrado neste item.
        </p>
      ) : (
        <div className="flex flex-wrap gap-2">
          {nutrients.map((n) => (
            <div
              key={n.id}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
            >
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                {n.displayName}:
              </span>
              <span className="text-slate-600 dark:text-slate-300">
                {n.amountPerDose} {n.amountUnit}
                {n.dailyValuePct !== null ? ` (${n.dailyValuePct}% VD)` : ""}
              </span>
              <button
                type="button"
                onClick={() => handleDelete(n.id)}
                disabled={busy}
                aria-label={`Remover ${n.displayName}`}
                className="text-slate-400 hover:text-rose-600"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
