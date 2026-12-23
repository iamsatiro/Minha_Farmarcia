# Actions: Histórico Imutável de Preços e Cotações

> Identificador: `004-historico-precos-e-cotacoes`
> Data: `2026-12-22`
> Roadmap: `_reversa_forward/004-historico-precos-e-cotacoes/roadmap.md`

## Resumo

| Métrica | Valor |
|---------|-------|
| Total de ações | 19 |
| Paralelizáveis (`[//]`) | 15 |
| Maior cadeia de dependência | 9 |

## Fase 1, Preparação

| ID | Descrição | Dependências | Paralelismo | Arquivo alvo | Confidência | Status |
|----|-----------|--------------|-------------|--------------|-------------|--------|
| T001 | Atualizar `prisma/schema.prisma` com `Store`, `PriceEntry` e relação em `Item`, gerando migração `add_stores_and_price_entries` | - | `[//]` | `prisma/schema.prisma` | 🟢 | [X] |
| T002 | Atualizar `prisma/seed.ts` para seed condicional das `5` lojas padrão (`Pague Menos`, `Drogasil`, `Amazon`, `Mercado Livre`, `iHerb`) | T001 | `[//]` | `prisma/seed.ts` | 🟢 | [X] |
| T003 | Aplicar migração e seed no banco local (`npx prisma generate`, `prisma migrate deploy` e `prisma db seed`) | T001, T002 | - | `prisma/migrations/migration_lock.toml` | 🟢 | [X] |

## Fase 2, Testes

| ID | Descrição | Dependências | Paralelismo | Arquivo alvo | Confidência | Status |
|----|-----------|--------------|-------------|--------------|-------------|--------|
| T004 | Criar testes unitários de cálculo de preço por dose/kit `3x60`, média `PAGO` isolada de `COTACAO` e normalização `R$/mcg` | T003 | `[//]` | `tests/prices-math.test.ts` | 🟢 | [X] |
| T005 | Criar testes unitários de parser CSV `;` (BOM UTF-8, vírgula decimal, linhas válidas + relatório de erro por linha) | T003 | `[//]` | `tests/prices-csv.test.ts` | 🟢 | [X] |
| T006 | Atualizar `tests/backup-export.test.ts` verificando registro de `stores` e `price_entries` em `BACKUP_ENTITIES` | T003 | `[//]` | `tests/backup-export.test.ts` | 🟢 | [X] |

## Fase 3, Núcleo

| ID | Descrição | Dependências | Paralelismo | Arquivo alvo | Confidência | Status |
|----|-----------|--------------|-------------|--------------|-------------|--------|
| T007 | Implementar cálculos puros financeiros (`roundPrice4`, `computeUnitPrices`, `computeItemPriceStats`, validação URL) | T003 | `[//]` | `src/lib/prices/math.ts` | 🟢 | [X] |
| T008 | Implementar serviço de lojas (`listStores`, `createStore`, `updateStore`) | T003 | `[//]` | `src/lib/prices/stores.ts` | 🟢 | [X] |
| T009 | Implementar serviço imutável de preços (`listPriceEntries`, `createPriceEntry`, `voidPriceEntry`) e registrar em `src/lib/backup/registry.ts` | T007, T008 | - | `src/lib/prices/prices.ts` | 🟢 | [X] |
| T010 | Implementar parser e importador parcial de CSV `;` até `5 MB` | T007, T009 | - | `src/lib/prices/csv-import.ts` | 🟢 | [X] |

## Fase 4, Integração

| ID | Descrição | Dependências | Paralelismo | Arquivo alvo | Confidência | Status |
|----|-----------|--------------|-------------|--------------|-------------|--------|
| T011 | Implementar rotas `GET`/`POST /api/stores` e `PATCH /api/stores/[id]` | T008 | `[//]` | `src/app/api/stores/route.ts` | 🟢 | [X] |
| T012 | Implementar rotas `GET`/`POST /api/prices`, `PUT`/`PATCH` (`405`) em `/api/prices/[id]` e `POST /api/prices/[id]/void` | T009 | `[//]` | `src/app/api/prices/route.ts` | 🟢 | [X] |
| T013 | Implementar rota `POST /api/prices/import` para upload de CSV `;` | T010 | `[//]` | `src/app/api/prices/import/route.ts` | 🟢 | [X] |
| T014 | Implementar `POST /api/ingest/quotes` com autenticação por sessão ou `INGEST_API_TOKEN` e idempotência por `externalRef` | T009 | `[//]` | `src/app/api/ingest/quotes/route.ts` | 🟢 | [X] |
| T015 | Criar página `/lojas` (`src/components/stores-manager.tsx`) para gerenciar lojas e regras de frete/retirada | T011 | `[//]` | `src/app/(protected)/lojas/page.tsx` | 🟢 | [X] |
| T016 | Criar componente de histórico/cotações/CSV (`src/components/price-history-panel.tsx`) e integrar em `/itens/[id]` | T012, T013 | `[//]` | `src/components/price-history-panel.tsx` | 🟢 | [X] |
| T017 | Criar página `/cotacoes` (`src/app/(protected)/cotacoes/page.tsx`) e habilitar atalhos na navegação (`app-shell.tsx`) | T015, T016 | - | `src/app/(protected)/cotacoes/page.tsx` | 🟢 | [X] |

## Fase 5, Polimento

| ID | Descrição | Dependências | Paralelismo | Arquivo alvo | Confidência | Status |
|----|-----------|--------------|-------------|--------------|-------------|--------|
| T018 | Executar `npm run typecheck`, `npm test` (Vitest) e `npm run build` validando rotas e zero segredos no bundle | T004, T005, T006, T014, T017 | - | `src/lib/backup/registry.ts` | 🟢 | [X] |
| T019 | Executar smoke test HTTP em `next start` cobrindo `405`, média `PAGO`, CSV `;`, `/api/ingest/quotes` idempotente e backup | T018 | - | `tests/prices-math.test.ts` | 🟢 | [X] |

## Notas de execução

> Reservado para `/reversa-coding` registrar avisos ou observações durante a execução.

## Histórico de alterações

| Data | Alteração | Autor |
|------|-----------|-------|
| 2026-12-22 | Versão inicial gerada por `/reversa-to-do` | reversa |
