# Data Delta: Simulador "Compra do Mês" e Aprendizado Contínuo

> Identificador: `006-simulador-compra-do-mes`
> Data: `2026-12-22`
> Base: `prisma/schema.prisma` (pós-Feature `005-comparador-dosagens-e-vitaminas`)

## 1. Novos modelos

### `PurchaseDecision` (`purchase_decisions`)
- `id String @id @default(cuid())`
- `decidedAt DateTime @default(now()) @map("decided_at")`
- `cepUsed String? @map("cep_used")`
- `horizonDays Int @default(30) @map("horizon_days")`
- `recommendedStrategy String @map("recommended_strategy")` (`SINGLE_STORE | SPLIT_BASKET`)
- `recommendedTotalBrl Float @map("recommended_total_brl")`
- `chosenStrategy String @map("chosen_strategy")` (`SINGLE_STORE | SPLIT_BASKET | MANUAL_OVERRIDE`)
- `actualTotalBrl Float @map("actual_total_brl")`
- `actualShippingBrl Float @default(0) @map("actual_shipping_brl")`
- `overrideReason String? @map("override_reason")`
- `estimatedSavingsBrl Float @default(0) @map("estimated_savings_brl")`
- `fulfillmentStatus String @default("RECEBIDO") @map("fulfillment_status")` (`PENDENTE_ENTREGA | RECEBIDO`)
- `createdAt DateTime @default(now()) @map("created_at")`

### `PurchaseDecisionItem` (`purchase_decision_items`)
- `id String @id @default(cuid())`
- `decisionId String @map("decision_id")` (FK `PurchaseDecision` `onDelete: Cascade`)
- `itemId String @map("item_id")` (FK `Item` `onDelete: Restrict`)
- `storeId String @map("store_id")` (FK `Store` `onDelete: Restrict`)
- `priceEntryId String? @map("price_entry_id")`
- `quantityPacks Int @default(1) @map("quantity_packs")`
- `unitsPerPack Float @map("units_per_pack")`
- `unitPriceBrl Float @map("unit_price_brl")`
- `subtotalBrl Float @map("subtotal_brl")`
- `shippingMode String @default("DELIVERY") @map("shipping_mode")` (`DELIVERY | FREE_PICKUP`)
- `lotCreatedId String? @map("lot_created_id")`
