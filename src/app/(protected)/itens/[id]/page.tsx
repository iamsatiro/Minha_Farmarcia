import { notFound } from "next/navigation";
import { listItemNutrients } from "@/lib/compare/vitamins";
import { getItemDetail, listItems } from "@/lib/items/items";
import { listPriceEntries } from "@/lib/prices/prices";
import { listStores } from "@/lib/prices/stores";
import { listProfiles } from "@/lib/profiles/profiles";
import { getLocalDateString } from "@/lib/stock/dates-and-alerts";
import { listItemLots, listItemMovements } from "@/lib/stock/lots";
import { getActiveRegimenWithCalibration } from "@/lib/stock/regimens";
import { ItemDetailView } from "@/components/item-detail-view";
import { ItemNutrientsPanel } from "@/components/item-nutrients-panel";
import { ItemStockPanel } from "@/components/item-stock-panel";
import { PriceHistoryPanel } from "@/components/price-history-panel";
import { AiExtractModal } from "@/components/ai/AiExtractModal";

export const dynamic = "force-dynamic";

interface ItemDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function ItemDetailPage({ params }: ItemDetailPageProps) {
  const { id } = await params;
  const [
    item,
    profiles,
    allItems,
    lots,
    regimen,
    movements,
    priceData,
    stores,
    nutrients,
  ] = await Promise.all([
    getItemDetail(id),
    listProfiles(),
    listItems({ archived: "false" }),
    listItemLots(id, true),
    getActiveRegimenWithCalibration(id),
    listItemMovements(id, 30),
    listPriceEntries({ itemId: id, includeVoided: true, limit: 100 }),
    listStores(true),
    listItemNutrients(id),
  ]);

  if (!item) {
    notFound();
  }

  const referenceCandidates = allItems
    .filter((i) => i.drugType === "REFERENCIA")
    .map((i) => ({ id: i.id, name: i.name, profileName: i.profileName }));

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            {item.name}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {item.profileName} · {item.activeIngredient}
          </p>
        </div>
        {(item.category === "VITAMINA" || item.category === "SUPLEMENTO") && (
          <AiExtractModal
            mode="ROTULO_VD"
            buttonLabel="Extrair Rótulo %VD (IA)"
            fixedItemId={item.id}
          />
        )}
      </header>

      <ItemStockPanel
        itemId={item.id}
        minStockUnits={item.minStockUnits}
        initialLots={lots}
        initialRegimen={regimen}
        initialMovements={movements}
        todayLocal={getLocalDateString()}
      />

      {(item.category === "VITAMINA" || item.category === "SUPLEMENTO") && (
        <ItemNutrientsPanel itemId={item.id} initialNutrients={nutrients} />
      )}

      <PriceHistoryPanel
        initialEntries={priceData.entries}
        items={[
          { id: item.id, name: item.name, dosageValue: item.dosageValue },
        ]}
        stores={stores.map((s) => ({ id: s.id, name: s.name }))}
        fixedItemId={item.id}
      />

      <ItemDetailView
        item={item}
        profiles={profiles.map((p) => ({
          id: p.id,
          name: p.name,
          isPet: p.isPet,
        }))}
        referenceCandidates={referenceCandidates}
      />
    </div>
  );
}
