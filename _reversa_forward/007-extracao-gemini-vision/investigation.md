# Investigation: 007 — Extração Assistida via Gemini Vision

## 1. Alinhamento com o código existente
- **Autenticação (`src/lib/auth/session.ts` e `src/lib/auth/ingest.ts`):** O projeto separa explicitamente a sessão humana por cookie HMAC (`getSessionFromRequest`) da automação V2 por Bearer (`INGEST_API_TOKEN`). Portanto, todas as rotas `/api/ai/*` devem chamar exclusivamente `getSessionFromRequest` (rejeitando `Authorization: Bearer ...` sem cookie de sessão com `401`).
- **Variáveis de ambiente (`src/lib/env.ts`):** Já usa `import "server-only"` e validação centralizada em `validateEnv()`. Basta adicionar `geminiApiKey: string | null` e `geminiModel: string` (default `"gemini-2.5-flash"`), sem expor nada com `NEXT_PUBLIC_`.
- **Upload de receitas (`src/lib/storage.ts` e `src/app/api/prescriptions/route.ts`):** Arquivos de receita só são persistidos em `UPLOADS_DIR` quando o usuário confirma `POST /api/prescriptions`. Na extração (`POST /api/ai/extract`), o `File` recebido via `request.formData()` é lido com `await file.arrayBuffer()`, convertido para base64 em memória e descartado ao fim da requisição.
- **Rotas de destino já existentes:**
  - `COTACAO_PRINT` -> pré-preenche criação de `PriceEntry` (`POST /api/prices`) com `source: "GEMINI_VISION"`.
  - `ROTULO_VD` -> pré-preenche `VitaminNutrient[]` na tela do item (`/itens/[id]`).
  - `RECEITA` -> pré-preenche formulário de receita (`/receitas`) mantendo o `File` no estado do cliente para envio opcional a `POST /api/prescriptions`.
  - `NOTA_FISCAL` -> cada linha extraída pode ser vinculada a um `Item` existente ou ignorada; ao confirmar, uma nova rota transacional `POST /api/ai/confirm-receipt` cria `StockLot` (FEFO) + `StockMovement` (`ENTRADA`) + `PriceEntry` (`entryKind: "PAGO"`, `source: "GEMINI_VISION"`).

## 2. Integração com Gemini REST API (`v1beta`)
- **Endpoint:** `POST https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent` passando a chave via header `x-goog-api-key: ${apiKey}` (preferível a `?key=...` na URL para evitar vazamento acidental da chave em logs de rede/erro).
- **Payload multimodal:**
  - `contents[0].parts`: `[{ text: promptDoModo }, { inline_data: { mime_type, data: base64 } }]`.
  - `generationConfig`: `{ responseMimeType: "application/json", temperature: 0.1 }`.
- **Suporte a MIME types:** Gemini 2.5 Flash suporta nativamente `image/jpeg`, `image/png`, `image/webp` e `application/pdf` via `inline_data` até 20 MB (nosso limite de segurança interno é `10 MB`).
- **Timeout:** `AbortController` com `setTimeout(..., 30_000)` garantindo `HTTP 504` e registro `TIMEOUT` em `AiExtractionLog`.

## 3. Alternativas avaliadas
1. **SDK oficial `@google/genai` vs. `fetch` nativo:** `fetch` nativo foi escolhido por não adicionar dependências ao `package.json`, manter a imagem Docker enxuta e permitir testes unitários determinísticos com `globalThis.fetch` ou função injetável.
2. **Persistir rascunho da extração no SQLite vs. stateless:** Manter a extração stateless em memória cumpre estritamente `RN-02` (privacidade, zero imagem ou texto clínico residual no banco) e simplifica a arquitetura.
