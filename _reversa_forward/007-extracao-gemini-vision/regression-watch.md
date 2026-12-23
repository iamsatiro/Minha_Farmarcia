# Regression Watch — 007: Extração Assistida via Gemini Vision

> Identificador: `007-extracao-gemini-vision`
> Nota: Feature greenfield (`prd.md` + specs SDD). O watch principal inicia vazio até uma futura extração `/reversa` confirmar as regras como 🟢.

## Watch principal

| ID | Origem (arquivo, seção) | Regra esperada após mudança | Tipo de verificação | Sinal de violação |
|---|---|---|---|---|
| — | — | — | — | — |

## Observações

| ID | Origem (spec SDD) | Regra implementada (sem peso de regressão até extração `/reversa`) | Tipo |
|---|---|---|---|
| W001 | `extracao-gemini-vision.md#RF-01` | `GET /api/ai/status` retorna `{ enabled, model, stats }` sem expor `GEMINI_API_KEY` | `presença` |
| W002 | `extracao-gemini-vision.md#RF-02` | `POST /api/ai/extract` valida `<= 10 MB`, MIME permitido e aplica timeout de 30s em memória | `presença` |
| W003 | `extracao-gemini-vision.md#RN-01` | Envio à Gemini API ocorre exclusivamente por clique explícito do usuário | `presença` |
| W004 | `extracao-gemini-vision.md#RN-02` | Nenhum arquivo temporário de extração é salvo em `UPLOADS_DIR` | `ausência` |
| W005 | `extracao-gemini-vision.md#RN-03` | `/api/ai/*` rejeita `INGEST_API_TOKEN` com HTTP 401 e exige sessão humana | `presença` |
| W006 | `extracao-gemini-vision.md#RN-04` | Sem `GEMINI_API_KEY`, `/api/ai/extract` retorna HTTP 503 e UI mantém fluxos manuais ativos | `presença` |
| W007 | `extracao-gemini-vision.md#RF-04` | `POST /api/ai/confirm-receipt` grava `StockLot` e `PriceEntry` (`GEMINI_VISION`) em transação | `presença` |
| W008 | `extracao-gemini-vision.md#RF-08` | `AiExtractionLog` grava apenas modo, modelo, status e latência (sem imagem/texto clínico) | `ausência` |

## Histórico de re-extrações

*(Vazio — será preenchido quando `/reversa` for executado sobre o código.)*

## Arquivadas

*(Vazio.)*
