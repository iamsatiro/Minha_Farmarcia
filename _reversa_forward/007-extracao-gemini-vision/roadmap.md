# Roadmap: Extração Assistida via Gemini Vision

> Identificador: `007-extracao-gemini-vision`
> Data: `2026-12-23`
> Requirements: `_reversa_forward/007-extracao-gemini-vision/requirements.md`
> Confidência: 🟢 CONFIRMADO, 🟡 INFERIDO, 🔴 LACUNA

## 1. Resumo da abordagem

A feature adiciona um módulo server-side de extração multimodal (`src/lib/ai/gemini.ts`) conectado à API REST oficial da Gemini (`generateContent` com `responseMimeType: "application/json"` e `inlineData` em base64), protegido exclusivamente por cookie de sessão humana (`src/lib/auth/session.ts`), bloqueando `INGEST_API_TOKEN`. Os endpoints `GET /api/ai/status` e `POST /api/ai/extract` processam uploads (`JPG/PNG/WebP/PDF` até `10 MB`) estritamente em memória, validam o retorno com `zod`, registram métricas sem dados clínicos em `AiExtractionLog` (`prisma/schema.prisma`) e devolvem o payload pré-preenchido com `confidence` e `warnings` para um componente reutilizável de revisão editável integrado às páginas `/cotacoes`, `/itens`, `/receitas` e `/configuracoes`.

## 2. Princípios aplicados

*(Nenhum arquivo `.reversa/principles.md` definido no projeto; aplicam-se as restrições arquiteturais e de privacidade do PRD/SDD e dos addenda `001`–`006`.)*

| Princípio | Como a feature se relaciona | Status |
|---|---|---|
| Privacidade local e consentimento explícito (`RN-01`, `RN-02`) | Envio à Gemini API apenas por clique explícito; buffer em memória descartado sem gravar em `/app/uploads` | respeita |
| Segurança de credenciais e isolamento de token (`RN-03`) | `GEMINI_API_KEY` estritamente server-side; `/api/ai/*` aceita apenas sessão humana (rejeita `INGEST_API_TOKEN`) | respeita |
| Degradação graciosa (`RN-04`) | Sem `GEMINI_API_KEY`, `status` retorna `enabled: false`, `/api/ai/extract` retorna `503` e fluxos manuais seguem 100% operacionais | respeita |

## 3. Decisões técnicas

| ID | Decisão | Justificativa | Alternativas descartadas | Confidência |
|---|---|---|---|---|
| D-01 | Usar `fetch` nativo contra a API REST `v1beta` da Gemini (`models/${model}:generateContent`) | Zero novas dependências no `package.json`, suporte nativo a `AbortController` (timeout 30s), `inlineData` para imagem/PDF e `responseMimeType: "application/json"`, fácil de mockar no Vitest | Instalar `@google/genai` SDK (aumenta bundle Docker sem ganho) | 🟢 |
| D-02 | Modelo padrão `gemini-2.5-flash` em `GEMINI_MODEL` | Definido pelo usuário no `/reversa-clarify` (`OQ-01`): melhor equilíbrio entre precisão multimodal, latência e camada gratuita | `gemini-2.5-flash-lite`, `gemini-2.5-pro` | 🟢 |
| D-03 | Validação estrita com `zod` por modo (`COTACAO_PRINT`, `NOTA_FISCAL`, `ROTULO_VD`, `RECEITA`) | Garante contrato seguro para a UI mesmo se o modelo devolver JSON parcial ou malformado (`INVALID_OUTPUT` -> HTTP 422) | Confiança cega no `JSON.parse` | 🟢 |
| D-04 | Componente de revisão editável reutilizável (`AiExtractButton` + `AiReviewModal`) acoplado às telas existentes | Evita duplicar lógica de upload, estados de erro (`503/429/504/422`) e exibição de `confidence`/`warnings` nas 4 telas | Página isolada `/ia` desconectada dos fluxos | 🟢 |
| D-05 | Confirmação de `NOTA_FISCAL` executa gravação conjunta de `StockLot` + `PriceEntry` (`source: "GEMINI_VISION"`) por linha vinculada a `Item` | Definido pelo usuário no `/reversa-clarify`: reduz atrito pós-compra permitindo ignorar linhas avulsas e alimentar estoque FEFO + histórico juntos | Gravar apenas `PriceEntry` ou apenas `StockLot` | 🟢 |

## 4. Premissas

*(Nenhuma premissa pendente; todas as `[DÚVIDA]` foram resolvidas no `/reversa-clarify`.)*

| Premissa | Origem (`requirements.md` seção) | Risco se errada |
|---|---|---|
| — | — | — |

## 5. Delta arquitetural

| Componente | Arquivo de origem no legado | Tipo de mudança | Resumo |
|---|---|---|---|
| Env Config | `src/lib/env.ts` e `.env.example` | contrato-alterado | Adiciona `geminiApiKey` (opcional) e `geminiModel` (padrão `gemini-2.5-flash`) |
| Cliente Gemini Vision | `src/lib/ai/gemini.ts` | componente-novo | Monta prompts/schemas por modo, chama Gemini REST com timeout 30s, valida JSON com Zod e normaliza `confidence`/`warnings` |
| Serviço de Extração e Log | `src/lib/ai/extract-service.ts` | componente-novo | Valida arquivo (`<= 10 MB`, MIME), executa extração em memória e grava `AiExtractionLog` |
| API Status IA | `src/app/api/ai/status/route.ts` | contrato-novo | `GET /api/ai/status` retorna `{ enabled, model, stats }` (apenas sessão) |
| API Extract IA | `src/app/api/ai/extract/route.ts` | contrato-novo | `POST /api/ai/extract` recebe `multipart/form-data` (`mode`, `file`) (apenas sessão) |
| API Confirmar Nota Fiscal | `src/app/api/ai/confirm-receipt/route.ts` | contrato-novo | Persiste em transação Prisma `StockLot` + `PriceEntry` (`source: "GEMINI_VISION"`) para linhas vinculadas da nota |
| UI Cotações | `src/app/(protected)/cotacoes/page.tsx` | regra-alterada | Adiciona botão **"Extrair com IA (Gemini)"** para `COTACAO_PRINT` e `NOTA_FISCAL` com revisão editável |
| UI Item / Nutrientes / Lote | `src/app/(protected)/itens/[id]/page.tsx` | regra-alterada | Adiciona extração `ROTULO_VD` (pré-preenche nutrientes `%VD`) e `NOTA_FISCAL` (entrada de lote) |
| UI Receitas | `src/app/(protected)/receitas/page.tsx` | regra-alterada | Adiciona extração `RECEITA` para pré-preencher metadados mantendo o arquivo selecionado para upload via `POST /api/prescriptions` |
| UI Configurações | `src/app/(protected)/configuracoes/page.tsx` | regra-alterada | Exibe status da Gemini API, modelo configurado (`GEMINI_MODEL`) e contador agregado de `AiExtractionLog` |

## 6. Delta no modelo de dados

- Resumo das mudanças: Adição da tabela `ai_extraction_logs` (modelo `AiExtractionLog`) no `prisma/schema.prisma` para telemetria leve de modo, modelo, status e latência, sem armazenar imagens, prompts ou textos clínicos.
- Detalhe completo em: `_reversa_forward/007-extracao-gemini-vision/data-delta.md`

## 7. Delta de contratos externos

| Contrato | Tipo | Arquivo de detalhe |
|---|---|---|
| `GET /api/ai/status`, `POST /api/ai/extract`, `POST /api/ai/confirm-receipt` | HTTP | `_reversa_forward/007-extracao-gemini-vision/interfaces/ai-extract.md` |

## 8. Plano de migração

1. Adicionar o modelo `AiExtractionLog` em `prisma/schema.prisma` e gerar a migration Prisma (`npx prisma migrate dev --name add_ai_extraction_log`).
2. Atualizar `.env.example` com `GEMINI_API_KEY=` e `GEMINI_MODEL=gemini-2.5-flash`.
3. Em ambientes Docker/UmbrelOS existentes, o entrypoint executa `prisma migrate deploy`, criando `ai_extraction_logs` sem impacto nos dados existentes; caso `GEMINI_API_KEY` não seja definida no `.env`, o app inicia normalmente em modo degradado (`enabled: false`).

## 9. Riscos e mitigações

| Risco | Impacto | Probabilidade | Mitigação |
|---|---|---|---|
| Gemini retornar JSON com campos ausentes ou markdown ao redor | médio | médio | Usar `responseMimeType: "application/json"`, limpar cercas markdown se houver e validar com Zod devolvendo `HTTP 422` (`INVALID_OUTPUT`) + fallback manual |
| Cota gratuita da Gemini API atingida (`429`) ou lentidão (> 30s) | médio | médio | `AbortController` de `30s` (`TIMEOUT`), tratamento explícito de `429` (`RATE_LIMIT`) e formulário manual sempre disponível |
| Vazamento acidental de `GEMINI_API_KEY` em log ou resposta | alto | baixo | Usar `import "server-only"`, nunca prefixar com `NEXT_PUBLIC_`, nunca logar URL com query key nem headers |
| Acesso indevido via `INGEST_API_TOKEN` | médio | baixo | Validar exclusivamente `getSessionFromRequest` nas rotas `/api/ai/*` e cobrir com teste automatizado |

## 10. Critério de pronto

- [ ] Todas as ações do `actions.md` marcadas `[X]`
- [ ] `npm run typecheck`, `npm test` (incluindo testes mockados dos 4 modos, erros `503/400/401/422/429/504` e confirmação de nota) e `npm run build` passando sem erros
- [ ] `regression-watch.md` gerado
- [ ] Smoke test HTTP ao vivo validando `/api/ai/status` e UI em modo degradado e ativo

## 11. Histórico de alterações

| Data | Alteração | Autor |
|---|---|---|
| 2026-12-23 | Versão inicial gerada por `/reversa-plan` | reversa |
