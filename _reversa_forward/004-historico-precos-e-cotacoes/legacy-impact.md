# Legacy Impact: Histórico Imutável de Preços e Cotações

> Identificador: `004-historico-precos-e-cotacoes`
> Data: `2026-12-22`
> Contexto: Greenfield (evolução sobre fundação `001`, `002` e `003`)

## Resumo de Impacto na Base Existente

1. **Banco de Dados e Seed (`prisma/schema.prisma`, `prisma/seed.ts`, migração `20261222213600_add_stores_and_price_entries`)**:
   - Adicionados modelos `Store` e `PriceEntry` vinculados a `Item`, com índice único `(store_id, external_ref)` para idempotência de ingestão V2.
   - Seed condicional cria as `5` lojas padrão (`Pague Menos`, `Drogasil`, `Amazon`, `Mercado Livre`, `iHerb`).
2. **Núcleo Financeiro e Backup (`src/lib/prices/`, `src/lib/backup/registry.ts`)**:
   - Criados `math.ts`, `stores.ts`, `prices.ts` e `csv-import.ts`.
   - Registradas `stores` e `price_entries` em `BACKUP_ENTITIES`.
3. **APIs e Segurança (`src/app/api/stores*`, `/api/prices*`, `/api/ingest/quotes`)**:
   - Imutabilidade imposta em `PUT`/`PATCH /api/prices/[id]` (HTTP `405`).
   - `/api/ingest/quotes` aceita sessão ou `Authorization: Bearer <INGEST_API_TOKEN>` com comparação `timingSafeEqual` e idempotência por `externalRef`.
4. **Interface e Navegação (`src/components/app-shell.tsx`, `/lojas`, `/cotacoes`, `/itens/[id]`)**:
   - Adicionadas páginas `/lojas` (`StoresManager`) e `/cotacoes` (`PriceHistoryPanel`) na navegação lateral.
   - `/itens/[id]` passa a exibir histórico imutável, prévia por dose, série temporal e importador CSV `;`.
