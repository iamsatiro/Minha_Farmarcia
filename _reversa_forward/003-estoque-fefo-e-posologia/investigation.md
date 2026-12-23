# Investigation: Estoque por Lote, Validade FEFO, Posologia e Conciliação

> Identificador: `003-estoque-fefo-e-posologia`
> Data: `2026-12-22`

## 1. Comportamento de `@@unique([regimenId, referenceDate])` no SQLite

- No SQLite (e no padrão SQL), valores `NULL` são considerados distintos entre si em restrições `UNIQUE`.
- Portanto, ao definir `referenceDate String?` (formato `YYYY-MM-DD`) preenchido **apenas** quando `type === "BAIXA_AUTO"` e `null` para `ENTRADA`, `BAIXA_MANUAL`, `CONCILIACAO` e `DESCARTE`, o índice `@@unique([regimenId, referenceDate])` garante idempotência estrita da baixa automática diária sem bloquear múltiplos movimentos manuais ou conciliações no mesmo dia.

## 2. Cálculo de data local (`TZ`) sem dependências extras

- Usando `Intl.DateTimeFormat("en-CA", { timeZone: resolveTimeZone(), year: "numeric", month: "2-digit", day: "2-digit" }).format(date)`, obtemos diretamente `YYYY-MM-DD` no fuso `process.env.TZ || "America/Sao_Paulo"`, sem necessidade de instalar `luxon` ou `date-fns-tz`.
- Para iterar dias pendentes entre `lastDeductedDate` e `todayLocal`, operamos aritmeticamente sobre strings `YYYY-MM-DD` em UTC (`Date.UTC(y, m - 1, d)` + `86400000ms`), evitando qualquer bug de horário de verão.

## 3. Regra de cálculo dos modos de posologia

Para uma `referenceDate` (`YYYY-MM-DD`) e um `DosageRegimen`:
- Se `referenceDate < startDate`: consumo do dia é `0`.
- `CONTINUO`: consumo do dia é `dosePerDay`.
- `POR_DIAS`: seja `diffDays = daysBetween(startDate, referenceDate)`. Se `0 <= diffDays < durationDays`, consumo é `dosePerDay`; caso `diffDays >= durationDays`, o regime conclui e consumo é `0`.
- `CICLO`: seja `cycleLen = daysOn + daysOff`, `pos = daysBetween(startDate, referenceDate) % cycleLen`. Se `pos < daysOn`, consumo é `dosePerDay`; senão (`pos >= daysOn`), é dia de pausa e consumo é `0`.

## 4. Calibração de `effectiveDailyRate` (últimos 90 dias)

- Soma-se o total consumido (`|quantityDelta|` de movimentos `BAIXA_AUTO` + ajustes líquidos de `CONCILIACAO` onde `quantityDelta < 0` soma consumo e `quantityDelta > 0` reduz consumo líquido) dividido pelo número de dias ativos no período (limitado a `> 0`).
- Compara-se `suggestedRate` com `regimen.dosePerDay`. Se `Math.abs(suggestedRate - regimen.dosePerDay) / regimen.dosePerDay > 0.15`, sinaliza `needsRateReview = true` e `suggestedDailyRate`.
- O usuário confirma com 1 clique (`POST /api/regimens/[id]/confirm-rate`), gravando `effectiveDailyRate = suggestedDailyRate`.
