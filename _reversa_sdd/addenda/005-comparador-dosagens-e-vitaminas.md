# Adendo: Comparador de Preços, Combinação de Dosagens e Vitaminas (%VD)

> Identificador: `005-comparador-dosagens-e-vitaminas`
> Data: `2026-12-22`
> Cenário: `greenfield`

## Vigência

Vigente desde 2026-12-22.

## Resumo da entrega

Entrega do módulo comparativo financeiro em `/comparar` e `/itens/[id]`: comparação referência vs. genéricos/similares vinculados (economia em `R$/mês` e `%` com sinalização de cotações `> 60 dias`), motor determinístico híbrido de combinação de dosagens alternativas (`<= 20` candidatos, até `3` partes, conversão `g ↔ mg ↔ mcg`, tolerância `±5%` ou override do item, `allowHalfPill` e combinações pré-aprovadas com `ClinicalDisclaimer`) e comparador nutricional de vitaminas/suplementos ranqueando por **R$ por unidade de medida real do nutriente** com escala legível (`R$/1.000 UI`, `R$/100 mg`), mantendo `R$/dose` secundário e `%VD` complementar no detalhe. Foram concluídas `19/19` ações previstas em `_reversa_forward/005-comparador-dosagens-e-vitaminas/actions.md`, validadas por `41` testes unitários (Vitest), build de produção Next.js 15 e smoke test HTTP ponta a ponta.

## Impacto por artefato da extração

| Artefato | Seção | Tipo de impacto | Delta |
|----------|-------|-----------------|-------|
| `_reversa_sdd/prd.md` | `#4-escopo-in` | `componente-novo` | Comparador `/comparar` (medicamentos, combinações e vitaminas) e painel nutricional em `/itens/[id]` operacionais no PWA. |
| `_reversa_sdd/sdd/comparador-dosagens-e-vitaminas.md` | `#9-modelo-de-dados` | `delta-de-dados` | Modelos `ApprovedCombination`, `ApprovedCombinationPart` e `VitaminNutrient` criados em `prisma/schema.prisma` (reutilizando `Item.allowHalfPill` existente). |
| `_reversa_sdd/sdd/comparador-dosagens-e-vitaminas.md` | `#6-requisitos-funcionais` (RF-01 a RF-06, RF-08) | `componente-novo` | Motor (`src/lib/compare/`), rotas `/api/compare/*`, `/api/combinations*`, `/api/nutrients*` e UI `CompareWorkspace` + `ItemNutrientsPanel`. |
| `_reversa_sdd/sdd/comparador-dosagens-e-vitaminas.md` | `#6-requisitos-funcionais` (RF-07) e `#14-open-questions` (`OQ-02`) | `regra-alterada` | Ranking de vitaminas passa a usar **R$/unidade do nutriente** normalizada com escala legível como métrica principal, `R$/dose` como secundária e `%VD` complementar no detalhe. |
| `_reversa_sdd/sdd/acesso-pwa-e-backup.md` | `Registro de backup` | `delta-de-dados` | `BACKUP_ENTITIES` ampliado com `approved_combinations`, `approved_combination_parts` e `vitamin_nutrients`. |

## Regras sob vigilância

- `W035`, `W036`, `W037`, `W038`, `W039`, `W040`, `W041` — detalhadas em `_reversa_forward/005-comparador-dosagens-e-vitaminas/regression-watch.md`.

## Fontes

- `_reversa_forward/005-comparador-dosagens-e-vitaminas/requirements.md`
- `_reversa_forward/005-comparador-dosagens-e-vitaminas/actions.md`
- `_reversa_forward/005-comparador-dosagens-e-vitaminas/progress.jsonl`
- `_reversa_forward/005-comparador-dosagens-e-vitaminas/legacy-impact.md`
- `_reversa_forward/005-comparador-dosagens-e-vitaminas/regression-watch.md`
