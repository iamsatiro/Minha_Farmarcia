import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { getAppConfig } from "@/lib/config/app-config";
import { prisma } from "@/lib/db";
import { listProfiles } from "@/lib/profiles/profiles";
import { getStockAlertsAndCoverage } from "@/lib/stock/alerts";
import { ensureDailyDeductionUpToDate } from "@/lib/stock/deduction";
import { OnboardingSteps } from "@/components/onboarding-steps";
import { StockAlertsBoard } from "@/components/stock-alerts-board";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  await ensureDailyDeductionUpToDate();

  const [
    config,
    profilesCount,
    itemsCount,
    prescriptionsCount,
    lotsCount,
    pendingDeliveriesCount,
    profiles,
    stockData,
  ] = await Promise.all([
    getAppConfig(),
    prisma.profile.count(),
    prisma.item.count({ where: { isArchived: false } }),
    prisma.prescription.count(),
    prisma.stockLot.count(),
    prisma.purchaseDecision.count({
      where: { fulfillmentStatus: "PENDENTE_ENTREGA" },
    }),
    listProfiles(),
    getStockAlertsAndCoverage(),
  ]);

  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/60 dark:text-emerald-300">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Ambiente local protegido</span>
        </div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
          Bem-vindo ao Minha Farmácia
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-400">
          {itemsCount > 0
            ? `Você possui ${profilesCount} perfis familiares, ${itemsCount} ${itemsCount === 1 ? "item ativo" : "itens ativos"} e ${prescriptionsCount} ${prescriptionsCount === 1 ? "receita arquivada" : "receitas arquivadas"}.`
            : "A fundação de acesso, PWA, perfis familiares, catálogo de itens, cofre de receitas e estoque FEFO está pronta."}
        </p>
      </header>

      {pendingDeliveriesCount > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
          <span>
            Você possui <strong>{pendingDeliveriesCount}</strong>{" "}
            {pendingDeliveriesCount === 1
              ? "compra aguardando entrega"
              : "compras aguardando entrega"}
            . Quando chegar, registre lote e validade.
          </span>
          <Link
            href="/decisoes"
            className="rounded-lg bg-amber-700 px-3 py-1.5 font-medium text-white hover:bg-amber-800"
          >
            Registrar recebimento
          </Link>
        </div>
      )}

      <OnboardingSteps
        hasDefaultCep={Boolean(config.defaultCep)}
        hasItems={itemsCount > 0}
        hasLots={lotsCount > 0}
      />

      <StockAlertsBoard
        alerts={stockData.alerts}
        counts={stockData.counts}
        profiles={profiles.map((p) => ({ id: p.id, name: p.name }))}
      />

      <section
        aria-label="Resumo da farmácia"
        className="grid gap-4 sm:grid-cols-3"
      >
        <Link
          href="/perfis"
          className="rounded-2xl border border-slate-200 bg-white p-4 transition hover:border-teal-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-teal-800"
        >
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Perfis familiares
          </p>
          <p className="mt-1 text-lg font-semibold text-slate-900 dark:text-slate-100">
            {profilesCount}
          </p>
        </Link>

        <Link
          href="/itens"
          className="rounded-2xl border border-slate-200 bg-white p-4 transition hover:border-teal-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-teal-800"
        >
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Itens ativos
          </p>
          <p className="mt-1 text-lg font-semibold text-slate-900 dark:text-slate-100">
            {itemsCount}
          </p>
        </Link>

        <Link
          href="/receitas"
          className="rounded-2xl border border-slate-200 bg-white p-4 transition hover:border-teal-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-teal-800"
        >
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Receitas no cofre
          </p>
          <p className="mt-1 text-lg font-semibold text-slate-900 dark:text-slate-100">
            {prescriptionsCount}
          </p>
        </Link>
      </section>

      <section
        aria-label="Parâmetros ativos"
        className="grid gap-4 sm:grid-cols-3"
      >
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            CEP padrão
          </p>
          <p className="mt-1 text-lg font-semibold text-slate-900 dark:text-slate-100">
            {config.defaultCep
              ? `${config.defaultCep.slice(0, 5)}-${config.defaultCep.slice(5)}`
              : "Não definido"}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Alertas de validade
          </p>
          <p className="mt-1 text-lg font-semibold text-slate-900 dark:text-slate-100">
            {config.expiryAlertCriticalDays} / {config.expiryAlertWarningDays} /{" "}
            {config.expiryAlertInfoDays} dias
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Tolerância de dosagem
          </p>
          <p className="mt-1 text-lg font-semibold text-slate-900 dark:text-slate-100">
            ±{config.dosageTolerancePct}%
          </p>
        </div>
      </section>
    </div>
  );
}
