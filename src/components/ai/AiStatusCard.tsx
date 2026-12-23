import { Sparkles } from "lucide-react";

interface AiStatusCardProps {
  status: {
    enabled: boolean;
    model: string;
    stats: {
      total: number;
      ok: number;
      errors: number;
      byMode: Record<string, number>;
    };
  };
}

export function AiStatusCard({ status }: AiStatusCardProps) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-teal-600" aria-hidden="true" />
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Extração Assistida (Gemini Vision)
          </h2>
        </div>

        <span
          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
            status.enabled
              ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
              : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
          }`}
        >
          {status.enabled ? "Habilitada" : "Desabilitada"}
        </span>
      </div>

      <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">
        {status.enabled
          ? `Modelo ativo no servidor: ${status.model}. Envios ocorrem apenas sob demanda explícita sem gravar imagens temporárias.`
          : "GEMINI_API_KEY não configurada no .env do servidor. O preenchimento manual permanece 100% operacional."}
      </p>

      <div className="mt-4 grid grid-cols-3 gap-3 text-center">
        <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
          <div className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            {status.stats.total}
          </div>
          <div className="text-[11px] text-slate-500">Extrações totais</div>
        </div>
        <div className="rounded-xl bg-emerald-50/70 p-3 dark:bg-emerald-950/30">
          <div className="text-lg font-semibold text-emerald-700 dark:text-emerald-300">
            {status.stats.ok}
          </div>
          <div className="text-[11px] text-slate-500">Sucesso (OK)</div>
        </div>
        <div className="rounded-xl bg-rose-50/70 p-3 dark:bg-rose-950/30">
          <div className="text-lg font-semibold text-rose-700 dark:text-rose-300">
            {status.stats.errors}
          </div>
          <div className="text-[11px] text-slate-500">Falhas / Limites</div>
        </div>
      </div>
    </section>
  );
}
