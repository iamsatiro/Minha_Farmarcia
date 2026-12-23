# Actions: Estoque por Lote, Validade FEFO, Posologia e Conciliação

> Identificador: `003-estoque-fefo-e-posologia`
> Data: `2026-12-22`
> Roadmap: `_reversa_forward/003-estoque-fefo-e-posologia/roadmap.md`

## Resumo

| Métrica | Valor |
|---------|-------|
| Total de ações | 19 |
| Paralelizáveis (`[//]`) | 15 |
| Maior cadeia de dependência | 10 |

## Fase 1, Preparação

| ID | Descrição | Dependências | Paralelismo | Arquivo alvo | Confidência | Status |
|----|-----------|--------------|-------------|--------------|-------------|--------|
| T001 | Atualizar `prisma/schema.prisma` com `StockLot`, `DosageRegimen`, `StockMovement` e gerar migração `add_stock_lots_regimens_movements` | - | `[//]` | `prisma/schema.prisma` | 🟢 | [X] |
| T002 | Aplicar migração no banco local (`npx prisma generate` e `npx prisma migrate deploy`) | T001 | - | `prisma/migrations/migration_lock.toml` | 🟢 | [X] |

## Fase 2, Testes

| ID | Descrição | Dependências | Paralelismo | Arquivo alvo | Confidência | Status |
|----|-----------|--------------|-------------|--------------|-------------|--------|
| T003 | Criar testes unitários de ordenação/consumo FEFO, precisão `3` casas decimais e classificação `30/60/90d` | T002 | `[//]` | `tests/stock-fefo.test.ts` | 🟢 | [X] |
| T004 | Criar testes unitários de modos de posologia (`CONTINUO`, `POR_DIAS`, `CICLO`), fuso local e calibração `> 15%` | T002 | `[//]` | `tests/stock-regimens.test.ts` | 🟢 | [X] |
| T005 | Atualizar `tests/backup-export.test.ts` verificando registro de `stock_lots`, `dosage_regimens` e `stock_movements` | T002 | `[//]` | `tests/backup-export.test.ts` | 🟢 | [X] |

## Fase 3, Núcleo

| ID | Descrição | Dependências | Paralelismo | Arquivo alvo | Confidência | Status |
|----|-----------|--------------|-------------|--------------|-------------|--------|
| T006 | Implementar utilitários puros de data local `TZ`, precisão `roundQty` e severidade `30/60/90d` | T002 | `[//]` | `src/lib/stock/dates-and-alerts.ts` | 🟢 | [X] |
| T007 | Implementar cálculos puros de posologia (`CONTINUO`, `POR_DIAS`, `CICLO`) e sugestão de `effectiveDailyRate` | T006 | `[//]` | `src/lib/stock/regimen-math.ts` | 🟢 | [X] |
| T008 | Implementar serviço transacional de lotes (`StockLot`), baixa manual/descarte e ajuste FEFO (`StockMovement`) | T006 | - | `src/lib/stock/lots.ts` | 🟢 | [X] |
| T009 | Implementar serviço de posologias (`DosageRegimen`) e confirmação em `1` clique da taxa efetiva | T007, T008 | - | `src/lib/stock/regimens.ts` | 🟢 | [X] |
| T010 | Implementar rotina de baixa automática diária idempotente com gatilho *lazy* e recuperação de dias em atraso | T008, T009 | - | `src/lib/stock/deduction.ts` | 🟢 | [X] |
| T011 | Implementar serviço de alertas consolidados/cobertura e registrar entidades de estoque em `src/lib/backup/registry.ts` | T008, T009 | `[//]` | `src/lib/stock/alerts.ts` | 🟢 | [X] |

## Fase 4, Integração

| ID | Descrição | Dependências | Paralelismo | Arquivo alvo | Confidência | Status |
|----|-----------|--------------|-------------|--------------|-------------|--------|
| T012 | Implementar rotas `GET`/`POST /api/lots` e `PATCH /api/lots/[id]` conforme `interfaces/stock-http.md` | T008 | `[//]` | `src/app/api/lots/route.ts` | 🟢 | [X] |
| T013 | Implementar rotas `POST /api/regimens`, `PATCH`/`DELETE /api/regimens/[id]` e `POST /api/regimens/[id]/confirm-rate` | T009 | `[//]` | `src/app/api/regimens/route.ts` | 🟢 | [X] |
| T014 | Implementar rotas `POST /api/stock/reconcile`, `POST /api/stock/run-daily-deduction` e `GET /api/stock/alerts` | T010, T011 | `[//]` | `src/app/api/stock/reconcile/route.ts` | 🟢 | [X] |
| T015 | Criar painel de Lotes, Posologia, Conciliação Rápida, confirmação 1-clique e histórico em `/itens/[id]` | T012, T013, T014 | `[//]` | `src/components/item-stock-panel.tsx` | 🟢 | [X] |
| T016 | Atualizar catálogo `/itens` (`src/components/items-catalog.tsx`) para exibir saldo válido consolidado e cobertura | T011 | `[//]` | `src/components/items-catalog.tsx` | 🟢 | [X] |
| T017 | Atualizar painel inicial `/` (`src/app/(protected)/page.tsx` e `src/components/stock-alerts-board.tsx`) com gatilho *lazy* e filtros | T010, T011, T014 | `[//]` | `src/components/stock-alerts-board.tsx` | 🟢 | [X] |

## Fase 5, Polimento

| ID | Descrição | Dependências | Paralelismo | Arquivo alvo | Confidência | Status |
|----|-----------|--------------|-------------|--------------|-------------|--------|
| T018 | Executar `npm run typecheck`, `npm test` (Vitest) e `npm run build` validando rotas e zero segredos no bundle | T003, T004, T005, T015, T016, T017 | - | `src/lib/backup/registry.ts` | 🟢 | [X] |
| T019 | Executar smoke test HTTP em `next start` cobrindo FEFO, idempotência diária (`3x` = `1` baixa), conciliação e backup | T018 | - | `tests/stock-fefo.test.ts` | 🟢 | [X] |

## Notas de execução

> Reservado para `/reversa-coding` registrar avisos ou observações durante a execução.

## Histórico de alterações

| Data | Alteração | Autor |
|------|-----------|-------|
| 2026-12-22 | Versão inicial gerada por `/reversa-to-do` | reversa |
