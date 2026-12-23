# Legacy Impact — 007: Extração Assistida via Gemini Vision

> Data: `2026-12-23`
> Feature: `007-extracao-gemini-vision`
> Política de edição: `allowLegacyEdits: true`, `allowedPaths: []` (liberação irrestrita)
> Nota: Feature greenfield, sem legado pré-existente. Âncora: `prd.md` + specs SDD (`_reversa_sdd/sdd/extracao-gemini-vision.md`).

## Arquivos afetados

| Arquivo afetado | Componente (SDD) | Tipo | Severidade | Justificativa |
|---|---|---|---|---|
| `src/lib/env.ts` | `extracao-gemini-vision` | `componente-novo` | LOW | Lê `GEMINI_API_KEY` (opcional) e `GEMINI_MODEL` (`gemini-2.5-flash`) apenas no servidor |
| `.env.example` | `extracao-gemini-vision` | `componente-novo` | LOW | Documenta `GEMINI_API_KEY` e `GEMINI_MODEL` |
| `prisma/schema.prisma` | `extracao-gemini-vision` | `componente-novo` | MEDIUM | Adiciona modelo `AiExtractionLog` (`ai_extraction_logs`) |
| `prisma/migrations/20261223090040_add_ai_extraction_log/migration.sql` | `extracao-gemini-vision` | `componente-novo` | MEDIUM | Cria tabela de telemetria sem payload clínico ou imagem |
| `src/lib/ai/schemas.ts` | `extracao-gemini-vision` | `componente-novo` | MEDIUM | Validação de arquivo (`<= 10 MB`, MIME) e schemas Zod dos 4 modos |
| `src/lib/ai/gemini.ts` | `extracao-gemini-vision` | `componente-novo` | HIGH | Cliente REST Gemini Vision com header `x-goog-api-key` e timeout de 30s |
| `src/lib/ai/extract-service.ts` | `extracao-gemini-vision` | `componente-novo` | HIGH | Extração em memória e gravação de `AiExtractionLog` |
| `src/lib/ai/auth-guard.ts` | `extracao-gemini-vision` | `componente-novo` | HIGH | Exige sessão humana exclusiva nas rotas `/api/ai/*` |
| `src/app/api/ai/status/route.ts` | `extracao-gemini-vision` | `componente-novo` | LOW | `GET /api/ai/status` |
| `src/app/api/ai/extract/route.ts` | `extracao-gemini-vision` | `componente-novo` | HIGH | `POST /api/ai/extract` (`multipart/form-data`) |
| `src/app/api/ai/confirm-receipt/route.ts` | `extracao-gemini-vision` | `componente-novo` | MEDIUM | `POST /api/ai/confirm-receipt` gravando `StockLot` + `PriceEntry` |
| `src/components/ai/AiExtractModal.tsx` | `extracao-gemini-vision` | `componente-novo` | MEDIUM | Revisão editável com `confidence`, `warnings` e degradação graciosa |
| `src/components/ai/AiStatusCard.tsx` | `extracao-gemini-vision` | `componente-novo` | LOW | Card de status e contadores em `/configuracoes` |
| `src/app/(protected)/cotacoes/page.tsx` | `extracao-gemini-vision` | `componente-novo` | LOW | Integra `COTACAO_PRINT` e `NOTA_FISCAL` |
| `src/app/(protected)/itens/[id]/page.tsx` | `extracao-gemini-vision` | `componente-novo` | LOW | Integra `ROTULO_VD` para vitaminas/suplementos |
| `src/app/(protected)/receitas/page.tsx` | `extracao-gemini-vision` | `componente-novo` | LOW | Integra `RECEITA` no cofre |
| `src/app/(protected)/configuracoes/page.tsx` | `extracao-gemini-vision` | `componente-novo` | LOW | Exibe `AiStatusCard` |

## Diff conceitual por componente

- **Extração Assistida via Gemini Vision (`_reversa_sdd/sdd/extracao-gemini-vision.md`):** Implementa os 4 modos de extração sob demanda em memória (`COTACAO_PRINT`, `NOTA_FISCAL`, `ROTULO_VD`, `RECEITA`), revisão humana obrigatória antes de gravar, telemetria agregada em `AiExtractionLog`, bloqueio de `INGEST_API_TOKEN` nas rotas `/api/ai/*` e degradação graciosa quando `GEMINI_API_KEY` está ausente.

## Preservadas

*(Feature greenfield, sem legado pré-existente extraído. Âncora: `prd.md` + specs SDD.)*

## Modificadas

*(Feature greenfield, sem legado pré-existente extraído. Âncora: `prd.md` + specs SDD.)*
