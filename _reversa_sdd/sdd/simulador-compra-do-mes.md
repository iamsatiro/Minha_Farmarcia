# Spec: Simulador "Compra do Mês" e Aprendizado Contínuo

> Selo 🟡 PLANEJADO em todos os itens. Fonte primária: `../prd.md`.

**Versão:** 1.0
**Status:** Rascunho
**Autor:** reversa-spec-sdd
**Data:** 2026-12-22
**Reviewers:** Ítalo

---

## 1. Resumo

🟡 Este componente simula a **Compra do Mês** comparando o custo total entre **loja única** vs. **cesta dividida** entre múltiplas lojas, somando regras configuráveis de frete fixo, frete grátis por valor mínimo e retirada grátis por CEP. Também registra decisões de compra confirmadas, dá entrada automática nos novos lotes e alimenta o aprendizado contínuo (ajuste de consumo real e sinalização de melhor momento de compra).

---

## 2. Contexto e Motivação

**Problema:**
🟡 Comprar cada medicamento na loja individualmente mais barata nem sempre gera economia real quando há múltiplos fretes envolvidos. Além disso, sem registrar a decisão final e comparar o preço do dia com o histórico, o usuário perde visibilidade sobre quando vale antecipar uma compra promocional ou aguardar.

**Evidências:**
🟡 Passo 6 e Passo 7 da jornada em `personas.md`, regras confirmadas de frete editável por loja + CEP salvo nas configurações, e meta de `>= 15%` de economia mensal em `ideation.md`.

**Por que agora:**
🟡 Fecha o ciclo operacional do aplicativo conectando alertas de estoque → comparação de preço/dosagem → simulação de cesta → entrada de lote → aprendizado histórico.

---

## 3. Goals (Objetivos)

- [ ] 🟡 G-01: Sugerir automaticamente a lista da Compra do Mês a partir dos itens abaixo do estoque mínimo ou cuja cobertura projetada seja menor que o horizonte escolhido (padrão `30 dias`).
- [ ] 🟡 G-02: Simular e comparar matematicamente o cenário **Loja Única** (melhor loja que cobre todos os itens ou maior cobertura) contra o cenário **Cesta Dividida** (combinação ótima por loja somando fretes e retirada grátis configurados).
- [ ] 🟡 G-03: Fornecer links diretos para cada produto na loja escolhida (sem checkout automático) e botão de confirmação que grava a compra (`PurchaseDecision`), gera `PriceEntry` (`PAGO`) e cria os novos lotes em `StockLot`.
- [ ] 🟡 G-04: Sinalizar o **melhor momento de compra** por item (`COMPRAR_AGORA`, `BOM_PRECO`, `AGUARDAR`) com base no histórico imutável e na cobertura restante em dias.

**Métricas de sucesso:**
| Métrica | Baseline atual | Target | Prazo |
|---------|---------------|--------|-------|
| 🟡 Economia média mensal na recompra de uso contínuo (vs. referência/histórico) | 🟡 Sem simulação | 🟡 `>= 15%` (`R$/mês`) | 🟡 3 meses |
| 🟡 Tempo de cálculo da simulação (até `15` itens e `5` lojas) | 🟡 Manual em abas | 🟡 `<= 300ms` | 🟡 V1 |
| 🟡 Taxa de decisões confirmadas gerando lote e entrada `PAGO` de forma atômica | 🟡 Inexistente | 🟡 `100%` | 🟡 V1 |

---

## 4. Non-Goals (Fora do Escopo)

- 🟡 NG-01: Checkout automático, preenchimento de carrinho ou pagamento integrado dentro das lojas.
- 🟡 NG-02: Cálculo dinâmico de frete por scraping ao vivo ou API dos Correios na V1 (utiliza regras fixas editáveis por loja + CEP salvo nas configurações, com opção de override manual do frete na simulação).
- 🟡 NG-03: Modelo complexo de *machine learning* em nuvem (o aprendizado contínuo na V1 usa estatística determinística local sobre histórico de preços pagos, decisões e conciliações de estoque).
- 🟡 NG-04: Gestão de cartão de crédito, faturas, cashback ou programas de fidelidade multi-nível.

---

## 5. Usuários e Personas

**Usuário primário:** 🟡 **Gestor Familiar Self-Hosted** — realiza o planejamento da Compra do Mês no desktop (ou ajuste rápido no celular) buscando o menor desembolso total com frete incluído.

**Jornada atual (sem a feature):**
🟡 Abre cinco abas de lojas, monta carrinhos paralelos só para ver frete, compara somas no bloco de notas e frequentemente paga frete extra ou perde a janela de reposição.

**Jornada futura (com a feature):**
1. 🟡 O usuário abre **Compra do Mês** e visualiza a lista pré-preenchida pelos itens com cobertura `< 30 dias` ou abaixo do estoque mínimo.
2. 🟡 O usuário escolhe o horizonte (`30`, `60` ou `90 dias`), ajusta quantidades ou ativa **Retirada grátis** nas farmácias físicas disponíveis para o seu CEP.
3. 🟡 O sistema compara **Melhor Loja Única** vs. **Melhor Cesta Dividida** (incluindo fretes aplicados/isentos e itens sem cotação em cada loja).
4. 🟡 O usuário abre os links externos, finaliza os pedidos manualmente e clica em **Confirmar Compra**, informando lote/validade dos itens recebidos.

---

## 6. Requisitos Funcionais

### 6.1 Requisitos Principais

| ID | Requisito | Prioridade | Critério de Aceite |
|----|-----------|-----------|-------------------|
| RF-01 | 🟡 O sistema deve montar a lista inicial de necessidades da Compra do Mês sugerindo todos os itens não arquivados com `saldo_ativo <= min_stock_units` ou `cobertura_dias < horizonte_dias` (padrão `30 dias`), permitindo adicionar/remover itens e alterar quantidades manualmente. | Must | Com item tendo `10` dias de cobertura e horizonte `30 dias`, o item aparece sugerido com quantidade faltante arredondada para embalagem/kit. |
| RF-02 | 🟡 O sistema deve calcular o frete de cada loja usando `AppConfig.default_cep` (exibido como referência) e as regras da tabela `Store`: `R$ 0,00` se retirada grátis estiver ativada na simulação ou se `subtotal_loja >= free_shipping_threshold_brl`, senão `default_shipping_brl`; o usuário deve poder sobrescrever o frete de qualquer loja durante a simulação. | Must | Loja com frete `R$ 15,00` e frete grátis a partir de `R$ 100,00` aplica `R$ 15,00` para subtotal `R$ 80,00` e `R$ 0,00` para subtotal `R$ 120,00`. |
| RF-03 | 🟡 O sistema deve comparar automaticamente os cenários **Loja Única** (melhor loja única que possui cotação para 100% dos itens da cesta; caso nenhuma cubra tudo, exibe cobertura parcial sinalizada) e **Cesta Dividida Ótima** (alocação item-a-loja minimizando `soma(subtotais) + soma(fretes_por_loja)`). | Must | Se Loja A cobra `R$ 100` (tudo, frete grátis) e dividir entre B (`R$ 45` + frete `R$ 12`) e C (`R$ 48` + frete `R$ 12`) soma `R$ 117`, o sistema recomenda **Loja Única (A)** destacando economia de `R$ 17,00`. |
| RF-04 | 🟡 O sistema deve suportar otimização considerando tanto a apresentação original quanto combinações pré-aprovadas (de `comparador-dosagens-e-vitaminas`) quando marcadas pelo usuário para inclusão na simulação. | Should | Se a combinação pré-aprovada `150mcg + 37,5mcg` reduzir o custo total da cesta com frete incluído, o simulador exibe a opção com o badge "Pré-aprovada". |
| RF-05 | 🟡 O sistema deve gerar lista de ação agrupada por loja no cenário escolhido com subtotal, frete aplicado, total da loja e links diretos de compra manual (`rel="noopener noreferrer"`). | Must | Cada item exibe link direto para o anúncio da última cotação daquela loja (ou aviso de link não cadastrado). |
| RF-06 | 🟡 O usuário deve poder confirmar a decisão de compra (`POST /api/purchases/confirm`), escolhendo o cenário executado (ou ajustes reais pagos, frete efetivo e motivo caso tenha escolhido opção diferente da recomendada); o sistema grava `PurchaseDecision`, cria entradas imutáveis `PriceEntry` (`entry_kind = PAGO`) e permite registrar imediatamente os novos `StockLot` (lote e validade). | Must | Confirmar compra grava decisão, preço pago e novo lote em uma única transação SQLite; se falhar, nada é persistido parcialmente. |
| RF-07 | 🟡 O sistema deve calcular o sinal de **Melhor Momento de Compra** por item combinando posição do menor preço atual frente ao histórico (percentil `<= 25%` da série de `90–180 dias` ou `<= 90%` da média paga) e cobertura em dias (`<= 15 dias` força urgência), classificando em `COMPRAR_AGORA`, `BOM_PRECO` ou `AGUARDAR`. | Must | Item com cobertura `10 dias` exibe `COMPRAR_AGORA`; item com cobertura `60 dias` e preço `15%` acima da média paga exibe `AGUARDAR`; item com cobertura `45 dias` e preço `12%` abaixo da média exibe `BOM_PRECO`. |
| RF-08 | 🟡 O sistema deve manter painel de aprendizado contínuo exibindo: economia acumulada estimada (`R$` e `%`), divergência entre consumo previsto vs. real (das conciliações de estoque) e taxa de aderência às recomendações do simulador. | Should | Painel reflete imediatamente cada nova compra confirmada e cada conciliação de estoque registrada. |

### 6.2 Fluxo Principal (Happy Path)

1. O usuário acessa **Compra do Mês**.
2. O sistema carrega `AppConfig.default_cep`, identifica os itens críticos/abaixo do horizonte de `30 dias` e exibe o sinal de melhor momento de compra de cada um.
3. O usuário ajusta quantidades, marca quais farmácias físicas permitem retirada grátis para o seu CEP e clica em **Simular**.
4. O sistema calcula **Melhor Loja Única** vs. **Melhor Cesta Dividida Ótima** (somando fretes e limites de frete grátis) e destaca a opção de menor custo total.
5. O usuário abre os links externos, conclui a compra manualmente e retorna para clicar em **Confirmar Compra**, informando valores finais pagos, frete real, lotes e validades.
6. O sistema executa transação atômica gravando `PurchaseDecision`, `PriceEntry` (`PAGO`) e `StockLot` (`ENTRADA`).
7. Resultado: estoque reabastecido, histórico financeiro atualizado e aprendizado contínuo calibrado.

### 6.3 Fluxos Alternativos

**Fluxo Alternativo A — Cesta com mais de `8` itens (otimização exata rápida):**
1. O usuário simula uma cesta com `12` itens distribuídos entre `5` lojas.
2. O sistema aplica solver determinístico com poda (*branch-and-bound* por subconjunto de lojas) retornando a combinação de menor custo total em `<= 300ms`.

**Fluxo Alternativo B — Escolha divergente da recomendada:**
1. O sistema recomenda Cesta Dividida (`R$ 140`), mas o usuário prefere Loja Única (`R$ 145`) por conveniência e confirma registrando o motivo ("entrega mais rápida").
2. O sistema grava `chosen_strategy = MANUAL_OVERRIDE` e `override_reason`, preservando o dado para análise posterior.

---

## 7. Requisitos Não-Funcionais

| ID | Requisito | Valor alvo | Observação |
|----|-----------|-----------|------------|
| RNF-01 | Performance | `P95 <= 300ms` | Simulação exata até `15` itens e `8` lojas |
| RNF-02 | Atomicidade | `100%` das confirmações em SQLite `$transaction` | Impedir lote criado sem `PriceEntry` ou vice-versa |
| RNF-03 | Determinismo | Mesma cesta e cotações geram sempre o mesmo vencedor | Desempate: menor número de lojas → menor ID |
| RNF-04 | Precisão financeira | Diferenças de soma e frete sem erro de arredondamento | Exibição em `R$` com `2` casas decimais |

---

## 8. Design e Interface

**Componentes afetados:** Páginas `/compra-do-mes`, `/decisoes`, widgets de Economia/Melhor Momento no dashboard e endpoints `/api/purchase-sim/suggest`, `/api/purchase-sim/run`, `/api/purchases/confirm`, `/api/insights/buy-timing`.

**Comportamento esperado:**
- Comparativo lado a lado (cards no mobile, duas colunas no desktop): **Loja Única** vs. **Cesta Dividida**, destacando claramente o vencedor e a diferença em `R$`.
- Toggles de **Retirada grátis** e campo rápido de **Frete manual (R$)** por loja imediatamente acima do resultado.
- Fluxo de confirmação de compra permite informar lote/validade opcionalmente na hora ou marcar "Pendente de recebimento" para preencher quando a entrega chegar.

**Estados da UI:**
- Estado vazio: se todos os itens estiverem acima do estoque mínimo e cobertura desejada, exibe mensagem positiva e permite adicionar itens manualmente para simular compra antecipada.
- Estado de carregamento: skeleton durante recálculo da cesta ou gravação da compra.
- Estado de erro: aviso explícito quando algum item não possui nenhuma cotação em nenhuma loja ativa (excluindo-o do cálculo sem quebrar os demais).
- Estado de sucesso: resumo da compra confirmada com novos lotes criados e atalho para ver estoque atualizado.

---

## 9. Modelo de Dados

**Entidades novas ou modificadas:**

```
PurchaseDecision {
  id: string (cuid/uuid)
  decided_at: datetime
  cep_used: string | null
  horizon_days: integer
  recommended_strategy: enum (SINGLE_STORE, SPLIT_BASKET)
  recommended_total_brl: float
  chosen_strategy: enum (SINGLE_STORE, SPLIT_BASKET, MANUAL_OVERRIDE)
  actual_total_brl: float
  actual_shipping_brl: float
  override_reason: string | null
  estimated_savings_brl: float       // vs. referência/média histórica paga
  fulfillment_status: enum (PENDENTE_ENTREGA, RECEBIDO)
  created_at: datetime
}

PurchaseDecisionItem {
  id: string (cuid/uuid)
  decision_id: string (FK PurchaseDecision)
  item_id: string (FK Item)
  store_id: string (FK Store)
  price_entry_id: string | null (FK PriceEntry)
  quantity_packs: integer
  units_per_pack: float
  unit_price_brl: float
  subtotal_brl: float
  shipping_mode: enum (DELIVERY, FREE_PICKUP)
  lot_created_id: string | null (FK StockLot)
}
```

**Migrações necessárias:** Sim — criar `PurchaseDecision` e `PurchaseDecisionItem` com FKs para `Item`, `Store`, `PriceEntry` e `StockLot`.

---

## 10. Integrações e Dependências

| Dependência | Tipo | Impacto se indisponível |
|-------------|------|------------------------|
| `estoque-fefo-e-posologia` (`StockLot`, `DosageRegimen`) | Obrigatória | Fornece cobertura em dias, estoque mínimo e recebe novos lotes na confirmação |
| `historico-precos-e-cotacoes` (`Store`, `PriceEntry`) | Obrigatória | Fornece preços, regras de frete/retirada e recebe registros `PAGO` |
| `comparador-dosagens-e-vitaminas` (`ApprovedCombination`) | Opcional | Permite incluir alternativas pré-aprovadas na simulação |
| `acesso-pwa-e-backup` (`AppConfig`) | Obrigatória | Fornece `default_cep` |

---

## 11. Edge Cases e Tratamento de Erros

| Cenário | Trigger | Comportamento esperado |
|---------|---------|----------------------|
| EC-01: Nenhuma loja cobre 100% dos itens | Itens exclusivos de iHerb + itens só de drogaria | O sistema exibe `Cesta Dividida` como recomendada e mostra em `Loja Única` a loja com maior cobertura sinalizando explicitamente quais itens ficaram de fora. |
| EC-02: Item sem nenhuma cotação cadastrada | Item em ruptura nunca cotado em `PriceEntry` | O sistema isola o item em seção "Precisa cotar", oferece atalho de registro de preço e calcula a simulação sobre os itens cotados. |
| EC-03: Compra confirmada mas entrega ainda em trânsito | Pedido feito online (ex.: Amazon/iHerb) sem lote/validade em mãos | O sistema grava `fulfillment_status = PENDENTE_ENTREGA` e `PriceEntry` (`PAGO`), permitindo informar lote e validade quando a caixa chegar. |
| EC-04: Timeout ou falha ao gravar confirmação | Falha de escrita SQLite durante transação de confirmação | O sistema efetua rollback integral garantindo que não existam `PriceEntry` sem `PurchaseDecision` nem lotes duplicados. |
| EC-05: Empate exato entre Loja Única e Cesta Dividida | Ambos somam o mesmo valor final | O sistema prioriza **Loja Única** (menor complexidade operacional e menor risco logístico). |

---

## 12. Segurança e Privacidade

- **Autenticação:** todos os endpoints do simulador e decisões exigem sessão autenticada.
- **Autorização:** sessão única doméstica; o CEP salvo é usado apenas localmente para identificar regras configuradas de frete/retirada.
- **Dados sensíveis:** histórico de compras e CEP ficam armazenados exclusivamente no SQLite local sem envio para APIs externas.
- **Auditoria:** `PurchaseDecision` registra estratégia recomendada vs. escolhida e justificativa de override.

---

## 13. Plano de Rollout

- **Estratégia:** Deploy integrado na V1 após validação dos testes unitários do solver de cesta (loja única vs. dividida, limiar de frete grátis e retirada grátis).
- **Como reverter (rollback):** restaurar snapshot SQLite antes de alterações de schema; decisões gravadas podem ser auditadas via exportação JSON/CSV.
- **Monitoramento pós-deploy:** executar a primeira simulação real da Compra do Mês e verificar se o lote recebido aparece corretamente no painel FEFO e se o valor médio pago foi recalculado.

---

## 14. Open Questions

| # | Pergunta | Impacto | Dono | Prazo |
|---|---------|---------|------|-------|
| OQ-01 | 🟡 ⚠️ ABERTO: Para pedidos com status `PENDENTE_ENTREGA`, deseja um alerta visual na tela inicial lembrando de registrar lote/validade quando o pedido chegar? | Baixo | Ítalo | Antes da implementação |

---

## 15. Decisões Tomadas (Decision Log)

| Decisão | Alternativas consideradas | Racional |
|---------|--------------------------|---------|
| 🟡 Regras de frete editáveis por loja + CEP nas configurações | Scraping de frete em tempo real na V1 | Confirmado pelo usuário; evita bloqueios anti-bot e mantém a simulação previsível e instantânea. |
| 🟡 Desempate automático a favor de Loja Única | Manter cesta dividida em empate | Menor trabalho de checkout e rastreamento de entregas pelo mesmo valor final. |
| 🟡 Confirmação com estado `PENDENTE_ENTREGA` opcional | Obrigar lote/validade no ato do clique de compra | Compras online não informam lote/validade até o recebimento físico da caixa. |

---

## Apêndice

### Referências
- `../prd.md` — PRD do projeto `Minha_Farmarcia`
- `../personas.md` — Passos 6 e 7 da jornada principal

### Histórico de Revisões
| Versão | Data | Autor | Mudanças |
|--------|------|-------|---------|
| 1.0 | 2026-12-22 | reversa-spec-sdd | Criação inicial |

---

## Relatório de Avaliação

```text
============================================================
  SPEC QUALITY REPORT
  Arquivo: _reversa_sdd/sdd/simulador-compra-do-mes.md
============================================================

  SCORE TOTAL: 95.0/100  —  ⭐ Excelente — Pronta para implementação

  BREAKDOWN POR DIMENSÃO:
  Dimensão             Score      Peso     Contribuição
  --------------------------------------------------
  Completude           100%       30%     30.0/pt
  Testabilidade        100%       25%     25.0/pt
  Clareza               75%       20%     15.0/pt
  Escopo               100%       15%     15.0/pt
  Edge Cases           100%       10%     10.0/pt

  ⚠️  MELHORIAS RECOMENDADAS (1):
     ⚠️ Possível contradição entre requisitos — revisar

  ✅ PONTOS FORTES:
     ✅ Seção 1 (Resumo) presente e preenchida
     ✅ Seção 2 (Contexto) presente e preenchida
     ✅ Seção 3 (Goals) presente e preenchida
     ✅ Seção 4 (Non-Goals) presente e preenchida
     ✅ Seção 5 (Usuários) presente e preenchida

============================================================
```
