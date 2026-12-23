# Requisitos — 007: Extração Assistida via Gemini Vision

**Feature ID:** `007-extracao-gemini-vision`
**Data:** 2026-12-23
**Status:** Rascunho para revisão (`/reversa-requirements`)
**Autor:** Reversa Forward (`Ítalo`)
**Spec de Origem:** [`extracao-gemini-vision.md`](file:///home/antigravity/iamsatiro/Minha_Farmarcia/_reversa_sdd/sdd/extracao-gemini-vision.md)

---

## 1. Resumo executivo

Esta feature entrega a **extração assistida por IA sob demanda** utilizando a **Gemini API (Vision / Multimodal)** para eliminar o atrito de digitação manual ao registrar cotações de preço, notas fiscais (compra/entrada de lote), rótulos nutricionais de vitaminas (`%VD`) e metadados de receitas médicas.

O envio de arquivos ocorre exclusivamente no **backend** após clique explícito do usuário, utilizando a variável `GEMINI_API_KEY` armazenada apenas no servidor. O sistema processa o arquivo em memória sem persistir imagens temporárias no servidor, retorna JSON estruturado com grau de confiança (`ALTA`, `MEDIA`, `BAIXA`) e alertas de campos duvidosos, e exige revisão humana em tela pré-preenchida e editável antes de persistir qualquer dado nas rotas de negócio já existentes. Quando `GEMINI_API_KEY` estiver ausente, o sistema degrada graciosamente mantendo todo o fluxo manual operacional.

---

## 2. Contexto e motivação

- **Problema resolvido:** Reduz o atrito operacional na alimentação de dados da V1 (cotações de preço em 5 lojas, entradas de lote por nota fiscal, composição nutricional de suplementos e metadados de receitas) sem depender de scraping ao vivo.
- **Privacidade e self-hosting:** A chave `GEMINI_API_KEY` nunca pode ser exposta ao cliente (`NEXT_PUBLIC_*`), nenhuma imagem ou texto clínico é enviado automaticamente em segundo plano, e o app continua 100% funcional offline/local caso a chave não seja configurada.
- **Ancoragem no legado já construído:**
  - `001-acesso-pwa-e-backup`: Autenticação por sessão única e `INGEST_API_TOKEN` (esta feature bloqueia `INGEST_API_TOKEN` nas rotas `/api/ai/*`), configurações e saúde do sistema em `/configuracoes`.
  - `002-perfis-e-receitas`: Cadastro e upload de receitas em `/receitas` (`POST /api/prescriptions`).
  - `003-estoque-fefo-e-posologia`: Entrada de lotes e cadastro de itens (`POST /api/batches`, `POST /api/items`).
  - `004-historico-precos-e-cotacoes`: Registro de cotações de preço (`POST /api/quotes`).
  - `005-comparador-dosagens-e-vitaminas`: Cadastro de nutrientes de suplementos/vitaminas (`NutrientContent`).

---

## 3. Escopo

### Incluído nesta feature
- `GET /api/ai/status` retornando `{ enabled: boolean, model: string }` e contagem agregada de extrações recentes para `/configuracoes`.
- `POST /api/ai/extract` aceitando `multipart/form-data` com `mode` (`COTACAO_PRINT | NOTA_FISCAL | ROTULO_VD | RECEITA`) e `file` (`JPG`, `JPEG`, `PNG`, `WebP` ou `PDF`, até `10 MB`).
- Integração server-side com Gemini API com timeout de `30s`, saída estruturada em JSON, cálculo/retorno de `confidence` (`ALTA | MEDIA | BAIXA`) e `warnings[]`.
- Tabela/modelo `AiExtractionLog` (`id`, `mode`, `model_used`, `status`, `latency_ms`, `created_at`) sem armazenar imagem, prompt bruto ou texto clínico.
- Botões de ação **"Extrair com IA (Gemini)"** e modais/telas de revisão editável nos fluxos de Cotações (`/precos`), Entrada de Lote/Compra (`/estoque` ou `/items`), Rótulo `%VD` e Receitas (`/receitas`).
- Degradação graciosa quando `GEMINI_API_KEY` não estiver configurada (`HTTP 503` na extração, UI desabilita o botão com instrução clara de `.env`) e seção informativa de uso/status em `/configuracoes`.

### Fora de escopo (V1)
- Envio automático ou em lote em segundo plano (batch background queue).
- Scraping de lojas ou captura automática de tela.
- Persistência automática sem confirmação humana do usuário.
- Armazenamento de prompts brutos, imagens temporárias de extração ou histórico textual de respostas da IA.
- Acesso via `INGEST_API_TOKEN` às rotas `/api/ai/*`.

---

## 4. Requisitos funcionais

### `RF-01` — Verificação de disponibilidade da IA (`GET /api/ai/status`) 🟢
O sistema deve expor `GET /api/ai/status` protegido por sessão autenticada retornando `{ enabled: boolean, model: string }` (derivado de `GEMINI_API_KEY` e `GEMINI_MODEL` no backend, sem jamais retornar a chave ou prefixos dela), além de métricas agregadas da tabela `AiExtractionLog` (ex.: total de extrações por status/modo) para exibição em `/configuracoes`.

### `RF-02` — Endpoint unificado de extração (`POST /api/ai/extract`) 🟢
O sistema deve expor `POST /api/ai/extract` protegido exclusivamente por cookie de sessão válida, aceitando `multipart/form-data` com:
- `mode`: enum obrigatório (`COTACAO_PRINT`, `NOTA_FISCAL`, `ROTULO_VD`, `RECEITA`);
- `file`: arquivo obrigatório nos formatos `image/jpeg`, `image/png`, `image/webp` ou `application/pdf`, com tamanho máximo de `10 MB`.
O endpoint deve validar formato/tamanho antes de invocar a Gemini API, processar o buffer em memória (sem salvar em `/app/uploads`) e aplicar timeout de `30s`.

### `RF-03` — Modo `COTACAO_PRINT`: extração de print de preço 🟢
Ao enviar um print de página de produto ou carrinho (`mode = COTACAO_PRINT`), a extração deve retornar JSON estruturado pré-preenchendo: `store_name` (mapeado para `PAGUE_MENOS`, `DROGASIL`, `AMAZON`, `MERCADO_LIVRE`, `IHERB` ou `OUTRA`), `product_name`, `brand`, `presentation_text`, `dose_count`, `dose_unit`, `price_brl`, `freight_brl` (quando visível), `currency_original` (ex.: BRL/USD), `confidence` e `warnings`.

### `RF-04` — Modo `NOTA_FISCAL`: extração de nota/cupom fiscal 🟢
Ao enviar foto ou PDF de nota fiscal / cupom de farmácia (`mode = NOTA_FISCAL`), a extração deve retornar: `store_name`, `purchase_date`, lista de `items[]` (cada um com `product_name`, `quantity`, `unit_price_brl`, `total_price_brl`, `lot_code` e `expiry_date` quando presentes na nota), `total_brl`, `confidence` e `warnings`. Na revisão, o usuário deve poder **vincular cada linha a um `Item` já cadastrado ou marcar a linha para ignorar** (ex.: sacolas/itens avulsos) e, ao confirmar, registrar conjuntamente a entrada de estoque (`StockBatch`) e a cotação de preço (`PriceQuote`) para as linhas vinculadas.

### `RF-05` — Modo `ROTULO_VD`: extração de tabela nutricional (`%VD`) 🟢
Ao enviar foto de rótulo ou tabela nutricional de vitamina/suplemento (`mode = ROTULO_VD`), a extração deve retornar: `serving_size_text`, `servings_per_container`, lista de `nutrients[]` (com `nutrient_name`, `amount`, `unit` normalizável como `UI`, `mcg`, `mg`, `g`, e `vd_percent`), `confidence` e `warnings`, pré-preenchendo o cadastro de nutrientes do item para o comparador `%VD`.

### `RF-06` — Modo `RECEITA`: extração de metadados de receita médica 🟢
Ao enviar imagem ou PDF de receita médica (`mode = RECEITA`), a extração deve retornar: `doctor_name`, `crm`, `issued_at`, `valid_until`, `medications[]` (`name`, `dosage`, `posology_text`), `confidence` e `warnings`, pré-preenchendo o formulário de nova receita em `/receitas` (sendo o arquivo salvo em `/app/uploads` apenas se o usuário confirmar o cadastro da receita pela rota de negócio `POST /api/prescriptions`).

### `RF-07` — Tela de revisão obrigatória e edição antes de salvar 🟢
Para todos os 4 modos, a interface deve abrir uma revisão pré-preenchida e totalmente editável exibindo:
- badge de confiança (`ALTA`, `MEDIA`, `BAIXA`);
- lista de `warnings` destacando campos ambíguos ou não detectados;
- campos editáveis para correção pelo usuário;
- ação explícita de confirmar/salvar que envia os dados validados às rotas de negócio existentes (`POST /api/quotes`, `POST /api/batches`, `POST /api/items`, `POST /api/prescriptions`), e botão de descartar sem gravar.

### `RF-08` — Log de telemetria leve (`AiExtractionLog`) e painel em `/configuracoes` 🟢
Cada chamada ao Gemini deve gravar um registro em `AiExtractionLog` (`id`, `mode`, `model_used`, `status` in `OK | INVALID_OUTPUT | RATE_LIMIT | TIMEOUT | ERROR`, `latency_ms`, `created_at`). A página `/configuracoes` deve exibir o status da integração (habilitada/desabilitada), o modelo ativo (`GEMINI_MODEL`) e o contador resumido de chamadas recentes.

---

## 5. Regras de negócio

- **`RN-01` — Privacidade e consentimento explícito:** Nenhuma imagem ou PDF é enviado para a Gemini API automaticamente em background. O envio ocorre exclusivamente após clique explícito do usuário no botão **"Extrair com IA (Gemini)"** (com aviso discreto na interface de que o arquivo será enviado à Gemini API apenas nesta ação).
- **`RN-02` — Sem persistência de arquivos temporários:** O buffer recebido em `POST /api/ai/extract` é processado apenas em memória e descartado ao término da requisição. Apenas o fluxo explícito de cadastro de receita (`POST /api/prescriptions`) grava arquivos em `/app/uploads`.
- **`RN-03` — Segurança de credenciais e isolamento de token:** `GEMINI_API_KEY` é estritamente server-side (nunca `NEXT_PUBLIC_*`, nunca serializada em responses ou logs). Requisições autenticadas apenas por `INGEST_API_TOKEN` devem ser rejeitadas com `HTTP 401/403` em `/api/ai/*` (apenas cookie de sessão humana tem acesso).
- **`RN-04` — Degradação graciosa:** Se `GEMINI_API_KEY` estiver ausente ou vazia, `GET /api/ai/status` retorna `{ enabled: false, model }`, `POST /api/ai/extract` retorna `HTTP 503` com mensagem orientando configurar `GEMINI_API_KEY` no `.env`, e a UI mantém os fluxos manuais 100% funcionais desabilitando apenas o acionamento da IA com tooltip/aviso explicativo.
- **`RN-05` — Tratamento de falhas e limite de cota:** Respostas malformadas do modelo (`INVALID_OUTPUT`), erro de cota/rate limit (`HTTP 429` -> `RATE_LIMIT`), timeout de `30s` (`HTTP 504` -> `TIMEOUT`) ou falhas de rede/API (`HTTP 502` -> `ERROR`) devem ser registradas em `AiExtractionLog` e exibidas com mensagem clara em português permitindo retry ou preenchimento manual imediato.

---

## 6. Requisitos não-funcionais

- **Desempenho e Timeout:** Timeout máximo de `30s` na chamada à Gemini API; limite de payload de `10 MB` por arquivo; resposta imediata (< `100 ms`) em `GET /api/ai/status`.
- **Confiabilidade:** Validação estrita de schema (Zod) na resposta JSON retornada pelo Gemini antes de devolver ao frontend, evitando quebra de UI em respostas parciais.
- **Compatibilidade PWA / Mobile:** O upload deve suportar seleção de arquivos, captura via câmera em dispositivos móveis (`accept="image/jpeg,image/png,image/webp,application/pdf"`) e feedback visual de carregamento durante a extração.
- **Testabilidade:** A camada cliente da Gemini API deve ser abstraída em módulo/serviço injetável/mockável para testes unitários e de integração com Vitest sem chamadas reais à rede.

---

## 7. Fluxos de usuário e casos de borda

### Fluxo principal (exemplo: Print de Cotação ou Rótulo `%VD`)
1. Usuário abre o modal de nova cotação (`/precos`), entrada de lote (`/estoque`), nutrientes do item (`/items`) ou nova receita (`/receitas`).
2. Se `GET /api/ai/status` indicar `enabled: true`, o botão **"Extrair com IA (Gemini)"** fica ativo.
3. Usuário seleciona/tira foto ou escolhe PDF (≤ `10 MB`) e clica para extrair.
4. Backend valida sessão, tipo MIME e tamanho, envia à Gemini API com schema estruturado do respectivo `mode`, registra `AiExtractionLog` e devolve os dados extraídos + `confidence` + `warnings`.
5. Frontend preenche o formulário editável de revisão destacando `confidence` e `warnings`.
6. Usuário revisa/ajusta qualquer campo e confirma o salvamento na rota de negócio padrão.

### Casos de borda
- **Chave ausente:** Botão desabilitado na UI com aviso para configurar `GEMINI_API_KEY` no `.env`; `POST /api/ai/extract` retorna `503`.
- **Arquivo > `10 MB` ou formato inválido (ex.: `.txt`, `.heic` não convertido):** Rejeitado com `HTTP 400` antes de chamar a Gemini API e sem gravar log de chamada externa.
- **JSON parcial ou ilegível da IA:** Backend registra `INVALID_OUTPUT` em `AiExtractionLog` e retorna `HTTP 422` com mensagem amigável sugerindo preencher manualmente ou tentar foto mais nítida.
- **Rate limit da camada gratuita Gemini (`429`):** Backend registra `RATE_LIMIT`, retorna `HTTP 429` informando aguardar alguns instantes ou seguir no modo manual.
- **Timeout (`> 30s`):** AbortController interrompe a chamada, registra `TIMEOUT` e retorna `HTTP 504`.
- **Chamada com `INGEST_API_TOKEN`:** Bloqueada (`HTTP 401`), garantindo que integrações externas de ingestão não consumam cota da Gemini API.

---

## 8. Critérios de aceite (Gherkin)

```gherkin
Feature: Extração assistida via Gemini Vision

  Scenario: Status da IA quando GEMINI_API_KEY não está configurada
    Given que GEMINI_API_KEY está vazia no ambiente do servidor
    When o usuário autenticado consulta GET /api/ai/status
    Then o sistema responde HTTP 200 com enabled igual a false
    And a interface mantém todos os formulários manuais funcionais com o botão de IA desabilitado

  Scenario: Tentativa de extração sem GEMINI_API_KEY configurada
    Given que GEMINI_API_KEY não está configurada
    When o usuário envia POST /api/ai/extract com um PNG válido e mode COTACAO_PRINT
    Then o sistema responde HTTP 503 com instrução para configurar GEMINI_API_KEY no .env

  Scenario: Extração bem-sucedida de print de cotação e revisão editável
    Given que GEMINI_API_KEY está configurada e o usuário está autenticado por sessão
    When o usuário envia um print válido em POST /api/ai/extract com mode COTACAO_PRINT
    Then o sistema processa o arquivo em memória sem gravar em /app/uploads
    And grava um registro em AiExtractionLog com status OK e sem texto clínico ou imagem
    And retorna HTTP 200 com os campos extraídos, confidence e warnings para revisão editável antes de salvar

  Scenario: Bloqueio de acesso via INGEST_API_TOKEN nas rotas de IA
    Given que a requisição possui apenas header Authorization Bearer com INGEST_API_TOKEN válido
    When é feita uma chamada para POST /api/ai/extract
    Then o sistema rejeita a requisição com HTTP 401

  Scenario: Rejeição de arquivo acima do limite ou formato não suportado
    Given que o usuário autenticado envia um arquivo de 11 MB ou formato text/plain
    When chama POST /api/ai/extract
    Then o sistema responde HTTP 400 sem invocar a Gemini API
```

---

## 9. Matriz de confiança e dúvidas em aberto

| Item | Confiança | Observação |
| --- | --- | --- |
| Contrato de `GET /api/ai/status` e `POST /api/ai/extract` | 🟢 Alta | Especificado em `_reversa_sdd/sdd/extracao-gemini-vision.md` |
| 4 modos de extração e telas de revisão editáveis | 🟢 Alta | Integrados às rotas já implementadas (`002`–`005`) |
| Modelo `AiExtractionLog` sem payload clínico/imagem | 🟢 Alta | Schema definido na spec |
| Valor padrão de `GEMINI_MODEL` no `.env.example` | 🟢 Alta | Definido como `gemini-2.5-flash` (parametrizável via `.env`) |

---

## 10. Dependências e impactos

- **Variáveis de ambiente:** `GEMINI_API_KEY` (opcional, ativa o recurso) e `GEMINI_MODEL` (padrão `gemini-2.5-flash`).
- **Banco de dados (Prisma/SQLite):** Nova tabela `AiExtractionLog` via migration incremental sem quebrar tabelas existentes.
- **Rotas e telas impactadas:**
  - Novas rotas: `GET /api/ai/status`, `POST /api/ai/extract`.
  - Telas existentes enriquecidas com o botão/modal opcional **"Extrair com IA (Gemini)"**: `/precos`, `/estoque` (ou entrada de lote), `/items` (nutrientes `%VD`), `/receitas` e `/configuracoes`.

---

## Esclarecimentos

### Sessão 2026-12-23
- **Q:** Qual modelo padrão da Gemini API deseja configurar em `GEMINI_MODEL` no `.env.example`? (`OQ-01`)
  **R:** `gemini-2.5-flash` (opção `1a`: melhor equilíbrio para uso diário em app self-hosted, com alta precisão multimodal, baixa latência, cota gratuita generosa e parametrizado via `.env`).
- **Q:** Na revisão do modo `NOTA_FISCAL` (quando uma nota tem vários itens), como deve funcionar o vínculo ao salvar?
  **R:** Permitir vincular cada linha a um `Item` já cadastrado ou marcar a linha para ignorar (ex.: sacolas/itens avulsos) e gravar Lote (`StockBatch`) e Cotação (`PriceQuote`) juntos para as linhas vinculadas (opção `2a`).

---

## Lacunas

Nenhuma lacuna ou dúvida em aberto.

---

## 11. Histórico de alterações

| Data | Versão | Autor | Descrição |
| --- | --- | --- | --- |
| 2026-12-23 | 1.0 | Reversa Forward | Criação inicial dos requisitos para `007-extracao-gemini-vision` |
| 2026-12-23 | 1.1 | Reversa Clarify | Definição de `GEMINI_MODEL=gemini-2.5-flash` (`OQ-01`) e fluxo de vínculo/descarte de linhas em `NOTA_FISCAL` |
