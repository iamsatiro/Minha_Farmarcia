"use client";

import { useState, type FormEvent } from "react";
import {
  CheckCircle2,
  Download,
  FileArchive,
  FileJson,
  FileSpreadsheet,
  Save,
} from "lucide-react";
import type { AppConfigDto } from "@/lib/config/app-config";
import { ThemeToggle } from "./theme-toggle";

interface SettingsPanelProps {
  initialConfig: AppConfigDto;
  backupEntities: Array<{ key: string; label: string }>;
}

function formatCepDisplay(cep: string | null): string {
  if (!cep || cep.length !== 8) return cep ?? "";
  return `${cep.slice(0, 5)}-${cep.slice(5)}`;
}

export function SettingsPanel({
  initialConfig,
  backupEntities,
}: SettingsPanelProps) {
  const [defaultCep, setDefaultCep] = useState(
    formatCepDisplay(initialConfig.defaultCep)
  );
  const [criticalDays, setCriticalDays] = useState(
    String(initialConfig.expiryAlertCriticalDays)
  );
  const [warningDays, setWarningDays] = useState(
    String(initialConfig.expiryAlertWarningDays)
  );
  const [infoDays, setInfoDays] = useState(
    String(initialConfig.expiryAlertInfoDays)
  );
  const [tolerancePct, setTolerancePct] = useState(
    String(initialConfig.dosageTolerancePct)
  );
  const [selectedEntity, setSelectedEntity] = useState(
    backupEntities[0]?.key ?? "app_config"
  );

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [backupFeedback, setBackupFeedback] = useState<string | null>(null);

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(null);

    try {
      const response = await fetch("/api/config", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          defaultCep: defaultCep.trim(),
          expiryAlertCriticalDays: Number(criticalDays),
          expiryAlertWarningDays: Number(warningDays),
          expiryAlertInfoDays: Number(infoDays),
          dosageTolerancePct: Number(tolerancePct),
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        const message = Array.isArray(data?.issues)
          ? data.issues
              .map((issue: { message: string }) => issue.message)
              .join(" ")
          : data?.message ?? "Não foi possível salvar as configurações.";
        setError(message);
        return;
      }

      setDefaultCep(formatCepDisplay(data.defaultCep));
      setCriticalDays(String(data.expiryAlertCriticalDays));
      setWarningDays(String(data.expiryAlertWarningDays));
      setInfoDays(String(data.expiryAlertInfoDays));
      setTolerancePct(String(data.dosageTolerancePct));
      setSuccess("Configurações salvas com sucesso.");
    } catch {
      setError("Sem conexão com o servidor doméstico.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDownload(url: string, fallbackName: string, isZip = false) {
    setBackupFeedback(null);
    setError(null);

    try {
      const response = await fetch(url);
      if (!response.ok) {
        setError("Não foi possível gerar o arquivo de backup.");
        return;
      }

      const disposition = response.headers.get("Content-Disposition") ?? "";
      const match = disposition.match(/filename="([^"]+)"/);
      const filename = match?.[1] ?? fallbackName;
      const filesCount = response.headers.get("X-Backup-Files-Count");

      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(objectUrl);

      if (isZip && filesCount === "0") {
        setBackupFeedback(
          "ZIP gerado com sucesso (0 anexos salvos em /app/uploads até o momento)."
        );
      } else {
        setBackupFeedback(`Download iniciado: ${filename}`);
      }
    } catch {
      setError("Sem conexão com o servidor doméstico para exportar backup.");
    }
  }

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          Parâmetros globais da residência
        </h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Esses valores são compartilhados pelos módulos de estoque, comparação
          de dosagens e simulação de compra.
        </p>

        <form onSubmit={handleSave} className="mt-5 space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="default-cep"
                className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                CEP padrão
              </label>
              <input
                id="default-cep"
                type="text"
                inputMode="numeric"
                value={defaultCep}
                onChange={(e) => setDefaultCep(e.target.value)}
                placeholder="01001-000"
                className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-500/30 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div>
              <label
                htmlFor="dosage-tolerance"
                className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                Tolerância de dosagem (%)
              </label>
              <input
                id="dosage-tolerance"
                type="number"
                step="0.1"
                min="0"
                max="50"
                value={tolerancePct}
                onChange={(e) => setTolerancePct(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-500/30 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor="alert-critical"
                className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                Alerta crítico (dias)
              </label>
              <input
                id="alert-critical"
                type="number"
                min="1"
                max="363"
                value={criticalDays}
                onChange={(e) => setCriticalDays(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-500/30 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div>
              <label
                htmlFor="alert-warning"
                className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                Alerta de atenção (dias)
              </label>
              <input
                id="alert-warning"
                type="number"
                min="2"
                max="364"
                value={warningDays}
                onChange={(e) => setWarningDays(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-500/30 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div>
              <label
                htmlFor="alert-info"
                className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                Alerta informativo (dias)
              </label>
              <input
                id="alert-info"
                type="number"
                min="3"
                max="365"
                value={infoDays}
                onChange={(e) => setInfoDays(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-500/30 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-800 dark:border-red-900/60 dark:bg-red-950/60 dark:text-red-200"
            >
              {error}
            </div>
          )}

          {success && (
            <div
              role="status"
              className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-sm text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/60 dark:text-emerald-200"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{success}</span>
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-teal-700 px-5 text-sm font-semibold text-white transition hover:bg-teal-800 focus:outline-none focus:ring-2 focus:ring-teal-500 disabled:opacity-60"
            >
              <Save className="h-4 w-4" aria-hidden="true" />
              <span>{saving ? "Salvando..." : "Salvar configurações"}</span>
            </button>
          </div>
        </form>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          Backup e exportação local
        </h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Na V1, a interface oferece apenas exportação. Para restaurar,
          substitua o arquivo SQLite no volume local de dados.
        </p>

        <div className="mt-5 grid gap-4 md:grid-cols-3">
          <button
            type="button"
            onClick={() =>
              handleDownload(
                "/api/backup/export?format=json",
                "minha-farmacia-backup.json"
              )
            }
            className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-medium text-slate-800 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:hover:bg-slate-800"
          >
            <FileJson className="h-4 w-4 text-teal-700 dark:text-teal-400" aria-hidden="true" />
            <span>Exportar JSON</span>
          </button>

          <div className="flex flex-col gap-2 sm:flex-row">
            <select
              aria-label="Entidade para exportação CSV"
              value={selectedEntity}
              onChange={(e) => setSelectedEntity(e.target.value)}
              className="min-h-[44px] flex-1 rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              {backupEntities.map((entity) => (
                <option key={entity.key} value={entity.key}>
                  {entity.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() =>
                handleDownload(
                  `/api/backup/export?format=csv&entity=${encodeURIComponent(selectedEntity)}`,
                  `minha-farmacia-${selectedEntity}.csv`
                )
              }
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-sm font-medium text-slate-800 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:hover:bg-slate-800"
            >
              <FileSpreadsheet className="h-4 w-4 text-teal-700 dark:text-teal-400" aria-hidden="true" />
              <span>CSV</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() =>
              handleDownload(
                "/api/backup/uploads",
                "minha-farmacia-uploads.zip",
                true
              )
            }
            className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-medium text-slate-800 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:hover:bg-slate-800"
          >
            <FileArchive className="h-4 w-4 text-teal-700 dark:text-teal-400" aria-hidden="true" />
            <span>ZIP de Anexos</span>
          </button>
        </div>

        {backupFeedback && (
          <div
            role="status"
            className="mt-4 flex items-center gap-2 rounded-xl border border-teal-200 bg-teal-50 px-3 py-2.5 text-sm text-teal-900 dark:border-teal-900/60 dark:bg-teal-950/60 dark:text-teal-200"
          >
            <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{backupFeedback}</span>
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          Aparência
        </h2>
        <p className="mt-1 mb-4 text-sm text-slate-600 dark:text-slate-400">
          A preferência é salva neste dispositivo sem flash durante o
          carregamento.
        </p>
        <ThemeToggle />
      </section>
    </div>
  );
}
