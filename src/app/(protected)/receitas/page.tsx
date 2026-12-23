import { listItems } from "@/lib/items/items";
import { listPrescriptions } from "@/lib/prescriptions/prescriptions";
import { listProfiles } from "@/lib/profiles/profiles";
import { PrescriptionsVault } from "@/components/prescriptions-vault";
import { AiExtractModal } from "@/components/ai/AiExtractModal";

export const dynamic = "force-dynamic";

interface ReceitasPageProps {
  searchParams: Promise<{ profileId?: string; itemId?: string }>;
}

export default async function ReceitasPage({ searchParams }: ReceitasPageProps) {
  const params = await searchParams;
  const [prescriptions, profiles, items] = await Promise.all([
    listPrescriptions({ itemId: params.itemId ?? null }),
    listProfiles(),
    listItems({ archived: "false" }),
  ]);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Cofre de receitas
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Armazene receitas médicas e veterinárias em PDF ou imagem original
            com acesso rápido pelo celular e vínculo direto aos itens.
          </p>
        </div>

        <AiExtractModal
          mode="RECEITA"
          buttonLabel="Extrair Receita (IA)"
          profiles={profiles.map((p) => ({ id: p.id, name: p.name }))}
        />
      </header>

      <PrescriptionsVault
        initialPrescriptions={prescriptions}
        profiles={profiles.map((p) => ({
          id: p.id,
          name: p.name,
          isPet: p.isPet,
        }))}
        items={items.map((i) => ({
          id: i.id,
          name: i.name,
          profileId: i.profileId,
        }))}
        initialProfileFilter={params.profileId ?? ""}
      />
    </div>
  );
}
