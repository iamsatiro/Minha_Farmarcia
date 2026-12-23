# Requirements: Histórico Imutável de Preços e Cotações

> Identificador: `004-historico-precos-e-cotacoes`
> Data: `2026-12-22`
> Pasta da extração reversa: `_reversa_sdd/`
> Confidência: 🟢 CONFIRMADO, 🟡 INFERIDO, 🔴 LACUNA / DÚVIDA

## 1. Resumo executivo

Esta funcionalidade entrega o repositório financeiro imutável (*append-only*) de cotações e compras pagas em farmácias e marketplaces (`Pague Menos`, `Drogasil`, `Amazon`, `Mercado Livre` e `iHerb`), normalizando automaticamente o preço por unidade, por dose e por concentração (`R$/mg` ou `R$/mcg`), mantendo o valor médio pago histórico e a gestão de regras de frete por loja. Com isso, o gestor familiar valida instantaneamente se uma oferta representa economia real, importa lotes via CSV (`;`) e prepara a API REST para automação futura (n8n/scraping na V2).

## 2. Contexto a partir do legado

| Fonte | Trecho relevante | Confidência |
|-------|------------------|-------------|
| `_reversa_sdd/prd.md#4-escopo-in` | Define histórico imutável de preço por dose, valor médio pago, lojas padrão, importação em lote `;` e base REST pronta para V2. | 🟡 |
| `_reversa_sdd/prd.md#5-não-objetivos-out` | Exclui scraping ao vivo na V1, checkout automático e câmbio em tempo real. | 🟡 |
| `_reversa_sdd/addenda/001-acesso-pwa-e-backup.md#resumo-da-entrega` | Confirma `INGEST_API_TOKEN`, backup JSON/CSV extensível e autenticação por sessão única. | 🟡 |
| `_reversa_sdd/addenda/002-perfis-e-receitas.md#resumo-da-entrega` | Confirma modelo `Item` (com `dosageValue`, `dosageUnit` e `/itens/[id]`) que ancora as cotações e séries temporais. | 🟡 |
| `_reversa_sdd/sdd/historico-precos-e-cotacoes.md#6-requisitos-funcionais` | Especifica `RF-01` a `RF-10`, entidades `Store` e `PriceEntry`, ingestão REST e `OQ-01`. | 🟡 |

## 3. Personas e cenários de uso

| Persona | Objetivo | Cenário-chave |
|---------|----------|---------------|
| Gestor Familiar Self-Hosted | Validar promoções no balcão ou no planejamento mensal | O usuário registra uma cotação ou compra paga (`3x60` por `R$ 90`) e enxerga na hora o preço por dose e o desvio percentual frente à sua média histórica paga. |
| Gestor Familiar Self-Hosted | Registrar múltiplas ofertas sem atrito | O usuário importa um CSV com separador `;` contendo dezenas de cotações ou envia lotes via `POST /api/ingest/quotes` com idempotência por `externalRef`. |

## 4. Regras de negócio novas ou alteradas

1. **RN-01:** Registros em `PriceEntry` são estritamente imutáveis (*append-only*): não há `PUT` ou `PATCH` para alterar preço, data ou loja após a criação (`HTTP 405`); correções exigem invalidação lógica (`isVoided = true` com motivo) e novo registro. 🟡
   - Origem no legado: `_reversa_sdd/sdd/historico-precos-e-cotacoes.md#61-requisitos-principais`
   - Tipo: nova
2. **RN-02:** O **valor médio pago** considera exclusivamente entradas válidas (`isVoided = false`) do tipo `PAGO`, nunca sendo distorcido por entradas do tipo `COTACAO`. 🟡
   - Origem no legado: `_reversa_sdd/sdd/historico-precos-e-cotacoes.md#61-requisitos-principais`
   - Tipo: nova
3. **RN-03:** As `5` lojas padrão (`Pague Menos`, `Drogasil`, `Amazon`, `Mercado Livre`, `iHerb`) são criadas via seed condicional quando `stores` está vazia, preservando regras editáveis de frete fixo, faixa de frete grátis e retirada grátis. 🟡
   - Origem no legado: `_reversa_sdd/sdd/historico-precos-e-cotacoes.md#61-requisitos-principais`
   - Tipo: nova
4. **RN-04:** Links externos de produto (`productUrl`) aceitam apenas `http://` ou `https://` e abrem em nova aba com `rel="noopener noreferrer"`. 🟡
   - Origem no legado: `_reversa_sdd/sdd/historico-precos-e-cotacoes.md#61-requisitos-principais`
   - Tipo: nova
5. **RN-05:** A ingestão via `POST /api/ingest/quotes` aceita sessão autenticada ou `Authorization: Bearer <INGEST_API_TOKEN>` e garante idempotência por `(storeId, externalRef)` retornando HTTP `200` (`deduplicated: true`) em reenvios. 🟡
   - Origem no legado: `_reversa_sdd/sdd/historico-precos-e-cotacoes.md#11-edge-cases-e-tratamento-de-erros`
   - Tipo: nova

## 5. Requisitos Funcionais

| ID | Requisito | Prioridade | Critério de aceite | Confidência |
|----|-----------|------------|--------------------|-------------|
| RF-01 | Criar via seed condicional as `5` lojas padrão (`Pague Menos`, `Drogasil`, `Amazon`, `Mercado Livre`, `iHerb`) e permitir listar, criar e editar lojas com `name`, `baseUrl`, `defaultShippingBrl`, `freeShippingThresholdBrl`, `supportsFreePickup` e `isActive`. | Must | Após seed existem `5` lojas; alterações nas regras de frete persistem e ficam disponíveis no cadastro e no futuro simulador. | 🟡 |
| RF-02 | Gravar cotações e compras (`PriceEntry`) de forma imutável diferenciando `entryKind` (`COTACAO` vs. `PAGO`) e `source` (`MANUAL`, `CSV`, `GEMINI_VISION`, `API_INGEST`), rejeitando alteração destrutiva de valores com HTTP `405`. | Must | Tentativa de `PUT`/`PATCH` em preço existente retorna HTTP `405`; entradas inválidas (`totalPriceBrl <= 0` ou `quantityPerPack <= 0`) retornam HTTP `400`. | 🟡 |
| RF-03 | Calcular e persistir automaticamente `pricePerPackUnit = totalPriceBrl / (quantityPerPack * packCount)`, `pricePerDose = pricePerPackUnit / dosesPerUnit` e `unitPriceNormalized` (`R$/mg` ou `R$/mcg` quando houver `item.dosageValue` numérico). | Must | Kit `3x60` (`180` un) por `R$ 90,00` grava `pricePerPackUnit = 0.5000` e `pricePerDose = 0.5000` (com `dosesPerUnit = 1`). | 🟡 |
| RF-04 | Calcular e exibir estatísticas por item (ignorando `isVoided = true`): `último preço`, `menor preço histórico`, `média das cotações`, `valor médio pago` (apenas `PAGO`), `desvio % vs. média paga` e `loja do menor preço`. | Must | Com `2` entradas `PAGO` (`R$ 1,00` e `R$ 0,80`) e `1` `COTACAO` (`R$ 2,00`), `valor médio pago` é `R$ 0,90`. | 🟡 |
| RF-05 | Permitir importação em lote via CSV com separador `;` (UTF-8, até `5 MB`), oferecendo modelo baixável, pré-visualização e relatório linha a linha importando as linhas válidas sem abortar pelas inválidas. | Must | CSV com `9` linhas válidas e `1` linha com preço negativo importa as `9` válidas e reporta erro exato na linha inválida. | 🟡 |
| RF-06 | Expor `POST /api/ingest/quotes` para automação V2 (até `100` cotações por requisição), autenticável por sessão ou `Authorization: Bearer <INGEST_API_TOKEN>`, validado por Zod e com idempotência por `(storeId, externalRef)`. | Must | Token inválido retorna `401`/`403`; payload válido grava `source = API_INGEST`; reenvio com mesmo `externalRef` retorna `200` sem duplicar. | 🟡 |
| RF-07 | Permitir invalidar logicamente (`isVoided = true` + `voidReason` obrigatório) um `PriceEntry`, removendo-o dos cálculos estatísticos e exibindo-o apenas com filtro "Mostrar invalidados". | Must | Entrada invalidada deixa de compor média paga e menor preço, preservando o registro histórico no banco. | 🟡 |
| RF-08 | Validar `productUrl` (`http://` ou `https://`) e exibir série temporal simples do histórico de preço por dose por loja (`30d`, `90d`, `6m`, `12m`, `Tudo`) no detalhe do item (`/itens/[id]`) e na página `/cotacoes`. | Should | URL `javascript:` retorna `400`; filtro de período atualiza os pontos exibidos e as métricas do intervalo. | 🟡 |
| RF-09 | Registrar todos os preços diretamente em `R$` (`totalPriceBrl`, padrão inclusive para `iHerb` BR), mantendo campos opcionais (`currencyOriginal`, `priceOriginal`, `fxRateUsed`) apenas para anotações eventuais em outra moeda, sem taxa global de câmbio em `/configuracoes`. | Should | Cotações do iHerb são registradas diretamente em `R$`; campos opcionais de moeda original ficam disponíveis sem exigir conversão global. | 🟢 |

## 6. Requisitos Não Funcionais

| Tipo | Requisito | Evidência ou justificativa | Confidência |
|------|-----------|----------------------------|-------------|
| Integridade | Zero mutação destrutiva de `PriceEntry` e registro de `stores` e `price_entries` em `BACKUP_ENTITIES` (JSON/CSV). | `_reversa_sdd/sdd/historico-precos-e-cotacoes.md#7-requisitos-não-funcionais` | 🟡 |
| Precisão Numérica | Cálculo e armazenamento com precisão mínima de `4` casas decimais para preços unitários/por dose (`R$/mcg`, `R$/mg`). | `_reversa_sdd/sdd/historico-precos-e-cotacoes.md#7-requisitos-não-funcionais` | 🟡 |
| Desempenho e Limites | CSV até `5 MB` (`500` linhas em `<= 3s` via transação SQLite) e lote REST até `100` cotações. | `_reversa_sdd/sdd/historico-precos-e-cotacoes.md#7-requisitos-não-funcionais` | 🟡 |
| Segurança | `/api/stores*` e `/api/prices*` exigem sessão; `/api/ingest/quotes` exige sessão ou `INGEST_API_TOKEN` sem conceder acesso a receitas ou perfis. | `_reversa_sdd/sdd/historico-precos-e-cotacoes.md#12-segurança-e-privacidade` | 🟡 |

## 7. Critérios de Aceitação

```gherkin
Cenário: Cálculo de preço por dose em kit e proteção de imutabilidade (RF-02, RF-03, RN-01)
  Dado um item cadastrado no catálogo e a loja Drogasil
  Quando o usuário registra uma entrada PAGO de R$ 90,00 para 3 caixas de 60 unidades
  Então o sistema grava pricePerPackUnit = 0.5 e pricePerDose = 0.5
  E qualquer tentativa de alterar o valor via PUT ou PATCH retorna HTTP 405

Cenário: Isolamento entre média paga e cotações (RF-04, RN-02)
  Dado duas entradas PAGO (R$ 1,00/un e R$ 0,80/un) e uma COTACAO (R$ 2,00/un)
  Quando as estatísticas do item são calculadas
  Então o valor médio pago exibido é R$ 0,90/un

Cenário: Ingestão REST idempotente e rejeição de token inválido (RF-06, RN-05)
  Dado um token INGEST_API_TOKEN válido configurado no ambiente
  Quando uma requisição envia externalRef "n8n-001" duas vezes para a mesma loja
  Então a primeira retorna HTTP 201 e a segunda retorna HTTP 200 sem duplicar o registro
  E uma requisição com token inválido retorna HTTP 401
```

## 8. Prioridade MoSCoW

| Item | MoSCoW | Justificativa |
|------|--------|---------------|
| RF-01 a RF-07 | Must | Núcleo financeiro imutável de lojas, cotações, média paga, importação CSV `;`, invalidação lógica e endpoint de ingestão V2. |
| RF-08 e RF-09 | Should | Série temporal visual e metadados de moeda original (iHerb/USD) complementam a análise histórica. |
| RNF de Integridade e Segurança | Must | Impede perda/mutação de série histórica e isola o escopo do `INGEST_API_TOKEN`. |

## 9. Esclarecimentos

### Sessão 2026-12-22

- **Q:** (`OQ-01` — `RF-09`) Para compras na iHerb, deseja taxa global `USD→BRL` em `/configuracoes` ou apenas o valor em `R$` por registro?
  **R:** O site `iHerb` Brasil (`br.iherb.com`) já exibe os preços diretamente em `R$`. Não há necessidade de taxa global em `/configuracoes`; o registro usa `totalPriceBrl` em `R$` diretamente, mantendo `currencyOriginal`/`priceOriginal`/`fxRateUsed` opcionais.

## 10. Lacunas

Nenhuma lacuna aberta.

## 11. Histórico de alterações

| Data | Alteração | Autor |
|------|-----------|-------|
| 2026-12-22 | Versão inicial gerada por `/reversa-requirements` a partir de `_reversa_sdd/sdd/historico-precos-e-cotacoes.md` | reversa |
| 2026-12-22 | Esclarecimento integrado (`OQ-01`: iHerb BR em `R$` diretamente) | reversa |
