"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { AlertTriangle, Filter, PackageCheck } from "lucide-react";
import type { AlertType, StockAlertEntry } from "@/lib/stock/alerts";

interface ProfileOption {
  id: string;
  name: string;
}

interface StockAlertsBoardProps {
  alerts: StockAlertEntry[];
  counts: {
    VENCIDO: number;
    CRITICO: number;
    ATENCAO: number;
    INFORMATIVO: number;
    ESTOQUE_MINIMO: number;
  };
  profiles: ProfileOption[];
}

const ALERT_LABELS: Record<AlertType, string> = {
  VENCIDO: "Vencido",
  CRITICO: "Crítico (≤30d)",
  ATENCAO: "Atenção (≤60d)",
  INFORMATIVO: "Informativo (≤90d)",
  OK: "OK",
  ESTOQUE_MINIMO: "Estoque mínimo",
};

function alertStyle(type: AlertType): string {
  switch (type) {
    case "VENCIDO":
    case "CRITICO":
      return "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300";
    case "ATENCAO":
      return "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300";
    case "ESTOQUE_MINIMO":
      return "bg-orange-100 text-orange-800 dark:bg-orange-950/60 dark:text-orange-300";
    default:
      return "bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300";
  }
}

export function StockAlertsBoard({
  alerts,
  counts,
  profiles,
}: StockAlertsBoardProps) {
  const [profileFilter, setProfileFilter] = useState("");
  const [severityFilter, setSeverityFilter] = useState<string>("");

  const filtered = useMemo(() => {
    return alerts.filter((a) => {
      if (profileFilter && a.profileId !== profileFilter) return false;
      if (severityFilter && a.alertType !== severityFilter) return false;
      return true;
    });
  }, [alerts, profileFilter, severityFilter]);

  const totalAlerts =
    counts.VENCIDO +
    counts.CRITICO +
    counts.ATENCAO +
    counts.INFORMATIVO +
    counts.ESTOQUE_MINIMO;

  return (
    <section aria-labelledby="stock-alerts-heading" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <AlertTriangle
            className="h-4 w-4 text-amber-600 dark:text-amber-400"
            aria-hidden="true"
          />
          <h2
            id="stock-alerts-heading"
            className="text-base font-semibold text-slate-900 dark:text-slate-100"
          >
            Alertas de validade e estoque ({totalAlerts})
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Filter className="h-4 w-4 text-slate-400" aria-hidden="true" />
          <select
            aria-label="Filtrar alertas por perfil"
            value={profileFilter}
            onChange={(e) => setProfileFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          >
            <option value="">Todos os perfis</option>
            {profiles.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filtrar alertas por severidade"
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          >
            <option value="">Todas severidades</option>
            <option value="VENCIDO">Vencido ({counts.VENCIDO})</option>
            <option value="CRITICO">Crítico ({counts.CRITICO})</option>
            <option value="ATENCAO">Atenção ({counts.ATENCAO})</option>
            <option value="INFORMATIVO">Informativo ({counts.INFORMATIVO})</option>
            <option value="ESTOQUE_MINIMO">
              Estoque mínimo ({counts.ESTOQUE_MINIMO})
            </option>
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
          <PackageCheck className="h-5 w-5 text-emerald-600" aria-hidden="true" />
          <span>
            Nenhum alerta pendente para os filtros selecionados.
          </span>
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {filtered.map((a, idx) => (
            <Link
              key={`${a.itemId}-${a.alertType}-${a.lotId ?? idx}`}
              href={`/itens/${a.itemId}`}
              className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 transition hover:border-teal-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-teal-800"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${alertStyle(a.alertType)}`}
                  >
                    {ALERT_LABELS[a.alertType]}
                  </span>
                  <span className="text-xs text-slate-500">{a.profileName}</span>
                </div>
                <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {a.itemName}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {a.alertType === "ESTOQUE_MINIMO"
                    ? `Saldo: ${a.activeBalance} un (mín: ${a.minStockUnits})`
                    : `Lote ${a.lotCode || "s/ código"} · Validade ${a.expiryDate}`}
                </p>
              </div>
              <span className="shrink-0 text-xs font-medium text-teal-700 dark:text-teal-300">
                Abrir →
              </span>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
