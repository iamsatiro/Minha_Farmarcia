# Investigation: Comparador de Preços, Combinação de Dosagens e Vitaminas (%VD)

> Identificador: `005-comparador-dosagens-e-vitaminas`
> Data: `2026-12-22`

## 1. Conversão de unidades e precisão numérica

- Massa: `g` (`1_000_000 mcg`), `mg` (`1_000 mcg`), `mcg` (`1 mcg`).
- Biológica: `ui` / `iu` (`1 ui`).
- Outras unidades (`ml`, `comp`, etc.) comparam apenas quando a string normalizada é idêntica.
- Toda multiplicação/soma de dosagem usa `Math.round(val * 10_000) / 10_000` para evitar ruído binário (`187.4999999`).

## 2. Escala legível para ranking de vitaminas (`R$ / unidade`)

Dado um nutriente com `amountPerDose` e `amountUnit` e um item com `pricePerDose`:
- Converte-se `amountPerDose` para a unidade canônica do filtro (`UI`, `mcg` ou `mg`).
- Calcula-se `pricePerBaseUnit = pricePerDose / canonicalAmount`.
- Escolhe-se a escala de exibição mais legível para o grupo do nutriente:
  - Para `UI`: escala `1.000 UI` (ou `1 UI` se a média das doses for `< 100 UI`).
  - Para `mg` (ou `g` convertido para `mg`): escala `100 mg` (ou `1.000 mg` = `1 g` se doses `>= 500 mg`, ou `1 mg` se `< 10 mg`).
  - Para `mcg`: escala `100 mcg` (ou `1 mcg` se `< 10 mcg`).
- O ranking ordena estritamente por `pricePerBaseUnit ASC`, garantindo consistência matemática independente da escala visual!
