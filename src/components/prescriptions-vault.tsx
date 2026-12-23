"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Calendar,
  Eye,
  FileText,
  Filter,
  Plus,
  ShieldAlert,
  Trash2,
  Upload,
} from "lucide-react";
import { ClinicalDisclaimer } from "@/components/clinical-disclaimer";
import { PrescriptionViewerModal } from "@/components/prescription-viewer-modal";

export interface PrescriptionCardDto {
  id: string;
  profileId: string;
  profileName: string;
  profileIsPet: boolean;
  title: string;
  prescriberName: string | null;
  issuedAt: string | null;
  expiresAt: string | null;
  expiryStatus: "VENCIDA" | "EXPIRANDO_15D" | "ATIVA" | "SEM_VALIDADE";
  isControlled: boolean;
  originalFilename: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: string;
  items: { id: string; name: string; isArchived: boolean }[];
}

interface ProfileOption {
  id: string;
  name: string;
  isPet: boolean;
}

interface ItemOption {
  id: string;
  name: string;
  profileId: string;
}

interface PrescriptionsVaultProps {
  initialPrescriptions: PrescriptionCardDto[];
  profiles: ProfileOption[];
  items: ItemOption[];
  initialProfileFilter?: string;
}

function formatDateBr(iso: string | null): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("pt-BR", { timeZone: "UTC" });
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function statusBadge(status: PrescriptionCardDto["expiryStatus"]) {
  switch (status) {
    case "VENCIDA":
      return {
        label: "Vencida",
        cls: "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300",
      };
    case "EXPIRANDO_15D":
      return {
        label: "Vence em ≤15d",
        cls: "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300",
      };
    case "ATIVA":
      return {
        label: "Ativa",
        cls: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300",
      };
    default:
      return {
        label: "Sem validade",
        cls: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
      };
  }
}

export function PrescriptionsVault({
  initialPrescriptions,
  profiles,
  items,
  initialProfileFilter = "",
}: PrescriptionsVaultProps) {
  const [prescriptions, setPrescriptions] =
    useState<PrescriptionCardDto[]>(initialPrescriptions);
  const [profileFilter, setProfileFilter] = useState(initialProfileFilter);
  const [onlyActive, setOnlyActive] = useState(false);
  const [showUploadForm, setShowUploadForm] = useState(false);
  const [viewing, setViewing] = useState<PrescriptionCardDto | null>(null);

  // Form state
  const [profileId, setProfileId] = useState(
    initialProfileFilter || profiles[0]?.id || ""
  );
  const [title, setTitle] = useState("");
  const [prescriberName, setPrescriberName] = useState("");
  const [issuedAt, setIssuedAt] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [isControlled, setIsControlled] = useState(false);
  const [selectedItemIds, setSelectedItemIds] = useState<string[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const selectedProfile = useMemo(
    () => profiles.find((p) => p.id === profileId),
    [profiles, profileId]
  );

  const filteredPrescriptions = useMemo(() => {
    return prescriptions.filter((p) => {
      if (profileFilter && p.profileId !== profileFilter) return false;
      if (onlyActive && p.expiryStatus === "VENCIDA") return false;
      return true;
    });
  }, [prescriptions, profileFilter, onlyActive]);

  async function reloadList() {
    const res = await fetch("/api/prescriptions", { cache: "no-store" });
    if (res.ok) {
      const data = (await res.json()) as PrescriptionCardDto[];
      setPrescriptions(data);
    }
  }

  function toggleItemSelection(id: string) {
    setSelectedItemIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setFeedback(null);

    if (!file) {
      setError("Selecione um arquivo PDF, JPG, PNG ou WebP.");
      return;
    }
    if (!profileId || !title.trim()) {
      setError("Selecione o perfil e informe o título da receita.");
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("profileId", profileId);
      formData.append("title", title.trim());
      if (prescriberName.trim()) {
        formData.append("prescriberName", prescriberName.trim());
      }
      if (issuedAt) formData.append("issuedAt", issuedAt);
      if (expiresAt) formData.append("expiresAt", expiresAt);
      formData.append("isControlled", isControlled ? "true" : "false");
      formData.append("itemIds", JSON.stringify(selectedItemIds));

      const res = await fetch("/api/prescriptions", {
        method: "POST",
        body: formData,
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(body.error ?? "Não foi possível salvar a receita.");
        return;
      }

      setTitle("");
      setPrescriberName("");
      setIssuedAt("");
      setExpiresAt("");
      setIsControlled(false);
      setSelectedItemIds([]);
      setFile(null);
      setShowUploadForm(false);
      setFeedback("Receita arquivada no cofre com qualidade original.");
      await reloadList();
    } catch {
      setError("Falha de comunicação ao enviar o arquivo.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(p: PrescriptionCardDto) {
    setError(null);
    setFeedback(null);
    try {
      const res = await fetch(`/api/prescriptions/${p.id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        setError(body.error ?? "Erro ao excluir receita.");
        return;
      }
      setFeedback(`Receita "${p.title}" removida.`);
      await reloadList();
    } catch {
      setError("Falha de comunicação ao excluir receita.");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-slate-400" aria-hidden="true" />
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
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
            <input
              type="checkbox"
              checked={onlyActive}
              onChange={(e) => setOnlyActive(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-teal-600"
            />
            <span>Ocultar vencidas</span>
          </label>
        </div>

        <button
          type="button"
          onClick={() => setShowUploadForm((prev) => !prev)}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-teal-700"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>{showUploadForm ? "Fechar formulário" : "Nova receita"}</span>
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

      {showUploadForm && (
        <form
          onSubmit={handleUpload}
          className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
        >
          <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
            <Upload className="h-4 w-4 text-teal-600" aria-hidden="true" />
            <span>Arquivar receita médica ou veterinária</span>
          </h2>

          <ClinicalDisclaimer profileIsPet={selectedProfile?.isPet} />

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="rx-profile"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400"
              >
                Perfil *
              </label>
              <select
                id="rx-profile"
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
                htmlFor="rx-title"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400"
              >
                Título / Descrição *
              </label>
              <input
                id="rx-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex.: Receita Endócrino - Levotiroxina"
                required
                maxLength={120}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
            </div>

            <div>
              <label
                htmlFor="rx-prescriber"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400"
              >
                Médico / Veterinário (opcional)
              </label>
              <input
                id="rx-prescriber"
                type="text"
                value={prescriberName}
                onChange={(e) => setPrescriberName(e.target.value)}
                placeholder="Dr(a). Nome"
                maxLength={120}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
            </div>

            <div>
              <label
                htmlFor="rx-file"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400"
              >
                Arquivo original (PDF, JPG, PNG, WebP até 15 MB) *
              </label>
              <input
                id="rx-file"
                type="file"
                accept=".pdf,application/pdf,image/jpeg,image/png,image/webp"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                required
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-teal-50 file:px-3 file:py-1 file:text-xs file:font-medium file:text-teal-700 dark:border-slate-700 dark:bg-slate-950 dark:file:bg-teal-950 dark:file:text-teal-300"
              />
            </div>

            <div>
              <label
                htmlFor="rx-issued"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400"
              >
                Data de emissão
              </label>
              <input
                id="rx-issued"
                type="date"
                value={issuedAt}
                onChange={(e) => setIssuedAt(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
            </div>

            <div>
              <label
                htmlFor="rx-expires"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400"
              >
                Validade da receita
              </label>
              <input
                id="rx-expires"
                type="date"
                value={expiresAt}
                onChange={(e) => setExpiresAt(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300">
            <input
              type="checkbox"
              checked={isControlled}
              onChange={(e) => setIsControlled(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-teal-600"
            />
            <span>Receita de controle especial / retenção na farmácia</span>
          </label>

          {items.length > 0 && (
            <div>
              <p className="mb-2 text-xs font-medium text-slate-600 dark:text-slate-400">
                Vincular a itens cadastrados (opcional)
              </p>
              <div className="flex flex-wrap gap-2">
                {items.map((item) => {
                  const checked = selectedItemIds.includes(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => toggleItemSelection(item.id)}
                      className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                        checked
                          ? "border-teal-600 bg-teal-50 text-teal-800 dark:bg-teal-950/60 dark:text-teal-200"
                          : "border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800"
                      }`}
                    >
                      {item.name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowUploadForm(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700 disabled:opacity-50"
            >
              <Upload className="h-4 w-4" aria-hidden="true" />
              <span>{submitting ? "Enviando..." : "Salvar receita"}</span>
            </button>
          </div>
        </form>
      )}

      {filteredPrescriptions.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center dark:border-slate-700 dark:bg-slate-900">
          <FileText
            className="mx-auto h-8 w-8 text-slate-400"
            aria-hidden="true"
          />
          <p className="mt-3 text-sm font-medium text-slate-900 dark:text-slate-100">
            Nenhuma receita encontrada
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Adicione PDFs ou fotos originais das receitas para consulta rápida
            em consultas médicas ou no balcão da farmácia.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filteredPrescriptions.map((p) => {
            const badge = statusBadge(p.expiryStatus);
            return (
              <article
                key={p.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                          {p.profileName}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${badge.cls}`}
                        >
                          {badge.label}
                        </span>
                        {p.isControlled && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-purple-100 px-2.5 py-0.5 text-xs font-medium text-purple-800 dark:bg-purple-950/60 dark:text-purple-300">
                            <ShieldAlert className="h-3 w-3" />
                            Controlada
                          </span>
                        )}
                      </div>
                      <h3 className="mt-2 truncate text-base font-semibold text-slate-900 dark:text-slate-100">
                        {p.title}
                      </h3>
                      {p.prescriberName && (
                        <p className="text-xs text-slate-600 dark:text-slate-400">
                          Prescritor: {p.prescriberName}
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => handleDelete(p)}
                      aria-label={`Excluir receita ${p.title}`}
                      className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-4 text-xs text-slate-500 dark:text-slate-400">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                      Emissão: {formatDateBr(p.issuedAt)}
                    </span>
                    <span>Validade: {formatDateBr(p.expiresAt)}</span>
                    <span>{formatBytes(p.sizeBytes)}</span>
                  </div>

                  {p.items.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {p.items.map((item) => (
                        <Link
                          key={item.id}
                          href={`/itens/${item.id}`}
                          className="rounded-lg bg-teal-50 px-2.5 py-1 text-xs font-medium text-teal-800 hover:bg-teal-100 dark:bg-teal-950/50 dark:text-teal-200 dark:hover:bg-teal-950"
                        >
                          {item.name}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>

                <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                  <span className="truncate text-xs text-slate-400">
                    {p.originalFilename}
                  </span>
                  <button
                    type="button"
                    onClick={() => setViewing(p)}
                    className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-1.5 text-xs font-medium text-white transition hover:bg-slate-800 dark:bg-teal-600 dark:hover:bg-teal-700"
                  >
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Visualizar</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <PrescriptionViewerModal
        prescription={viewing}
        onClose={() => setViewing(null)}
      />
    </div>
  );
}
