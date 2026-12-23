import Link from "next/link";
import { Users } from "lucide-react";
import { listItems } from "@/lib/items/items";
import { listProfiles } from "@/lib/profiles/profiles";
import { getStockAlertsAndCoverage } from "@/lib/stock/alerts";
import { ensureDailyDeductionUpToDate } from "@/lib/stock/deduction";
import { ItemsCatalog } from "@/components/items-catalog";

export const dynamic = "force-dynamic";

interface ItensPageProps {
  searchParams: Promise<{ profileId?: string }>;
}

export default async function ItensPage({ searchParams }: ItensPageProps) {
  const params = await searchParams;
  await ensureDailyDeductionUpToDate();
  const [items, profiles, stockData] = await Promise.all([
    listItems({ archived: "all" }),
    listProfiles(),
    getStockAlertsAndCoverage(),
  ]);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Catálogo de itens
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Medicamentos, vitaminas e suplementos segmentados por perfil, com
            vínculo de referência/genérico e acesso direto à bula na Anvisa.
          </p>
        </div>

        <Link
          href="/perfis"
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <Users className="h-4 w-4 text-teal-600" aria-hidden="true" />
          <span>Gerenciar perfis</span>
        </Link>
      </header>

      <ItemsCatalog
        initialItems={items}
        profiles={profiles.map((p) => ({
          id: p.id,
          name: p.name,
          isPet: p.isPet,
        }))}
        initialProfileFilter={params.profileId ?? ""}
        stockSummaries={stockData.itemSummaries}
      />
    </div>
  );
}
