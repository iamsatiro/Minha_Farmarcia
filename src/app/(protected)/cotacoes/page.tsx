import Link from "next/link";
import { Store } from "lucide-react";
import { listItems } from "@/lib/items/items";
import { listPriceEntries } from "@/lib/prices/prices";
import { listStores } from "@/lib/prices/stores";
import { PriceHistoryPanel } from "@/components/price-history-panel";
import { AiExtractModal } from "@/components/ai/AiExtractModal";

export const dynamic = "force-dynamic";

export default async function CotacoesPage() {
  const [priceData, items, stores] = await Promise.all([
    listPriceEntries({ includeVoided: true, limit: 200 }),
    listItems({ archived: "false" }),
    listStores(true),
  ]);

  const itemOptions = items.map((i) => ({ id: i.id, name: i.name }));
  const storeOptions = stores.map((s) => ({ id: s.id, name: s.name }));

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Histórico de Preços e Cotações
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Compare o preço por dose entre farmácias e marketplaces, importe
            planilhas CSV (;) e acompanhe sua média histórica paga.
          </p>
        </div>

        <div className="flex flex-wrap items-start gap-2">
          <AiExtractModal
            mode="COTACAO_PRINT"
            buttonLabel="Extrair Cotação (IA)"
            items={itemOptions}
            stores={storeOptions}
          />
          <AiExtractModal
            mode="NOTA_FISCAL"
            buttonLabel="Importar Nota Fiscal (IA)"
            items={itemOptions}
            stores={storeOptions}
          />
          <Link
            href="/lojas"
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <Store className="h-4 w-4 text-teal-600" aria-hidden="true" />
            <span>Gerenciar lojas</span>
          </Link>
        </div>
      </header>

      <PriceHistoryPanel
        initialEntries={priceData.entries}
        items={items.map((i) => ({
          id: i.id,
          name: i.name,
          dosageValue: i.dosageValue,
        }))}
        stores={storeOptions}
      />
    </div>
  );
}
