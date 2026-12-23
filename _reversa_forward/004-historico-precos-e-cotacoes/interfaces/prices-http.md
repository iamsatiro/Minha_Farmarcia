# Contrato HTTP: Lojas, Preços Imutáveis, Importação CSV e Ingestão V2

> Identificador: `004-historico-precos-e-cotacoes`

## 1. Lojas (`/api/stores`, `/api/stores/[id]`)
*Autenticação: cookie de sessão obrigatório (`401` se ausente).*

- `GET /api/stores`: lista todas as lojas ordenadas por `name ASC`.
- `POST /api/stores`: cria loja `{ name, baseUrl?, defaultShippingBrl?, freeShippingThresholdBrl?, supportsFreePickup? }` (`201`).
- `PATCH /api/stores/[id]`: atualiza regras de frete, retirada, URL ou status ativo (`200`).

## 2. Preços Imutáveis (`/api/prices`, `/api/prices/[id]`, `/api/prices/[id]/void`, `/api/prices/import`)
*Autenticação: cookie de sessão obrigatório (`401` se ausente).*

- `GET /api/prices?itemId=...&storeId=...&days=30|90|180|365|all&includeVoided=false`:
  - Retorna `{ entries, stats }` com `averagePaidPerDose`, `lowestPerDose`, `lowestStoreName`, `latestPerDose`, `deviationVsAvgPaidPct`.
- `POST /api/prices`: cria novo `PriceEntry` calculando `pricePerPackUnit`, `pricePerDose` e `unitPriceNormalized` (`201`, ou `400` se preço/quantidade `<= 0` ou URL inválida).
- `PUT /api/prices/[id]` e `PATCH /api/prices/[id]`: retornam **`405 Method Not Allowed`** garantindo imutabilidade.
- `POST /api/prices/[id]/void`: invalida logicamente `{ voidReason }` (`isVoided = true`).
- `POST /api/prices/import`: recebe `multipart/form-data` (`file` CSV `;` até `5 MB`) ou JSON `{ csvText }`, importa linhas válidas e retorna `200 { importedCount, failedCount, errors }`.

## 3. Ingestão Automática V2 (`/api/ingest/quotes`)
*Autenticação: cookie de sessão válido OU header `Authorization: Bearer <INGEST_API_TOKEN>` (`401` se ausente/inválido).*

- `POST /api/ingest/quotes`:
  - Aceita `{ quotes: [...] }` (máximo `100` itens) com `{ itemId, storeId (ou storeSlug), entryKind?, totalPriceBrl, quantityPerPack, packCount?, dosesPerUnit?, observedAt?, productUrl?, externalRef? }`.
  - Deduplica por `(storeId, externalRef)`: se já existir, retorna `200` com `deduplicatedCount` sem duplicar; novos registros retornam `201` com `source = "API_INGEST"`.
