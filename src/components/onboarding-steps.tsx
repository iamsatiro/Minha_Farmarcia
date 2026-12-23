import Link from "next/link";
import { ArrowRight, CheckCircle2, MapPin, Package, Pill } from "lucide-react";

interface OnboardingStepsProps {
  hasDefaultCep: boolean;
  hasItems?: boolean;
  hasLots?: boolean;
}

export function OnboardingSteps({
  hasDefaultCep,
  hasItems = false,
  hasLots = false,
}: OnboardingStepsProps) {
  const steps = [
    {
      number: 1,
      title: "Configurar CEP e alertas da residência",
      description:
        "Defina seu CEP padrão, janelas de alerta de validade (30/60/90 dias) e tolerância de combinação de dosagens.",
      done: hasDefaultCep,
      href: "/configuracoes",
      cta: hasDefaultCep ? "Revisar configurações" : "Abrir configurações",
      Icon: MapPin,
    },
    {
      number: 2,
      title: "Cadastrar perfis e medicamentos",
      description:
        "Organize Eu, Esposa, Filho, Pet e Uso Geral com medicamentos, suplementos, receitas médicas e bulas da Anvisa.",
      done: hasItems,
      href: "/itens",
      cta: hasItems ? "Ver catálogo de itens" : "Cadastrar itens",
      Icon: Pill,
    },
    {
      number: 3,
      title: "Registrar lotes, validades e posologias",
      description:
        "Controle lotes por ordem FEFO, configure posologias diárias e acompanhe alertas 30/60/90 dias e conciliações.",
      done: hasLots,
      href: "/itens",
      cta: hasLots ? "Gerenciar estoque" : "Adicionar lotes",
      Icon: Package,
    },
  ];

  return (
    <section aria-labelledby="onboarding-heading" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2
          id="onboarding-heading"
          className="text-base font-semibold text-slate-900 dark:text-slate-100"
        >
          Primeiros passos (3 etapas)
        </h2>
        <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-medium text-teal-800 dark:bg-teal-950/60 dark:text-teal-300">
          Base operacional ativa
        </span>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {steps.map(({ number, title, description, done, href, cta, Icon }) => (
          <article
            key={number}
            className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="mb-3 flex items-center justify-between">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </div>
              {done ? (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  Configurado
                </span>
              ) : (
                <span className="text-xs font-semibold text-slate-400 dark:text-slate-500">
                  Passo {number} de 3
                </span>
              )}
            </div>

            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {title}
            </h3>
            <p className="mt-1.5 flex-1 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              {description}
            </p>

            <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800">
              {href ? (
                <Link
                  href={href}
                  className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-medium text-teal-700 hover:text-teal-800 dark:text-teal-300 dark:hover:text-teal-200"
                >
                  <span>{cta}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              ) : (
                <span className="inline-flex min-h-[40px] items-center text-xs font-medium text-slate-400 dark:text-slate-500">
                  {cta}
                </span>
              )}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
