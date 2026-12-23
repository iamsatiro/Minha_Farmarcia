# Legacy Impact: Simulador "Compra do Mês" e Aprendizado Contínuo

> Identificador: `006-simulador-compra-do-mes`
> Data: `2026-12-22`
> Contexto: Greenfield (evolução sobre `001`–`005`)

## Resumo de Impacto na Base Existente

1. **Banco de Dados (`prisma/schema.prisma`, migração `20261223015700_add_purchase_decisions`)**:
   - Adicionados `PurchaseDecision` e `PurchaseDecisionItem` com relações em `Item` e `Store`.
2. **Motor do Simulador, Insights e Backup (`src/lib/purchase/`, `src/lib/backup/registry.ts`)**:
   - Criados `solver.ts`, `buy-timing.ts`, `simulator.ts` e `decisions.ts`.
   - Registradas `purchase_decisions` e `purchase_decision_items` em `BACKUP_ENTITIES`.
3. **APIs e Interface (`src/app/api/purchase-sim/*`, `/api/purchases/*`, `/api/insights/buy-timing`, `/compra-do-mes`, `/decisoes`, `/`)**:
   - Habilitados `/compra-do-mes` (`PurchaseSimulator`) e `/decisoes` (`DecisionsBoard`) em `app-shell.tsx`.
   - Dashboard `/` exibe lembrete discreto quando há pedidos `PENDENTE_ENTREGA` para registrar lote/validade.
