# Regression Watch: Estoque por Lote, Validade FEFO, Posologia e Conciliação

> Identificador: `003-estoque-fefo-e-posologia`
> Data: `2026-12-22`

| ID | Área | Comportamento a vigiar | Como validar |
|----|------|------------------------|--------------|
| W019 | Ordem FEFO | Consumo e conciliação negativa devem abater sempre `expiryDate ASC, createdAt ASC` | `tests/stock-fefo.test.ts` + smoke HTTP |
| W020 | Bloqueio de vencidos | Lotes `VENCIDO` nunca sofrem baixa automática e permanecem intactos | `tests/stock-fefo.test.ts` + smoke HTTP |
| W021 | Idempotência diária | Rodar `runDailyDeduction` múltiplas vezes no mesmo dia gera no máximo `1` `BAIXA_AUTO` por posologia | Smoke HTTP `3x` -> `1, 0, 0` |
| W022 | Fuso horário TZ | Virada de dia respeita `TZ` (`America/Sao_Paulo` por padrão) à `00:00` | `tests/stock-regimens.test.ts` |
| W023 | Conciliação rápida | Contagem negativa retorna `400`; saldo nunca fica negativo | Smoke HTTP `physicalCount: -2` |
| W024 | Calibração 1 clique | Divergência `> 15%` apenas sugere ajuste sem sobrescrever `dosePerDay` automaticamente | `tests/stock-regimens.test.ts` + `confirm-rate` |
| W025 | Alertas 30/60/90d | Limiares de `AppConfig` classificam `VENCIDO`, `CRITICO`, `ATENCAO`, `INFORMATIVO` e `ESTOQUE_MINIMO` | `tests/stock-fefo.test.ts` + `alerts.ts` |
| W026 | Backup completo | Export JSON/CSV inclui `stock_lots`, `dosage_regimens` e `stock_movements` | `tests/backup-export.test.ts` + smoke HTTP |
