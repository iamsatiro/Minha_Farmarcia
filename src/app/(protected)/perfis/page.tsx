import { listProfiles } from "@/lib/profiles/profiles";
import { ProfilesManager } from "@/components/profiles-manager";

export const dynamic = "force-dynamic";

export default async function PerfisPage() {
  const profiles = await listProfiles();

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
          Perfis familiares
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Gerencie os perfis da casa (Eu, Esposa, Filho, Pet, Uso Geral) para
          segmentar itens, receitas e lotes futuros.
        </p>
      </header>

      <ProfilesManager initialProfiles={profiles} />
    </div>
  );
}
