# Investigation: Simulador "Compra do Mês" e Aprendizado Contínuo

> Identificador: `006-simulador-compra-do-mes`
> Data: `2026-12-22`

## 1. Solver exato para Loja Única vs. Cesta Dividida com Frete Grátis

- Para cada item cotado `i` e cada loja `s` que possui cotação válida (`!isVoided`), conhecemos `unitPrice(i, s)` (menor `pricePerDose` ou última cotação) e `itemSubtotal(i, s) = unitPrice(i, s) * quantityNeeded(i)`.
- **Loja Única**: avalia cada loja `s` que cobre 100% dos itens cotados; aplica `computeShipping(s, subtotal_s)` e escolhe o menor total (em caso de nenhuma cobrir 100%, retorna a de maior cobertura com `isPartial = true`).
- **Cesta Dividida**: considerando o conjunto de lojas que aparecem nas cotações (`K <= 8`), iteramos subconjuntos não-vazios `S` (1 a K lojas). Para cada subconjunto `S` capaz de cobrir todos os itens cotados, alocamos cada item `i` na loja `s in S` de menor `itemSubtotal(i, s)`, somamos os subtotais por loja, aplicamos `computeShipping(s, subtotal_s)` e obtemos `total(S)`.
- O mínimo global vence; se `splitTotal === singleTotal`, `SINGLE_STORE` vence pelo critério de desempate (`RN-02`).

## 2. Classificação de Melhor Momento de Compra (`buy-timing.ts`)

- Se `coverageDays !== null && coverageDays <= 15`: **`COMPRAR_AGORA`** (urgência de estoque).
- Caso contrário, compara `lowestRecentPerDose` contra `averagePaidPerDose` (ou percentil `<= 25%` das últimas cotações):
  - Se `lowestRecentPerDose <= averagePaidPerDose * 0.90`: **`BOM_PRECO`** (desconto `>= 10%` frente à média paga).
  - Senão: **`AGUARDAR`** (estoque confortável e preço acima ou em linha com a média).
