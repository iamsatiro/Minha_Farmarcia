# Data Delta: Comparador de Preços, Combinação de Dosagens e Vitaminas (%VD)

> Identificador: `005-comparador-dosagens-e-vitaminas`
> Data: `2026-12-22`
> Base: `prisma/schema.prisma` (pós-Feature `004-historico-precos-e-cotacoes`)

## 1. Alterações em modelos existentes

- **`Item`** (`items`):
  - `allowHalfPill` já existe no schema desde `002-perfis-e-receitas`.
  - Adicionar relações `approvedCombinations ApprovedCombination[] @relation("CombinationTarget")`, `combinationParts ApprovedCombinationPart[]`, `vitaminNutrients VitaminNutrient[]`.

## 2. Novos modelos

### `ApprovedCombination` (`approved_combinations`)
- `id String @id @default(cuid())`
- `targetItemId String @map("target_item_id")` (FK `Item` `onDelete: Restrict`)
- `label String`
- `totalDosageValue Float @map("total_dosage_value")`
- `dosageUnit String @map("dosage_unit")`
- `deviationPct Float @map("deviation_pct")`
- `approvedByNote String? @map("approved_by_note")`
- `isActive Boolean @default(true) @map("is_active")`
- `createdAt DateTime @default(now()) @map("created_at")`

### `ApprovedCombinationPart` (`approved_combination_parts`)
- `id String @id @default(cuid())`
- `combinationId String @map("combination_id")` (FK `ApprovedCombination` `onDelete: Cascade`)
- `componentItemId String @map("component_item_id")` (FK `Item` `onDelete: Restrict`)
- `quantityPerDose Float @map("quantity_per_dose")`

### `VitaminNutrient` (`vitamin_nutrients`)
- `id String @id @default(cuid())`
- `itemId String @map("item_id")` (FK `Item` `onDelete: Cascade`)
- `nutrientName String @map("nutrient_name")` (normalizado para agrupamento/busca)
- `displayName String @map("display_name")`
- `amountPerDose Float? @map("amount_per_dose")`
- `amountUnit String? @map("amount_unit")`
- `dailyValuePct Float? @map("daily_value_pct")`
- `servingSizeLabel String? @map("serving_size_label")`
- `createdAt DateTime @default(now()) @map("created_at")`
- Índice: `@@index([nutrientName])`, `@@index([itemId])`.
