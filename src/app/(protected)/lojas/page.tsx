import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { listStores } from "@/lib/prices/stores";
import { StoresManager } from "@/components/stores-manager";

export const dynamic = "force-dynamic";

export default async function LojasPage() {
  const stores = await listStores(false);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Lojas e Regras de Frete
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Configure frete fixo, faixa de frete grátis e retirada em loja para
            Pague Menos, Drogasil, Amazon, Mercado Livre, iHerb e outras lojas.
          </p>
        </div>

        <Link
          href="/cotacoes"
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Ir para cotações</span>
        </Link>
      </header>

      <StoresManager initialStores={stores} />
    </div>
  );
}
