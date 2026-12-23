"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, PackageCheck, TrendingUp, Truck } from "lucide-react";

interface PendingDeliveryDto {
  id: string;
  decidedAt: string;
  actualTotalBrl: number;
  items: Array<{
    id: string;
    itemId: string;
    itemName: string;
    storeName: string;
    quantityPacks: number;
    unitsPerPack: number;
  }>;
}

interface DecisionDto {
  id: string;
  decidedAt: string;
  horizonDays: number;
  recommendedStrategy: string;
  chosenStrategy: string;
  actualTotalBrl: number;
  actualShippingBrl: number;
  estimatedSavingsBrl: number;
  overrideReason: string | null;
  fulfillmentStatus: string;
  items: Array<{
    id: string;
    itemName: string;
    storeName: string;
    quantityPacks: number;
    unitsPerPack: number;
    subtotalBrl: number;
  }>;
}

interface BuyTimingItemDto {
  itemId: string;
  itemName: string;
  profileName: string;
  coverageDays: number | null;
  signal: "COMPRAR_AGORA" | "BOM_PRECO" | "AGUARDAR";
  signalReason: string;
}

interface DecisionsBoardProps {
  summary: {
    decisionsCount: number;
    totalSpentBrl: number;
    totalEstimatedSavingsBrl: number;
    adherencePct: number;
    pendingDeliveriesCount: number;
  };
  pendingDeliveries: PendingDeliveryDto[];
  decisions: DecisionDto[];
  buyTimingSignals: BuyTimingItemDto[];
}

export function DecisionsBoard({
  summary,
  pendingDeliveries,
  decisions,
  buyTimingSignals,
}: DecisionsBoardProps) {
  const router = useRouter();
  const [receivingId, setReceivingId] = useState<string | null>(null);
  const [expiries, setExpiries] = useState<Record<string, string>>({});
  const [lotCodes, setLotCodes] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  async function handleConfirmReceive(
    e: React.FormEvent,
    delivery: PendingDeliveryDto
  ) {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    setBusy(true);
    try {
      const payload = {
        items: delivery.items.map((it) => ({
          decisionItemId: it.id,
          lotCode: lotCodes[it.id] || null,
          expiryDate: expiries[it.id] || "",
        })),
      };
      const res = await fetch(`/api/purchases/${delivery.id}/receive`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(body.error ?? "Erro ao registrar recebimento.");
        return;
      }
      setReceivingId(null);
      setFeedback("Recebimento registrado e novos lotes adicionados ao estoque FEFO.");
      router.refresh();
    } catch {
      setError("Falha de comunicação ao registrar recebimento.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs text-slate-500">Compras confirmadas</p>
          <p className="mt-1 text-lg font-semibold">{summary.decisionsCount}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs text-slate-500">Total investido</p>
          <p className="mt-1 text-lg font-semibold">
            R$ {summary.totalSpentBrl.toFixed(2)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs text-slate-500">Economia acumulada</p>
          <p className="mt-1 text-lg font-semibold text-emerald-700 dark:text-emerald-400">
            R$ {summary.totalEstimatedSavingsBrl.toFixed(2)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs text-slate-500">Aderência ao simulador</p>
          <p className="mt-1 text-lg font-semibold">{summary.adherencePct}%</p>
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

      {pendingDeliveries.length > 0 && (
        <section className="space-y-3 rounded-2xl border border-amber-200 bg-amber-50/60 p-5 dark:border-amber-900/50 dark:bg-amber-950/20">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-amber-900 dark:text-amber-200">
            <Truck className="h-4 w-4" />
            <span>Entregas pendentes ({pendingDeliveries.length})</span>
          </h2>
          {pendingDeliveries.map((del) => (
            <div
              key={del.id}
              className="rounded-xl border border-amber-200 bg-white p-4 text-xs dark:border-amber-900/40 dark:bg-slate-900"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span>
                  Pedido de {del.decidedAt.slice(0, 10)} · R${" "}
                  {del.actualTotalBrl.toFixed(2)} ({del.items.length} item(ns))
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setReceivingId(receivingId === del.id ? null : del.id)
                  }
                  className="inline-flex items-center gap-1 rounded-lg bg-teal-600 px-3 py-1.5 font-medium text-white hover:bg-teal-700"
                >
                  <PackageCheck className="h-3.5 w-3.5" />
                  <span>Registrar recebimento (lote/validade)</span>
                </button>
              </div>

              {receivingId === del.id && (
                <form
                  onSubmit={(e) => handleConfirmReceive(e, del)}
                  className="mt-3 space-y-3 border-t border-slate-100 pt-3 dark:border-slate-800"
                >
                  {del.items.map((it) => (
                    <div
                      key={it.id}
                      className="grid gap-2 sm:grid-cols-[1fr_140px_150px] sm:items-center"
                    >
                      <span className="font-medium">
                        {it.itemName} ({it.quantityPacks}x{it.unitsPerPack})
                      </span>
                      <input
                        type="text"
                        placeholder="Lote (opcional)"
                        value={lotCodes[it.id] ?? ""}
                        onChange={(e) =>
                          setLotCodes((prev) => ({
                            ...prev,
                            [it.id]: e.target.value,
                          }))
                        }
                        className="rounded-lg border border-slate-200 px-2 py-1 dark:border-slate-700 dark:bg-slate-950"
                      />
                      <input
                        type="date"
                        required
                        value={expiries[it.id] ?? ""}
                        onChange={(e) =>
                          setExpiries((prev) => ({
                            ...prev,
                            [it.id]: e.target.value,
                          }))
                        }
                        className="rounded-lg border border-slate-200 px-2 py-1 dark:border-slate-700 dark:bg-slate-950"
                      />
                    </div>
                  ))}
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={busy}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-4 py-1.5 font-medium text-white"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>Confirmar entrada no estoque</span>
                    </button>
                  </div>
                </form>
              )}
            </div>
          ))}
        </section>
      )}

      {/* Melhor Momento de Compra */}
      <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
          <TrendingUp className="h-4 w-4 text-teal-600" />
          <span>Sinais de Melhor Momento de Compra</span>
        </h2>
        {buyTimingSignals.length === 0 ? (
          <p className="text-xs text-slate-500">
            Nenhum item com sinal ativo no momento.
          </p>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {buyTimingSignals.map((bt) => (
              <div
                key={bt.itemId}
                className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 p-3 text-xs dark:border-slate-800"
              >
                <div>
                  <p className="font-semibold text-slate-900 dark:text-slate-100">
                    {bt.itemName} ({bt.profileName})
                  </p>
                  <p className="text-slate-500">{bt.signalReason}</p>
                </div>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                    bt.signal === "COMPRAR_AGORA"
                      ? "bg-rose-100 text-rose-800"
                      : bt.signal === "BOM_PRECO"
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-slate-100 text-slate-700"
                  }`}
                >
                  {bt.signal}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Histórico */}
      <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          Histórico de Decisões ({decisions.length})
        </h2>
        {decisions.length === 0 ? (
          <p className="text-xs text-slate-500">
            Nenhuma compra confirmada ainda.
          </p>
        ) : (
          <div className="space-y-2">
            {decisions.map((d) => (
              <div
                key={d.id}
                className="rounded-xl border border-slate-100 p-3 text-xs dark:border-slate-800"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 font-semibold">
                  <span>
                    {d.decidedAt.slice(0, 10)} · {d.chosenStrategy}
                  </span>
                  <span>
                    R$ {d.actualTotalBrl.toFixed(2)} ({d.fulfillmentStatus})
                  </span>
                </div>
                {d.overrideReason && (
                  <p className="mt-1 text-slate-500">Motivo: {d.overrideReason}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
