# Data Delta: Histórico Imutável de Preços e Cotações

> Identificador: `004-historico-precos-e-cotacoes`
> Data: `2026-12-22`
> Base: `prisma/schema.prisma` (pós-Feature `003-estoque-fefo-e-posologia`)

## 1. Alterações em modelos existentes

- **`Item`** (`items`):
  - Adicionar relação `priceEntries PriceEntry[]`.

## 2. Novos modelos

### `Store` (`stores`)
| Campo | Tipo Prisma | Coluna SQL | Observação |
|-------|-------------|------------|------------|
| `id` | `String @id @default(cuid())` | `id` | Chave primária |
| `name` | `String @unique` | `name` | Ex.: `Pague Menos`, `Drogasil`, `Amazon`, `Mercado Livre`, `iHerb` |
| `slug` | `String @unique` | `slug` | Slug URL-safe |
| `baseUrl` | `String?` | `base_url` | URL base opcional (`https://...`) |
| `defaultShippingBrl` | `Float @default(0)` | `default_shipping_brl` | Frete fixo padrão em R$ |
| `freeShippingThresholdBrl` | `Float?` | `free_shipping_threshold_brl` | Valor mínimo para frete grátis |
| `supportsFreePickup` | `Boolean @default(false)` | `supports_free_pickup` | Suporta retirada grátis |
| `isActive` | `Boolean @default(true)` | `is_active` | Loja ativa |
| `createdAt` | `DateTime @default(now())` | `created_at` | Timestamp |
| `updatedAt` | `DateTime @updatedAt` | `updated_at` | Timestamp |

### `PriceEntry` (`price_entries`)
| Campo | Tipo Prisma | Coluna SQL | Observação |
|-------|-------------|------------|------------|
| `id` | `String @id @default(cuid())` | `id` | Chave primária |
| `itemId` | `String` | `item_id` | FK `items(id)` `onDelete: Restrict` |
| `storeId` | `String` | `store_id` | FK `stores(id)` `onDelete: Restrict` |
| `entryKind` | `String` | `entry_kind` | `COTACAO \| PAGO` |
| `source` | `String` | `source` | `MANUAL \| CSV \| GEMINI_VISION \| API_INGEST` |
| `observedAt` | `DateTime` | `observed_at` | Data da cotação/compra |
| `totalPriceBrl` | `Float` | `total_price_brl` | Preço total em R$ (`> 0`) |
| `shippingItemBrl` | `Float?` | `shipping_item_brl` | Frete isolado opcional |
| `currencyOriginal` | `String?` | `currency_original` | Opcional (`BRL`, `USD`, etc.) |
| `priceOriginal` | `Float?` | `price_original` | Opcional |
| `fxRateUsed` | `Float?` | `fx_rate_used` | Opcional |
| `quantityPerPack` | `Float` | `quantity_per_pack` | Qtd por caixa (`> 0`) |
| `packCount` | `Int @default(1)` | `pack_count` | Nº de caixas/kits (`>= 1`) |
| `dosesPerUnit` | `Float @default(1)` | `doses_per_unit` | Doses por unidade (`> 0`) |
| `pricePerPackUnit` | `Float` | `price_per_pack_unit` | Calculado (4 casas) |
| `pricePerDose` | `Float` | `price_per_dose` | Calculado (4 casas) |
| `unitPriceNormalized` | `Float?` | `unit_price_normalized` | Calculado (`R$/mg` ou `R$/mcg`) |
| `productUrl` | `String?` | `product_url` | URL `http(s)://` opcional |
| `externalRef` | `String?` | `external_ref` | Chave de idempotência para `API_INGEST` |
| `isVoided` | `Boolean @default(false)` | `is_voided` | Invalidação lógica |
| `voidReason` | `String?` | `void_reason` | Motivo obrigatório se `isVoided` |
| `notes` | `String?` | `notes` | Observações livres |
| `createdAt` | `DateTime @default(now())` | `created_at` | Timestamp |

- Índices: `@@index([itemId, observedAt])`, `@@index([storeId, observedAt])`, `@@unique([storeId, externalRef])`.
