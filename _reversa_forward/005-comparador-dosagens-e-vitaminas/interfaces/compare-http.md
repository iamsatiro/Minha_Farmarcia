# Contrato HTTP: Comparador de Medicamentos, Combinações e Vitaminas

> Identificador: `005-comparador-dosagens-e-vitaminas`
> Autenticação: todas as rotas exigem sessão autenticada (`401` se ausente).

## 1. Comparação de Medicamentos e Combinações

- `GET /api/compare/medications?targetItemId=...`
  - Retorna `{ target, referenceItem, equivalents: [...], bestOption }`, com `latestPerDose`, `averagePaidPerDose`, `monthlySavingsBrl`, `savingsPct` e `isStaleQuote` (`> 60d`).
- `GET /api/compare/combinations?targetItemId=...&tolerancePct=...`
  - Retorna `{ target, tolerancePctUsed, approvedCombinations, automaticSuggestions, missingPriceItems }`.

## 2. Combinações Pré-aprovadas (`/api/combinations`, `/api/combinations/[id]`)

- `GET /api/combinations?targetItemId=...`: lista combinações pré-aprovadas.
- `POST /api/combinations`: `{ targetItemId, label?, approvedByNote?, parts: [{ componentItemId, quantityPerDose }] }`.
  - Valida mesmo princípio ativo e unidade compatível (`400` se incompatíveis).
- `PATCH /api/combinations/[id]`: `{ isActive?, approvedByNote?, label? }`.
- `DELETE /api/combinations/[id]`: remove combinação pré-aprovada.

## 3. Nutrientes e Comparação de Vitaminas (`/api/nutrients`, `/api/nutrients/[id]`, `/api/compare/vitamins`)

- `GET /api/nutrients?itemId=...`: lista nutrientes cadastrados.
- `POST /api/nutrients`: `{ itemId, displayName, amountPerDose?, amountUnit?, dailyValuePct?, servingSizeLabel? }`.
- `DELETE /api/nutrients/[id]`: remove nutriente.
- `GET /api/compare/vitamins?nutrientName=...`:
  - Retorna `{ availableNutrients, selectedNutrient, scaleLabel, rankedItems }` ordenado por `pricePerBaseUnit ASC`, com `scaledPriceBrl`, `pricePerDose` (secundário), `dailyValuePct` e `otherNutrients` (complementares).
