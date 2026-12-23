# Requirements: Comparador de Preços, Combinação de Dosagens e Vitaminas (%VD)

> Identificador: `005-comparador-dosagens-e-vitaminas`
> Data: `2026-12-22`
> Pasta da extração reversa: `_reversa_sdd/`
> Confidência: 🟢 CONFIRMADO, 🟡 INFERIDO, 🔴 LACUNA / DÚVIDA

## 1. Resumo executivo

Esta funcionalidade entrega o motor comparativo financeiro do **Minha Farmácia**: compara medicamentos genéricos e similares contra o medicamento referência vinculado usando o histórico próprio de preço por dose, executa um motor determinístico híbrido de combinação de dosagens alternativas (automático por margem padrão `±5%` configurável + combinações pré-aprovadas, como `150mcg + 37,5mcg` no lugar de `188mcg`) e compara vitaminas e suplementos pelo custo por `100% VD` (*Valor Diário*) com banner explícito de isenção clínica.

## 2. Contexto a partir do legado

| Fonte | Trecho relevante | Confidência |
|-------|------------------|-------------|
| `_reversa_sdd/prd.md#4-escopo-in` | Define comparação referência↔genérico/similar, combinações alternativas por tolerância + pré-aprovadas e comparador de vitaminas por `%VD`. | 🟡 |
| `_reversa_sdd/prd.md#5-não-objetivos-out` | Exclui recomendação clínica/médica ou autorização automática de substituição sem validação humana. | 🟡 |
| `_reversa_sdd/addenda/001-acesso-pwa-e-backup.md#resumo-da-entrega` | Confirma `AppConfig.dosageTolerancePct` (padrão `5.0%`). | 🟡 |
| `_reversa_sdd/addenda/002-perfis-e-receitas.md#resumo-da-entrega` | Confirma `Item.referenceItemId`, `Item.dosageTolerancePct` e `Item.allowHalfPill` (padrão `false`). | 🟢 |
| `_reversa_sdd/addenda/004-historico-precos-e-cotacoes.md#resumo-da-entrega` | Confirma `PriceEntry` normalizado por dose (`pricePerDose`) e média histórica paga. | 🟢 |
| `_reversa_sdd/sdd/comparador-dosagens-e-vitaminas.md#6-requisitos-funcionais` | Especifica `RF-01` a `RF-09`, entidades `ApprovedCombination`, `ApprovedCombinationPart` e `VitaminNutrient`, além de `OQ-02`. | 🟡 |

## 3. Personas e cenários de uso

| Persona | Objetivo | Cenário-chave |
|---------|----------|---------------|
| Gestor Familiar Self-Hosted | Descobrir a forma mais barata de manter um tratamento contínuo | O usuário compara o referência `188mcg` com genéricos vinculados e combinações (`150mcg + 37,5mcg` com desvio `-0,27%`), salva a combinação aprovada pelo médico e envia para a Compra do Mês. |
| Gestor Familiar Self-Hosted | Escolher o melhor custo-benefício entre vitaminas e suplementos | O usuário filtra suplementos por nutriente (ex.: `Vitamina D3`) e ordena por `R$ / 100% VD` ou por unidade do nutriente. |

## 4. Regras de negócio novas ou alteradas

1. **RN-01:** O motor de combinação agrupa apenas apresentações ativas com o mesmo `activeIngredient` (comparação normalizada) e unidades de massa compatíveis (`g ↔ mg ↔ mcg`), limitando a combinação a no máximo `3` partes distintas e respeitando `allowHalfPill` (somente `0.5` comprimido quando `allowHalfPill = true`). 🟡
   - Origem no legado: `_reversa_sdd/sdd/comparador-dosagens-e-vitaminas.md#61-requisitos-principais`
   - Tipo: nova
2. **RN-02:** A margem de tolerância padrão vem de `AppConfig.dosageTolerancePct` (`5%`), podendo ser sobrescrita por `Item.dosageTolerancePct` (ex.: `0%` para medicamentos de índice terapêutico estreito). 🟡
   - Origem no legado: `_reversa_sdd/sdd/comparador-dosagens-e-vitaminas.md#61-requisitos-principais`
   - Tipo: nova
3. **RN-03:** Combinações pré-aprovadas (`ApprovedCombination`) permanecem disponíveis e destacadas com prioridade mesmo que a tolerância automática do item seja reduzida posteriormente. 🟡
   - Origem no legado: `_reversa_sdd/sdd/comparador-dosagens-e-vitaminas.md#61-requisitos-principais`
   - Tipo: nova
4. **RN-04:** Toda tela de comparação de equivalência ou combinação exibe banner explícito informando que os cálculos são estritamente matemáticos/financeiros e dependem de validação médica ou farmacêutica. 🟡
   - Origem no legado: `_reversa_sdd/sdd/comparador-dosagens-e-vitaminas.md#61-requisitos-principais`
   - Tipo: nova

## 5. Requisitos Funcionais

| ID | Requisito | Prioridade | Critério de aceite | Confidência |
|----|-----------|------------|--------------------|-------------|
| RF-01 | Comparar e ordenar o medicamento `REFERENCIA` contra todos os `GENERICO` e `SIMILAR` vinculados (`referenceItemId`), exibindo menor preço por dose atual, valor médio pago do referência, economia absoluta (`R$/mês` em `30 dias`) e economia percentual (`%`). | Must | Com referência a `R$ 2,00/dose` e genérico a `R$ 1,20/dose` (`1/dia`), exibe economia de `40%` e `R$ 24,00/mês`. | 🟡 |
| RF-02 | Executar motor determinístico de combinação de dosagens alternativas (`<= 20` candidatos, até `3` partes) com conversão automática `g ↔ mg ↔ mcg` e frações `0.5` apenas quando `allowHalfPill = true`, ordenando pelo menor custo por dose. | Must | Para alvo `188mcg` com tolerância `±5%`, retorna `150mcg + 37,5mcg` (`187,5mcg`, desvio `-0,27%`) e ordena por custo somado. | 🟡 |
| RF-03 | Aplicar tolerância padrão de `AppConfig.dosageTolerancePct` com override individual de `Item.dosageTolerancePct` (incluindo `0%` para bloquear sugestões fora da dose exata). | Must | Com `dosageTolerancePct = 0`, `187,5mcg` não é sugerido automaticamente para `188mcg`. | 🟡 |
| RF-04 | Permitir criar, ativar/desativar e excluir **combinações pré-aprovadas** (`ApprovedCombination` + `ApprovedCombinationPart`) com nota de validação médica/farmacêutica, rejeitando princípios ativos distintos com HTTP `400`. | Must | Combinação salva permanece destacada como "Pré-aprovada"; partes de princípios ativos diferentes retornam `400`. | 🟡 |
| RF-05 | Exibir `ClinicalDisclaimer` fixo na página `/comparar` e dentro de cards de combinação sugerida. | Must | Aviso clínico visível no DOM tanto em tema claro quanto escuro. | 🟡 |
| RF-06 | Permitir cadastrar tabela nutricional (`VitaminNutrient`) para itens `VITAMINA` e `SUPLEMENTO` (`displayName`, `nutrientName` normalizado, `amountPerDose`, `amountUnit`, `dailyValuePct`, `servingSizeLabel`). | Must | Suplemento aceita múltiplos nutrientes com `%VD` e porção configurados. | 🟡 |
| RF-07 | Comparar vitaminas e suplementos por **nutriente selecionado**, ranqueando pela métrica principal de **R$ por unidade de medida real do nutriente** (ex.: `R$/UI`, `R$/mcg`, `R$/mg`, `R$/g`) com normalização automática entre unidades compatíveis (`g ↔ mg ↔ mcg`) e escala legível (ex.: `R$ / 1.000 UI`, `R$ / 100 mg`) quando o valor unitário for muito pequeno, mantendo `R$/dose` como métrica secundária e exibindo `%VD` e demais nutrientes do rótulo apenas como informação complementar no detalhe do produto. | Must | Produto A (`R$ 1,00/dose`, `2000 UI` → `R$ 0,50 / 1.000 UI`) ranqueia acima do Produto B (`R$ 0,80/dose`, `1000 UI` → `R$ 0,80 / 1.000 UI`); `0,5g` e `500mg` são comparados na mesma base; `%VD` nulo/zero não gera erro. | 🟢 |
| RF-08 | Sinalizar visualmente com badge `"Cotação antiga"` quando a cotação usada na comparação tiver `observedAt` anterior a `60 dias`, e informar quando uma apresentação candidata não possui cotação cadastrada. | Should | Cotações `> 60d` exibem badge; itens sem preço não quebram o motor e exibem atalho para `/cotacoes`. | 🟡 |

## 6. Requisitos Não Funcionais

| Tipo | Requisito | Evidência ou justificativa | Confidência |
|------|-----------|----------------------------|-------------|
| Desempenho e Determinismo | Motor de combinações responde em `P95 <= 200ms` (limite de `20` candidatos e `3` partes) com ordenação determinística estável. | `_reversa_sdd/sdd/comparador-dosagens-e-vitaminas.md#7-requisitos-não-funcionais` | 🟡 |
| Precisão Numérica | Conversões `g ↔ mg ↔ mcg` e somas usam arredondamento controlado evitando erros binários (`187.4999999`). | `_reversa_sdd/sdd/comparador-dosagens-e-vitaminas.md#7-requisitos-não-funcionais` | 🟡 |
| Segurança e Backup | Rotas `/api/compare/*`, `/api/combinations*` e `/api/nutrients*` exigem sessão autenticada; `approved_combinations`, `approved_combination_parts` e `vitamin_nutrients` integram `BACKUP_ENTITIES`. | `_reversa_sdd/sdd/comparador-dosagens-e-vitaminas.md#12-segurança-e-privacidade` | 🟡 |

## 7. Critérios de Aceitação

```gherkin
Cenário: Combinação alternativa 150mcg + 37,5mcg para alvo 188mcg (RF-02, RF-03, RN-01)
  Dado Levotiroxina 188mcg (tolerância ±5%), Levotiroxina 150mcg (R$ 1,00/dose) e Levotiroxina 37,5mcg (R$ 0,50/dose)
  Quando o motor de combinações é executado para 188mcg
  Então retorna a combinação 150mcg + 37,5mcg totalizando 187,5mcg (desvio -0,27%) e custo R$ 1,50/dose
  E se o item alvo tiver dosageTolerancePct = 0, essa combinação não aparece nas sugestões automáticas

Cenário: Ranking de vitaminas por R$ por unidade do nutriente (RF-06, RF-07)
  Dado Vitamina D Produto A (R$ 1,00/dose, 2000 UI) e Produto B (R$ 0,80/dose, 1000 UI)
  Quando o usuário compara pelo nutriente Vitamina D
  Então Produto A aparece em 1º lugar com R$ 0,50 por 1.000 UI (e R$ 1,00/dose secundário)

Cenário: Bloqueio de combinação com princípios ativos distintos (RF-04)
  Dado dois itens com princípios ativos diferentes
  Quando o usuário tenta salvar uma ApprovedCombination unindo ambos
  Então a API retorna HTTP 400
```

## 8. Prioridade MoSCoW

| Item | MoSCoW | Justificativa |
|------|--------|---------------|
| RF-01 a RF-07 | Must | Núcleo de comparação referência↔genérico, motor `150+37,5`, combinações pré-aprovadas e ranking de vitaminas por `R$/unidade`. |
| RF-08 | Should | Transparência sobre cotações antigas (`> 60d`) e apresentações sem preço. |
| RNF de Performance e Backup | Must | Garante resposta rápida (`<= 200ms`) e preservação das combinações/nutrientes no backup. |

## 9. Esclarecimentos

### Sessão 2026-12-22

- **Q:** (`OQ-02` — `RF-07`) No comparador nutricional de vitaminas e suplementos, qual modo deseja na V1?
  **R:** Foco por **nutriente selecionado**, ranqueando pela métrica principal de **R$ por unidade de medida real do nutriente** (`R$/UI`, `R$/mcg`, `R$/mg`, `R$/g`) com normalização automática de unidade (`g ↔ mg ↔ mcg`) e escala legível (`R$ / 1.000 UI`, `R$ / 100 mg`) quando o valor unitário for muito pequeno. Manter **R$/dose** como métrica secundária e exibir **%VD** e demais nutrientes do rótulo apenas como informação complementar no detalhe do produto.

## 10. Lacunas

Nenhuma lacuna aberta.

## 11. Histórico de alterações

| Data | Alteração | Autor |
|------|-----------|-------|
| 2026-12-22 | Versão inicial gerada por `/reversa-requirements` a partir de `_reversa_sdd/sdd/comparador-dosagens-e-vitaminas.md` | reversa |
| 2026-12-22 | Esclarecimento integrado por `/reversa-clarify` (`OQ-02`: ranking por `R$/unidade` normalizado com escala legível) | reversa |
