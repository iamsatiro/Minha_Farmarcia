# Investigation: Histórico Imutável de Preços e Cotações

> Identificador: `004-historico-precos-e-cotacoes`
> Data: `2026-12-22`

## 1. Normalização financeira por unidade, dose e concentração

Dado um `PriceEntry`:
- `totalUnits = quantityPerPack * packCount` (ex.: kit `3x60` -> `180` unidades).
- `pricePerPackUnit = roundPrice4(totalPriceBrl / totalUnits)`.
- `pricePerDose = roundPrice4(pricePerPackUnit / dosesPerUnit)` (padrão `dosesPerUnit = 1`).
- `unitPriceNormalized`: se o `Item` possuir `dosageValue > 0` e `dosageUnit` compatível (`mg`, `mcg`, `g`, `ui`, `ml`), calcula `roundPrice6(pricePerPackUnit / dosageValue)` para comparações proporcionais futuras.

## 2. Estatísticas do item (`PriceStats`)

Considerando apenas registros com `isVoided === false`:
- `paidEntries = entries.filter(e => e.entryKind === "PAGO")` -> `averagePaidPerDose` é a média aritmética de `pricePerDose` dos registros `PAGO` (ou `null` se não houver compra paga).
- `lowestQuoteOrPaid`: menor `pricePerDose` entre todos os registros válidos, junto com `lowestStoreName`.
- `latestEntry`: entrada com maior `observedAt` (desempate por `createdAt`).
- `deviationVsAvgPaidPct`: `((latestEntry.pricePerDose - averagePaidPerDose) / averagePaidPerDose) * 100`, arredondado para `1` casa decimal.

## 3. Formato do CSV `;`

Cabeçalho esperado (case-insensitive, trim):
`item;loja;tipo;preco_total;qtd_embalagem;qtd_caixas;doses_por_unidade;url;data`
- `item`: nome exato (ou ID) de um `Item` cadastrado.
- `loja`: nome exato (ou slug) de uma `Store` ativa.
- `tipo`: `COTACAO` ou `PAGO` (padrão `COTACAO` se vazio).
- `preco_total`: aceita vírgula ou ponto decimal (`90,00` ou `90.00`).
- Linhas com erro não interrompem a importação das linhas válidas; o endpoint retorna `{ importedCount, failedCount, errors: [{ line, message }] }`.
