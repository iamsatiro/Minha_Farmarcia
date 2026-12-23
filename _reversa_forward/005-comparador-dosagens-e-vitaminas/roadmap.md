# Roadmap: Comparador de Preços, Combinação de Dosagens e Vitaminas (%VD)

> Identificador: `005-comparador-dosagens-e-vitaminas`
> Data: `2026-12-22`
> Requirements: `_reversa_forward/005-comparador-dosagens-e-vitaminas/requirements.md`
> Confidência: 🟢 CONFIRMADO, 🟡 INFERIDO, 🔴 LACUNA

## 1. Resumo da abordagem

A feature implementa o núcleo comparativo financeiro em `src/lib/compare/` sobre `Item`, `AppConfig` e `PriceEntry`: (1) comparação direta entre medicamento `REFERENCIA` e `GENERICO`/`SIMILAR` vinculados, com economia em `R$/mês` e `%` e sinalização de cotações `> 60 dias`; (2) motor determinístico de combinação de dosagens alternativas (`<= 20` candidatos, até `3` partes, conversão `g ↔ mg ↔ mcg`, respeito a `allowHalfPill` e tolerância `AppConfig` ou override `Item.dosageTolerancePct`) somado a combinações pré-aprovadas persistidas em `ApprovedCombination` + `ApprovedCombinationPart`; e (3) comparador nutricional de `VITAMINA`/`SUPLEMENTO` via `VitaminNutrient`, ranqueando por **R$ por unidade de medida real do nutriente** com normalização automática e escala legível (`R$ / 1.000 UI`, `R$ / 100 mg`), mantendo `R$/dose` secundário e `%VD` complementar no detalhe. Na UI, habilita `/comparar` na navegação principal e adiciona a aba de nutrientes no detalhe de vitaminas/suplementos.

## 2. Princípios aplicados

| Princípio | Como a feature se relaciona | Status |
|-----------|------------------------------|--------|
| Isenção clínica explícita | `ClinicalDisclaimer` fixo em `/comparar` e em cada card de combinação/equivalência. | respeita |
| Segurança por sessão única | Rotas `/api/compare/*`, `/api/combinations*` e `/api/nutrients*` protegidas por sessão. | respeita |
| Backup completo | `approved_combinations`, `approved_combination_parts` e `vitamin_nutrients` registrados em `BACKUP_ENTITIES`. | respeita |

## 3. Decisões técnicas

| ID | Decisão | Justificativa | Alternativas descartadas | Confidência |
|----|---------|----------------|--------------------------|-------------|
| D-01 | Normalização de unidades em `src/lib/compare/units.ts` (`g ↔ mg ↔ mcg` para massa e `UI` isolado) com escala legível automática para vitaminas | Permite comparar `0,5g` vs. `500mg` e `188mcg` vs. `0,15mg + 37,5mcg` sem erro binário e sem misturar `UI` com massa. | Exigir mesma string de unidade; converter `UI` sem fator. | 🟢 |
| D-02 | Motor combinatório determinístico até `3` partes e `20` candidatos ordenados por menor preço | Garante `P95 <= 200ms` e ordenação estável (`costPerDose ASC`, `|deviationPct| ASC`). | Programação linear externa; busca irrestrita de N partes. | 🟢 |
| D-03 | Reutilizar `Item.allowHalfPill` já existente em `prisma/schema.prisma` (adicionado em `002`) | Evita migração redundante na tabela `items`. | Criar nova coluna duplicada. | 🟢 |
| D-04 | Ranquear vitaminas por `R$ / unidade do nutriente` (escala legível), com `R$/dose` secundário e `%VD` complementar no detalhe | Atende exatamente à definição do usuário em `/reversa-clarify` (`OQ-02`), evitando distorção por `%VD` ausente. | Ranquear por `R$ / 100% VD`. | 🟢 |

## 4. Premissas

Nenhuma premissa aberta; `OQ-01` (`allowHalfPill`) e `OQ-02` (`R$/unidade`) foram resolvidas.

## 5. Delta arquitetural

| Componente | Arquivo de origem no legado | Tipo de mudança | Resumo |
|------------|------------------------------|-----------------|--------|
| Esquema Prisma e Backup | `_reversa_sdd/addenda/004-historico-precos-e-cotacoes.md` | `delta-de-dados` | Adiciona `ApprovedCombination`, `ApprovedCombinationPart` e `VitaminNutrient`, e registra em `src/lib/backup/registry.ts`. |
| Motor Comparativo e `%VD` | `_reversa_sdd/sdd/comparador-dosagens-e-vitaminas.md` | `componente-novo` | Novo domínio em `src/lib/compare/` (`units.ts`, `combinations.ts`, `vitamins.ts`, `medications.ts`). |
| Contratos HTTP de Comparação | `_reversa_sdd/sdd/comparador-dosagens-e-vitaminas.md` | `contrato-novo` | Novas rotas `/api/compare/medications`, `/api/compare/combinations`, `/api/combinations*`, `/api/nutrients*` e `/api/compare/vitamins`. |
| Navegação e Páginas `/comparar` + `/itens/[id]` | `_reversa_sdd/addenda/002-perfis-e-receitas.md` | `regra-alterada` | Habilita `/comparar` em `app-shell.tsx` e adiciona gestão de nutrientes (`VitaminNutrient`) em `/itens/[id]`. |

## 6. Delta no modelo de dados

- Resumo das mudanças: criação de `approved_combinations`, `approved_combination_parts` e `vitamin_nutrients` com relações em `Item`.
- Detalhe completo em: `_reversa_forward/005-comparador-dosagens-e-vitaminas/data-delta.md`

## 7. Delta de contratos externos

| Contrato | Tipo | Arquivo de detalhe |
|----------|------|--------------------|
| APIs de Comparação de Medicamentos, Combinações e Vitaminas | HTTP REST JSON | `_reversa_forward/005-comparador-dosagens-e-vitaminas/interfaces/compare-http.md` |

## 8. Plano de migração

1. Adicionar `ApprovedCombination`, `ApprovedCombinationPart` e `VitaminNutrient` em `prisma/schema.prisma` com relações em `Item`.
2. Criar e aplicar migração `add_combinations_and_vitamin_nutrients` via `npx prisma migrate deploy`.
3. Executar `npx prisma generate` e validar `npm test` + `npm run build`.

## 9. Riscos e mitigações

| Risco | Impacto | Probabilidade | Mitigação |
|-------|---------|---------------|-----------|
| Explosão combinatória se houver muitos itens do mesmo princípio ativo | médio | baixa | Limitar candidatos a `<= 20` ordenados por menor `pricePerDose` e máximo `3` partes distintas. |
| Itens candidatos sem cotação em `PriceEntry` | baixo | alta | Excluir da lista combinável financeira e retornar em `missingPriceItems` com atalho para `/cotacoes`. |

## 10. Critério de pronto

- [ ] Todas as ações do `actions.md` marcadas `[X]`
- [ ] `npm run typecheck`, `npm test` (Vitest) e `npm run build` passando com 0 erros
- [ ] Smoke test HTTP validando `150mcg + 37,5mcg` para `188mcg`, tolerância `0%`, combinação pré-aprovada, `400` princípios distintos e ranking de vitaminas por `R$/unidade`
- [ ] `regression-watch.md` gerado

## 11. Histórico de alterações

| Data | Alteração | Autor |
|------|-----------|-------|
| 2026-12-22 | Versão inicial gerada por `/reversa-plan` | reversa |
