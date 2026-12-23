# Contrato HTTP: Simulador Compra do Mês, Decisões e Melhor Momento

> Identificador: `006-simulador-compra-do-mes`
> Autenticação: todas as rotas exigem sessão autenticada (`401` se ausente).

- `GET /api/purchase-sim/suggest?horizonDays=30`: retorna lista sugerida de reposição com quantidades e sinais de melhor momento.
- `POST /api/purchase-sim/run`: recebe `{ items: [{ itemId, unitsNeeded }], storeOverrides?: { [storeId]: { pickup?: boolean, shippingBrl?: number } }, includeApprovedCombinations?: boolean }` e retorna `{ singleStore, splitBasket, recommendedStrategy, savingsBrl, unquotedItems }`.
- `POST /api/purchases/confirm`: recebe `{ horizonDays, recommendedStrategy, recommendedTotalBrl, chosenStrategy, actualShippingBrl, overrideReason?, fulfillmentStatus ("RECEBIDO" | "PENDENTE_ENTREGA"), items: [{ itemId, storeId, quantityPacks, unitsPerPack, subtotalBrl, shippingMode, lotCode?, expiryDate? }] }` e executa transação atômica criando `PurchaseDecision`, `PurchaseDecisionItem`, `PriceEntry` (`PAGO`) e `StockLot` (se `RECEBIDO`).
- `POST /api/purchases/[id]/receive`: recebe `{ items: [{ decisionItemId, lotCode?, expiryDate }] }` e cria os `StockLot` pendentes marcando `fulfillmentStatus = "RECEBIDO"`.
- `GET /api/insights/buy-timing`: retorna sinais `COMPRAR_AGORA` / `BOM_PRECO` / `AGUARDAR`, economia acumulada, aderência e entregas pendentes.
