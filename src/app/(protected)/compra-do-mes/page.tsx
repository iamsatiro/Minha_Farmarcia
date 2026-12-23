import { listItems } from "@/lib/items/items";
import { listStores } from "@/lib/prices/stores";
import { suggestPurchaseItems } from "@/lib/purchase/simulator";
import { PurchaseSimulator } from "@/components/purchase-simulator";

export const dynamic = "force-dynamic";

export default async function CompraDoMesPage() {
  const [suggestData, items, stores] = await Promise.all([
    suggestPurchaseItems(30),
    listItems({ archived: "false" }),
    listStores(true),
  ]);

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
          Simulador Compra do Mês
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Compare Loja Única vs. Cesta Dividida somando frete fixo, frete grátis
          e retirada em loja para o seu CEP.
        </p>
      </header>

      <PurchaseSimulator
        defaultCep={suggestData.defaultCep}
        initialSuggested={suggestData.suggested}
        catalogItems={items.map((i) => ({ id: i.id, name: i.name }))}
        stores={stores.map((s) => ({
          id: s.id,
          name: s.name,
          defaultShippingBrl: s.defaultShippingBrl,
          freeShippingThresholdBrl: s.freeShippingThresholdBrl,
          supportsFreePickup: s.supportsFreePickup,
        }))}
      />
    </div>
  );
}
