# Data Delta: 007 — Extração Assistida via Gemini Vision

## 1. Alteração no `prisma/schema.prisma`

### Novo modelo: `AiExtractionLog` (`ai_extraction_logs`)
Armazena exclusivamente telemetria agregável (modo, modelo, status e latência), **sem** imagem, prompt bruto ou texto clínico/extraído.

```prisma
model AiExtractionLog {
  id        String   @id @default(cuid())
  mode      String   // COTACAO_PRINT | NOTA_FISCAL | ROTULO_VD | RECEITA
  modelUsed String   @map("model_used")
  status    String   // OK | INVALID_OUTPUT | RATE_LIMIT | TIMEOUT | ERROR
  latencyMs Int      @map("latency_ms")
  createdAt DateTime @default(now()) @map("created_at")

  @@index([createdAt])
  @@index([mode, status])
  @@map("ai_extraction_logs")
}
```

## 2. Impacto em tabelas existentes
- **Nenhuma alteração estrutural** nas tabelas existentes (`items`, `stock_lots`, `price_entries`, `prescriptions`, `vitamin_nutrients`).
- Em `price_entries`, o campo já existente `source` passará a receber o valor `"GEMINI_VISION"` (já previsto na modelagem da feature `004`).
- Em `stock_movements`, novas entradas oriundas de nota fiscal revisada usam `type: "ENTRADA"` (já existente na feature `003`).

## 3. Estratégia de migração
- Migration aditiva (`CREATE TABLE "ai_extraction_logs"` + 2 índices).
- Compatível 100% com bancos SQLite existentes sem necessidade de backfill ou downtime.
