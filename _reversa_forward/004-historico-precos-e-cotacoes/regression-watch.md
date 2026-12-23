# Regression Watch: Histórico Imutável de Preços e Cotações

> Identificador: `004-historico-precos-e-cotacoes`
> Data: `2026-12-22`

| ID | Área | Comportamento a vigiar | Como validar |
|----|------|------------------------|--------------|
| W027 | Seed de lojas | Seed condicional cria 5 lojas padrão apenas quando `stores` está vazia | `npx prisma db seed` |
| W028 | Imutabilidade | `PUT`/`PATCH /api/prices/[id]` deve retornar sempre HTTP `405` | Smoke HTTP `405` |
| W029 | Média paga | `averagePaidPerDose` considera apenas `entryKind === "PAGO"` e `isVoided === false` | `tests/prices-math.test.ts` |
| W030 | Normalização kit | Kit `3x60` por `R$ 90` deve resultar em `0.5000` por unidade/dose | `tests/prices-math.test.ts` |
| W031 | CSV `;` parcial | Linhas válidas são importadas mesmo se houver linhas com erro | `tests/prices-csv.test.ts` + smoke HTTP |
| W032 | Ingestão V2 | `POST /api/ingest/quotes` rejeita token inválido (`401`) e deduplica `externalRef` (`201` -> `200`) | Smoke HTTP |
| W033 | Invalidação lógica | `POST /api/prices/[id]/void` remove entrada das métricas sem apagar linha do banco | Smoke HTTP |
| W034 | Backup atualizado | Export JSON/CSV inclui `stores` e `price_entries` | `tests/backup-export.test.ts` |
