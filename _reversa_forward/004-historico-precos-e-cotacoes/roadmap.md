# Roadmap: Histórico Imutável de Preços e Cotações

> Identificador: `004-historico-precos-e-cotacoes`
> Data: `2026-12-22`
> Requirements: `_reversa_forward/004-historico-precos-e-cotacoes/requirements.md`
> Confidência: 🟢 CONFIRMADO, 🟡 INFERIDO, 🔴 LACUNA

## 1. Resumo da abordagem

A feature adiciona o núcleo financeiro imutável sobre o catálogo de `Item` já existente em SQLite/Prisma: o modelo `Store` (com seed condicional das `5` lojas padrão: `Pague Menos`, `Drogasil`, `Amazon`, `Mercado Livre`, `iHerb` e regras de frete/retirada) e o modelo `PriceEntry` estritamente *append-only* (`INSERT`-only, rejeitando `PUT`/`PATCH` de valores com HTTP `405` e permitindo apenas invalidação lógica via `isVoided = true`). Cada entrada calcula e armazena `pricePerPackUnit`, `pricePerDose` e `unitPriceNormalized` com `4` casas decimais, alimentando estatísticas (`valor médio pago` ponderado apenas por `PAGO`, `menor preço histórico`, `desvio %`) e série temporal no detalhe do item (`/itens/[id]`) e na nova página `/cotacoes` + `/lojas`. Também entrega importação em lote via CSV (`;`) com relatório linha a linha e o endpoint `POST /api/ingest/quotes` com autenticação por `INGEST_API_TOKEN` e idempotência por `(storeId, externalRef)`.

## 2. Princípios aplicados

| Princípio | Como a feature se relaciona | Status |
|-----------|------------------------------|--------|
| Self-hosted local-first | Cotações, compras pagas e lojas ficam no SQLite local e são exportadas em `BACKUP_ENTITIES`. | respeita |
| Segurança por sessão única e menor privilégio | `/api/stores*` e `/api/prices*` exigem sessão; `INGEST_API_TOKEN` autoriza apenas `POST /api/ingest/quotes`. | respeita |
| Resiliência sem scraping na V1 | Entrada manual, CSV `;` e `POST /api/ingest/quotes` garantem operação independente de scraping ao vivo. | respeita |

## 3. Decisões técnicas

| ID | Decisão | Justificativa | Alternativas descartadas | Confidência |
|----|---------|----------------|--------------------------|-------------|
| D-01 | Imutabilidade imposta na camada de serviço e API (`PUT`/`PATCH` de `PriceEntry` retorna HTTP `405`; apenas `/api/prices/[id]/void` altera `isVoided` e `voidReason`) | Preserva série temporal financeira sem risco de sobrescrita acidental. | Permitir edição livre; criar tabela separada de log de alterações. | 🟢 |
| D-02 | Precisão de `4` casas decimais (`roundPrice4`) para `pricePerPackUnit`, `pricePerDose` e `unitPriceNormalized` | Evita perda de precisão em `R$/mcg` (ex.: `150mcg` ou `37,5mcg`) e kits grandes. | Arredondar em `2` casas na persistência. | 🟢 |
| D-03 | Registro direto em `R$` (`totalPriceBrl`, inclusive para `iHerb` BR), com `currencyOriginal`/`priceOriginal`/`fxRateUsed` opcionais | Confirmado pelo usuário (`br.iherb.com` já exibe em `R$`), evitando campo extra em `/configuracoes`. | Taxa de câmbio global manual em `/configuracoes`. | 🟢 |
| D-04 | Parser CSV `;` puro com suporte a aspas RFC-4180, detecção de BOM UTF-8 e validação linha a linha em transação parcial | Importa linhas válidas sem abortar por 1 linha ruim e sem depender de bibliotecas externas pesadas. | Abortar arquivo inteiro em qualquer erro. | 🟢 |
| D-05 | Índice único `(storeId, externalRef)` no SQLite para idempotência de `POST /api/ingest/quotes` | SQLite permite múltiplos `NULL` em índice `UNIQUE`, garantindo deduplicação apenas quando `externalRef` é enviado. | Tabela separada de deduplicação. | 🟢 |

## 4. Premissas

Nenhuma premissa aberta; `OQ-01` foi esclarecida pelo usuário.

## 5. Delta arquitetural

| Componente | Arquivo de origem no legado | Tipo de mudança | Resumo |
|------------|------------------------------|-----------------|--------|
| Esquema Prisma, Seed e Backup | `_reversa_sdd/addenda/003-estoque-fefo-e-posologia.md` | `delta-de-dados` | Adiciona `Store` e `PriceEntry`, seed condicional das `5` lojas padrão e registro em `src/lib/backup/registry.ts`. |
| Núcleo Financeiro de Preços e CSV | `_reversa_sdd/sdd/historico-precos-e-cotacoes.md` | `componente-novo` | Novo domínio em `src/lib/prices/` (`math.ts`, `stores.ts`, `prices.ts`, `csv-import.ts`). |
| Contratos HTTP de Lojas, Preços e Ingestão | `_reversa_sdd/sdd/historico-precos-e-cotacoes.md` | `contrato-novo` | Novas rotas `/api/stores*`, `/api/prices*`, `/api/prices/import`, `/api/prices/[id]/void` e `/api/ingest/quotes`. |
| Navegação e Detalhe do Item | `_reversa_sdd/addenda/002-perfis-e-receitas.md` | `regra-alterada` | Cria `/cotacoes` e `/lojas`, habilita acesso pelo `app-shell.tsx` e adiciona painel de histórico de preços + série temporal em `/itens/[id]`. |

## 6. Delta no modelo de dados

- Resumo das mudanças: criação de `stores` e `price_entries` com índice único `(store_id, external_ref)` e índices de consulta `(item_id, observed_at)` e `(store_id, observed_at)`.
- Detalhe completo em: `_reversa_forward/004-historico-precos-e-cotacoes/data-delta.md`

## 7. Delta de contratos externos

| Contrato | Tipo | Arquivo de detalhe |
|----------|------|--------------------|
| APIs de Lojas, Cotações/Compras Imutáveis, CSV `;` e Ingestão V2 | HTTP REST JSON / Multipart | `_reversa_forward/004-historico-precos-e-cotacoes/interfaces/prices-http.md` |

## 8. Plano de migração

1. Adicionar `Store` e `PriceEntry` em `prisma/schema.prisma` com relação em `Item`.
2. Gerar migração SQL `add_stores_and_price_entries` e aplicar via `npx prisma migrate deploy`.
3. Atualizar `prisma/seed.ts` para seed condicional das `5` lojas padrão quando `store.count() === 0` e rodar `npx prisma db seed`.

## 9. Riscos e mitigações

| Risco | Impacto | Probabilidade | Mitigação |
|-------|---------|---------------|-----------|
| Erro de digitação de preço em kit (`> 5x` ou `< 0.2x` da média) | médio | média | Exibir aviso visual na UI quando houver desvio extremo, permitindo confirmação consciente ou invalidação lógica (`isVoided`). |
| CSV salvo no Excel com BOM UTF-8 ou delimitador `,` | baixo | alta | Remover BOM `\uFEFF` antes do parse e retornar erro claro quando cabeçalho não possuir colunas separadas por `;`. |
| Vazamento de `INGEST_API_TOKEN` ou acesso indevido a outras rotas | alto | baixo | Validar token apenas via `timingSafeEqual` em `/api/ingest/quotes`; middleware continua bloqueando todas as demais rotas sem cookie de sessão. |

## 10. Critério de pronto

- [ ] Todas as ações do `actions.md` marcadas `[X]`
- [ ] `npm run typecheck`, `npm test` (Vitest) e `npm run build` passando com 0 erros
- [ ] Smoke test HTTP validando HTTP `405` em `PUT/PATCH`, média `PAGO` isolada, CSV `;` parcial, `POST /api/ingest/quotes` idempotente e backup
- [ ] `regression-watch.md` gerado

## 11. Histórico de alterações

| Data | Alteração | Autor |
|------|-----------|-------|
| 2026-12-22 | Versão inicial gerada por `/reversa-plan` | reversa |
