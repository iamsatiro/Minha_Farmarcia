"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, ExternalLink, Plus, Store, Truck } from "lucide-react";
import type { StoreDto } from "@/lib/prices/stores";

interface StoresManagerProps {
  initialStores: StoreDto[];
}

export function StoresManager({ initialStores }: StoresManagerProps) {
  const router = useRouter();
  const [stores, setStores] = useState<StoreDto[]>(initialStores);

  // Create form
  const [name, setName] = useState("");
  const [baseUrl, setBaseUrl] = useState("");
  const [defaultShipping, setDefaultShipping] = useState("0");
  const [freeThreshold, setFreeThreshold] = useState("");
  const [supportsPickup, setSupportsPickup] = useState(false);

  // Edit state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editShipping, setEditShipping] = useState("0");
  const [editThreshold, setEditThreshold] = useState("");
  const [editPickup, setEditPickup] = useState(false);
  const [editActive, setEditActive] = useState(true);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  async function reloadStores() {
    const res = await fetch("/api/stores", { cache: "no-store" });
    if (res.ok) {
      setStores((await res.json()) as StoreDto[]);
    }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    setBusy(true);
    try {
      const res = await fetch("/api/stores", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          baseUrl: baseUrl.trim() || null,
          defaultShippingBrl: Number(defaultShipping) || 0,
          freeShippingThresholdBrl: freeThreshold ? Number(freeThreshold) : null,
          supportsFreePickup: supportsPickup,
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(body.error ?? "Não foi possível criar a loja.");
        return;
      }
      setName("");
      setBaseUrl("");
      setDefaultShipping("0");
      setFreeThreshold("");
      setSupportsPickup(false);
      setFeedback("Loja cadastrada.");
      await reloadStores();
      router.refresh();
    } catch {
      setError("Falha de comunicação ao cadastrar loja.");
    } finally {
      setBusy(false);
    }
  }

  function startEdit(s: StoreDto) {
    setEditingId(s.id);
    setEditShipping(String(s.defaultShippingBrl));
    setEditThreshold(
      s.freeShippingThresholdBrl !== null ? String(s.freeShippingThresholdBrl) : ""
    );
    setEditPickup(s.supportsFreePickup);
    setEditActive(s.isActive);
  }

  async function handleSaveEdit(id: string) {
    setError(null);
    setFeedback(null);
    setBusy(true);
    try {
      const res = await fetch(`/api/stores/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          defaultShippingBrl: Number(editShipping) || 0,
          freeShippingThresholdBrl: editThreshold ? Number(editThreshold) : null,
          supportsFreePickup: editPickup,
          isActive: editActive,
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(body.error ?? "Erro ao atualizar loja.");
        return;
      }
      setEditingId(null);
      setFeedback("Regras de frete atualizadas.");
      await reloadStores();
      router.refresh();
    } catch {
      setError("Falha de comunicação ao atualizar loja.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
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
        onSubmit={handleCreate}
        className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
      >
        <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          Adicionar farmácia ou marketplace
        </h2>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              Nome da loja *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex.: Ultrafarma"
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              URL base (https://)
            </label>
            <input
              type="url"
              value={baseUrl}
              onChange={(e) => setBaseUrl(e.target.value)}
              placeholder="https://..."
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              Frete padrão (R$)
            </label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={defaultShipping}
              onChange={(e) => setDefaultShipping(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              Frete grátis acima de (R$)
            </label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={freeThreshold}
              onChange={(e) => setFreeThreshold(e.target.value)}
              placeholder="Opcional"
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300">
            <input
              type="checkbox"
              checked={supportsPickup}
              onChange={(e) => setSupportsPickup(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-teal-600"
            />
            <span>Oferece retirada grátis em loja</span>
          </label>

          <button
            type="submit"
            disabled={busy}
            className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-medium text-white hover:bg-teal-700 disabled:opacity-50"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Adicionar loja</span>
          </button>
        </div>
      </form>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {stores.map((s) => {
          const isEditing = editingId === s.id;
          return (
            <article
              key={s.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300">
                      <Store className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {s.name}
                      </h3>
                      <p className="text-xs text-slate-500">
                        {s.entriesCount}{" "}
                        {s.entriesCount === 1 ? "registro" : "registros"}
                      </p>
                    </div>
                  </div>
                  {s.baseUrl && (
                    <a
                      href={s.baseUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Abrir ${s.name}`}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-teal-700 dark:hover:bg-slate-800"
                    >
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  )}
                </div>

                {isEditing ? (
                  <div className="space-y-2.5 border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-slate-500">Frete (R$)</label>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={editShipping}
                          onChange={(e) => setEditShipping(e.target.value)}
                          className="mt-1 w-full rounded-lg border border-slate-200 px-2 py-1 dark:border-slate-700 dark:bg-slate-950"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-500">
                          Grátis acima (R$)
                        </label>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={editThreshold}
                          onChange={(e) => setEditThreshold(e.target.value)}
                          className="mt-1 w-full rounded-lg border border-slate-200 px-2 py-1 dark:border-slate-700 dark:bg-slate-950"
                        />
                      </div>
                    </div>
                    <label className="inline-flex items-center gap-2 text-slate-700 dark:text-slate-300">
                      <input
                        type="checkbox"
                        checked={editPickup}
                        onChange={(e) => setEditPickup(e.target.checked)}
                      />
                      <span>Retirada grátis</span>
                    </label>
                    <label className="ml-4 inline-flex items-center gap-2 text-slate-700 dark:text-slate-300">
                      <input
                        type="checkbox"
                        checked={editActive}
                        onChange={(e) => setEditActive(e.target.checked)}
                      />
                      <span>Ativa</span>
                    </label>
                    <div className="flex gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => handleSaveEdit(s.id)}
                        disabled={busy}
                        className="inline-flex items-center gap-1 rounded-lg bg-teal-600 px-3 py-1.5 font-medium text-white"
                      >
                        <Check className="h-3.5 w-3.5" />
                        <span>Salvar</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="rounded-lg border border-slate-200 px-3 py-1.5 text-slate-600 dark:border-slate-700 dark:text-slate-300"
                      >
                        Cancelar
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-1 text-xs text-slate-600 dark:text-slate-400">
                    <p className="flex items-center gap-1.5">
                      <Truck className="h-3.5 w-3.5 text-slate-400" />
                      Frete padrão: R$ {s.defaultShippingBrl.toFixed(2)}
                    </p>
                    <p>
                      Frete grátis:{" "}
                      {s.freeShippingThresholdBrl !== null
                        ? `acima de R$ ${s.freeShippingThresholdBrl.toFixed(2)}`
                        : "não definido"}
                    </p>
                    <p>
                      Retirada em loja:{" "}
                      {s.supportsFreePickup ? "Grátis" : "Não disponível"}
                    </p>
                  </div>
                )}
              </div>

              {!isEditing && (
                <div className="mt-4 flex justify-end border-t border-slate-100 pt-3 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => startEdit(s)}
                    className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"
                  >
                    Editar frete
                  </button>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}
