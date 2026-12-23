"use client";

import { useState } from "react";
import Link from "next/link";
import { PawPrint, Pencil, Plus, Trash2, User, Users, Check, X } from "lucide-react";

export interface ProfileItem {
  id: string;
  name: string;
  icon: string | null;
  isPet: boolean;
  sortOrder: number;
  createdAt: string;
  itemsCount: number;
  prescriptionsCount: number;
}

interface ProfilesManagerProps {
  initialProfiles: ProfileItem[];
}

export function ProfilesManager({ initialProfiles }: ProfilesManagerProps) {
  const [profiles, setProfiles] = useState<ProfileItem[]>(initialProfiles);
  const [newName, setNewName] = useState("");
  const [newIcon, setNewIcon] = useState("");
  const [newIsPet, setNewIsPet] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editIcon, setEditIcon] = useState("");
  const [editIsPet, setEditIsPet] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  async function refreshProfiles() {
    const res = await fetch("/api/profiles", { cache: "no-store" });
    if (res.ok) {
      const data = (await res.json()) as ProfileItem[];
      setProfiles(data);
    }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    const trimmed = newName.trim();
    if (!trimmed) {
      setError("Informe o nome do perfil.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/profiles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: trimmed,
          icon: newIcon.trim() || null,
          isPet: newIsPet,
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(body.error ?? "Não foi possível criar o perfil.");
        return;
      }
      setNewName("");
      setNewIcon("");
      setNewIsPet(false);
      setFeedback(`Perfil "${trimmed}" criado com sucesso.`);
      await refreshProfiles();
    } catch {
      setError("Falha de comunicação ao criar perfil.");
    } finally {
      setSubmitting(false);
    }
  }

  function startEdit(profile: ProfileItem) {
    setEditingId(profile.id);
    setEditName(profile.name);
    setEditIcon(profile.icon ?? "");
    setEditIsPet(profile.isPet);
    setError(null);
    setFeedback(null);
  }

  async function handleSaveEdit(id: string) {
    setError(null);
    setFeedback(null);
    const trimmed = editName.trim();
    if (!trimmed) {
      setError("O nome do perfil não pode ficar vazio.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`/api/profiles/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: trimmed,
          icon: editIcon.trim() || null,
          isPet: editIsPet,
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(body.error ?? "Erro ao atualizar perfil.");
        return;
      }
      setEditingId(null);
      setFeedback("Perfil atualizado.");
      await refreshProfiles();
    } catch {
      setError("Falha de comunicação ao atualizar perfil.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(profile: ProfileItem) {
    setError(null);
    setFeedback(null);
    setSubmitting(true);
    try {
      const res = await fetch(`/api/profiles/${profile.id}`, {
        method: "DELETE",
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(
          body.error ??
            "Não foi possível remover o perfil. Verifique se há itens ou receitas vinculadas."
        );
        return;
      }
      setFeedback(`Perfil "${profile.name}" removido.`);
      await refreshProfiles();
    } catch {
      setError("Falha de comunicação ao remover perfil.");
    } finally {
      setSubmitting(false);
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
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
      >
        <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          Novo perfil familiar
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-[1fr_110px_auto_auto] sm:items-end">
          <div>
            <label
              htmlFor="new-profile-name"
              className="block text-xs font-medium text-slate-600 dark:text-slate-400"
            >
              Nome do perfil
            </label>
            <input
              id="new-profile-name"
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Ex.: Avó Maria, Cachorro Thor"
              maxLength={60}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-teal-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          <div>
            <label
              htmlFor="new-profile-icon"
              className="block text-xs font-medium text-slate-600 dark:text-slate-400"
            >
              Ícone (opcional)
            </label>
            <input
              id="new-profile-icon"
              type="text"
              value={newIcon}
              onChange={(e) => setNewIcon(e.target.value)}
              placeholder="🐾 ou 👨"
              maxLength={8}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-teal-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          <label className="inline-flex min-h-[38px] cursor-pointer items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 dark:border-slate-700 dark:text-slate-300">
            <input
              type="checkbox"
              checked={newIsPet}
              onChange={(e) => setNewIsPet(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-teal-600"
            />
            <span>Perfil Pet</span>
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-teal-700 disabled:opacity-50"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Adicionar</span>
          </button>
        </div>
      </form>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {profiles.map((profile) => {
          const isEditing = editingId === profile.id;
          const inUse = profile.itemsCount > 0 || profile.prescriptionsCount > 0;

          return (
            <article
              key={profile.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
            >
              {isEditing ? (
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                      Nome
                    </label>
                    <input
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      maxLength={60}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-950"
                    />
                  </div>
                  <div className="flex items-center gap-3">
                    <input
                      type="text"
                      value={editIcon}
                      onChange={(e) => setEditIcon(e.target.value)}
                      placeholder="Ícone"
                      maxLength={8}
                      className="w-24 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-950"
                    />
                    <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
                      <input
                        type="checkbox"
                        checked={editIsPet}
                        onChange={(e) => setEditIsPet(e.target.checked)}
                        className="h-4 w-4 rounded border-slate-300 text-teal-600"
                      />
                      <span>Pet</span>
                    </label>
                  </div>
                  <div className="flex items-center gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => handleSaveEdit(profile.id)}
                      disabled={submitting}
                      className="inline-flex items-center gap-1 rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-teal-700"
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>Salvar</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                    >
                      <X className="h-3.5 w-3.5" />
                      <span>Cancelar</span>
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-lg text-teal-700 dark:bg-teal-950/60 dark:text-teal-300">
                        {profile.icon ? (
                          <span>{profile.icon}</span>
                        ) : profile.isPet ? (
                          <PawPrint className="h-5 w-5" aria-hidden="true" />
                        ) : profile.name === "Uso Geral" ? (
                          <Users className="h-5 w-5" aria-hidden="true" />
                        ) : (
                          <User className="h-5 w-5" aria-hidden="true" />
                        )}
                      </div>
                      <div>
                        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {profile.name}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {profile.isPet ? "Uso veterinário (Pet)" : "Perfil humano / geral"}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => startEdit(profile)}
                        aria-label={`Editar ${profile.name}`}
                        className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(profile)}
                        disabled={submitting}
                        aria-label={`Remover ${profile.name}`}
                        title={
                          inUse
                            ? "Perfil possui itens ou receitas vinculadas"
                            : "Remover perfil"
                        }
                        className="rounded-lg p-1.5 text-slate-500 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-40 dark:text-slate-400 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
                    <Link
                      href={`/itens?profileId=${profile.id}`}
                      className="font-medium text-teal-700 hover:underline dark:text-teal-300"
                    >
                      {profile.itemsCount}{" "}
                      {profile.itemsCount === 1 ? "item" : "itens"}
                    </Link>
                    <Link
                      href={`/receitas?profileId=${profile.id}`}
                      className="font-medium text-slate-600 hover:underline dark:text-slate-400"
                    >
                      {profile.prescriptionsCount}{" "}
                      {profile.prescriptionsCount === 1 ? "receita" : "receitas"}
                    </Link>
                  </div>
                </>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}
