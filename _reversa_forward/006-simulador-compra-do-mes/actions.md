# Actions: Simulador "Compra do Mês" e Aprendizado Contínuo

> Identificador: `006-simulador-compra-do-mes`
> Data: `2026-12-22`
> Roadmap: `_reversa_forward/006-simulador-compra-do-mes/roadmap.md`

## Resumo

| Métrica | Valor |
|---------|-------|
| Total de ações | 19 |
| Paralelizáveis (`[//]`) | 15 |
| Maior cadeia de dependência | 9 |

## Fase 1, Preparação

| ID | Descrição | Dependências | Paralelismo | Arquivo alvo | Confidência | Status |
|----|-----------|--------------|-------------|--------------|-------------|--------|
| T001 | Atualizar `prisma/schema.prisma` com `PurchaseDecision` e `PurchaseDecisionItem`, gerando migração `add_purchase_decisions` | - | `[//]` | `prisma/schema.prisma` | 🟢 | [X] |
| T002 | Aplicar migração no banco local (`npx prisma generate` e `npx prisma migrate deploy`) | T001 | - | `prisma/migrations/migration_lock.toml` | 🟢 | [X] |

## Fase 2, Testes

| ID | Descrição | Dependências | Paralelismo | Arquivo alvo | Confidência | Status |
|----|-----------|--------------|-------------|--------------|-------------|--------|
| T003 | Criar testes unitários do solver (Loja Única vs. Cesta Dividida, frete grátis, retirada grátis e desempate) | T002 | `[//]` | `tests/purchase-solver.test.ts` | 🟢 | [X] |
| T004 | Criar testes unitários de Melhor Momento de Compra (`COMPRAR_AGORA`, `BOM_PRECO`, `AGUARDAR`) | T002 | `[//]` | `tests/purchase-buy-timing.test.ts` | 🟢 | [X] |
| T005 | Atualizar `tests/backup-export.test.ts` verificando registro de `purchase_decisions` e `purchase_decision_items` | T002 | `[//]` | `tests/backup-export.test.ts` | 🟢 | [X] |

## Fase 3, Núcleo

| ID | Descrição | Dependências | Paralelismo | Arquivo alvo | Confidência | Status |
|----|-----------|--------------|-------------|--------------|-------------|--------|
| T006 | Implementar solver determinístico puro (`solvePurchaseBasket`, `computeStoreShipping`) | T002 | `[//]` | `src/lib/purchase/solver.ts` | 🟢 | [X] |
| T007 | Implementar classificação pura de Melhor Momento de Compra (`classifyBuyTiming`) | T002 | `[//]` | `src/lib/purchase/buy-timing.ts` | 🟢 | [X] |
| T008 | Implementar serviço de sugestão da cesta (`suggestPurchaseItems`) e execução da simulação sobre cotações do banco | T006, T007 | - | `src/lib/purchase/simulator.ts` | 🟢 | [X] |
| T009 | Implementar serviço transacional de confirmação (`confirmPurchaseDecision`), recebimento pendente e insights (`/decisoes`) | T007 | - | `src/lib/purchase/decisions.ts` | 🟢 | [X] |
| T010 | Registrar `purchase_decisions` e `purchase_decision_items` em `src/lib/backup/registry.ts` | T002 | `[//]` | `src/lib/backup/registry.ts` | 🟢 | [X] |

## Fase 4, Integração

| ID | Descrição | Dependências | Paralelismo | Arquivo alvo | Confidência | Status |
|----|-----------|--------------|-------------|--------------|-------------|--------|
| T011 | Implementar rotas `GET /api/purchase-sim/suggest` e `POST /api/purchase-sim/run` | T008 | `[//]` | `src/app/api/purchase-sim/run/route.ts` | 🟢 | [X] |
| T012 | Implementar rotas `POST /api/purchases/confirm` e `POST /api/purchases/[id]/receive` | T009 | `[//]` | `src/app/api/purchases/confirm/route.ts` | 🟢 | [X] |
| T013 | Implementar rota `GET /api/insights/buy-timing` | T009 | `[//]` | `src/app/api/insights/buy-timing/route.ts` | 🟢 | [X] |
| T014 | Criar componente do simulador (`src/components/purchase-simulator.tsx`) e página `/compra-do-mes` | T011, T012 | - | `src/app/(protected)/compra-do-mes/page.tsx` | 🟢 | [X] |
| T015 | Criar painel de aprendizado contínuo e recebimento (`src/components/decisions-board.tsx`) e página `/decisoes` | T012, T013 | `[//]` | `src/app/(protected)/decisoes/page.tsx` | 🟢 | [X] |
| T016 | Exibir lembrete de pedidos `PENDENTE_ENTREGA` no dashboard `/` (`src/app/(protected)/page.tsx`) | T009 | `[//]` | `src/app/(protected)/page.tsx` | 🟢 | [X] |
| T017 | Habilitar `/compra-do-mes` e adicionar `/decisoes` na navegação (`src/components/app-shell.tsx`) | T014, T015 | `[//]` | `src/components/app-shell.tsx` | 🟢 | [X] |

## Fase 5, Polimento

| ID | Descrição | Dependências | Paralelismo | Arquivo alvo | Confidência | Status |
|----|-----------|--------------|-------------|--------------|-------------|--------|
| T018 | Executar `npm run typecheck`, `npm test` (Vitest) e `npm run build` validando rotas e zero segredos no bundle | T003, T004, T005, T016, T017 | - | `src/lib/backup/registry.ts` | 🟢 | [X] |
| T019 | Executar smoke test HTTP em `next start` cobrindo Loja Única vs. Dividida, confirmação `PENDENTE_ENTREGA` + recebimento, `buy-timing` e backup | T018 | - | `tests/purchase-solver.test.ts` | 🟢 | [X] |

## Notas de execução

> Reservado para `/reversa-coding` registrar avisos ou observações durante a execução.

## Histórico de alterações

| Data | Alteração | Autor |
|------|-----------|-------|
| 2026-12-22 | Versão inicial gerada por `/reversa-to-do` | reversa |
