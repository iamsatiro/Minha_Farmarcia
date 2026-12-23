# Adendo: Histórico Imutável de Preços e Cotações

> Identificador: `004-historico-precos-e-cotacoes`
> Data: `2026-12-22`
> Cenário: `greenfield`

## Vigência

Vigente desde 2026-12-22.

## Resumo da entrega

Entrega do repositório financeiro imutável (*append-only*) de cotações e compras pagas em farmácias e marketplaces (`Pague Menos`, `Drogasil`, `Amazon`, `Mercado Livre`, `iHerb`), com cálculo normalizado de preço por unidade/dose/concentração, isolamento da média histórica paga (`PAGO`), gestão de regras de frete/retirada em `/lojas`, importação parcial de CSV (`;`), invalidação lógica (`isVoided`) e endpoint `POST /api/ingest/quotes` idempotente para automação V2. Foram concluídas `19/19` ações previstas em `_reversa_forward/004-historico-precos-e-cotacoes/actions.md`, validadas por `37` testes unitários (Vitest), build de produção Next.js 15 e smoke test HTTP ponta a ponta.

## Impacto por artefato da extração

| Artefato | Seção | Tipo de impacto | Delta |
|----------|-------|-----------------|-------|
| `_reversa_sdd/prd.md` | `#4-escopo-in` | `componente-novo` | Gestão de lojas (`/lojas`), histórico de cotações (`/cotacoes` e `/itens/[id]`) e ingestão REST V2 operacionais no PWA. |
| `_reversa_sdd/sdd/historico-precos-e-cotacoes.md` | `#9-modelo-de-dados` | `delta-de-dados` | Modelos `Store` e `PriceEntry` criados em `prisma/schema.prisma` com seed das `5` lojas padrão e índice único `(store_id, external_ref)`. |
| `_reversa_sdd/sdd/historico-precos-e-cotacoes.md` | `#6-requisitos-funcionais` (RF-01 a RF-08) | `componente-novo` | Núcleo financeiro (`src/lib/prices/`), rotas `/api/stores*`, `/api/prices*` (HTTP `405` em `PUT`/`PATCH`), `/api/prices/import` e `/api/ingest/quotes`. |
| `_reversa_sdd/sdd/historico-precos-e-cotacoes.md` | `#6-requisitos-funcionais` (RF-09) e `#14-open-questions` (`OQ-01`) | `regra-nova` | Registros do `iHerb` Brasil e demais lojas utilizam `totalPriceBrl` em `R$` diretamente, sem taxa global de câmbio em `/configuracoes`. |
| `_reversa_sdd/sdd/acesso-pwa-e-backup.md` | `Registro de backup` | `delta-de-dados` | `BACKUP_ENTITIES` ampliado com `stores` e `price_entries` para exportação JSON/CSV. |

## Regras sob vigilância

- `W027`, `W028`, `W029`, `W030`, `W031`, `W032`, `W033`, `W034` — detalhadas em `_reversa_forward/004-historico-precos-e-cotacoes/regression-watch.md`.

## Fontes

- `_reversa_forward/004-historico-precos-e-cotacoes/requirements.md`
- `_reversa_forward/004-historico-precos-e-cotacoes/actions.md`
- `_reversa_forward/004-historico-precos-e-cotacoes/progress.jsonl`
- `_reversa_forward/004-historico-precos-e-cotacoes/legacy-impact.md`
- `_reversa_forward/004-historico-precos-e-cotacoes/regression-watch.md`
