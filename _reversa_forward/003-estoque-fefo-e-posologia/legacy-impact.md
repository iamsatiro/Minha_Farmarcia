# Legacy Impact: Estoque por Lote, Validade FEFO, Posologia e Conciliação

> Identificador: `003-estoque-fefo-e-posologia`
> Data: `2026-12-22`
> Contexto: Greenfield (evolução sobre fundação `001` e `002`)

## Resumo de Impacto na Base Existente

1. **Banco de Dados (`prisma/schema.prisma`, migração `20261222195000_add_stock_lots_regimens_movements`)**:
   - Adicionados modelos `StockLot`, `DosageRegimen` e `StockMovement` vinculados a `Item`, com índice único `(regimen_id, reference_date)` para idempotência diária.
2. **Motor de Estoque, FEFO e Posologia (`src/lib/stock/`)**:
   - Criados `dates-and-alerts.ts`, `regimen-math.ts`, `lots.ts`, `regimens.ts`, `deduction.ts` e `alerts.ts`.
   - Execução híbrida da baixa diária (virada `00:00` `TZ` com gatilho *lazy* em `/`, `/itens` e `/api/stock/alerts`, mais endpoint `POST /api/stock/run-daily-deduction`).
3. **Backup (`src/lib/backup/registry.ts`)**:
   - Registradas as entidades `stock_lots`, `dosage_regimens` e `stock_movements` em `BACKUP_ENTITIES`.
4. **Interface e Páginas (`src/app/(protected)/page.tsx`, `/itens`, `/itens/[id]`)**:
   - Painel `/` passa a exibir `StockAlertsBoard` com filtros por severidade (`30/60/90d`, `VENCIDO`, `ESTOQUE_MINIMO`) e perfil.
   - `/itens` exibe saldo válido e cobertura em dias nos cards.
   - `/itens/[id]` ganha `ItemStockPanel` com gestão de lotes FEFO, posologia (`CONTINUO`, `POR_DIAS`, `CICLO`), conciliação rápida em 1 toque, confirmação em 1 clique da taxa efetiva e histórico de movimentações.
