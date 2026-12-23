# Adendo — 007: Extração Assistida via Gemini Vision

> Feature: `007-extracao-gemini-vision`
> Data: `2026-12-23`
> Cenário: `greenfield`

## Vigência

Vigente desde 2026-12-23.

## Resumo da entrega

Implementada a extração assistida por IA sob demanda via Gemini Vision (`gemini-2.5-flash` por padrão) para os 4 fluxos da V1 (`COTACAO_PRINT`, `NOTA_FISCAL`, `ROTULO_VD` e `RECEITA`), com envio exclusivamente no backend após clique explícito do usuário, processamento em memória sem gravação temporária de imagens, revisão humana editável obrigatória antes da persistência, bloqueio de `INGEST_API_TOKEN` nas rotas `/api/ai/*`, telemetria agregada em `AiExtractionLog` sem conteúdo clínico e degradação graciosa quando `GEMINI_API_KEY` estiver ausente. Foram concluídas **18/18 ações** do `actions.md`.

## Impacto por artefato da extração

| Artefato | Seção | Tipo de impacto | Delta |
|---|---|---|---|
| `_reversa_sdd/sdd/extracao-gemini-vision.md` | `RF-01`–`RF-02` / Contratos `/api/ai/*` | `componente-novo` | Endpoints `GET /api/ai/status` e `POST /api/ai/extract` entregues com sessão humana exclusiva, validação `<= 10 MB` (JPG/PNG/WebP/PDF), timeout de `30s` e degradação graciosa (`HTTP 503` sem chave). |
| `_reversa_sdd/sdd/extracao-gemini-vision.md` | `RF-03`–`RF-06` / 4 Modos de Extração | `componente-novo` | Schemas Zod e prompts implementados em `src/lib/ai/schemas.ts` e `src/lib/ai/gemini.ts`, além de `POST /api/ai/confirm-receipt` para gravação transacional conjunta de `StockLot` + `PriceEntry` (`GEMINI_VISION`) em `NOTA_FISCAL`. |
| `_reversa_sdd/sdd/extracao-gemini-vision.md` | `RF-07` / Revisão Editável na UI | `componente-novo` | Componente `AiExtractModal` com badge de confiança, `warnings` e edição pré-salvamento integrado em `/cotacoes`, `/itens/[id]` e `/receitas`. |
| `_reversa_sdd/sdd/extracao-gemini-vision.md` | `RF-08` / Telemetria `AiExtractionLog` | `componente-novo` | Modelo `AiExtractionLog` (`ai_extraction_logs`) criado via migration Prisma e exibido no `AiStatusCard` em `/configuracoes` com `GEMINI_MODEL=gemini-2.5-flash`. |
| `_reversa_sdd/prd.md` | Escopo V1 — Extração Assistida (Gemini) | `componente-novo` | Requisito V1 de extração multimodal sob demanda com privacidade local e fallback manual entregue integralmente. |

## Regras sob vigilância

- `W001`, `W002`, `W003`, `W004`, `W005`, `W006`, `W007`, `W008` (observações registradas em `_reversa_forward/007-extracao-gemini-vision/regression-watch.md`).

## Fontes

- `_reversa_forward/007-extracao-gemini-vision/requirements.md`
- `_reversa_forward/007-extracao-gemini-vision/legacy-impact.md`
- `_reversa_forward/007-extracao-gemini-vision/regression-watch.md`
- `_reversa_forward/007-extracao-gemini-vision/progress.jsonl`
