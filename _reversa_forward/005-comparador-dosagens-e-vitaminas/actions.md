# Actions: Comparador de Preços, Combinação de Dosagens e Vitaminas (%VD)

> Identificador: `005-comparador-dosagens-e-vitaminas`
> Data: `2026-12-22`
> Roadmap: `_reversa_forward/005-comparador-dosagens-e-vitaminas/roadmap.md`

## Resumo

| Métrica | Valor |
|---------|-------|
| Total de ações | 19 |
| Paralelizáveis (`[//]`) | 15 |
| Maior cadeia de dependência | 9 |

## Fase 1, Preparação

| ID | Descrição | Dependências | Paralelismo | Arquivo alvo | Confidência | Status |
|----|-----------|--------------|-------------|--------------|-------------|--------|
| T001 | Atualizar `prisma/schema.prisma` com `ApprovedCombination`, `ApprovedCombinationPart` e `VitaminNutrient`, gerando migração `add_combinations_and_vitamin_nutrients` | - | `[//]` | `prisma/schema.prisma` | 🟢 | [X] |
| T002 | Aplicar migração no banco local (`npx prisma generate` e `npx prisma migrate deploy`) | T001 | - | `prisma/migrations/migration_lock.toml` | 🟢 | [X] |

## Fase 2, Testes

| ID | Descrição | Dependências | Paralelismo | Arquivo alvo | Confidência | Status |
|----|-----------|--------------|-------------|--------------|-------------|--------|
| T003 | Criar testes unitários de conversão `g ↔ mg ↔ mcg` e motor de combinação (`188mcg` → `150mcg + 37,5mcg`, `allowHalfPill`, tolerância `0%`) | T002 | `[//]` | `tests/compare-combinations.test.ts` | 🟢 | [X] |
| T004 | Criar testes unitários do ranking de vitaminas por `R$/unidade` normalizada com escala legível e `%VD` complementar | T002 | `[//]` | `tests/compare-vitamins.test.ts` | 🟢 | [X] |
| T005 | Atualizar `tests/backup-export.test.ts` verificando registro de `approved_combinations`, `approved_combination_parts` e `vitamin_nutrients` | T002 | `[//]` | `tests/backup-export.test.ts` | 🟢 | [X] |

## Fase 3, Núcleo

| ID | Descrição | Dependências | Paralelismo | Arquivo alvo | Confidência | Status |
|----|-----------|--------------|-------------|--------------|-------------|--------|
| T006 | Implementar utilitários puros de conversão de unidades (`g ↔ mg ↔ mcg`, `UI`), normalização de nomes e escala legível | T002 | `[//]` | `src/lib/compare/units.ts` | 🟢 | [X] |
| T007 | Implementar motor determinístico puro de combinações (`<= 20` candidatos, até `3` partes, tolerância e `allowHalfPill`) | T006 | `[//]` | `src/lib/compare/combination-engine.ts` | 🟢 | [X] |
| T008 | Implementar serviço de comparação referência↔genéricos/similares e badge `"Cotação antiga"` (`> 60d`) | T006 | `[//]` | `src/lib/compare/medications.ts` | 🟢 | [X] |
| T009 | Implementar serviço de combinações pré-aprovadas + execução do motor sobre banco (`ApprovedCombination`) | T007 | - | `src/lib/compare/combinations.ts` | 🟢 | [X] |
| T010 | Implementar serviço de nutrientes (`VitaminNutrient`) e ranking por `R$/unidade` com `R$/dose` secundário e `%VD` complementar | T006 | `[//]` | `src/lib/compare/vitamins.ts` | 🟢 | [X] |
| T011 | Registrar `approved_combinations`, `approved_combination_parts` e `vitamin_nutrients` em `src/lib/backup/registry.ts` | T002 | `[//]` | `src/lib/backup/registry.ts` | 🟢 | [X] |

## Fase 4, Integração

| ID | Descrição | Dependências | Paralelismo | Arquivo alvo | Confidência | Status |
|----|-----------|--------------|-------------|--------------|-------------|--------|
| T012 | Implementar rotas `GET /api/compare/medications` e `GET /api/compare/combinations` | T008, T009 | `[//]` | `src/app/api/compare/medications/route.ts` | 🟢 | [X] |
| T013 | Implementar rotas `GET`/`POST /api/combinations` e `PATCH`/`DELETE /api/combinations/[id]` | T009 | `[//]` | `src/app/api/combinations/route.ts` | 🟢 | [X] |
| T014 | Implementar rotas `GET`/`POST /api/nutrients`, `DELETE /api/nutrients/[id]` e `GET /api/compare/vitamins` | T010 | `[//]` | `src/app/api/compare/vitamins/route.ts` | 🟢 | [X] |
| T015 | Criar painel de tabela nutricional (`src/components/item-nutrients-panel.tsx`) e integrar em `/itens/[id]` | T014 | `[//]` | `src/components/item-nutrients-panel.tsx` | 🟢 | [X] |
| T016 | Criar página `/comparar` (`src/components/compare-workspace.tsx` + `src/app/(protected)/comparar/page.tsx`) com abas Medicamentos/Combinações e Vitaminas | T012, T013, T014 | - | `src/app/(protected)/comparar/page.tsx` | 🟢 | [X] |
| T017 | Habilitar `/comparar` na navegação principal em `src/components/app-shell.tsx` | T016 | `[//]` | `src/components/app-shell.tsx` | 🟢 | [X] |

## Fase 5, Polimento

| ID | Descrição | Dependências | Paralelismo | Arquivo alvo | Confidência | Status |
|----|-----------|--------------|-------------|--------------|-------------|--------|
| T018 | Executar `npm run typecheck`, `npm test` (Vitest) e `npm run build` validando rotas e zero segredos no bundle | T003, T004, T005, T015, T017 | - | `src/lib/backup/registry.ts` | 🟢 | [X] |
| T019 | Executar smoke test HTTP em `next start` cobrindo `150+37,5`, `400` princípios distintos, vitaminas `R$/unidade` e backup | T018 | - | `tests/compare-combinations.test.ts` | 🟢 | [X] |

## Notas de execução

> Reservado para `/reversa-coding` registrar avisos ou observações durante a execução.

## Histórico de alterações

| Data | Alteração | Autor |
|------|-----------|-------|
| 2026-12-22 | Versão inicial gerada por `/reversa-to-do` | reversa |
