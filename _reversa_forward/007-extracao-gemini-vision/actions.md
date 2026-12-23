# Actions: Extração Assistida via Gemini Vision

> Identificador: `007-extracao-gemini-vision`
> Data: `2026-12-23`
> Roadmap: `_reversa_forward/007-extracao-gemini-vision/roadmap.md`

## Resumo

| Métrica | Valor |
|---------|-------|
| Total de ações | 18 |
| Paralelizáveis (`[//]`) | 13 |
| Maior cadeia de dependência | 7 |

## Fase 1, Preparação

| ID | Descrição | Dependências | Paralelismo | Arquivo alvo | Confidência | Status |
|----|-----------|--------------|-------------|--------------|-------------|--------|
| T001 | Adicionar `geminiApiKey` e `geminiModel` (`gemini-2.5-flash`) em `env.ts` e `.env.example` | - | `[//]` | `src/lib/env.ts` | 🟢 | `[X]` |
| T002 | Adicionar modelo `AiExtractionLog` (`ai_extraction_logs`) no `schema.prisma` | - | `[//]` | `prisma/schema.prisma` | 🟢 | `[X]` |
| T003 | Gerar e aplicar migration Prisma `add_ai_extraction_log` e regenerar client | T002 | - | `prisma/migrations/` | 🟢 | `[X]` |
| T004 | Criar schemas Zod e tipos dos 4 modos (`COTACAO_PRINT`, `NOTA_FISCAL`, `ROTULO_VD`, `RECEITA`) | T001 | `[//]` | `src/lib/ai/schemas.ts` | 🟢 | `[X]` |

## Fase 2, Testes

| ID | Descrição | Dependências | Paralelismo | Arquivo alvo | Confidência | Status |
|----|-----------|--------------|-------------|--------------|-------------|--------|
| T005 | Criar testes unitários de validação de arquivo/MIME/tamanho e schemas dos 4 modos | T004 | `[//]` | `src/lib/ai/__tests__/schemas.test.ts` | 🟢 | `[X]` |
| T006 | Criar testes unitários do cliente Gemini Vision (30s timeout, 429, JSON inválido e sucesso mockado) | T004 | `[//]` | `src/lib/ai/__tests__/gemini.test.ts` | 🟢 | `[X]` |
| T007 | Criar testes de integração das rotas `/api/ai/status`, `/api/ai/extract` e `/api/ai/confirm-receipt` | T003, T004 | `[//]` | `src/app/api/ai/__tests__/ai-routes.test.ts` | 🟢 | `[X]` |

## Fase 3, Núcleo

| ID | Descrição | Dependências | Paralelismo | Arquivo alvo | Confidência | Status |
|----|-----------|--------------|-------------|--------------|-------------|--------|
| T008 | Implementar cliente REST Gemini Vision com header `x-goog-api-key`, timeout 30s e validação Zod | T001, T004 | - | `src/lib/ai/gemini.ts` | 🟢 | `[X]` |
| T009 | Implementar serviço de extração em memória (`<= 10 MB`, MIME check) e log em `AiExtractionLog` | T003, T008 | - | `src/lib/ai/extract-service.ts` | 🟢 | `[X]` |
| T010 | Implementar `GET /api/ai/status` protegido exclusivamente por sessão humana | T001, T003 | `[//]` | `src/app/api/ai/status/route.ts` | 🟢 | `[X]` |
| T011 | Implementar `POST /api/ai/extract` (`multipart/form-data`, sessão exclusiva, erros `400/401/422/429/502/503/504`) | T009 | `[//]` | `src/app/api/ai/extract/route.ts` | 🟢 | `[X]` |
| T012 | Implementar `POST /api/ai/confirm-receipt` gravando transacionalmente `StockLot` + `StockMovement` + `PriceEntry` | T003 | `[//]` | `src/app/api/ai/confirm-receipt/route.ts` | 🟢 | `[X]` |

## Fase 4, Integração

| ID | Descrição | Dependências | Paralelismo | Arquivo alvo | Confidência | Status |
|----|-----------|--------------|-------------|--------------|-------------|--------|
| T013 | Criar componente reutilizável de acionamento/revisão editável com `confidence`, `warnings` e degradação graciosa | T010, T011 | - | `src/components/ai/AiExtractModal.tsx` | 🟢 | `[X]` |
| T014 | Integrar extração `COTACAO_PRINT` e `NOTA_FISCAL` (vínculo/descarte de linhas) em `/cotacoes` | T012, T013 | `[//]` | `src/app/(protected)/cotacoes/page.tsx` | 🟢 | `[X]` |
| T015 | Integrar extração `ROTULO_VD` (pré-preenchimento de nutrientes `%VD`) em `/itens/[id]` | T013 | `[//]` | `src/app/(protected)/itens/[id]/page.tsx` | 🟢 | `[X]` |
| T016 | Integrar extração `RECEITA` (metadados + arquivo preservado para `POST /api/prescriptions`) em `/receitas` | T013 | `[//]` | `src/app/(protected)/receitas/page.tsx` | 🟢 | `[X]` |
| T017 | Exibir status Gemini Vision, modelo ativo e métricas de `AiExtractionLog` em `/configuracoes` | T010 | `[//]` | `src/app/(protected)/configuracoes/page.tsx` | 🟢 | `[X]` |

## Fase 5, Polimento

| ID | Descrição | Dependências | Paralelismo | Arquivo alvo | Confidência | Status |
|----|-----------|--------------|-------------|--------------|-------------|--------|
| T018 | Executar `typecheck`, `npm test`, `npm run build` e smoke test HTTP validando privacidade e todos os fluxos | T005, T006, T007, T014, T015, T016, T017 | - | `src/app/api/ai/` | 🟢 | `[X]` |

## Notas de execução

*(Reservado para `/reversa-coding`.)*

## Histórico de alterações

| Data | Alteração | Autor |
|------|-----------|-------|
| 2026-12-23 | Versão inicial gerada por `/reversa-to-do` | reversa |
