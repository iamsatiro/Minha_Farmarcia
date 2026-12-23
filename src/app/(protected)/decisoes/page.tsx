import { listPurchaseDecisionsAndInsights } from "@/lib/purchase/decisions";
import { suggestPurchaseItems } from "@/lib/purchase/simulator";
import { DecisionsBoard } from "@/components/decisions-board";

export const dynamic = "force-dynamic";

export default async function DecisoesPage() {
  const [insights, timing] = await Promise.all([
    listPurchaseDecisionsAndInsights(),
    suggestPurchaseItems(30),
  ]);

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
          Decisões e Aprendizado Contínuo
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Acompanhe compras confirmadas, entregas pendentes, economia acumulada
          e sinais de melhor momento de compra.
        </p>
      </header>

      <DecisionsBoard
        summary={insights.summary}
        pendingDeliveries={insights.pendingDeliveries}
        decisions={insights.decisions}
        buyTimingSignals={timing.suggested}
      />
    </div>
  );
}
