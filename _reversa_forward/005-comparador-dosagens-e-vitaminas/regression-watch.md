# Regression Watch: Comparador de Preços, Combinação de Dosagens e Vitaminas (%VD)

> Identificador: `005-comparador-dosagens-e-vitaminas`
> Data: `2026-12-22`

| ID | Área | Comportamento a vigiar | Como validar |
|----|------|------------------------|--------------|
| W035 | Conversão de unidades | Conversão `g ↔ mg ↔ mcg` e `UI` isolado sem erro binário | `tests/compare-combinations.test.ts` |
| W036 | Motor `150+37,5` | Sugestão `187,5mcg` (`-0,27%`) para `188mcg` dentro de `±5%` e bloqueio em `0%` | `tests/compare-combinations.test.ts` + smoke HTTP |
| W037 | `allowHalfPill` | Frações `0.5` só são sugeridas quando `allowHalfPill === true` | `tests/compare-combinations.test.ts` |
| W038 | Princípios distintos | `POST /api/combinations` rejeita princípios ativos diferentes com HTTP `400` | Smoke HTTP `400` |
| W039 | Aviso clínico | `ClinicalDisclaimer` presente em `/comparar` | `compare-workspace.tsx` |
| W040 | Ranking vitaminas | Ranking principal por `R$/unidade` normalizada com escala legível (`R$/1.000 UI`, `R$/100 mg`) e `R$/dose` secundário | `tests/compare-vitamins.test.ts` + smoke HTTP |
| W041 | Backup atualizado | Export JSON/CSV inclui `approved_combinations`, `approved_combination_parts` e `vitamin_nutrients` | `tests/backup-export.test.ts` |
