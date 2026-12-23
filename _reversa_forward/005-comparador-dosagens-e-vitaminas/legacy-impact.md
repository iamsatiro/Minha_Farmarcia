# Legacy Impact: Comparador de Preços, Combinação de Dosagens e Vitaminas (%VD)

> Identificador: `005-comparador-dosagens-e-vitaminas`
> Data: `2026-12-22`
> Contexto: Greenfield (evolução sobre `001`–`004`)

## Resumo de Impacto na Base Existente

1. **Banco de Dados (`prisma/schema.prisma`, migração `20261223005900_add_combinations_and_vitamin_nutrients`)**:
   - Adicionados `ApprovedCombination`, `ApprovedCombinationPart` e `VitaminNutrient` com relações em `Item`.
2. **Motor Comparativo e Backup (`src/lib/compare/`, `src/lib/backup/registry.ts`)**:
   - Criados `units.ts`, `combination-engine.ts`, `medications.ts`, `combinations.ts` e `vitamins.ts`.
   - Registradas `approved_combinations`, `approved_combination_parts` e `vitamin_nutrients` em `BACKUP_ENTITIES`.
3. **APIs e Interface (`src/app/api/compare/*`, `/api/combinations*`, `/api/nutrients*`, `/comparar`, `/itens/[id]`)**:
   - Habilitada a página `/comparar` em `app-shell.tsx` (`CompareWorkspace`) com abas de Medicamentos/Combinações (com `ClinicalDisclaimer`) e Vitaminas/Suplementos (ranking por `R$/unidade` normalizada e escala legível).
   - Adicionado `ItemNutrientsPanel` na página `/itens/[id]` para itens `VITAMINA` e `SUPLEMENTO`.
