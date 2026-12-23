"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  ExternalLink,
  MapPin,
  Plus,
  ShoppingCart,
  Trash2,
} from "lucide-react";
import type { BasketScenarioResult } from "@/lib/purchase/solver";

interface SuggestedItemDto {
  itemId: string;
  itemName: string;
  profileName: string;
  activeBalance: number;
  coverageDays: number | null;
  recommendedUnits: number;
  signal: "COMPRAR_AGORA" | "BOM_PRECO" | "AGUARDAR";
  signalReason: string;
}

interface CatalogItemOption {
  id: string;
  name: string;
}

interface StoreOption {
  id: string;
  name: string;
  defaultShippingBrl: number;
  freeShippingThresholdBrl: number | null;
  supportsFreePickup: boolean;
}

interface PurchaseSimulatorProps {
  defaultCep: string | null;
  initialSuggested: SuggestedItemDto[];
  catalogItems: CatalogItemOption[];
  stores: StoreOption[];
}

export function PurchaseSimulator({
  defaultCep,
  initialSuggested,
  catalogItems,
  stores,
}: PurchaseSimulatorProps) {
  const router = useRouter();
  const [horizonDays, setHorizonDays] = useState(30);
  const [basket, setBasket] = useState<
    Array<{
      itemId: string;
      itemName: string;
      unitsNeeded: number;
      signal?: string;
    }>
  >(
    initialSuggested.map((s) => ({
      itemId: s.itemId,
      itemName: s.itemName,
      unitsNeeded: s.recommendedUnits,
      signal: s.signal,
    }))
  );
  const [addItemId, setAddItemId] = useState(catalogItems[0]?.id ?? "");
  const [overrides, setOverrides] = useState<
    Record<string, { pickup: boolean; shippingBrl: string }>
  >({});

  const [simResult, setSimResult] = useState<{
    singleStore: BasketScenarioResult | null;
    splitBasket: BasketScenarioResult | null;
    recommendedStrategy: "SINGLE_STORE" | "SPLIT_BASKET";
    savingsBrl: number;
    unquotedItems: Array<{ itemId: string; itemName: string }>;
  } | null>(null);

  const [chosenScenario, setChosenScenario] = useState<
    "SINGLE_STORE" | "SPLIT_BASKET"
  >("SINGLE_STORE");
  const [fulfillmentStatus, setFulfillmentStatus] = useState<
    "RECEBIDO" | "PENDENTE_ENTREGA"
  >("PENDENTE_ENTREGA");
  const [overrideReason, setOverrideReason] = useState("");
  const [expiries, setExpiries] = useState<Record<string, string>>({});
  const [lotsCodes, setLotsCodes] = useState<Record<string, string>>({});

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  async function handleHorizonChange(days: number) {
    setHorizonDays(days);
    setBusy(true);
    try {
      const res = await fetch(`/api/purchase-sim/suggest?horizonDays=${days}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const data = await res.json();
        setBasket(
          data.suggested.map((s: SuggestedItemDto) => ({
            itemId: s.itemId,
            itemName: s.itemName,
            unitsNeeded: s.recommendedUnits,
            signal: s.signal,
          }))
        );
      }
    } finally {
      setBusy(false);
    }
  }

  function handleAddToBasket() {
    if (!addItemId) return;
    if (basket.some((b) => b.itemId === addItemId)) return;
    const found = catalogItems.find((c) => c.id === addItemId);
    if (!found) return;
    setBasket((prev) => [
      ...prev,
      { itemId: found.id, itemName: found.name, unitsNeeded: 30 },
    ]);
  }

  async function handleSimulate() {
    setError(null);
    setFeedback(null);
    if (basket.length === 0) {
      setError("Adicione ao menos 1 item na cesta para simular.");
      return;
    }

    setBusy(true);
    try {
      const storeOverrides: Record<
        string,
        { pickup?: boolean; shippingBrl?: number }
      > = {};
      for (const [sid, ov] of Object.entries(overrides)) {
        storeOverrides[sid] = {
          pickup: ov.pickup,
          ...(ov.shippingBrl !== ""
            ? { shippingBrl: Number(ov.shippingBrl) }
            : {}),
        };
      }

      const res = await fetch("/api/purchase-sim/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: basket.map((b) => ({
            itemId: b.itemId,
            unitsNeeded: b.unitsNeeded,
          })),
          storeOverrides,
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(body.error ?? "Erro ao simular Compra do Mês.");
        return;
      }
      setSimResult(body);
      setChosenScenario(body.recommendedStrategy);
    } catch {
      setError("Falha de comunicação ao simular.");
    } finally {
      setBusy(false);
    }
  }

  async function handleConfirmPurchase(e: React.FormEvent) {
    e.preventDefault();
    if (!simResult) return;
    const scenario =
      chosenScenario === "SINGLE_STORE"
        ? simResult.singleStore
        : simResult.splitBasket;
    if (!scenario) return;

    setError(null);
    setFeedback(null);
    setBusy(true);
    try {
      const allItems = scenario.stores.flatMap((st) =>
        st.items.map((it) => ({
          itemId: it.itemId,
          storeId: st.storeId,
          quantityPacks: it.quantityPacks,
          unitsPerPack: it.unitsPerPack,
          subtotalBrl: it.subtotalBrl,
          shippingMode: st.shippingMode,
          lotCode: lotsCodes[it.itemId] || null,
          expiryDate: expiries[it.itemId] || null,
        }))
      );

      const recommendedScenario =
        simResult.recommendedStrategy === "SINGLE_STORE"
          ? simResult.singleStore
          : simResult.splitBasket;

      const isOverride = chosenScenario !== simResult.recommendedStrategy;

      const res = await fetch("/api/purchases/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          horizonDays,
          recommendedStrategy: simResult.recommendedStrategy,
          recommendedTotalBrl: recommendedScenario?.totalBrl ?? scenario.totalBrl,
          chosenStrategy: isOverride ? "MANUAL_OVERRIDE" : chosenScenario,
          actualShippingBrl: scenario.totalShippingBrl,
          overrideReason: isOverride ? overrideReason.trim() || null : null,
          fulfillmentStatus,
          items: allItems,
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(body.error ?? "Erro ao confirmar compra.");
        return;
      }
      setFeedback(
        fulfillmentStatus === "RECEBIDO"
          ? "Compra confirmada, preços PAGO e lotes criados com sucesso!"
          : "Compra confirmada como PENDENTE_ENTREGA. Registre lote/validade quando a caixa chegar."
      );
      router.refresh();
    } catch {
      setError("Falha ao confirmar compra.");
    } finally {
      setBusy(false);
    }
  }

  const activeScenario = simResult
    ? chosenScenario === "SINGLE_STORE"
      ? simResult.singleStore
      : simResult.splitBasket
    : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
          <MapPin className="h-4 w-4 text-teal-600" aria-hidden="true" />
          <span>
            CEP de referência:{" "}
            <strong>
              {defaultCep
                ? `${defaultCep.slice(0, 5)}-${defaultCep.slice(5)}`
                : "Não definido"}
            </strong>
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-slate-500">Horizonte:</span>
          {[30, 60, 90].map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => handleHorizonChange(d)}
              className={`rounded-lg px-3 py-1.5 font-medium transition ${
                horizonDays === d
                  ? "bg-teal-600 text-white"
                  : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
              }`}
            >
              {d} dias
            </button>
          ))}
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
          {feedback}{" "}
          <Link href="/decisoes" className="font-semibold underline">
            Ver em /decisoes
          </Link>
        </div>
      )}

      {/* Cesta de necessidade */}
      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            1. Itens da Compra ({basket.length})
          </h2>
          <div className="flex items-center gap-2">
            <select
              value={addItemId}
              onChange={(e) => setAddItemId(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
            >
              {catalogItems.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleAddToBasket}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Adicionar</span>
            </button>
          </div>
        </div>

        {basket.length === 0 ? (
          <p className="text-xs text-slate-500">
            Nenhum item com cobertura abaixo de {horizonDays} dias. Adicione
            itens acima para simular uma compra antecipada.
          </p>
        ) : (
          <div className="space-y-2">
            {basket.map((b) => (
              <div
                key={b.itemId}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 px-3 py-2 text-xs dark:border-slate-800"
              >
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    {b.itemName}
                  </span>
                  {b.signal && (
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                      {b.signal}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <label className="text-slate-500">Unidades:</label>
                  <input
                    type="number"
                    min="1"
                    value={b.unitsNeeded}
                    onChange={(e) =>
                      setBasket((prev) =>
                        prev.map((x) =>
                          x.itemId === b.itemId
                            ? { ...x, unitsNeeded: Number(e.target.value) || 1 }
                            : x
                        )
                      )
                    }
                    className="w-20 rounded-lg border border-slate-200 px-2 py-1 text-right dark:border-slate-700 dark:bg-slate-950"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setBasket((prev) =>
                        prev.filter((x) => x.itemId !== b.itemId)
                      )
                    }
                    className="rounded p-1 text-slate-400 hover:text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Regras rápidas de frete / retirada por loja */}
        <div className="border-t border-slate-100 pt-3 dark:border-slate-800">
          <p className="mb-2 text-xs font-medium text-slate-600 dark:text-slate-400">
            Ajustes rápidos de frete / retirada para esta simulação:
          </p>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {stores.map((s) => {
              const ov = overrides[s.id] ?? { pickup: false, shippingBrl: "" };
              return (
                <div
                  key={s.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 px-3 py-2 text-xs dark:border-slate-800"
                >
                  <span className="truncate font-medium">{s.name}</span>
                  <div className="flex items-center gap-2">
                    {s.supportsFreePickup && (
                      <label className="inline-flex cursor-pointer items-center gap-1 text-[11px]">
                        <input
                          type="checkbox"
                          checked={ov.pickup}
                          onChange={(e) =>
                            setOverrides((prev) => ({
                              ...prev,
                              [s.id]: { ...ov, pickup: e.target.checked },
                            }))
                          }
                        />
                        <span>Retirada</span>
                      </label>
                    )}
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      placeholder={`R$ ${s.defaultShippingBrl}`}
                      value={ov.shippingBrl}
                      onChange={(e) =>
                        setOverrides((prev) => ({
                          ...prev,
                          [s.id]: { ...ov, shippingBrl: e.target.value },
                        }))
                      }
                      className="w-20 rounded-lg border border-slate-200 px-2 py-1 text-right dark:border-slate-700 dark:bg-slate-950"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={handleSimulate}
            disabled={busy || basket.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-teal-700 disabled:opacity-50"
          >
            <ShoppingCart className="h-4 w-4" aria-hidden="true" />
            <span>{busy ? "Simulando..." : "Simular Compra do Mês"}</span>
          </button>
        </div>
      </section>

      {/* Resultado da Simulação */}
      {simResult && (
        <div className="space-y-6">
          {simResult.unquotedItems.length > 0 && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-200">
              Itens sem cotação cadastrada (fora do cálculo):{" "}
              {simResult.unquotedItems.map((u) => u.itemName).join(", ")}.{" "}
              <Link href="/cotacoes" className="font-semibold underline">
                Registrar cotações
              </Link>
            </div>
          )}

          <div className="grid gap-4 md:grid-cols-2">
            {[simResult.singleStore, simResult.splitBasket].map((sc) => {
              if (!sc) return null;
              const isRecommended = sc.strategy === simResult.recommendedStrategy;
              const isSelected = sc.strategy === chosenScenario;
              return (
                <article
                  key={sc.strategy}
                  onClick={() => setChosenScenario(sc.strategy)}
                  className={`cursor-pointer rounded-2xl border p-5 transition ${
                    isSelected
                      ? "border-teal-600 bg-teal-50/40 dark:border-teal-500 dark:bg-teal-950/20"
                      : "border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {sc.strategy === "SINGLE_STORE"
                        ? "Loja Única"
                        : "Cesta Dividida"}
                    </h3>
                    {isRecommended && (
                      <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                        Recomendada
                        {simResult.savingsBrl > 0
                          ? ` (-R$ ${simResult.savingsBrl.toFixed(2)})`
                          : ""}
                      </span>
                    )}
                  </div>

                  <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-slate-100">
                    R$ {sc.totalBrl.toFixed(2)}
                  </p>
                  <p className="text-xs text-slate-500">
                    Produtos: R$ {sc.subtotalBrl.toFixed(2)} · Frete: R${" "}
                    {sc.totalShippingBrl.toFixed(2)}
                    {sc.isPartial ? " · Cobertura parcial" : ""}
                  </p>

                  <div className="mt-4 space-y-3">
                    {sc.stores.map((st) => (
                      <div
                        key={st.storeId}
                        className="rounded-xl border border-slate-100 bg-white/80 p-3 text-xs dark:border-slate-800 dark:bg-slate-950/60"
                      >
                        <div className="flex items-center justify-between font-semibold">
                          <span>{st.storeName}</span>
                          <span>
                            R$ {st.totalBrl.toFixed(2)} (
                            {st.shippingMode === "FREE_PICKUP"
                              ? "Retirada grátis"
                              : `Frete R$ ${st.shippingBrl.toFixed(2)}`}
                            )
                          </span>
                        </div>
                        <ul className="mt-2 space-y-1 text-slate-600 dark:text-slate-400">
                          {st.items.map((it) => (
                            <li
                              key={it.itemId}
                              className="flex items-center justify-between gap-2"
                            >
                              <span>
                                {it.quantityPacks}x {it.itemName} (
                                {it.unitsPerPack} un)
                              </span>
                              <span className="flex items-center gap-2">
                                R$ {it.subtotalBrl.toFixed(2)}
                                {it.productUrl && (
                                  <a
                                    href={it.productUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    onClick={(e) => e.stopPropagation()}
                                    className="text-teal-700 hover:underline"
                                  >
                                    <ExternalLink className="h-3.5 w-3.5" />
                                  </a>
                                )}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </article>
              );
            })}
          </div>

          {activeScenario && (
            <form
              onSubmit={handleConfirmPurchase}
              className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
            >
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Confirmar Compra (
                {chosenScenario === "SINGLE_STORE"
                  ? "Loja Única"
                  : "Cesta Dividida"}
                )
              </h3>

              <div className="flex flex-wrap gap-4 text-xs">
                <label className="inline-flex cursor-pointer items-center gap-2">
                  <input
                    type="radio"
                    name="fulfillment"
                    checked={fulfillmentStatus === "PENDENTE_ENTREGA"}
                    onChange={() => setFulfillmentStatus("PENDENTE_ENTREGA")}
                  />
                  <span>Pedido online em trânsito (PENDENTE_ENTREGA)</span>
                </label>
                <label className="inline-flex cursor-pointer items-center gap-2">
                  <input
                    type="radio"
                    name="fulfillment"
                    checked={fulfillmentStatus === "RECEBIDO"}
                    onChange={() => setFulfillmentStatus("RECEBIDO")}
                  />
                  <span>Já recebi os produtos (criar lotes agora)</span>
                </label>
              </div>

              {chosenScenario !== simResult.recommendedStrategy && (
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                    Motivo da escolha alternativa (opcional)
                  </label>
                  <input
                    type="text"
                    value={overrideReason}
                    onChange={(e) => setOverrideReason(e.target.value)}
                    placeholder="Ex.: Entrega mais rápida em loja única"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                  />
                </div>
              )}

              {fulfillmentStatus === "RECEBIDO" && (
                <div className="grid gap-3 sm:grid-cols-2">
                  {activeScenario.stores.flatMap((s) =>
                    s.items.map((it) => (
                      <div
                        key={it.itemId}
                        className="rounded-xl border border-slate-100 p-3 text-xs dark:border-slate-800"
                      >
                        <p className="font-semibold">{it.itemName}</p>
                        <div className="mt-2 grid grid-cols-2 gap-2">
                          <input
                            type="text"
                            placeholder="Lote (opcional)"
                            value={lotsCodes[it.itemId] ?? ""}
                            onChange={(e) =>
                              setLotsCodes((prev) => ({
                                ...prev,
                                [it.itemId]: e.target.value,
                              }))
                            }
                            className="rounded-lg border border-slate-200 px-2 py-1 dark:border-slate-700 dark:bg-slate-950"
                          />
                          <input
                            type="date"
                            required
                            value={expiries[it.itemId] ?? ""}
                            onChange={(e) =>
                              setExpiries((prev) => ({
                                ...prev,
                                [it.itemId]: e.target.value,
                              }))
                            }
                            className="rounded-lg border border-slate-200 px-2 py-1 dark:border-slate-700 dark:bg-slate-950"
                          />
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={busy}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Confirmar Compra</span>
                </button>
              </div>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
