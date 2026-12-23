"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  History,
  MinusCircle,
  PackagePlus,
  RefreshCw,
  Scale,
  Trash2,
} from "lucide-react";
import type { ExpirySeverity } from "@/lib/stock/dates-and-alerts";
import { REGIMEN_MODES } from "@/lib/stock/regimen-math";

export interface LotViewDto {
  id: string;
  lotCode: string | null;
  expiryDate: string;
  initialQuantity: number;
  remainingQuantity: number;
  unitCost: number | null;
  status: string;
  expirySeverity: ExpirySeverity;
  daysRemaining: number;
  isFefoPriority: boolean;
}

export interface RegimenViewDto {
  id: string;
  mode: string;
  dosePerDay: number;
  startDate: string;
  durationDays: number | null;
  daysOn: number | null;
  daysOff: number | null;
  effectiveDailyRate: number | null;
  expectedDailyRate: number;
  lastDeductedDate: string | null;
  calibration: {
    theoreticalDailyRate: number;
    suggestedDailyRate: number;
    divergencePct: number;
    needsReview: boolean;
  } | null;
}

export interface MovementViewDto {
  id: string;
  lotCode: string | null;
  type: string;
  quantityDelta: number;
  referenceDate: string | null;
  reason: string | null;
  createdAt: string;
}

interface ItemStockPanelProps {
  itemId: string;
  minStockUnits: number;
  initialLots: LotViewDto[];
  initialRegimen: RegimenViewDto | null;
  initialMovements: MovementViewDto[];
  todayLocal: string;
}

function severityBadge(sev: ExpirySeverity) {
  switch (sev) {
    case "VENCIDO":
      return "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300";
    case "CRITICO":
      return "bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300";
    case "ATENCAO":
      return "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300";
    case "INFORMATIVO":
      return "bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300";
    default:
      return "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300";
  }
}

export function ItemStockPanel({
  itemId,
  minStockUnits,
  initialLots,
  initialRegimen,
  initialMovements,
  todayLocal,
}: ItemStockPanelProps) {
  const router = useRouter();
  const [lots] = useState<LotViewDto[]>(initialLots);
  const [regimen] = useState<RegimenViewDto | null>(initialRegimen);
  const [movements] = useState<MovementViewDto[]>(initialMovements);

  // Add lot state
  const [lotCode, setLotCode] = useState("");
  const [expiryDate, setExpiryDate] = useState("");
  const [quantity, setQuantity] = useState("");
  const [unitCost, setUnitCost] = useState("");

  // Reconcile state
  const [showReconcile, setShowReconcile] = useState(false);
  const [physicalCount, setPhysicalCount] = useState("");
  const [reconcileReason, setReconcileReason] = useState("");

  // Regimen state
  const [mode, setMode] = useState(initialRegimen?.mode ?? "CONTINUO");
  const [dosePerDay, setDosePerDay] = useState(
    initialRegimen ? String(initialRegimen.dosePerDay) : "1"
  );
  const [startDate, setStartDate] = useState(
    initialRegimen?.startDate ?? todayLocal
  );
  const [durationDays, setDurationDays] = useState(
    initialRegimen?.durationDays ? String(initialRegimen.durationDays) : "7"
  );
  const [daysOn, setDaysOn] = useState(
    initialRegimen?.daysOn ? String(initialRegimen.daysOn) : "21"
  );
  const [daysOff, setDaysOff] = useState(
    initialRegimen?.daysOff !== null && initialRegimen?.daysOff !== undefined
      ? String(initialRegimen.daysOff)
      : "7"
  );

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const activeLots = lots.filter(
    (l) => l.status === "ATIVO" && l.remainingQuantity > 0
  );
  const activeBalance =
    Math.round(activeLots.reduce((acc, l) => acc + l.remainingQuantity, 0) * 1000) /
    1000;
  const coverageDays =
    regimen && regimen.expectedDailyRate > 0
      ? Math.floor(activeBalance / regimen.expectedDailyRate)
      : null;

  async function handleAddLot(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    setBusy(true);
    try {
      const res = await fetch("/api/lots", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          itemId,
          lotCode: lotCode.trim() || null,
          expiryDate,
          quantity: Number(quantity),
          unitCost: unitCost ? Number(unitCost) : null,
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(body.error ?? "Erro ao cadastrar lote.");
        return;
      }
      setLotCode("");
      setExpiryDate("");
      setQuantity("");
      setUnitCost("");
      setFeedback("Lote registrado com sucesso.");
      router.refresh();
    } catch {
      setError("Falha de comunicação ao cadastrar lote.");
    } finally {
      setBusy(false);
    }
  }

  async function handleLotAction(
    lotId: string,
    action: "BAIXA_MANUAL" | "DESCARTE",
    qty = 1
  ) {
    setError(null);
    setFeedback(null);
    setBusy(true);
    try {
      const res = await fetch(`/api/lots/${lotId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, quantity: qty }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(body.error ?? "Erro ao movimentar lote.");
        return;
      }
      setFeedback(
        action === "DESCARTE" ? "Lote descartado." : "Baixa manual registrada."
      );
      router.refresh();
    } catch {
      setError("Falha de comunicação ao movimentar lote.");
    } finally {
      setBusy(false);
    }
  }

  async function handleReconcile(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    setBusy(true);
    try {
      const res = await fetch("/api/stock/reconcile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          itemId,
          physicalCount: Number(physicalCount),
          reason: reconcileReason.trim() || null,
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(body.error ?? "Erro ao conciliar estoque.");
        return;
      }
      setShowReconcile(false);
      setPhysicalCount("");
      setReconcileReason("");
      setFeedback(`Conciliação aplicada (delta: ${body.delta}).`);
      router.refresh();
    } catch {
      setError("Falha de comunicação na conciliação.");
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveRegimen(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    setBusy(true);
    try {
      const res = await fetch("/api/regimens", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          itemId,
          mode,
          dosePerDay: Number(dosePerDay),
          startDate,
          durationDays: mode === "POR_DIAS" ? Number(durationDays) : null,
          daysOn: mode === "CICLO" ? Number(daysOn) : null,
          daysOff: mode === "CICLO" ? Number(daysOff) : null,
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(body.error ?? "Erro ao salvar posologia.");
        return;
      }
      setFeedback("Posologia atualizada.");
      router.refresh();
    } catch {
      setError("Falha de comunicação ao salvar posologia.");
    } finally {
      setBusy(false);
    }
  }

  async function handleConfirmSuggestedRate() {
    if (!regimen?.calibration) return;
    setError(null);
    setFeedback(null);
    setBusy(true);
    try {
      const res = await fetch(`/api/regimens/${regimen.id}/confirm-rate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          effectiveDailyRate: regimen.calibration.suggestedDailyRate,
        }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        setError(body.error ?? "Não foi possível confirmar a taxa efetiva.");
        return;
      }
      setFeedback("Taxa efetiva de consumo confirmada.");
      router.refresh();
    } catch {
      setError("Falha ao confirmar taxa efetiva.");
    } finally {
      setBusy(false);
    }
  }

  async function handleRunDailyDeduction() {
    setError(null);
    setFeedback(null);
    setBusy(true);
    try {
      const res = await fetch("/api/stock/run-daily-deduction", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(body.error ?? "Erro na baixa automática.");
        return;
      }
      setFeedback(
        `Rotina diária executada (${body.movementsCreated} movimento(s) criado(s)).`
      );
      router.refresh();
    } catch {
      setError("Falha de comunicação na baixa automática.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Estoque FEFO & Posologia
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Saldo válido: <strong>{activeBalance}</strong> un
              {minStockUnits > 0 ? ` (mínimo: ${minStockUnits})` : ""}
              {coverageDays !== null
                ? ` · Cobertura estimada: ${coverageDays} dia(s)`
                : ""}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setShowReconcile((p) => !p);
                setPhysicalCount(String(activeBalance));
              }}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-slate-800 dark:bg-teal-600 dark:hover:bg-teal-700"
            >
              <Scale className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Conciliar</span>
            </button>

            <button
              type="button"
              onClick={handleRunDailyDeduction}
              disabled={busy}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Rodar baixa do dia</span>
            </button>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200"
          >
            {error}
          </div>
        )}

        {feedback && (
          <div
            role="status"
            className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200"
          >
            {feedback}
          </div>
        )}

        {regimen?.calibration?.needsReview && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-200">
            <div className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <p>
                Consumo real recente (~
                <strong>{regimen.calibration.suggestedDailyRate}/dia</strong>)
                diverge em <strong>{regimen.calibration.divergencePct}%</strong>{" "}
                da posologia teórica ({regimen.dosePerDay}/dia).
              </p>
            </div>
            <button
              type="button"
              onClick={handleConfirmSuggestedRate}
              disabled={busy}
              className="inline-flex items-center gap-1 rounded-lg bg-amber-700 px-3 py-1.5 font-medium text-white hover:bg-amber-800"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>Aplicar taxa sugerida</span>
            </button>
          </div>
        )}

        {showReconcile && (
          <form
            onSubmit={handleReconcile}
            className="mt-4 grid gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-[150px_1fr_auto] sm:items-end dark:border-slate-700 dark:bg-slate-950/60"
          >
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                Contagem física *
              </label>
              <input
                type="number"
                min="0"
                step="any"
                required
                value={physicalCount}
                onChange={(e) => setPhysicalCount(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                Motivo (opcional)
              </label>
              <input
                type="text"
                value={reconcileReason}
                onChange={(e) => setReconcileReason(e.target.value)}
                placeholder="Ex.: Conferência no armário"
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="rounded-xl bg-teal-600 px-4 py-2 text-xs font-medium text-white hover:bg-teal-700"
            >
              Confirmar ajuste
            </button>
          </form>
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Lotes */}
        <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
            <PackagePlus className="h-4 w-4 text-teal-600" aria-hidden="true" />
            <span>Lotes e Validade (ordem FEFO)</span>
          </h3>

          <form onSubmit={handleAddLot} className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                Validade *
              </label>
              <input
                type="date"
                required
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                Quantidade *
              </label>
              <input
                type="number"
                step="any"
                min="0.001"
                required
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                placeholder="30"
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                Código do lote (opcional)
              </label>
              <input
                type="text"
                value={lotCode}
                onChange={(e) => setLotCode(e.target.value)}
                placeholder="L2026A"
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                Custo unitário (R$, opcional)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={unitCost}
                onChange={(e) => setUnitCost(e.target.value)}
                placeholder="1.50"
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
            <div className="sm:col-span-2 flex justify-end">
              <button
                type="submit"
                disabled={busy}
                className="rounded-xl bg-teal-600 px-4 py-2 text-xs font-medium text-white hover:bg-teal-700 disabled:opacity-50"
              >
                Adicionar lote
              </button>
            </div>
          </form>

          {lots.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Nenhum lote cadastrado para este item.
            </p>
          ) : (
            <ul className="space-y-2">
              {lots.map((lot) => (
                <li
                  key={lot.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 p-3 text-xs dark:border-slate-800"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-semibold text-slate-900 dark:text-slate-100">
                        {lot.lotCode || "Sem código"}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${severityBadge(lot.expirySeverity)}`}
                      >
                        {lot.expirySeverity}
                      </span>
                      {lot.isFefoPriority && (
                        <span className="rounded-full bg-teal-100 px-2 py-0.5 text-[11px] font-semibold text-teal-800 dark:bg-teal-950/60 dark:text-teal-300">
                          Usar primeiro (FEFO)
                        </span>
                      )}
                    </div>
                    <p className="text-slate-500 dark:text-slate-400">
                      Validade: {lot.expiryDate} · Saldo:{" "}
                      <strong>{lot.remainingQuantity}</strong> /{" "}
                      {lot.initialQuantity} ({lot.status})
                    </p>
                  </div>

                  <div className="flex items-center gap-1">
                    {lot.status === "ATIVO" && lot.remainingQuantity > 0 && (
                      <button
                        type="button"
                        onClick={() => handleLotAction(lot.id, "BAIXA_MANUAL", 1)}
                        disabled={busy}
                        title="Dar baixa de 1 unidade"
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
                      >
                        <MinusCircle className="h-3.5 w-3.5" />
                        <span>-1</span>
                      </button>
                    )}
                    {lot.status !== "DESCARTADO" && lot.status !== "ESGOTADO" && (
                      <button
                        type="button"
                        onClick={() => handleLotAction(lot.id, "DESCARTE")}
                        disabled={busy}
                        title="Descartar lote"
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Posologia */}
        <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
            <Clock className="h-4 w-4 text-teal-600" aria-hidden="true" />
            <span>Posologia (baixa automática diária)</span>
          </h3>

          <form onSubmit={handleSaveRegimen} className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                Modo
              </label>
              <select
                value={mode}
                onChange={(e) => setMode(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-950"
              >
                {REGIMEN_MODES.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                Dose por dia *
              </label>
              <input
                type="number"
                step="0.001"
                min="0.001"
                required
                value={dosePerDay}
                onChange={(e) => setDosePerDay(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                Data inicial
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
            {mode === "POR_DIAS" && (
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                  Duração (dias)
                </label>
                <input
                  type="number"
                  min="1"
                  value={durationDays}
                  onChange={(e) => setDurationDays(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
            )}
            {mode === "CICLO" && (
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                    Dias ON
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={daysOn}
                    onChange={(e) => setDaysOn(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                    Dias OFF
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={daysOff}
                    onChange={(e) => setDaysOff(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-950"
                  />
                </div>
              </div>
            )}

            <div className="sm:col-span-2 flex justify-end">
              <button
                type="submit"
                disabled={busy}
                className="rounded-xl bg-teal-600 px-4 py-2 text-xs font-medium text-white hover:bg-teal-700 disabled:opacity-50"
              >
                Salvar posologia
              </button>
            </div>
          </form>

          <div className="border-t border-slate-100 pt-3 dark:border-slate-800">
            <h4 className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
              <History className="h-3.5 w-3.5" />
              <span>Últimas movimentações</span>
            </h4>
            {movements.length === 0 ? (
              <p className="text-xs text-slate-500">Nenhuma movimentação ainda.</p>
            ) : (
              <ul className="max-h-56 space-y-1.5 overflow-y-auto text-xs">
                {movements.map((m) => (
                  <li
                    key={m.id}
                    className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-2.5 py-1.5 dark:bg-slate-950"
                  >
                    <span className="truncate text-slate-700 dark:text-slate-300">
                      <strong>{m.type}</strong>
                      {m.lotCode ? ` (${m.lotCode})` : ""}
                      {m.referenceDate ? ` · ${m.referenceDate}` : ""}
                    </span>
                    <span
                      className={`font-semibold ${
                        m.quantityDelta >= 0
                          ? "text-emerald-700 dark:text-emerald-400"
                          : "text-rose-700 dark:text-rose-400"
                      }`}
                    >
                      {m.quantityDelta >= 0 ? `+${m.quantityDelta}` : m.quantityDelta}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
