"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Archive,
  ExternalLink,
  FileText,
  Pill,
  Plus,
  Search,
} from "lucide-react";
import { ClinicalDisclaimer } from "@/components/clinical-disclaimer";
import type { ItemSummaryDto } from "@/lib/items/items";
import {
  buildAnvisaSearchUrl,
  DRUG_TYPES,
  ITEM_CATEGORIES,
} from "@/lib/items/validation";

interface ProfileOption {
  id: string;
  name: string;
  isPet: boolean;
}

interface ItemsCatalogProps {
  initialItems: ItemSummaryDto[];
  profiles: ProfileOption[];
  initialProfileFilter?: string;
  stockSummaries?: Record<
    string,
    {
      activeBalance: number;
      coverageDays: number | null;
      isBelowMinimum: boolean;
    }
  >;
}

const CATEGORY_LABELS: Record<string, string> = {
  MEDICAMENTO: "Medicamento",
  VITAMINA: "Vitamina",
  SUPLEMENTO: "Suplemento",
};

const DRUG_TYPE_LABELS: Record<string, string> = {
  REFERENCIA: "Referência",
  GENERICO: "Genérico",
  SIMILAR: "Similar",
  NAO_APLICAVEL: "Não aplicável",
};

export function ItemsCatalog({
  initialItems,
  profiles,
  initialProfileFilter = "",
  stockSummaries = {},
}: ItemsCatalogProps) {
  const [items, setItems] = useState<ItemSummaryDto[]>(initialItems);
  const [profileFilter, setProfileFilter] = useState(initialProfileFilter);
  const [categoryFilter, setCategoryFilter] = useState("");
  const [showArchived, setShowArchived] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [showForm, setShowForm] = useState(false);

  // Form state
  const [profileId, setProfileId] = useState(
    initialProfileFilter || profiles[0]?.id || ""
  );
  const [name, setName] = useState("");
  const [category, setCategory] = useState<string>("MEDICAMENTO");
  const [drugType, setDrugType] = useState<string>("REFERENCIA");
  const [activeIngredient, setActiveIngredient] = useState("");
  const [brand, setBrand] = useState("");
  const [dosageValue, setDosageValue] = useState("");
  const [dosageUnit, setDosageUnit] = useState("mg");
  const [presentation, setPresentation] = useState("");
  const [referenceItemId, setReferenceItemId] = useState("");
  const [anvisaLeafletUrl, setAnvisaLeafletUrl] = useState("");
  const [minStockUnits, setMinStockUnits] = useState("0");
  const [dosageTolerancePct, setDosageTolerancePct] = useState("");
  const [allowHalfPill, setAllowHalfPill] = useState(false);
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const selectedProfile = useMemo(
    () => profiles.find((p) => p.id === profileId),
    [profiles, profileId]
  );

  const referenceOptions = useMemo(
    () =>
      items.filter(
        (i) => !i.isArchived && i.drugType === "REFERENCIA"
      ),
    [items]
  );

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (!showArchived && item.isArchived) return false;
      if (profileFilter && item.profileId !== profileFilter) return false;
      if (categoryFilter && item.category !== categoryFilter) return false;
      if (q) {
        const hay = `${item.name} ${item.activeIngredient} ${item.brand ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, showArchived, profileFilter, categoryFilter, searchQuery]);

  async function reloadItems() {
    const res = await fetch("/api/items?archived=all", { cache: "no-store" });
    if (res.ok) {
      const data = (await res.json()) as ItemSummaryDto[];
      setItems(data);
    }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setFeedback(null);

    setSubmitting(true);
    try {
      const payload = {
        profileId,
        name: name.trim(),
        category,
        drugType,
        activeIngredient: activeIngredient.trim(),
        brand: brand.trim() || null,
        dosageValue: dosageValue ? Number(dosageValue) : null,
        dosageUnit: dosageValue ? dosageUnit.trim() || null : null,
        presentation: presentation.trim() || null,
        referenceItemId:
          (drugType === "GENERICO" || drugType === "SIMILAR") && referenceItemId
            ? referenceItemId
            : null,
        anvisaLeafletUrl: anvisaLeafletUrl.trim() || null,
        minStockUnits: Number(minStockUnits) || 0,
        dosageTolerancePct: dosageTolerancePct
          ? Number(dosageTolerancePct)
          : null,
        allowHalfPill,
        notes: notes.trim() || null,
      };

      const res = await fetch("/api/items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(body.error ?? "Não foi possível cadastrar o item.");
        return;
      }

      setName("");
      setActiveIngredient("");
      setBrand("");
      setDosageValue("");
      setPresentation("");
      setReferenceItemId("");
      setAnvisaLeafletUrl("");
      setMinStockUnits("0");
      setDosageTolerancePct("");
      setAllowHalfPill(false);
      setNotes("");
      setShowForm(false);
      setFeedback("Item cadastrado no catálogo.");
      await reloadItems();
    } catch {
      setError("Falha de comunicação ao cadastrar item.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          <div className="relative min-w-[200px] flex-1 sm:max-w-xs">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar nome, princípio ativo, marca..."
              aria-label="Buscar itens"
              className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 outline-none focus:border-teal-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
          </div>

          <select
            aria-label="Filtrar por perfil"
            value={profileFilter}
            onChange={(e) => setProfileFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          >
            <option value="">Todos os perfis</option>
            {profiles.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filtrar por categoria"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          >
            <option value="">Todas categorias</option>
            {ITEM_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {CATEGORY_LABELS[c]}
              </option>
            ))}
          </select>

          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
            <input
              type="checkbox"
              checked={showArchived}
              onChange={(e) => setShowArchived(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-teal-600"
            />
            <span>Mostrar arquivados</span>
          </label>
        </div>

        <button
          type="button"
          onClick={() => setShowForm((prev) => !prev)}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-teal-700"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>{showForm ? "Fechar formulário" : "Novo item"}</span>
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

      {showForm && (
        <form
          onSubmit={handleCreate}
          className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
        >
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Cadastrar medicamento, vitamina ou suplemento
          </h2>

          <ClinicalDisclaimer profileIsPet={selectedProfile?.isPet} />

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label
                htmlFor="item-profile"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400"
              >
                Perfil *
              </label>
              <select
                id="item-profile"
                value={profileId}
                onChange={(e) => setProfileId(e.target.value)}
                required
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              >
                {profiles.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="item-name"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400"
              >
                Nome comercial / rótulo *
              </label>
              <input
                id="item-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex.: Puran T4 150mcg"
                required
                maxLength={120}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
            </div>

            <div>
              <label
                htmlFor="item-ingredient"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400"
              >
                Princípio ativo / nutriente *
              </label>
              <input
                id="item-ingredient"
                type="text"
                value={activeIngredient}
                onChange={(e) => setActiveIngredient(e.target.value)}
                placeholder="Ex.: Levotiroxina sódica"
                required
                maxLength={120}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
            </div>

            <div>
              <label
                htmlFor="item-category"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400"
              >
                Categoria *
              </label>
              <select
                id="item-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              >
                {ITEM_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {CATEGORY_LABELS[c]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="item-drugtype"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400"
              >
                Classificação *
              </label>
              <select
                id="item-drugtype"
                value={drugType}
                onChange={(e) => setDrugType(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              >
                {DRUG_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {DRUG_TYPE_LABELS[t]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="item-brand"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400"
              >
                Laboratório / Marca
              </label>
              <input
                id="item-brand"
                type="text"
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                placeholder="Ex.: Sanofi, Medley"
                maxLength={80}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label
                  htmlFor="item-dosage-val"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-400"
                >
                  Dosagem
                </label>
                <input
                  id="item-dosage-val"
                  type="number"
                  step="any"
                  min="0"
                  value={dosageValue}
                  onChange={(e) => setDosageValue(e.target.value)}
                  placeholder="150"
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
              <div>
                <label
                  htmlFor="item-dosage-unit"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-400"
                >
                  Unidade
                </label>
                <input
                  id="item-dosage-unit"
                  type="text"
                  value={dosageUnit}
                  onChange={(e) => setDosageUnit(e.target.value)}
                  placeholder="mcg, mg, UI"
                  maxLength={20}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="item-presentation"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400"
              >
                Apresentação
              </label>
              <input
                id="item-presentation"
                type="text"
                value={presentation}
                onChange={(e) => setPresentation(e.target.value)}
                placeholder="Ex.: Caixa com 30 comprimidos"
                maxLength={120}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
            </div>

            <div>
              <label
                htmlFor="item-min-stock"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400"
              >
                Estoque mínimo (unidades)
              </label>
              <input
                id="item-min-stock"
                type="number"
                min="0"
                step="1"
                value={minStockUnits}
                onChange={(e) => setMinStockUnits(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
            </div>

            {(drugType === "GENERICO" || drugType === "SIMILAR") && (
              <div>
                <label
                  htmlFor="item-reference"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-400"
                >
                  Medicamento referência equivalente
                </label>
                <select
                  id="item-reference"
                  value={referenceItemId}
                  onChange={(e) => setReferenceItemId(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                >
                  <option value="">Nenhum vinculado</option>
                  {referenceOptions.map((ref) => (
                    <option key={ref.id} value={ref.id}>
                      {ref.name} ({ref.profileName})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="sm:col-span-2">
              <label
                htmlFor="item-anvisa"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400"
              >
                URL direta da bula na Anvisa (https://, opcional)
              </label>
              <input
                id="item-anvisa"
                type="url"
                value={anvisaLeafletUrl}
                onChange={(e) => setAnvisaLeafletUrl(e.target.value)}
                placeholder="https://consultas.anvisa.gov.br/..."
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
            </div>

            <div>
              <label
                htmlFor="item-tolerance"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400"
              >
                Tolerância de dosagem (% opcional)
              </label>
              <input
                id="item-tolerance"
                type="number"
                min="0"
                max="50"
                step="0.5"
                value={dosageTolerancePct}
                onChange={(e) => setDosageTolerancePct(e.target.value)}
                placeholder="Usa padrão global se vazio"
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={allowHalfPill}
                onChange={(e) => setAllowHalfPill(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-teal-600"
              />
              <span>Permite partir comprimido ao meio</span>
            </label>
          </div>

          <div>
            <label
              htmlFor="item-notes"
              className="block text-xs font-medium text-slate-600 dark:text-slate-400"
            >
              Observações (ex.: espécie/peso do pet, instruções de uso)
            </label>
            <textarea
              id="item-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              maxLength={1000}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700 disabled:opacity-50"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>{submitting ? "Salvando..." : "Salvar item"}</span>
            </button>
          </div>
        </form>
      )}

      {filteredItems.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center dark:border-slate-700 dark:bg-slate-900">
          <Pill className="mx-auto h-8 w-8 text-slate-400" aria-hidden="true" />
          <p className="mt-3 text-sm font-medium text-slate-900 dark:text-slate-100">
            Nenhum item encontrado
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Cadastre medicamentos, vitaminas ou suplementos para acompanhar
            equivalentes, bulas na Anvisa e receitas vinculadas.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredItems.map((item) => {
            const anvisaHref =
              item.anvisaLeafletUrl ||
              buildAnvisaSearchUrl(item.activeIngredient, item.name);

            return (
              <article
                key={item.id}
                className={`flex flex-col justify-between rounded-2xl border bg-white p-5 shadow-xs dark:bg-slate-900 ${
                  item.isArchived
                    ? "border-slate-200/70 opacity-70 dark:border-slate-800/70"
                    : "border-slate-200 dark:border-slate-800"
                }`}
              >
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-medium text-teal-800 dark:bg-teal-950/60 dark:text-teal-300">
                      {item.profileName}
                    </span>
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                      {CATEGORY_LABELS[item.category] ?? item.category}
                    </span>
                    {item.drugType !== "NAO_APLICAVEL" && (
                      <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-xs font-medium text-sky-800 dark:bg-sky-950/60 dark:text-sky-300">
                        {DRUG_TYPE_LABELS[item.drugType] ?? item.drugType}
                      </span>
                    )}
                    {item.isArchived && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-slate-200 px-2 py-0.5 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                        <Archive className="h-3 w-3" />
                        Arquivado
                      </span>
                    )}
                  </div>

                  <div>
                    <Link
                      href={`/itens/${item.id}`}
                      className="text-base font-semibold text-slate-900 hover:text-teal-700 dark:text-slate-100 dark:hover:text-teal-300"
                    >
                      {item.name}
                    </Link>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      {item.activeIngredient}
                      {item.dosageValue !== null && item.dosageUnit
                        ? ` · ${item.dosageValue}${item.dosageUnit}`
                        : ""}
                    </p>
                  </div>

                  {item.referenceItemName && (
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Referência:{" "}
                      <span className="font-medium text-slate-700 dark:text-slate-300">
                        {item.referenceItemName}
                      </span>
                    </p>
                  )}

                  {stockSummaries[item.id] && (
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      Saldo:{" "}
                      <strong
                        className={
                          stockSummaries[item.id].isBelowMinimum
                            ? "text-rose-700 dark:text-rose-400"
                            : "text-slate-900 dark:text-slate-100"
                        }
                      >
                        {stockSummaries[item.id].activeBalance} un
                      </strong>
                      {stockSummaries[item.id].coverageDays !== null
                        ? ` · ${stockSummaries[item.id].coverageDays}d de cobertura`
                        : ""}
                    </p>
                  )}
                </div>

                <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
                  <div className="flex items-center gap-3">
                    <a
                      href={anvisaHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-teal-700 hover:underline dark:text-teal-300"
                    >
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{item.anvisaLeafletUrl ? "Bula Anvisa" : "Buscar bula"}</span>
                    </a>
                    <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400">
                      <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                      {item.prescriptionsCount}
                    </span>
                  </div>

                  <Link
                    href={`/itens/${item.id}`}
                    className="rounded-lg bg-slate-100 px-3 py-1.5 font-medium text-slate-800 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                  >
                    Detalhes
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
