# Data Delta: Estoque por Lote, Validade FEFO, Posologia e Conciliação

> Identificador: `003-estoque-fefo-e-posologia`
> Data: `2026-12-22`
> Base: `prisma/schema.prisma` (pós-Feature `002-perfis-e-receitas`)

## 1. Alterações em modelos existentes

- **`Item`** (`items`):
  - Adicionar relações `lots StockLot[]`, `regimens DosageRegimen[]`, `movements StockMovement[]`.

## 2. Novos modelos

### `StockLot` (`stock_lots`)
| Campo | Tipo Prisma | Coluna SQL | Observação |
|-------|-------------|------------|------------|
| `id` | `String @id @default(cuid())` | `id` | Chave primária |
| `itemId` | `String` | `item_id` | FK `items(id)` `onDelete: Restrict` |
| `lotCode` | `String?` | `lot_code` | Código opcional da embalagem |
| `expiryDate` | `DateTime` | `expiry_date` | Data de validade do lote |
| `initialQuantity` | `Float` | `initial_quantity` | Quantidade inicial |
| `remainingQuantity` | `Float` | `remaining_quantity` | Saldo atual (`>= 0`) |
| `unitCost` | `Float?` | `unit_cost` | Custo unitário opcional |
| `sourcePurchaseId` | `String?` | `source_purchase_id` | Reservado para módulo de compras |
| `status` | `String @default("ATIVO")` | `status` | `ATIVO \| ESGOTADO \| VENCIDO \| DESCARTADO` |
| `createdAt` | `DateTime @default(now())` | `created_at` | Critério de desempate FEFO |
| `updatedAt` | `DateTime @updatedAt` | `updated_at` | Timestamp de atualização |

- Índices: `@@index([itemId, status, expiryDate])`, `@@index([expiryDate])`.

### `DosageRegimen` (`dosage_regimens`)
| Campo | Tipo Prisma | Coluna SQL | Observação |
|-------|-------------|------------|------------|
| `id` | `String @id @default(cuid())` | `id` | Chave primária |
| `itemId` | `String` | `item_id` | FK `items(id)` `onDelete: Restrict` |
| `mode` | `String` | `mode` | `CONTINUO \| POR_DIAS \| CICLO` |
| `dosePerDay` | `Float` | `dose_per_day` | Dose diária teórica (`> 0`, até 3 casas decimais) |
| `startDate` | `String` | `start_date` | Data local inicial `YYYY-MM-DD` |
| `durationDays` | `Int?` | `duration_days` | Obrigatório se `POR_DIAS` |
| `daysOn` | `Int?` | `days_on` | Obrigatório se `CICLO` |
| `daysOff` | `Int?` | `days_off` | Obrigatório se `CICLO` |
| `effectiveDailyRate` | `Float?` | `effective_daily_rate` | Confirmada pelo usuário após sugestão |
| `lastDeductedDate` | `String?` | `last_deducted_date` | Última `referenceDate` processada (`YYYY-MM-DD`) |
| `isActive` | `Boolean @default(true)` | `is_active` | Apenas 1 posologia ativa recomendada por item |
| `createdAt` | `DateTime @default(now())` | `created_at` | Timestamp |
| `updatedAt` | `DateTime @updatedAt` | `updated_at` | Timestamp |

- Índices: `@@index([itemId, isActive])`.

### `StockMovement` (`stock_movements`)
| Campo | Tipo Prisma | Coluna SQL | Observação |
|-------|-------------|------------|------------|
| `id` | `String @id @default(cuid())` | `id` | Chave primária |
| `itemId` | `String` | `item_id` | FK `items(id)` `onDelete: Restrict` |
| `lotId` | `String?` | `lot_id` | FK `stock_lots(id)` `onDelete: SetNull` |
| `regimenId` | `String?` | `regimen_id` | FK `dosage_regimens(id)` `onDelete: SetNull` |
| `type` | `String` | `type` | `ENTRADA \| BAIXA_AUTO \| BAIXA_MANUAL \| CONCILIACAO \| DESCARTE` |
| `quantityDelta` | `Float` | `quantity_delta` | Positivo = entrada, Negativo = saída |
| `referenceDate` | `String?` | `reference_date` | `YYYY-MM-DD` (preenchido apenas em `BAIXA_AUTO`) |
| `reason` | `String?` | `reason` | Motivo/observação opcional |
| `createdAt` | `DateTime @default(now())` | `created_at` | Timestamp |

- Índices: `@@unique([regimenId, referenceDate])`, `@@index([itemId, createdAt])`.
