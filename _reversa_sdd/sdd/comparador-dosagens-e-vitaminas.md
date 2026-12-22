# Spec: Comparador de Preços, Combinação de Dosagens e Vitaminas (%VD)

> Selo 🟡 PLANEJADO em todos os itens. Fonte primária: `../prd.md`.

**Versão:** 1.0
**Status:** Rascunho
**Autor:** reversa-spec-sdd
**Data:** 2026-12-22
**Reviewers:** Ítalo

---

## 1. Resumo

🟡 Este componente entrega a inteligência comparativa do **Minha Farmácia**: compara genéricos e similares contra o medicamento referência (usando o histórico próprio de preço por dose), oferece um motor híbrido de combinação de dosagens alternativas (automático por margem padrão `±5%` configurável + combinações pré-aprovadas, como substituir `188mcg` por `150mcg + 37,5mcg`) e compara vitaminas/suplementos por custo-benefício usando `%VD` (*Valor Diário*).

---

## 2. Contexto e Motivação

**Problema:**
🟡 Comparadores públicos mostram apenas preço de prateleira por caixa. Eles não normalizam preço por dose entre referência, genérico e kits, não descobrem quando combinar duas dosagens diferentes sai mais barato que uma única apresentação cara (ex.: `188mcg` vs. `150mcg + 37,5mcg`) e não revelam qual suplemento entrega mais nutriente por real gasto (`R$ / %VD`).

**Evidências:**
🟡 Núcleo financeiro definido em `prd.md` (§4), exemplo real do usuário (`188mcg` → `150mcg + 37,5mcg`) e margem de tolerância padrão confirmada (`±5%`, configurável globalmente e por medicamento).

**Por que agora:**
🟡 Maximiza diretamente a meta de reduzir em `>= 15%` o gasto médio mensal (`R$/mês`) antes de enviar os itens ao simulador da **Compra do Mês**.

---

## 3. Goals (Objetivos)

- [ ] 🟡 G-01: Comparar preço normalizado por dose de genéricos e similares contra o medicamento `REFERENCIA` vinculado e contra a média histórica paga.
- [ ] 🟡 G-02: Gerar sugestões automáticas de combinações alternativas de dosagens dentro da margem de tolerância (`±5%` padrão ou override por item) com suporte a combinações pré-aprovadas pelo usuário.
- [ ] 🟡 G-03: Comparar vitaminas e suplementos por nutriente usando custo por dose, `%VD` por dose e custo por `100% VD` (ou por unidade do nutriente).
- [ ] 🟡 G-04: Exibir aviso explícito de isenção clínica em toda tela de comparação de equivalência ou combinação de dosagens.

**Métricas de sucesso:**
| Métrica | Baseline atual | Target | Prazo |
|---------|---------------|--------|-------|
| 🟡 Precisão matemática das combinações sugeridas (erro vs. alvo) | 🟡 Cálculo manual | 🟡 `100%` dentro da tolerância configurada | 🟡 V1 |
| 🟡 Tempo de execução do motor de combinação (até `20` apresentações candidatas) | 🟡 Manual | 🟡 `<= 200ms` | 🟡 V1 |
| 🟡 Presença do disclaimer de validação médica/farmacêutica em telas de combinação | 🟡 Inexistente | 🟡 `100%` das exibições | 🟡 V1 |

---

## 4. Non-Goals (Fora do Escopo)

- 🟡 NG-01: Prescrição, recomendação médica, avaliação de bioequivalência clínica ou verificação de excipientes/alergênicos entre marcas.
- 🟡 NG-02: Autorização automática de substituição de medicamento sem validação explícita do usuário/médico.
- 🟡 NG-03: Misturar unidades incompatíveis (ex.: comparar `UI` diretamente com `mcg` sem fator de conversão cadastrado ou fora do mesmo nutriente).
- 🟡 NG-04: Combinações com mais de `3` comprimidos/unidades diferentes por dose (evitar complexidade operacional irreal no uso doméstico).

---

## 5. Usuários e Personas

**Usuário primário:** 🟡 **Gestor Familiar Self-Hosted** — perfil analítico que pesquisa opções no desktop antes da compra mensal ou valida no celular se um genérico/kit/combinação compensa financeiramente.

**Jornada atual (sem a feature):**
🟡 Abre calculadora ou planilha para dividir preço pela quantidade de comprimidos, testa combinações de dosagens de cabeça e compara rótulos de vitaminas manualmente.

**Jornada futura (com a feature):**
1. 🟡 O usuário abre a comparação de um medicamento alvo (ex.: `188mcg`).
2. 🟡 O sistema exibe o preço por dose do referência, dos genéricos/similares vinculados e das combinações válidas (`150mcg + 37,5mcg` com desvio `-0,27%`, dentro de `±5%`).
3. 🟡 O usuário salva a combinação aprovada pelo médico como **pré-aprovada** (`ApprovedCombination`) e envia a opção escolhida para a Compra do Mês.
4. 🟡 Para vitaminas, o usuário compara rótulos cadastrados pelo custo por `100% VD` de cada nutriente.

---

## 6. Requisitos Funcionais

### 6.1 Requisitos Principais

| ID | Requisito | Prioridade | Critério de Aceite |
|----|-----------|-----------|-------------------|
| RF-01 | 🟡 O sistema deve calcular e ordenar a comparação entre o medicamento `REFERENCIA` e todos os itens `GENERICO`/`SIMILAR` vinculados, exibindo menor preço por dose atual, valor médio pago do referência, economia absoluta (`R$/mês`) e economia percentual (`%`). | Must | Com referência a `R$ 2,00/dose` e genérico a `R$ 1,20/dose` (posologia `1/dia`), exibe economia de `40%` e `R$ 24,00` em `30 dias`. |
| RF-02 | 🟡 O sistema deve executar motor determinístico de combinação de dosagens alternativas usando todas as apresentações ativas com mesmo `active_ingredient` e `dosage_unit` compatível (conversão automática `mg ↔ mcg ↔ g`), permitindo até `2` (ou `3`, configurável) itens distintos e frações de `0,5` comprimido quando marcado como divisível (`allow_half_pill`). | Must | Para alvo `188mcg` com tolerância `±5%` (`178,6` a `197,4mcg`), o motor retorna `150mcg + 37,5mcg` (`187,5mcg`, desvio `-0,27%`), calcula o custo somado por dose e ordena pelo menor custo. |
| RF-03 | 🟡 O sistema deve aplicar a margem de tolerância padrão `±5%` vinda de `AppConfig.dosage_tolerance_pct`, permitindo override individual por medicamento (`Item.dosage_tolerance_pct`, ex.: `0%` para fármacos de índice terapêutico estreito). | Must | Ao definir `dosage_tolerance_pct = 0` no item, combinações com `187,5mcg` para alvo `188mcg` deixam de aparecer na aba automática. |
| RF-04 | 🟡 O usuário deve poder salvar, nomear, ativar/desativar e excluir **combinações pré-aprovadas** (`ApprovedCombination`), registrando data e nota opcional de validação médica/farmacêutica; combinações pré-aprovadas aparecem com destaque próprio e prioridade na comparação e no simulador. | Must | Combinação salva para `188mcg = 150mcg + 37,5mcg` permanece destacada como "Pré-aprovada" e disponível mesmo se a tolerância automática for reduzida. |
| RF-05 | 🟡 O sistema deve exibir banner/aviso fixo de isenção clínica junto a todas as sugestões de troca referência↔genérico e combinações de dosagens informando que o cálculo é exclusivamente matemático/financeiro e depende de validação médica ou farmacêutica. | Must | O aviso está visível no DOM da página de comparação e dentro de qualquer card de combinação sugerida. |
| RF-06 | 🟡 O sistema deve permitir cadastrar tabela nutricional por porção (`VitaminNutrient`) para itens das categorias `VITAMINA` e `SUPLEMENTO`, contendo `nutrient_name`, `amount_per_dose`, `unit`, `daily_value_pct` (`%VD`) e `serving_size_label`. | Must | Um suplemento multivitamínico aceita `N` nutrientes distintos com `%VD` decimal ou inteiro por dose. |
| RF-07 | 🟡 O sistema deve comparar vitaminas e suplementos filtrados por um nutriente escolhido (ex.: `Vitamina D`, `Magnésio`, `Ômega 3`), ranqueando por `custo por dose`, `custo por 100% VD` (`price_per_dose / (daily_value_pct / 100)`) e `quantidade por real` (`amount_per_dose / price_per_dose`). | Must | Produto A (`R$ 1,00/dose`, `200% VD` → `R$ 0,50 / 100% VD`) ranqueia acima do Produto B (`R$ 0,80/dose`, `100% VD` → `R$ 0,80 / 100% VD`). |
| RF-08 | 🟡 O sistema deve permitir enviar diretamente qualquer opção comparada (item único ou combinação alternativa) para o simulador **Compra do Mês**. | Should | Botão "Adicionar à Compra do Mês" pré-carrega os itens e quantidades equivalentes para `30 dias` (ou horizonte escolhido). |
| RF-09 | 🟡 O sistema deve destacar quando uma apresentação ou combinação não possui cotação registrada nos últimos `60 dias`, sinalizando dado de preço desatualizado. | Should | Badge visual "Cotação antiga" exibido ao lado de preços com `observed_at` anterior a `60 dias`. |

### 6.2 Fluxo Principal (Happy Path)

1. O usuário abre a página **Comparar** e seleciona o medicamento `Levotiroxina 188mcg`.
2. O sistema carrega a margem de tolerância (`±5%` padrão ou override do item), o histórico de preços do referência, dos genéricos/similares e as combinações pré-aprovadas.
3. O sistema executa o motor determinístico de combinações de dosagens compatíveis e exibe o ranking ordenado por menor custo mensal estimado (`30 dias`).
4. O sistema exibe o aviso de validação médica/farmacêutica acima dos resultados.
5. O usuário marca `150mcg + 37,5mcg` como combinação pré-aprovada e/ou envia os itens diretamente ao simulador **Compra do Mês**.
6. Resultado: decisão financeira fundamentada com rastreabilidade matemática e aprovação explícita do usuário.

### 6.3 Fluxos Alternativos

**Fluxo Alternativo A — Comparação de Vitaminas por `%VD`:**
1. O usuário acessa a aba **Vitaminas (%VD)** e seleciona o nutriente `Vitamina D`.
2. O sistema lista todos os suplementos que contêm `Vitamina D` com custo por dose, `%VD`, `R$ por 100% VD` e destaque para o melhor custo-benefício.

**Fluxo Alternativo B — Medicamento sem preço cadastrado para uma perna da combinação:**
1. Existe a apresentação `37,5mcg` cadastrada, sem nenhuma cotação em `PriceEntry`.
2. O sistema exclui essa combinação do ranking financeiro e exibe nota informativa listando a apresentação sem cotação com atalho para registrar preço.

---

## 7. Requisitos Não-Funcionais

| ID | Requisito | Valor alvo | Observação |
|----|-----------|-----------|------------|
| RNF-01 | Performance | `P95 <= 200ms` para motor de combinações | Limite de até `3` componentes e `20` candidatos por princípio ativo |
| RNF-02 | Determinismo | Mesmas entradas sempre produzem exatamente o mesmo ranking | Ordenação secundária estável por desvio absoluto de dose e ID |
| RNF-03 | Precisão numérica | Cálculos com ponto fixo / `Decimal` evitando `187.4999999` | Exibição formatada em `pt-BR` (`R$ 0,50`) |
| RNF-04 | Acessibilidade | Aviso clínico legível com contraste `>= 4.5:1` nos dois temas | Tabelas responsivas em formato de cards no mobile `360px` |

---

## 8. Design e Interface

**Componentes afetados:** Páginas `/comparar`, `/comparar/vitaminas`, aba Comparação em `/itens/[id]`, endpoints `/api/compare/medications`, `/api/compare/combinations`, `/api/combinations` e `/api/compare/vitamins`.

**Comportamento esperado:**
- Banner de isenção clínica fixo em destaque sutil no topo da área de combinações.
- Filtro/controle para ajustar temporariamente a margem de tolerância na simulação (sem sobrescrever o padrão global).
- Cards comparativos destacam economia em `%` e `R$/mês`, badge "Pré-aprovada", desvio de dose (ex.: `-0,27%`) e idade da cotação.

**Estados da UI:**
- Estado vazio: se não houver genéricos/alternativas ou nutrientes cadastrados, explica exatamente o que cadastrar e oferece botão de atalho.
- Estado de carregamento: skeleton nos cards de comparação durante cálculo.
- Estado de erro: mensagem clara se houver tentativa de salvar combinação com itens de princípios ativos diferentes ou unidade incompatível.
- Estado de sucesso: confirmação visual ao salvar ou ativar combinação pré-aprovada.

---

## 9. Modelo de Dados

**Entidades novas ou modificadas:**

```
ApprovedCombination {
  id: string (cuid/uuid)
  target_item_id: string (FK Item)
  label: string                      // ex.: "150mcg + 37,5mcg"
  total_dosage_value: float
  dosage_unit: string
  deviation_pct: float               // ex.: -0.266
  approved_by_note: string | null    // ex.: "Validado com endocrinologista em 10/2026"
  is_active: boolean
  created_at: datetime
}

ApprovedCombinationPart {
  id: string (cuid/uuid)
  combination_id: string (FK ApprovedCombination)
  component_item_id: string (FK Item)
  quantity_per_dose: float           // ex.: 1.0 ou 0.5
}

VitaminNutrient {
  id: string (cuid/uuid)
  item_id: string (FK Item)
  nutrient_name: string              // normalizado para busca (ex.: vitamina-d3)
  display_name: string               // ex.: Vitamina D3
  amount_per_dose: float | null      // ex.: 2000
  amount_unit: string | null         // ex.: UI, mcg, mg
  daily_value_pct: float | null      // ex.: 1000 (%VD)
  serving_size_label: string | null  // ex.: "1 cápsula"
  created_at: datetime
}

// Extensão em Item:
// allow_half_pill: boolean (padrão: false)
```

**Migrações necessárias:** Sim — criar `ApprovedCombination`, `ApprovedCombinationPart`, `VitaminNutrient` e coluna `allow_half_pill` em `Item`.

---

## 10. Integrações e Dependências

| Dependência | Tipo | Impacto se indisponível |
|-------------|------|------------------------|
| `perfis-e-receitas` (`Item`) | Obrigatória | Fonte de `active_ingredient`, concentração, vínculo de referência e `allow_half_pill` |
| `historico-precos-e-cotacoes` (`PriceEntry`) | Obrigatória | Fonte de preços por dose e idade da cotação |
| `acesso-pwa-e-backup` (`AppConfig`) | Obrigatória | Fornece `dosage_tolerance_pct` padrão (`5.0%`) |
| `extracao-gemini-vision` | Opcional | Facilita cadastro de `VitaminNutrient` por foto do rótulo nutricional |

---

## 11. Edge Cases e Tratamento de Erros

| Cenário | Trigger | Comportamento esperado |
|---------|---------|----------------------|
| EC-01: Unidades de dosagem diferentes no mesmo princípio ativo | Um item em `mg` e outro em `mcg` (ex.: `0,15mg` e `37,5mcg`) | O sistema converte automaticamente para unidade base comum (`mcg`) antes de somar e validar tolerância. |
| EC-02: `%VD` ausente ou igual a zero em suplemento | Produto importado lista apenas `amount_per_dose` sem `%VD` | O sistema evita divisão por zero, exibe `N/D` em `R$ / 100% VD` e permite comparar por `custo por unidade do nutriente`. |
| EC-03: Nenhuma combinação dentro da tolerância | Item possui tolerância `0%` ou apresentações insuficientes | O sistema exibe mensagem informativa sem erro HTTP e lista as combinações pré-aprovadas, se existirem. |
| EC-04: Tentativa de combinar princípios ativos distintos | Usuário tenta criar combinação manual com substâncias diferentes | O sistema rejeita com HTTP `400` explicando que combinações exigem o mesmo princípio ativo. |
| EC-05: Timeout ou indisponibilidade na consulta de preços históricos | Falha temporária no SQLite | O sistema retorna HTTP `503` com opção de tentar novamente sem corromper combinações pré-aprovadas. |

---

## 12. Segurança e Privacidade

- **Autenticação:** todas as rotas de comparação e combinações exigem sessão autenticada.
- **Autorização:** sessão única doméstica; nenhuma decisão de combinação é enviada a serviços externos.
- **Dados sensíveis:** combinações médicas pré-aprovadas e suplementação familiar permanecem apenas no SQLite local.
- **Auditoria:** combinações pré-aprovadas registram `created_at` e nota opcional de validação profissional.

---

## 13. Plano de Rollout

- **Estratégia:** Deploy na V1 com bateria de testes unitários cobrindo o caso real (`188mcg` → `150mcg + 37,5mcg`), conversão `mg ↔ mcg`, tolerância `0%` e cálculo de `R$ / 100% VD`.
- **Como reverter (rollback):** combinações pré-aprovadas podem ser desativadas individualmente (`is_active = false`); o motor automático é somente leitura sobre `Item` e `PriceEntry`.
- **Monitoramento pós-deploy:** validar manualmente `3` cenários reais de medicamentos e `2` cenários de vitaminas da família após cadastrar as primeiras cotações.

---

## 14. Open Questions

| # | Pergunta | Impacto | Dono | Prazo |
|---|---------|---------|------|-------|
| OQ-01 | 🟡 ⚠️ ABERTO: Deseja permitir `allow_half_pill` (meio comprimido) apenas quando marcado explicitamente no item (padrão `false`) para evitar sugerir partir cápsulas/comprimidos revestidos? | Médio | Ítalo | Antes da implementação |
| OQ-02 | 🟡 ⚠️ ABERTO: No comparador de `%VD`, deseja também um modo de normalização para múltiplos nutrientes (ex.: multivitamínico) ou foco por nutriente selecionado na V1? | Baixo | Ítalo | Antes da implementação |

---

## 15. Decisões Tomadas (Decision Log)

| Decisão | Alternativas consideradas | Racional |
|---------|--------------------------|---------|
| 🟡 Tolerância padrão `±5%` com override por item | Tolerância fixa única ou somente manual | Confirmado pelo usuário; cobre casos como `188mcg` → `150mcg + 37,5mcg` e permite travar `0%` em medicamentos sensíveis. |
| 🟡 Motor híbrido (automático + pré-aprovadas) | Apenas automático | Garante segurança clínica (combinações já validadas pelo médico ficam fixadas e priorizadas). |
| 🟡 Limite de até `3` partes na combinação | Busca irrestrita | Evita combinações impraticáveis e mantém tempo de resposta abaixo de `200ms`. |

---

## Apêndice

### Referências
- `../prd.md` — PRD do projeto `Minha_Farmarcia`
- `../ideation.md` — Valor entregue e exemplo `188mcg` → `150mcg + 37,5mcg`

### Histórico de Revisões
| Versão | Data | Autor | Mudanças |
|--------|------|-------|---------|
| 1.0 | 2026-12-22 | reversa-spec-sdd | Criação inicial |

---

## Relatório de Avaliação

```text
============================================================
  SPEC QUALITY REPORT
  Arquivo: _reversa_sdd/sdd/comparador-dosagens-e-vitaminas.md
============================================================

  SCORE TOTAL: 100.0/100  —  ⭐ Excelente — Pronta para implementação

  BREAKDOWN POR DIMENSÃO:
  Dimensão             Score      Peso     Contribuição
  --------------------------------------------------
  Completude           100%       30%     30.0/pt
  Testabilidade        100%       25%     25.0/pt
  Clareza              100%       20%     20.0/pt
  Escopo               100%       15%     15.0/pt
  Edge Cases           100%       10%     10.0/pt

  ✅ PONTOS FORTES:
     ✅ Seção 1 (Resumo) presente e preenchida
     ✅ Seção 2 (Contexto) presente e preenchida
     ✅ Seção 3 (Goals) presente e preenchida
     ✅ Seção 4 (Non-Goals) presente e preenchida
     ✅ Seção 5 (Usuários) presente e preenchida

============================================================
```
