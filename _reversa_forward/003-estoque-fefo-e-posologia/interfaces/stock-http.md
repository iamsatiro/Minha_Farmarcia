# Contrato HTTP: Estoque FEFO, Posologia, Conciliação e Alertas

> Identificador: `003-estoque-fefo-e-posologia`
> Autenticação: todas as rotas exigem cookie de sessão válido (`401 Unauthorized` caso ausente).

## 1. Lotes (`/api/lots`, `/api/lots/[id]`)

### `GET /api/lots?itemId=...&includeInactive=false`
- **Response `200`**: lista de `StockLotDto[]` ordenada por `expiryDate ASC, createdAt ASC`, com `expirySeverity` (`VENCIDO | CRITICO | ATENCAO | INFORMATIVO | OK`) e `isFefoPriority`.

### `POST /api/lots`
- **Body**: `{ itemId, lotCode?, expiryDate ("YYYY-MM-DD" ou ISO), quantity (> 0), unitCost? (>= 0) }`
- **Comportamento**: cria `StockLot` (`initialQuantity = remainingQuantity = quantity`, status `VENCIDO` se `expiryDate <= hoje` ou `ATIVO` caso contrário) e grava `StockMovement` (`ENTRADA`, `+quantity`) em `$transaction`.
- **Response `201`**: lote criado; **`400`** se quantidade `<= 0` ou data inválida; **`404`** se item não existe.

### `PATCH /api/lots/[id]`
- **Body**: `{ lotCode?, expiryDate?, unitCost?, action?: "BAIXA_MANUAL" | "DESCARTE", quantity?: number, reason?: string }`
- **Comportamento**: atualiza metadados ou executa baixa manual/descarte em `$transaction` gravando `StockMovement`.

## 2. Posologia (`/api/regimens`, `/api/regimens/[id]`, `/api/regimens/[id]/confirm-rate`)

### `POST /api/regimens`
- **Body**: `{ itemId, mode ("CONTINUO" | "POR_DIAS" | "CICLO"), dosePerDay (> 0), startDate ("YYYY-MM-DD"), durationDays?, daysOn?, daysOff? }`
- **Comportamento**: desativa posologia ativa anterior do item (preservando movimentos históricos) e cria a nova posologia ativa.
- **Response `201`** ou **`400`** se campos obrigatórios do modo estiverem ausentes.

### `PATCH /api/regimens/[id]` / `DELETE /api/regimens/[id]`
- Pausa/desativa a posologia (`isActive = false`).

### `POST /api/regimens/[id]/confirm-rate`
- **Body**: `{ effectiveDailyRate?: number }` (ou aplica `suggestedDailyRate` calculada).
- **Response `200`**: atualiza `effectiveDailyRate` após confirmação explícita em 1 clique.

## 3. Conciliação, Baixa Diária e Alertas (`/api/stock/*`)

### `POST /api/stock/reconcile`
- **Body**: `{ itemId, physicalCount (>= 0), reason? }`
- **Comportamento**: compara `physicalCount` com soma de `remainingQuantity` dos lotes `ATIVO` do item.
  - Se `delta < 0`: consome `|delta|` dos lotes `ATIVO` em ordem FEFO (`expiryDate ASC, createdAt ASC`).
  - Se `delta > 0`: credita no lote `ATIVO` mais recente (ou cria lote de ajuste se não houver ativo).
  - Grava `StockMovement` (`CONCILIACAO`, `quantityDelta = delta`).
- **Response `200`**: `{ delta, newBalance, movementsCount }`; **`400`** se `physicalCount < 0`.

### `POST /api/stock/run-daily-deduction`
- **Body opcional**: `{ referenceDate?: "YYYY-MM-DD" }` (padrão: data local atual em `TZ`).
- **Comportamento**: processa idempotente e cronologicamente todos os dias pendentes até `referenceDate` para cada `DosageRegimen` ativo, pulando lotes `VENCIDO`, limitando saldo a `0` e ignorando duplicatas `(regimenId, referenceDate)`.
- **Response `200`**: `{ processedDays, movementsCreated, ruptureAlerts }`.

### `GET /api/stock/alerts?profileId=...&severity=...`
- **Response `200`**: resumo consolidado por severidade (`VENCIDO`, `CRITICO`, `ATENCAO`, `INFORMATIVO`, `ESTOQUE_MINIMO`), lista de itens/lotes em risco e cobertura em dias.
