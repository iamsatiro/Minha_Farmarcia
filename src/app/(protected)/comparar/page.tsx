import { getAppConfig } from "@/lib/config/app-config";
import { compareVitaminsByNutrient } from "@/lib/compare/vitamins";
import { listItems } from "@/lib/items/items";
import { CompareWorkspace } from "@/components/compare-workspace";

export const dynamic = "force-dynamic";

export default async function CompararPage() {
  const [items, cfg, initialVitamins] = await Promise.all([
    listItems({ archived: "false" }),
    getAppConfig(),
    compareVitaminsByNutrient(),
  ]);

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
          Comparador Inteligente
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Compare referência vs. genéricos, simule combinações alternativas de
          dosagens e ranqueie vitaminas pelo custo real por unidade do nutriente.
        </p>
      </header>

      <CompareWorkspace
        items={items.map((i) => ({
          id: i.id,
          name: i.name,
          activeIngredient: i.activeIngredient,
          dosageValue: i.dosageValue,
          dosageUnit: i.dosageUnit,
          category: i.category,
        }))}
        defaultTolerancePct={cfg.dosageTolerancePct}
        initialVitamins={initialVitamins}
      />
    </div>
  );
}
