# Adendo: Simulador "Compra do Mês" e Aprendizado Contínuo

> Identificador: `006-simulador-compra-do-mes`
> Data: `2026-12-22`
> Cenário: `greenfield`

## Vigência

Vigente desde 2026-12-22.

## Resumo da entrega

Entrega do simulador **Compra do Mês** (`/compra-do-mes`) e do painel de decisões e aprendizado contínuo (`/decisoes`): sugestão automática de reposição por horizonte (`30`, `60`, `90 dias`), solver exato Loja Única vs. Cesta Dividida considerando frete fixo, faixa de frete grátis e retirada grátis por CEP, confirmação atômica em `$transaction` gravando `PurchaseDecision`, `PriceEntry` (`PAGO`) e `StockLot` (`RECEBIDO` ou `PENDENTE_ENTREGA` com lembrete em `/` e `/decisoes`), além do motor de **Melhor Momento de Compra** (`COMPRAR_AGORA`, `BOM_PRECO`, `AGUARDAR`). Foram concluídas `19/19` ações previstas em `_reversa_forward/006-simulador-compra-do-mes/actions.md`, validadas por `44` testes unitários (Vitest), build de produção Next.js 15 e smoke test HTTP ponta a ponta.

## Impacto por artefato da extração

| Artefato | Seção | Tipo de impacto | Delta |
|----------|-------|-----------------|-------|
| `_reversa_sdd/prd.md` | `#4-escopo-in` | `componente-novo` | Simulador `/compra-do-mes`, painel `/decisoes` e sinais de melhor momento operacionais no PWA. |
| `_reversa_sdd/sdd/simulador-compra-do-mes.md` | `#9-modelo-de-dados` | `delta-de-dados` | Modelos `PurchaseDecision` e `PurchaseDecisionItem` criados em `prisma/schema.prisma`. |
| `_reversa_sdd/sdd/simulador-compra-do-mes.md` | `#6-requisitos-funcionais` (RF-01 a RF-05, RF-07, RF-08) | `componente-novo` | Solver exato (`src/lib/purchase/solver.ts`), `buy-timing.ts`, rotas `/api/purchase-sim/*`, `/api/purchases/*`, `/api/insights/buy-timing` e UI. |
| `_reversa_sdd/sdd/simulador-compra-do-mes.md` | `#6-requisitos-funcionais` (RF-06) e `#14-open-questions` (`OQ-01`) | `regra-nova` | Pedidos confirmados como `PENDENTE_ENTREGA` exibem lembrete discreto em `/` e `/decisoes` com ação rápida para registrar lote/validade no recebimento. |
| `_reversa_sdd/sdd/acesso-pwa-e-backup.md` | `Registro de backup` | `delta-de-dados` | `BACKUP_ENTITIES` ampliado com `purchase_decisions` e `purchase_decision_items`. |

## Regras sob vigilância

- `W042`, `W043`, `W044`, `W045`, `W046`, `W047`, `W048` — detalhadas em `_reversa_forward/006-simulador-compra-do-mes/regression-watch.md`.

## Fontes

- `_reversa_forward/006-simulador-compra-do-mes/requirements.md`
- `_reversa_forward/006-simulador-compra-do-mes/actions.md`
- `_reversa_forward/006-simulador-compra-do-mes/progress.jsonl`
- `_reversa_forward/006-simulador-compra-do-mes/legacy-impact.md`
- `_reversa_forward/006-simulador-compra-do-mes/regression-watch.md`
