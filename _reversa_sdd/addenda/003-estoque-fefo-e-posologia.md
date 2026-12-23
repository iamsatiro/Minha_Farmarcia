# Adendo: Estoque por Lote, Validade FEFO, Posologia e Conciliação

> Identificador: `003-estoque-fefo-e-posologia`
> Data: `2026-12-22`
> Cenário: `greenfield`

## Vigência

Vigente desde 2026-12-22.

## Resumo da entrega

Entrega do controle físico de estoque por lote e validade segundo ordenação *First Expired, First Out* (FEFO), alertas escalonados `30 / 60 / 90 dias` e estoque mínimo, baixa automática diária idempotente por posologia (`CONTINUO`, `POR_DIAS`, `CICLO`) com virada à `00:00` no fuso `TZ` (`America/Sao_Paulo`), conciliação rápida em `1` toque e calibração da taxa efetiva de consumo com confirmação em `1` clique. Foram concluídas `19/19` ações previstas em `_reversa_forward/003-estoque-fefo-e-posologia/actions.md`, validadas por `32` testes unitários (Vitest), build de produção Next.js 15 e smoke test HTTP ponta a ponta.

## Impacto por artefato da extração

| Artefato | Seção | Tipo de impacto | Delta |
|----------|-------|-----------------|-------|
| `_reversa_sdd/prd.md` | `#4-escopo-in` | `componente-novo` | Controle de estoque FEFO, baixa automática diária por posologia e painel de alertas `30/60/90d` operacionais em `/`, `/itens` e `/itens/[id]`. |
| `_reversa_sdd/sdd/estoque-fefo-e-posologia.md` | `#9-modelo-de-dados` | `delta-de-dados` | Modelos `StockLot`, `DosageRegimen` e `StockMovement` criados em `prisma/schema.prisma` com índice único `(regimen_id, reference_date)`. |
| `_reversa_sdd/sdd/estoque-fefo-e-posologia.md` | `#6-requisitos-funcionais` (RF-01 a RF-08) | `componente-novo` | Motor transacional FEFO (`src/lib/stock/`), rotas `/api/lots*`, `/api/regimens*`, `/api/stock/*`, gatilho *lazy* diário e UI `ItemStockPanel` + `StockAlertsBoard`. |
| `_reversa_sdd/sdd/estoque-fefo-e-posologia.md` | `#6-requisitos-funcionais` (RF-09) e `#14-open-questions` (`OQ-01`) | `regra-nova` | Divergência `> 15%` nos últimos `90 dias` exibe sugestão com confirmação explícita em `1` clique via `POST /api/regimens/[id]/confirm-rate`, sem alteração automática. |
| `_reversa_sdd/sdd/acesso-pwa-e-backup.md` | `Registro de backup` | `delta-de-dados` | `BACKUP_ENTITIES` ampliado com `stock_lots`, `dosage_regimens` e `stock_movements` para exportação JSON/CSV. |

## Regras sob vigilância

- `W019`, `W020`, `W021`, `W022`, `W023`, `W024`, `W025`, `W026` — detalhadas em `_reversa_forward/003-estoque-fefo-e-posologia/regression-watch.md`.

## Fontes

- `_reversa_forward/003-estoque-fefo-e-posologia/requirements.md`
- `_reversa_forward/003-estoque-fefo-e-posologia/actions.md`
- `_reversa_forward/003-estoque-fefo-e-posologia/progress.jsonl`
- `_reversa_forward/003-estoque-fefo-e-posologia/legacy-impact.md`
- `_reversa_forward/003-estoque-fefo-e-posologia/regression-watch.md`
