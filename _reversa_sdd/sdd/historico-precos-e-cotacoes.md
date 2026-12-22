# Spec: Histórico Imutável de Preços e Cotações

> Selo 🟡 PLANEJADO em todos os itens. Fonte primária: `../prd.md`.

**Versão:** 1.0
**Status:** Rascunho
**Autor:** reversa-spec-sdd
**Data:** 2026-12-22
**Reviewers:** Ítalo

---

## 1. Resumo

🟡 Este componente armazena de forma **imutável** (*append-only*) todas as cotações e preços pagos em farmácias e marketplaces (Pague Menos, Drogasil, Amazon, Mercado Livre e iHerb), normalizando o valor por dose e calculando o valor médio pago histórico. Na V1 suporta entrada manual, importação em lote (CSV `;`) e expõe endpoints REST prontos para ingestão futura via scraping/n8n na V2.

---

## 2. Contexto e Motivação

**Problema:**
🟡 Sem um histórico próprio de preço por dose e média paga, o usuário não consegue saber no balcão da farmácia ou diante de um kit promocional se o preço exibido representa uma economia real ou apenas uma promoção aparente. Além disso, sobrescrever preços antigos destruiria a série temporal usada para detectar o melhor momento de compra.

**Evidências:**
🟡 Meta de redução de `>= 15%` em `R$/mês` em 3 meses (`ideation.md`), não-objetivo de scraping ao vivo na V1 e necessidade de fallback permanente via entrada manual/CSV/REST (`prd.md` §4 e §5).

**Por que agora:**
🟡 Todas as inteligências financeiras (comparador referência vs. genérico, motor de combinações, comparador de `%VD` e simulador Compra do Mês) dependem dessa base histórica normalizada e imutável.

---

## 3. Goals (Objetivos)

- [ ] 🟡 G-01: Garantir histórico estritamente imutável (`INSERT`-only) de cotações e preços pagos, preservando data, loja, preço total, quantidade na embalagem, concentração/doses e link do produto.
- [ ] 🟡 G-02: Normalizar automaticamente cada entrada para `price_per_unit`, `price_per_dose` e `price_per_mcg_or_mg` (quando aplicável), mantendo cálculo de mínimo histórico, máximo, mediana e valor médio pago.
- [ ] 🟡 G-03: Suportar entrada manual ágil, importação em lote via CSV com separador `;` (com pré-visualização e relatório de erros por linha) e endpoint REST preparado para ingestão V2 (scraping/n8n).
- [ ] 🟡 G-04: Gerenciar lojas cadastradas com regras configuráveis de frete fixo, faixa de frete grátis e retirada grátis em loja.

**Métricas de sucesso:**
| Métrica | Baseline atual | Target | Prazo |
|---------|---------------|--------|-------|
| 🟡 Registros históricos sobrescritos ou mutados indevidamente | 🟡 Sem proteção | 🟡 `0` mutações destrutivas | 🟡 V1 |
| 🟡 Tempo para registrar cotação manual no PWA | 🟡 N/A | 🟡 `<= 20s` | 🟡 V1 |
| 🟡 Cobertura de importação CSV `;` (linhas válidas aceitas sem abortar lote inteiro) | 🟡 Inexistente | 🟡 `100%` com erro detalhado por linha | 🟡 V1 |

---

## 4. Non-Goals (Fora do Escopo)

- 🟡 NG-01: Scraping ao vivo em sites de Pague Menos, Drogasil, Amazon, Mercado Livre ou iHerb na V1 (apenas preparar o contrato REST de ingestão para V2).
- 🟡 NG-02: Atualização automática de câmbio em tempo real (para itens cotados em USD na iHerb, o usuário informa o valor final em `R$` já com frete/impostos ou taxa fixa manual opcional).
- 🟡 NG-03: Edição destrutiva de registros históricos de preço (correções devem ser feitas via novo registro marcado como correção ou invalidação lógica `is_voided = true` com motivo).
- 🟡 NG-04: Execução automática de compra ou redirecionamento com cupom/afiliado automatizado.

---

## 5. Usuários e Personas

**Usuário primário:** 🟡 **Gestor Familiar Self-Hosted** — compara preços de múltiplas lojas no desktop durante o planejamento mensal e valida promoções no celular dentro da farmácia.

**Jornada atual (sem a feature):**
🟡 Fecha abas de lojas sem guardar o histórico do preço pago da última vez, perdendo referência de quanto custa cada dose em kits de `30`, `60` ou `90` comprimidos.

**Jornada futura (com a feature):**
1. 🟡 O usuário cadastra uma cotação manual (ou importa um CSV `;` ou envia um print ao Gemini Vision).
2. 🟡 O sistema calcula imediatamente o preço por unidade/dose e compara com a média histórica paga e o menor preço registrado.
3. 🟡 O usuário visualiza se o preço atual está abaixo, igual ou acima do histórico com indicador percentual.
4. 🟡 Na V2, um fluxo n8n/scraper poderá enviar novas cotações para `POST /api/ingest/quotes` sem mudar o modelo de dados.

---

## 6. Requisitos Funcionais

### 6.1 Requisitos Principais

| ID | Requisito | Prioridade | Critério de Aceite |
|----|-----------|-----------|-------------------|
| RF-01 | 🟡 O sistema deve criar via seed as 5 lojas padrão: `Pague Menos`, `Drogasil`, `Amazon`, `Mercado Livre` e `iHerb`, permitindo criar/editar novas lojas com `name`, `base_url`, `default_shipping_brl`, `free_shipping_threshold_brl`, `supports_free_pickup` e `is_active`. | Must | As 5 lojas aparecem no cadastro após seed; alterações nas regras de frete refletem imediatamente no simulador. |
| RF-02 | 🟡 O sistema deve gravar cada cotação ou compra (`PriceEntry`) de forma imutável (sem endpoint `PUT`/`PATCH` para alterar valor, data ou loja após criação), diferenciando `entry_kind` (`COTACAO` vs. `PAGO`) e `source` (`MANUAL`, `CSV`, `GEMINI_VISION`, `API_INGEST`). | Must | Tentativa de alterar preço de um `PriceEntry` existente retorna HTTP `405`; correções criam novo registro ou marcam `is_voided = true` com motivo preservando a linha original. |
| RF-03 | 🟡 O sistema deve calcular automaticamente na gravação: `price_per_pack_unit = total_price_brl / (quantity_per_pack * pack_count)`, `price_per_dose` (considerando `doses_per_unit` ou `dosage_value` configurado) e `unit_price_normalized` (ex.: `R$/mcg` ou `R$/mg` quando houver concentração numérica). | Must | Para kit `3x60` (`180` un) por `R$ 90,00`, grava `price_per_pack_unit = 0,50` exato (arredondado para exibição em 2–4 casas, armazenado em precisão decimal). |
| RF-04 | 🟡 O sistema deve calcular e exibir para cada item (excluindo registros `is_voided`): `último preço`, `menor preço histórico`, `média das cotações`, `valor médio pago` (ponderado apenas por entradas `entry_kind = PAGO`), `desvio % vs. média paga` e `loja do menor preço`. | Must | Com `2` entradas `PAGO` (`R$ 1,00/un` e `R$ 0,80/un`) e `1` `COTACAO` (`R$ 2,00/un`), o valor médio pago permanece `R$ 0,90/un` sem ser distorcido pela cotação. |
| RF-05 | 🟡 O sistema deve permitir importar cotações em lote via upload de arquivo CSV com separador `;`, UTF-8, oferecendo mapeamento/validação prévia de colunas (`item`, `loja`, `tipo`, `preco_total`, `qtd_embalagem`, `qtd_caixas`, `url`, `data`) e relatório detalhado de linhas aceitas e rejeitadas sem interromper o lote válido. | Must | Um CSV com `9` linhas válidas e `1` linha com preço negativo importa as `9` linhas e exibe erro exatamente na linha inválida. |
| RF-06 | 🟡 O sistema deve expor o endpoint `POST /api/ingest/quotes` pronto para scraping/n8n na V2, autenticável por sessão ou header `Authorization: Bearer <INGEST_API_TOKEN>`, aceitando payload JSON validado por schema estrito (Zod) com suporte a chave de idempotência opcional (`external_ref`). | Must | Payload válido grava `PriceEntry` com `source = API_INGEST`; reenvio do mesmo `external_ref` na mesma loja/dia retorna HTTP `200` sem duplicar linha. |
| RF-07 | 🟡 O sistema deve validar `product_url` (protocolo `http://` ou `https://`) e abrir links externos sempre em nova aba com `rel="noopener noreferrer"`. | Must | URL com protocolo inválido retorna HTTP `400`; link válido direciona ao produto na loja para compra manual. |
| RF-08 | 🟡 O usuário deve poder invalidar logicamente (`is_voided = true`, informando `void_reason`) uma entrada digitada por engano sem excluí-la do banco de dados. | Must | Entrada invalidada deixa de compor média paga e menor preço, mas continua visível ao ativar filtro "Mostrar invalidados". |
| RF-09 | 🟡 O sistema deve exibir gráfico/série temporal simples do histórico de preço por dose por loja (`30d`, `90d`, `6m`, `12m`, `Tudo`) no detalhe do item. | Should | Trocar o período atualiza os pontos plotados e recalcula mínimo/média do intervalo selecionado. |
| RF-10 | 🟡 O sistema deve armazenar opcionalmente `currency_original` e `price_original` (ex.: `USD` para iHerb) junto do `fx_rate_used` e `total_price_brl` convertido manualmente no momento do registro. | Should | Entradas em `USD` exibem `R$` como base comparável e mostram moeda original nos detalhes. |

### 6.2 Fluxo Principal (Happy Path)

1. O usuário acessa a tela de Cotações (ou o detalhe de um item) e clica em **Registrar Preço**.
2. O usuário seleciona o item, a loja (`Drogasil`), o tipo (`COTACAO` ou `PAGO`), o preço total, a quantidade por embalagem, o número de caixas/kits e opcionalmente o link do produto e observações.
3. O sistema valida os campos, calcula `price_per_pack_unit`, `price_per_dose` e `unit_price_normalized` e persiste o registro imutável em `PriceEntry`.
4. O sistema recalcula o valor médio pago histórico e exibe imediatamente o badge comparativo (ex.: `-12% abaixo da sua média paga`).
5. Resultado: série temporal enriquecida, comparação instantânea disponível e dados prontos para os motores de comparação e simulação.

### 6.3 Fluxos Alternativos

**Fluxo Alternativo A — Importação em lote CSV `;`:**
1. O usuário faz upload de um arquivo CSV `;` com modelo baixável pela própria UI.
2. O sistema analisa o arquivo, exibe preview das linhas válidas e lista os erros das linhas inválidas.
3. O usuário confirma a importação e apenas as linhas válidas são persistidas com `source = CSV`.

**Fluxo Alternativo B — Ingestão automatizada V2 via n8n/REST:**
1. Um fluxo externo envia JSON com cotações para `POST /api/ingest/quotes` usando `Authorization: Bearer <INGEST_API_TOKEN>`.
2. O sistema valida schema e idempotência por `external_ref`, grava com `source = API_INGEST` e responde HTTP `201` (ou `200` se duplicata idempotente).

---

## 7. Requisitos Não-Funcionais

| ID | Requisito | Valor alvo | Observação |
|----|-----------|-----------|------------|
| RNF-01 | Integridade | Zero perda/mutação de registros históricos | Imutabilidade imposta na camada de API e serviço |
| RNF-02 | Precisão financeira | Armazenamento de preço total e unitário com `4` casas decimais (`Decimal`/inteiro em centavos ou frações) | Evitar erros de ponto flutuante em `R$/mcg` |
| RNF-03 | Performance | Importação de CSV de `500` linhas em `<= 3s` | Transação em lote no SQLite |
| RNF-04 | Limite de payload | CSV até `5 MB`; lote REST até `100` cotações por requisição | Evitar bloqueio de memória no contêiner |

---

## 8. Design e Interface

**Componentes afetados:** Páginas `/cotacoes`, `/lojas`, aba Histórico de Preços em `/itens/[id]`, modal de Importação CSV `;` e endpoints `/api/stores`, `/api/prices`, `/api/prices/import`, `/api/ingest/quotes`.

**Comportamento esperado:**
- Formulário de cotação exibe prévia em tempo real do **preço por dose** e da diferença percentual contra a média paga antes mesmo de salvar.
- Tabela histórica mostra loja, data, tipo (`PAGO` vs `COTACAO`), preço total, embalagem/kit, preço por dose, origem (`MANUAL`, `CSV`, `GEMINI_VISION`, `API_INGEST`) e link de saída.
- Tela de Lojas permite editar regras fixas de frete e retirada por CEP que alimentam o simulador.

**Estados da UI:**
- Estado vazio: se o item não possui cotações, exibe aviso de sem histórico e atalhos para entrada manual, CSV ou Gemini Vision.
- Estado de carregamento: skeleton da série temporal e desabilitação do botão de envio durante gravação.
- Estado de erro: destaque inline nos campos inválidos ou tabela de erros por linha na importação CSV.
- Estado de sucesso: toast com resumo do preço por dose calculado e comparativo com o histórico.

---

## 9. Modelo de Dados

**Entidades novas ou modificadas:**

```
Store {
  id: string (cuid/uuid)
  name: string (unique)              // Pague Menos, Drogasil, Amazon, Mercado Livre, iHerb
  slug: string (unique)
  base_url: string | null
  default_shipping_brl: float        // padrão: 0.0 (configurável pelo usuário)
  free_shipping_threshold_brl: float | null
  supports_free_pickup: boolean      // padrão: false
  is_active: boolean
  created_at: datetime
  updated_at: datetime
}

PriceEntry {
  id: string (cuid/uuid)
  item_id: string (FK Item)
  store_id: string (FK Store)
  entry_kind: enum (COTACAO, PAGO)
  source: enum (MANUAL, CSV, GEMINI_VISION, API_INGEST)
  observed_at: datetime              // data da cotação ou compra
  total_price_brl: float             // valor total pago/cotado (sem frete da cesta)
  shipping_item_brl: float | null    // frete isolado quando informado
  currency_original: string | null   // ex.: BRL, USD
  price_original: float | null
  fx_rate_used: float | null
  quantity_per_pack: float           // ex.: 30 comprimidos ou 100 mL
  pack_count: integer                // ex.: 1 caixa ou 3 no kit
  doses_per_unit: float              // padrão: 1.0 (para cálculo de dose real)
  price_per_pack_unit: float         // calculado
  price_per_dose: float              // calculado
  unit_price_normalized: float | null // ex.: R$/mcg ou R$/mg
  product_url: string | null
  external_ref: string | null        // idempotência opcional para API_INGEST
  is_voided: boolean                 // padrão: false
  void_reason: string | null
  notes: string | null
  created_at: datetime
}
```

**Migrações necessárias:** Sim — criar `Store` (com seed das 5 lojas padrão) e `PriceEntry` com índices em `(item_id, observed_at)`, `(store_id, observed_at)` e índice único em `(store_id, external_ref)` quando não nulo.

---

## 10. Integrações e Dependências

| Dependência | Tipo | Impacto se indisponível |
|-------------|------|------------------------|
| `perfis-e-receitas` (`Item`) | Obrigatória | Cotações exigem vínculo a um item cadastrado |
| `extracao-gemini-vision` | Opcional | Se Gemini API estiver indisponível, entrada manual e CSV `;` operam normalmente |
| Scraping externo / n8n (V2) | Opcional (futuro) | V1 opera 100% independente via entrada manual, CSV e IA sob demanda |

---

## 11. Edge Cases e Tratamento de Erros

| Cenário | Trigger | Comportamento esperado |
|---------|---------|----------------------|
| EC-01: Preço zero ou quantidade zero/negativa | Input `total_price_brl <= 0` ou `quantity_per_pack <= 0` | O sistema bloqueia com HTTP `400` evitando divisão por zero no cálculo por dose. |
| EC-02: CSV com encoding quebrado ou separador `,` | Usuário sobe CSV fora do padrão `;` | O sistema detecta ausência das colunas esperadas após split por `;`, exibe erro explicativo e link para baixar template correto. |
| EC-03: Token inválido em `POST /api/ingest/quotes` | Chamada REST sem `INGEST_API_TOKEN` configurado ou token incorreto | O sistema retorna HTTP `401`/`403` sem revelar se o token existe ou não. |
| EC-04: Reenvio duplicado em `POST /api/ingest/quotes` | Mesmo `external_ref` e `store_id` enviado em retry de automação | O sistema retorna HTTP `200` com o registro já existente (`deduplicated: true`) sem duplicar histórico. |
| EC-05: Timeout ou falha em importação de lote grande | Falha de escrita no SQLite durante transação CSV | O sistema executa rollback da transação e retorna HTTP `503` preservando o estado anterior íntegro. |
| EC-06: Registro de kit com preço atípico (erro de digitação) | Novo preço `> 5x` ou `< 0.2x` da média histórica | O sistema exibe alerta de confirmação antes de gravar, mas permite salvar se o usuário confirmar (ex.: promoção real de liquidação). |

---

## 12. Segurança e Privacidade

- **Autenticação:** todas as rotas `/api/stores` e `/api/prices*` exigem sessão autenticada; `/api/ingest/quotes` aceita sessão ou `INGEST_API_TOKEN`.
- **Autorização:** `INGEST_API_TOKEN` não concede acesso a receitas, perfis ou exportação de backup.
- **Dados sensíveis:** histórico financeiro de compras e saúde fica restrito ao SQLite local.
- **Auditoria:** imutabilidade nativa de `PriceEntry` com motivo obrigatório ao invalidar (`is_voided = true`).

---

## 13. Plano de Rollout

- **Estratégia:** Deploy integrado na V1 com seed das 5 lojas padrão (valores de frete editáveis pelo usuário na primeira configuração).
- **Como reverter (rollback):** como a tabela é append-only, importações erradas são revertidas marcando `is_voided = true` em lote (por data/origem) ou restaurando snapshot SQLite.
- **Monitoramento pós-deploy:** testar cadastro manual, cálculo de kit (`3x60`), invalidação lógica e importação de um CSV `;` com uma linha inválida nas primeiras `24h`.

---

## 14. Open Questions

| # | Pergunta | Impacto | Dono | Prazo |
|---|---------|---------|------|-------|
| OQ-01 | 🟡 ⚠️ ABERTO: Para o iHerb na V1, deseja um campo global de cotação USD→BRL manual nas Configurações ou apenas digitar o valor final já convertido em `R$` em cada registro? | Baixo | Ítalo | Antes da implementação |

---

## 15. Decisões Tomadas (Decision Log)

| Decisão | Alternativas consideradas | Racional |
|---------|--------------------------|---------|
| 🟡 Tabela `PriceEntry` imutável com `is_voided` | `UPDATE`/`DELETE` livre de preços | Preserva integridade da série histórica e evita perda acidental de referências de comparação. |
| 🟡 Separação entre `COTACAO` e `PAGO` | Misturar todos os preços na mesma média | Garante que o "valor médio pago" reflita desembolso real sem ser inflado por anúncios caros apenas pesquisados. |
| 🟡 Contrato REST `POST /api/ingest/quotes` desde a V1 | Adicionar endpoint só quando construir scraping | Permite plugar n8n ou scripts externos na V2 sem refatoração do núcleo financeiro. |

---

## Apêndice

### Referências
- `../prd.md` — PRD do projeto `Minha_Farmarcia`
- `../ideation.md` — Meta de `>= 15%` economia mensal e resiliência sem scraping

### Histórico de Revisões
| Versão | Data | Autor | Mudanças |
|--------|------|-------|---------|
| 1.0 | 2026-12-22 | reversa-spec-sdd | Criação inicial |

---

## Relatório de Avaliação

```text
============================================================
  SPEC QUALITY REPORT
  Arquivo: _reversa_sdd/sdd/historico-precos-e-cotacoes.md
============================================================

  SCORE TOTAL: 95.0/100  —  ⭐ Excelente — Pronta para implementação

  BREAKDOWN POR DIMENSÃO:
  Dimensão             Score      Peso     Contribuição
  --------------------------------------------------
  Completude           100%       30%     30.0/pt
  Testabilidade        100%       25%     25.0/pt
  Clareza               75%       20%     15.0/pt
  Escopo               100%       15%     15.0/pt
  Edge Cases           100%       10%     10.0/pt

  ⚠️  MELHORIAS RECOMENDADAS (1):
     ⚠️ Possível contradição entre requisitos — revisar

  ✅ PONTOS FORTES:
     ✅ Seção 1 (Resumo) presente e preenchida
     ✅ Seção 2 (Contexto) presente e preenchida
     ✅ Seção 3 (Goals) presente e preenchida
     ✅ Seção 4 (Non-Goals) presente e preenchida
     ✅ Seção 5 (Usuários) presente e preenchida

============================================================
```
