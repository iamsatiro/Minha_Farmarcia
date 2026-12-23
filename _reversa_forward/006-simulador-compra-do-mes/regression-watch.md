# Regression Watch: Simulador "Compra do Mês" e Aprendizado Contínuo

> Identificador: `006-simulador-compra-do-mes`
> Data: `2026-12-22`

| ID | Área | Comportamento a vigiar | Como validar |
|----|------|------------------------|--------------|
| W042 | Solver Loja Única vs. Dividida | `splitBasket` exige `>= 2` lojas e empate favorece `SINGLE_STORE` | `tests/purchase-solver.test.ts` |
| W043 | Regras de frete | Retirada grátis (`FREE_PICKUP`) ou subtotal `>= freeShippingThresholdBrl` zera frete | `tests/purchase-solver.test.ts` |
| W044 | Melhor Momento | Cobertura `<= 15d` força `COMPRAR_AGORA`; desconto `>= 10%` sinaliza `BOM_PRECO` | `tests/purchase-buy-timing.test.ts` |
| W045 | Confirmação atômica | `POST /api/purchases/confirm` grava decisão, `PriceEntry (PAGO)` e `StockLot` (se `RECEBIDO`) em `$transaction` | Smoke HTTP |
| W046 | Recebimento pendente | `POST /api/purchases/[id]/receive` cria `StockLot` sem duplicar `PriceEntry` | Smoke HTTP |
| W047 | Lembrete no dashboard | Pedidos `PENDENTE_ENTREGA` exibem lembrete em `/` e `/decisoes` | `src/app/(protected)/page.tsx` |
| W048 | Backup atualizado | Export JSON/CSV inclui `purchase_decisions` e `purchase_decision_items` | `tests/backup-export.test.ts` |
