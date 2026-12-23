"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Archive,
  ArchiveRestore,
  ArrowLeft,
  ExternalLink,
  Eye,
  FileText,
  Save,
} from "lucide-react";
import { ClinicalDisclaimer } from "@/components/clinical-disclaimer";
import { PrescriptionViewerModal } from "@/components/prescription-viewer-modal";
import {
  buildAnvisaSearchUrl,
  DRUG_TYPES,
  ITEM_CATEGORIES,
} from "@/lib/items/validation";

interface ItemDetailDto {
  id: string;
  profileId: string;
  profileName: string;
  profileIsPet: boolean;
  name: string;
  category: string;
  drugType: string;
  activeIngredient: string;
  brand: string | null;
  dosageValue: number | null;
  dosageUnit: string | null;
  presentation: string | null;
  referenceItemId: string | null;
  anvisaLeafletUrl: string | null;
  minStockUnits: number;
  dosageTolerancePct: number | null;
  allowHalfPill: boolean;
  notes: string | null;
  isArchived: boolean;
  referenceItem: {
    id: string;
    name: string;
    brand: string | null;
    drugType: string;
    dosageValue: number | null;
    dosageUnit: string | null;
  } | null;
  equivalents: {
    id: string;
    name: string;
    brand: string | null;
    drugType: string;
    dosageValue: number | null;
    dosageUnit: string | null;
  }[];
  prescriptions: {
    id: string;
    title: string;
    prescriberName: string | null;
    issuedAt: string | null;
    expiresAt: string | null;
    isControlled: boolean;
    mimeType: string;
  }[];
}

interface ItemDetailViewProps {
  item: ItemDetailDto;
  profiles: { id: string; name: string; isPet: boolean }[];
  referenceCandidates: { id: string; name: string; profileName: string }[];
}

export function ItemDetailView({
  item,
  profiles,
  referenceCandidates,
}: ItemDetailViewProps) {
  const router = useRouter();
  const [profileId, setProfileId] = useState(item.profileId);
  const [name, setName] = useState(item.name);
  const [category, setCategory] = useState(item.category);
  const [drugType, setDrugType] = useState(item.drugType);
  const [activeIngredient, setActiveIngredient] = useState(
    item.activeIngredient
  );
  const [brand, setBrand] = useState(item.brand ?? "");
  const [dosageValue, setDosageValue] = useState(
    item.dosageValue !== null ? String(item.dosageValue) : ""
  );
  const [dosageUnit, setDosageUnit] = useState(item.dosageUnit ?? "mg");
  const [presentation, setPresentation] = useState(item.presentation ?? "");
  const [referenceItemId, setReferenceItemId] = useState(
    item.referenceItemId ?? ""
  );
  const [anvisaLeafletUrl, setAnvisaLeafletUrl] = useState(
    item.anvisaLeafletUrl ?? ""
  );
  const [minStockUnits, setMinStockUnits] = useState(
    String(item.minStockUnits)
  );
  const [dosageTolerancePct, setDosageTolerancePct] = useState(
    item.dosageTolerancePct !== null ? String(item.dosageTolerancePct) : ""
  );
  const [allowHalfPill, setAllowHalfPill] = useState(item.allowHalfPill);
  const [notes, setNotes] = useState(item.notes ?? "");
  const [isArchived, setIsArchived] = useState(item.isArchived);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [viewingRx, setViewingRx] = useState<{
    id: string;
    title: string;
    originalFilename: string;
    mimeType: string;
  } | null>(null);

  const selectedProfile = profiles.find((p) => p.id === profileId);
  const anvisaHref =
    anvisaLeafletUrl.trim() || buildAnvisaSearchUrl(activeIngredient, name);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    setSaving(true);
    try {
      const res = await fetch(`/api/items/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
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
            (drugType === "GENERICO" || drugType === "SIMILAR") &&
            referenceItemId
              ? referenceItemId
              : null,
          anvisaLeafletUrl: anvisaLeafletUrl.trim() || null,
          minStockUnits: Number(minStockUnits) || 0,
          dosageTolerancePct: dosageTolerancePct
            ? Number(dosageTolerancePct)
            : null,
          allowHalfPill,
          notes: notes.trim() || null,
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(body.error ?? "Erro ao salvar alterações.");
        return;
      }
      setFeedback("Alterações salvas.");
      router.refresh();
    } catch {
      setError("Falha de comunicação ao salvar.");
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleArchive() {
    setError(null);
    setFeedback(null);
    setSaving(true);
    try {
      const res = isArchived
        ? await fetch(`/api/items/${item.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ isArchived: false }),
          })
        : await fetch(`/api/items/${item.id}`, { method: "DELETE" });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        setError(body.error ?? "Não foi possível atualizar o status.");
        return;
      }
      setIsArchived(!isArchived);
      setFeedback(
        !isArchived ? "Item arquivado logicamente." : "Item reativado."
      );
      router.refresh();
    } catch {
      setError("Falha de comunicação ao alterar arquivamento.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/itens"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Voltar para o catálogo</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href={anvisaHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50 px-3.5 py-1.5 text-xs font-medium text-teal-800 hover:bg-teal-100 dark:border-teal-900/60 dark:bg-teal-950/60 dark:text-teal-200"
          >
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {anvisaLeafletUrl.trim()
                ? "Abrir bula Anvisa"
                : "Pesquisar bula na Anvisa"}
            </span>
          </a>

          <button
            type="button"
            onClick={handleToggleArchive}
            disabled={saving}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            {isArchived ? (
              <>
                <ArchiveRestore className="h-3.5 w-3.5" />
                <span>Reativar item</span>
              </>
            ) : (
              <>
                <Archive className="h-3.5 w-3.5" />
                <span>Arquivar item</span>
              </>
            )}
          </button>
        </div>
      </div>

      <ClinicalDisclaimer
        profileIsPet={selectedProfile?.isPet ?? item.profileIsPet}
      />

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

      <form
        onSubmit={handleSave}
        className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
      >
        <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          Dados do item
        </h2>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              Perfil *
            </label>
            <select
              value={profileId}
              onChange={(e) => setProfileId(e.target.value)}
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
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              Nome *
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              maxLength={120}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              Princípio ativo *
            </label>
            <input
              type="text"
              value={activeIngredient}
              onChange={(e) => setActiveIngredient(e.target.value)}
              required
              maxLength={120}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              Categoria
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            >
              {ITEM_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              Classificação
            </label>
            <select
              value={drugType}
              onChange={(e) => setDrugType(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            >
              {DRUG_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              Marca
            </label>
            <input
              type="text"
              value={brand}
              onChange={(e) => setBrand(e.target.value)}
              maxLength={80}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                Dosagem
              </label>
              <input
                type="number"
                step="any"
                min="0"
                value={dosageValue}
                onChange={(e) => setDosageValue(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                Unidade
              </label>
              <input
                type="text"
                value={dosageUnit}
                onChange={(e) => setDosageUnit(e.target.value)}
                maxLength={20}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              Apresentação
            </label>
            <input
              type="text"
              value={presentation}
              onChange={(e) => setPresentation(e.target.value)}
              maxLength={120}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              Estoque mínimo
            </label>
            <input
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
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                Referência equivalente
              </label>
              <select
                value={referenceItemId}
                onChange={(e) => setReferenceItemId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              >
                <option value="">Nenhum vinculado</option>
                {referenceCandidates
                  .filter((c) => c.id !== item.id)
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.profileName})
                    </option>
                  ))}
              </select>
            </div>
          )}

          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              URL da bula Anvisa (https://)
            </label>
            <input
              type="url"
              value={anvisaLeafletUrl}
              onChange={(e) => setAnvisaLeafletUrl(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              Tolerância (%)
            </label>
            <input
              type="number"
              min="0"
              max="50"
              step="0.5"
              value={dosageTolerancePct}
              onChange={(e) => setDosageTolerancePct(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
        </div>

        <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300">
          <input
            type="checkbox"
            checked={allowHalfPill}
            onChange={(e) => setAllowHalfPill(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-teal-600"
          />
          <span>Permite partir comprimido ao meio</span>
        </label>

        <div>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
            Observações
          </label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            maxLength={1000}
            className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
          />
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700 disabled:opacity-50"
          >
            <Save className="h-4 w-4" aria-hidden="true" />
            <span>{saving ? "Salvando..." : "Salvar alterações"}</span>
          </button>
        </div>
      </form>

      <div className="grid gap-4 md:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Equivalência (Referência / Genéricos / Similares)
          </h2>
          {item.referenceItem && (
            <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">
              Vinculado ao referência:{" "}
              <Link
                href={`/itens/${item.referenceItem.id}`}
                className="font-semibold text-teal-700 hover:underline dark:text-teal-300"
              >
                {item.referenceItem.name}
              </Link>
            </p>
          )}
          {item.equivalents.length > 0 ? (
            <ul className="mt-3 space-y-2">
              {item.equivalents.map((eq) => (
                <li key={eq.id}>
                  <Link
                    href={`/itens/${eq.id}`}
                    className="flex items-center justify-between rounded-xl border border-slate-100 px-3 py-2 text-xs hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800"
                  >
                    <span className="font-medium text-slate-800 dark:text-slate-200">
                      {eq.name}
                    </span>
                    <span className="text-slate-500">{eq.drugType}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            !item.referenceItem && (
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                Nenhum equivalente vinculado ainda.
              </p>
            )
          )}
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Receitas vinculadas
            </h2>
            <Link
              href={`/receitas?profileId=${item.profileId}`}
              className="text-xs font-medium text-teal-700 hover:underline dark:text-teal-300"
            >
              Abrir cofre
            </Link>
          </div>

          {item.prescriptions.length === 0 ? (
            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
              Nenhuma receita vinculada a este item.
            </p>
          ) : (
            <ul className="mt-3 space-y-2">
              {item.prescriptions.map((rx) => (
                <li
                  key={rx.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 px-3 py-2 dark:border-slate-800"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-medium text-slate-800 dark:text-slate-200">
                      <FileText className="mr-1 inline h-3.5 w-3.5 text-teal-600" />
                      {rx.title}
                    </p>
                    {rx.prescriberName && (
                      <p className="truncate text-[11px] text-slate-500">
                        {rx.prescriberName}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setViewingRx({
                        id: rx.id,
                        title: rx.title,
                        originalFilename: rx.title,
                        mimeType: rx.mimeType,
                      })
                    }
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-800 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>Abrir</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <PrescriptionViewerModal
        prescription={viewingRx}
        onClose={() => setViewingRx(null)}
      />
    </div>
  );
}
