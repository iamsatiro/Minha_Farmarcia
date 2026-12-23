# Requirements: Simulador "Compra do Mês" e Aprendizado Contínuo

> Identificador: `006-simulador-compra-do-mes`
> Data: `2026-12-22`
> Pasta da extração reversa: `_reversa_sdd/`
> Confidência: 🟢 CONFIRMADO, 🟡 INFERIDO, 🔴 LACUNA / DÚVIDA

## 1. Resumo executivo

Esta funcionalidade entrega o simulador **Compra do Mês** e o painel de aprendizado contínuo do **Minha Farmácia**: sugere automaticamente os itens necessários para o horizonte escolhido (`30`, `60` ou `90 dias`), compara matematicamente **Melhor Loja Única** vs. **Melhor Cesta Dividida** somando frete fixo, faixa de frete grátis e retirada grátis por CEP, gera links diretos de compra manual, confirma pedidos gravando `PurchaseDecision`, `PriceEntry` (`PAGO`) e `StockLot` em transação única e sinaliza o **melhor momento de compra** (`COMPRAR_AGORA`, `BOM_PRECO`, `AGUARDAR`).

## 2. Contexto a partir do legado

| Fonte | Trecho relevante | Confidência |
|-------|------------------|-------------|
| `_reversa_sdd/prd.md#4-escopo-in` | Define simulador "Compra do Mês" (loja única vs. dividida com frete/retirada por CEP), registro de decisões e melhor momento de compra. | 🟡 |
| `_reversa_sdd/prd.md#5-não-objetivos-out` | Exclui checkout automático e cálculo dinâmico de frete por scraping ao vivo na V1. | 🟡 |
| `_reversa_sdd/addenda/001-acesso-pwa-e-backup.md#resumo-da-entrega` | Confirma `AppConfig.defaultCep` e backup extensível. | 🟢 |
| `_reversa_sdd/addenda/003-estoque-fefo-e-posologia.md#resumo-da-entrega` | Confirma `StockLot`, `DosageRegimen`, cobertura em dias e `minStockUnits`. | 🟢 |
| `_reversa_sdd/addenda/004-historico-precos-e-cotacoes.md#resumo-da-entrega` | Confirma `Store` (frete padrão, frete grátis, retirada) e `PriceEntry` (`PAGO` vs `COTACAO`). | 🟢 |
| `_reversa_sdd/addenda/005-comparador-dosagens-e-vitaminas.md#resumo-da-entrega` | Confirma `ApprovedCombination` para inclusão opcional na cesta. | 🟢 |
| `_reversa_sdd/sdd/simulador-compra-do-mes.md#6-requisitos-funcionais` | Especifica `RF-01` a `RF-08`, entidades `PurchaseDecision`, `PurchaseDecisionItem` e `OQ-01`. | 🟡 |

## 3. Personas e cenários de uso

| Persona | Objetivo | Cenário-chave |
|---------|----------|---------------|
| Gestor Familiar Self-Hosted | Minimizar o gasto total mensal incluindo frete | O usuário abre `/compra-do-mes`, confere os itens sugeridos para `30 dias`, ativa retirada grátis nas farmácias locais e compara Loja Única vs. Cesta Dividida antes de comprar. |
| Gestor Familiar Self-Hosted | Registrar compras e saber quando antecipar ou aguardar | O usuário confirma a compra realizada (inclusive com status `PENDENTE_ENTREGA` para pedidos online) e acompanha sinais `COMPRAR_AGORA`, `BOM_PRECO` ou `AGUARDAR`. |

## 4. Regras de negócio novas ou alteradas

1. **RN-01:** O frete por loja aplica `R$ 0,00` quando retirada grátis está ativada na simulação ou quando `subtotalLoja >= store.freeShippingThresholdBrl`; caso contrário aplica `store.defaultShippingBrl` (ou override manual informado na simulação). 🟡
   - Origem no legado: `_reversa_sdd/sdd/simulador-compra-do-mes.md#61-requisitos-principais`
   - Tipo: nova
2. **RN-02:** Em caso de empate exato entre **Loja Única** e **Cesta Dividida**, o simulador prioriza **Loja Única** (menor complexidade operacional e menor risco logístico). 🟡
   - Origem no legado: `_reversa_sdd/sdd/simulador-compra-do-mes.md#11-edge-cases-e-tratamento-de-erros`
   - Tipo: nova
3. **RN-03:** A confirmação de compra executa dentro de `prisma.$transaction`, gravando `PurchaseDecision`, `PurchaseDecisionItem`, `PriceEntry` (`entryKind = PAGO`) e, quando já recebido (`RECEBIDO`), os respectivos `StockLot` (`ENTRADA`). 🟡
   - Origem no legado: `_reversa_sdd/sdd/simulador-compra-do-mes.md#61-requisitos-principais`
   - Tipo: nova
4. **RN-04:** Pedidos online confirmados com entrega em trânsito são gravados com `fulfillmentStatus = PENDENTE_ENTREGA` e podem ser recebidos posteriormente informando lote e validade. 🟡
   - Origem no legado: `_reversa_sdd/sdd/simulador-compra-do-mes.md#11-edge-cases-e-tratamento-de-erros`
   - Tipo: nova

## 5. Requisitos Funcionais

| ID | Requisito | Prioridade | Critério de aceite | Confidência |
|----|-----------|------------|--------------------|-------------|
| RF-01 | Sugerir lista inicial da Compra do Mês com todos os itens ativos onde `saldoAtivo <= minStockUnits` ou `coberturaDias < horizonteDias` (padrão `30 dias`), permitindo ajustar quantidades e incluir/remover itens. | Must | Item com `10` dias de cobertura aparece sugerido no horizonte `30d`. | 🟡 |
| RF-02 | Calcular frete por loja usando `AppConfig.defaultCep` como referência, regras de `Store` (`defaultShippingBrl`, `freeShippingThresholdBrl`, `supportsFreePickup`) e overrides manuais de frete ou retirada grátis na simulação. | Must | Loja com frete `R$ 15` e grátis `>= R$ 100` cobra `R$ 15` para subtotal `R$ 80` e `R$ 0` para `R$ 120`. | 🟡 |
| RF-03 | Comparar **Melhor Loja Única** (que cobre `100%` dos itens cotados, ou maior cobertura parcial sinalizada) vs. **Melhor Cesta Dividida Ótima** (minimizando `soma(subtotais) + soma(fretes)`), com desempate a favor de Loja Única. | Must | Se Loja A (`R$ 100` total) vence B (`R$ 45 + 12`) + C (`R$ 48 + 12`) = `R$ 117`, recomenda Loja A com economia de `R$ 17,00`. | 🟡 |
| RF-04 | Permitir incluir combinações pré-aprovadas (`ApprovedCombination`) na simulação quando marcadas pelo usuário, exibindo badge `"Pré-aprovada"`. | Should | Combinação pré-aprovada mais barata aparece como alternativa válida na cesta. | 🟡 |
| RF-05 | Exibir plano de ação agrupado por loja no cenário escolhido com subtotal, frete aplicado, total e links diretos (`rel="noopener noreferrer"`). | Must | Cada item exibe link da última cotação naquela loja ou aviso de link ausente. | 🟡 |
| RF-06 | Confirmar compra (`POST /api/purchases/confirm`) gravando `PurchaseDecision`, `PurchaseDecisionItem`, `PriceEntry` (`PAGO`) e `StockLot` (`RECEBIDO`) ou `PENDENTE_ENTREGA` (exibindo alerta/card discreto em `/` e `/decisoes` com botão rápido `"Registrar recebimento"` para informar lote/validade quando a caixa chegar). | Must | Falha parcial executa rollback integral; recebimento posterior de pedido pendente cria `StockLot` sem duplicar `PriceEntry` e limpa o lembrete. | 🟢 |
| RF-07 | Calcular sinal de **Melhor Momento de Compra** por item (`COMPRAR_AGORA`, `BOM_PRECO`, `AGUARDAR`) combinando cobertura em dias (`<= 15d` força `COMPRAR_AGORA`) e posição do menor preço atual vs. histórico (`<= 90%` da média paga ou percentil `<= 25%`). | Must | Cobertura `10d` → `COMPRAR_AGORA`; `60d` + preço `+15%` → `AGUARDAR`; `45d` + preço `-12%` → `BOM_PRECO`. | 🟡 |
| RF-08 | Exibir painel de aprendizado contínuo (`/decisoes`) com economia acumulada estimada, taxa de aderência às recomendações do simulador e resumo de divergência consumo previsto vs. real. | Should | Painel reflete imediatamente cada nova `PurchaseDecision` confirmada. | 🟡 |

## 6. Requisitos Não Funcionais

| Tipo | Requisito | Evidência ou justificativa | Confidência |
|------|-----------|----------------------------|-------------|
| Desempenho e Determinismo | Solver determinístico responde em `P95 <= 300ms` para até `15` itens e `8` lojas. | `_reversa_sdd/sdd/simulador-compra-do-mes.md#7-requisitos-não-funcionais` | 🟡 |
| Atomicidade e Backup | `100%` das confirmações em `prisma.$transaction`; `purchase_decisions` e `purchase_decision_items` registrados em `BACKUP_ENTITIES`. | `_reversa_sdd/sdd/simulador-compra-do-mes.md#7-requisitos-não-funcionais` | 🟡 |
| Segurança | Todas as rotas `/api/purchase-sim/*`, `/api/purchases/*` e `/api/insights/*` exigem sessão autenticada (`401` se ausente). | `_reversa_sdd/sdd/simulador-compra-do-mes.md#12-segurança-e-privacidade` | 🟡 |

## 7. Critérios de Aceitação

```gherkin
Cenário: Loja Única vence Cesta Dividida por causa do frete (RF-02, RF-03, RN-01)
  Dado Loja A vendendo 2 itens por R$ 100,00 com frete grátis acima de R$ 100,00
  E Loja B (R$ 45,00 + R$ 12,00 frete) + Loja C (R$ 48,00 + R$ 12,00 frete) somando R$ 117,00
  Quando a simulação da Compra do Mês é executada
  Então o sistema recomenda Loja Única (Loja A) com economia de R$ 17,00

Cenário: Confirmação atômica de compra gerando PriceEntry PAGO e StockLot (RF-06, RN-03)
  Dado uma cesta simulada com 1 item na Drogasil
  Quando o usuário confirma a compra como RECEBIDO informando validade 2027-10-01
  Então o sistema grava PurchaseDecision, PriceEntry (PAGO) e StockLot (ENTRADA) na mesma transação

Cenário: Classificação de Melhor Momento de Compra (RF-07)
  Dado um item com cobertura de 10 dias
  Quando os sinais de compra são calculados
  Então o item é classificado como COMPRAR_AGORA
```

## 8. Prioridade MoSCoW

| Item | MoSCoW | Justificativa |
|------|--------|---------------|
| RF-01 a RF-03, RF-05 a RF-07 | Must | Núcleo do simulador de cesta, regras de frete, confirmação atômica e sinal de melhor momento. |
| RF-04 e RF-08 | Should | Inclusão de combinações pré-aprovadas e painel de aprendizado contínuo. |
| RNF de Atomicidade e Backup | Must | Garante consistência entre decisão, preço pago e entrada de lote. |

## 9. Esclarecimentos

### Sessão 2026-12-22

- **Q:** (`OQ-01` — `RF-06`) Quando uma compra online for confirmada com status `PENDENTE_ENTREGA`, como deseja acompanhar o recebimento?
  **R:** Exibir card/alerta discreto na tela inicial (`/`) e em `/decisoes` com botão rápido **"Registrar recebimento (lote/validade)"** até que a entrega seja confirmada.

## 10. Lacunas

Nenhuma lacuna aberta.

## 11. Histórico de alterações

| Data | Alteração | Autor |
|------|-----------|-------|
| 2026-12-22 | Versão inicial gerada por `/reversa-requirements` a partir de `_reversa_sdd/sdd/simulador-compra-do-mes.md` | reversa |
| 2026-12-22 | Esclarecimento integrado por `/reversa-clarify` (`OQ-01`: alerta em `/` e `/decisoes` para `PENDENTE_ENTREGA`) | reversa |
