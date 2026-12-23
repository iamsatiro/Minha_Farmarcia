import { getAppConfig } from "@/lib/config/app-config";
import { BACKUP_ENTITIES } from "@/lib/backup/registry";
import { getAiStatusSummary } from "@/lib/ai/extract-service";
import { SettingsPanel } from "@/components/settings-panel";
import { AiStatusCard } from "@/components/ai/AiStatusCard";

export const dynamic = "force-dynamic";

export default async function ConfiguracoesPage() {
  const [config, aiStatus] = await Promise.all([
    getAppConfig(),
    getAiStatusSummary(),
  ]);
  const entities = BACKUP_ENTITIES.map((e) => ({ key: e.key, label: e.label }));

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
          Configurações
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Parâmetros globais da residência, aparência e exportação de backup
          local.
        </p>
      </header>

      <AiStatusCard status={aiStatus} />

      <SettingsPanel initialConfig={config} backupEntities={entities} />
    </div>
  );
}
