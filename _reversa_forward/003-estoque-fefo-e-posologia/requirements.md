# Requirements: Estoque por Lote, Validade FEFO, Posologia e Conciliação

> Identificador: `003-estoque-fefo-e-posologia`
> Data: `2026-12-22`
> Pasta da extração reversa: `_reversa_sdd/`
> Confidência: 🟢 CONFIRMADO, 🟡 INFERIDO, 🔴 LACUNA / DÚVIDA

## 1. Resumo executivo

Esta funcionalidade entrega o controle físico de estoque por lote e data de validade segundo a ordenação *First Expired, First Out* (FEFO), os alertas visuais escalonados de vencimento (`30 / 60 / 90 dias`) e estoque mínimo, a baixa automática diária idempotente conforme a posologia (`CONTINUO`, `POR_DIAS` e `CICLO`) e o fluxo de conciliação rápida entre saldo virtual e físico para o gestor familiar. Com isso, o usuário elimina perdas por vencimento no armário e rupturas inesperadas de tratamentos contínuos sem precisar fazer check-in diário de cada dose tomada.

## 2. Contexto a partir do legado

| Fonte | Trecho relevante | Confidência |
|-------|------------------|-------------|
| `_reversa_sdd/prd.md#4-escopo-in` | Define controle de estoque por lote e validade (FEFO), estoque mínimo, baixa automática diária por posologia (contínuo, por dias ou ciclos) e aprendizado de consumo real. | 🟡 |
| `_reversa_sdd/prd.md#5-não-objetivos-out` | Exclui alarmes sonoros, notificações push e check-in obrigatório de cada dose tomada. | 🟡 |
| `_reversa_sdd/addenda/001-acesso-pwa-e-backup.md#resumo-da-entrega` | Confirma `AppConfig` com limiares de validade (`30/60/90 dias`), registro de backup extensível e sessão única autenticada. | 🟡 |
| `_reversa_sdd/addenda/002-perfis-e-receitas.md#resumo-da-entrega` | Confirma os modelos `Profile` e `Item` (com `minStockUnits` e `/itens/[id]`) sobre os quais os lotes e posologias se ancoram. | 🟡 |
| `_reversa_sdd/sdd/estoque-fefo-e-posologia.md#6-requisitos-funcionais` | Especifica `RF-01` a `RF-10`, entidades `StockLot`, `DosageRegimen`, `StockMovement`, casos de borda e pergunta aberta `OQ-01`. | 🟡 |

## 3. Personas e cenários de uso

| Persona | Objetivo | Cenário-chave |
|---------|----------|---------------|
| Gestor Familiar Self-Hosted | Evitar vencimento de caixas e faltas inesperadas de tratamentos | O usuário cadastra lotes com validade, configura a posologia do item e acompanha pelo painel inicial os alertas `30/60/90d`, o lote prioritário FEFO e a cobertura restante em dias. |
| Gestor Familiar Self-Hosted | Manter o saldo virtual alinhado ao armário sem check-in diário | Ao perceber diferença física na caixa, o usuário informa a contagem real em até `15s` na Conciliação Rápida e o sistema ajusta os lotes FEFO mantendo rastreabilidade. |

## 4. Regras de negócio novas ou alteradas

1. **RN-01:** O consumo e a conciliação negativa de estoque seguem estritamente a ordenação FEFO (`expiryDate ASC`, desempate por `createdAt ASC`) apenas sobre lotes com status `ATIVO` e `remainingQuantity > 0`. 🟡
   - Origem no legado: `_reversa_sdd/sdd/estoque-fefo-e-posologia.md#61-requisitos-principais`
   - Tipo: nova
2. **RN-02:** Lotes com validade expirada (`status = VENCIDO`) nunca sofrem baixa automática nem são contabilizados no saldo válido; permanecem visíveis com destaque vermelho até descarte manual consciente (`DESCARTADO`). 🟡
   - Origem no legado: `_reversa_sdd/sdd/estoque-fefo-e-posologia.md#61-requisitos-principais`
   - Tipo: nova
3. **RN-03:** A baixa automática diária é idempotente por `(regimenId, referenceDate)` no fuso horário configurado (`America/Sao_Paulo` por padrão) e recupera dias pendentes em ordem cronológica caso o servidor tenha permanecido desligado. 🟡
   - Origem no legado: `_reversa_sdd/sdd/estoque-fefo-e-posologia.md#61-requisitos-principais`
   - Tipo: nova
4. **RN-04:** Todo movimento de estoque (`ENTRADA`, `BAIXA_AUTO`, `BAIXA_MANUAL`, `CONCILIACAO`, `DESCARTE`) é registrado de forma imutável (*append-only*) em `StockMovement`, preservando trilha completa de auditoria. 🟡
   - Origem no legado: `_reversa_sdd/sdd/estoque-fefo-e-posologia.md#12-segurança-e-privacidade`
   - Tipo: nova
5. **RN-05:** Alterações na posologia preservam intactos os movimentos já consumidos anteriormente e passam a valer a partir da nova `startDate`. 🟡
   - Origem no legado: `_reversa_sdd/sdd/estoque-fefo-e-posologia.md#11-edge-cases-e-tratamento-de-erros`
   - Tipo: nova

## 5. Requisitos Funcionais

| ID | Requisito | Prioridade | Critério de aceite | Confidência |
|----|-----------|------------|--------------------|-------------|
| RF-01 | Permitir cadastrar, editar e dar baixa manual (`BAIXA_MANUAL` ou `DESCARTE`) em lotes (`StockLot`) vinculados a um `Item`, contendo `lotCode` opcional, `expiryDate`, `initialQuantity`, `remainingQuantity`, `unitCost` opcional e `status` (`ATIVO`, `ESGOTADO`, `VENCIDO`, `DESCARTADO`). | Must | Item aceita `>= 2` lotes simultâneos com validades distintas e exibe saldo consolidado apenas dos lotes `ATIVO`. | 🟡 |
| RF-02 | Ordenar e consumir lotes sempre em ordem FEFO (`expiryDate ASC`, desempate `createdAt ASC`), destacando o lote prioritário de uso no detalhe do item e nos alertas. | Must | Com Lote A (`2027-02-01`, `10` un) e Lote B (`2027-08-01`, `30` un), baixa de `12` un consome `10` de A (`ESGOTADO`) e `2` de B (`28` restantes). | 🟡 |
| RF-03 | Classificar alertas de validade usando os limiares de `AppConfig` (`<= 0 dias` = `VENCIDO`, `1–30d` = `CRITICO`, `31–60d` = `ATENCAO`, `61–90d` = `INFORMATIVO`, `> 90d` = `OK`) e sinalizar **Estoque Mínimo** quando `saldo_ativo <= item.minStockUnits`. | Must | Alterar `expiryDate` ou limiares em `AppConfig` recalcula imediatamente a classificação de alerta e a exibição no painel. | 🟡 |
| RF-04 | Calcular cobertura estimada em dias (`saldo_ativo / consumo_medio_diario`) suportando doses fracionárias (até `3` casas decimais) e posologias (`DosageRegimen`) nos modos `CONTINUO`, `POR_DIAS` (`startDate` + `durationDays`) e `CICLO` (`daysOn` / `daysOff` a partir de `startDate`). | Must | Testes unitários validam consumo diário exato em `CONTINUO`, encerramento após `durationDays` em `POR_DIAS` e `0` baixa nos dias OFF de `CICLO`. | 🟡 |
| RF-05 | Executar rotina de baixa automática diária idempotente com virada à `00:00` no fuso `TZ` (`America/Sao_Paulo` por padrão), via gatilho *lazy* na primeira requisição autenticada do dia e endpoint autenticado pronto para cron/n8n, gravando chave única `(regimenId, referenceDate)` em `StockMovement` e recuperando dias em atraso em ordem cronológica. | Must | Executar a rotina `3` vezes no mesmo dia gera exatamente `1` baixa por posologia ativa; após `3` dias sem execução, recupera as `3` datas pendentes sem duplicar. | 🟢 |
| RF-06 | Bloquear baixa automática sobre lotes `VENCIDO` e limitar o consumo ao saldo válido disponível (mínimo `0`, nunca negativo), sinalizando alerta de ruptura quando houver déficit. | Must | Lote vencido não é abatido automaticamente; quando `dosePerDay = 2` e há apenas `1` un válida, consome `1`, marca `ESGOTADO` e mantém saldo `0`. | 🟡 |
| RF-07 | Oferecer fluxo de **Conciliação Rápida** em até `1` toque a partir do card/detalhe, recebendo a quantidade física contada (`>= 0`), calculando o delta (`físico - virtual`), ajustando lotes FEFO (ou o lote ativo mais recente em ajuste positivo) e gravando `StockMovement` (`CONCILIACAO`). | Must | Contagem física divergente atualiza o saldo imediatamente, rejeita valores negativos (`400`) e registra o movimento para calibração. | 🟡 |
| RF-08 | Exibir e filtrar no painel inicial (`/`) e no catálogo (`/itens`) os alertas consolidados por severidade (`VENCIDO`, `CRITICO`, `ATENCAO`, `INFORMATIVO`, `ESTOQUE_MINIMO`) e por perfil familiar. | Must | Filtros combinados exibem exatamente os itens e lotes em risco sem ocultar o lote que originou o alerta. | 🟡 |
| RF-09 | Calcular a taxa efetiva sugerida de consumo (`effectiveDailyRate`) ponderando a posologia teórica com conciliações dos últimos `90 dias` e, quando houver divergência `> 15%`, exibir sugestão com confirmação em `1` clique no card/detalhe do item sem alterar automaticamente a posologia ativa. | Should | Divergência `> 15%` exibe sugestão acionável em `1` clique; somente após confirmação explícita do usuário a `effectiveDailyRate` é atualizada no cálculo de cobertura. | 🟢 |

## 6. Requisitos Não Funcionais

| Tipo | Requisito | Evidência ou justificativa | Confidência |
|------|-----------|----------------------------|-------------|
| Confiabilidade | `100%` das alterações de saldo e gravações de `StockMovement` devem ocorrer dentro de transações atômicas SQLite (`prisma.$transaction`) e as novas entidades devem integrar o registro de backup (`BACKUP_ENTITIES`). | `_reversa_sdd/sdd/estoque-fefo-e-posologia.md#7-requisitos-não-funcionais` e `_reversa_sdd/addenda/002-perfis-e-receitas.md` | 🟡 |
| Precisão Numérica | Suporte a doses fracionárias com até `3` casas decimais (`0.5`, `1.25`) sem arredondamento prematuro. | `_reversa_sdd/sdd/estoque-fefo-e-posologia.md#7-requisitos-não-funcionais` | 🟡 |
| Desempenho | Rotina diária de baixa processa até `500` itens em `<= 2s` no ambiente local e respeita o fuso horário configurado (`TZ`, padrão `America/Sao_Paulo`). | `_reversa_sdd/sdd/estoque-fefo-e-posologia.md#7-requisitos-não-funcionais` | 🟡 |
| Segurança | Todos os endpoints `/api/lots*`, `/api/regimens*` e `/api/stock/*` exigem sessão autenticada (`401` se ausente). | `_reversa_sdd/sdd/estoque-fefo-e-posologia.md#12-segurança-e-privacidade` | 🟡 |

## 7. Critérios de Aceitação

```gherkin
Cenário: Consumo FEFO entre múltiplos lotes (RF-01, RF-02, RN-01)
  Dado um item com Lote A (validade 2027-02-01, 10 unidades) e Lote B (validade 2027-08-01, 30 unidades)
  Quando ocorre uma baixa diária ou manual de 12 unidades
  Então o sistema consome 10 unidades do Lote A marcando-o como ESGOTADO
  E consome 2 unidades do Lote B mantendo 28 unidades restantes

Cenário: Idempotência da baixa diária e bloqueio de lote vencido (RF-05, RF-06, RN-02, RN-03)
  Dado uma posologia CONTINUO de 1 unidade/dia e um lote já VENCIDO com 5 unidades
  Quando a rotina de baixa diária é executada 3 vezes na mesma data de referência
  Então o lote VENCIDO permanece intacto com 5 unidades
  E no máximo 1 movimento BAIXA_AUTO é registrado para aquela data de referência

Cenário: Rejeição de contagem negativa na conciliação (RF-07)
  Dado um usuário autenticado acessando a Conciliação Rápida de um item
  Quando informa quantidade física igual a -2
  Então a API retorna HTTP 400 sem alterar o saldo do estoque
```

## 8. Prioridade MoSCoW

| Item | MoSCoW | Justificativa |
|------|--------|---------------|
| RF-01 a RF-08 | Must | Núcleo operacional do controle de lotes FEFO, alertas de validade, baixa automática idempotente e conciliação rápida. |
| RF-09 | Should | Calibração da taxa efetiva de consumo (`effectiveDailyRate`) melhora a precisão da cobertura e alimenta a Compra do Mês. |
| RNF de Confiabilidade e Segurança | Must | Garante consistência transacional no SQLite, backup completo e proteção por sessão autenticada. |

## 9. Esclarecimentos

### Sessão 2026-12-22

- **Q:** (OQ-01 — `RF-09`) Quando a conciliação rápida detectar divergência `> 15%` entre a posologia teórica e o consumo real nos últimos 90 dias, como deve funcionar o ajuste de `effectiveDailyRate`?
  **R:** Exibir sugestão com confirmação em `1` clique no card/detalhe do item (sem alteração silenciosa/automática), preservando o controle explícito do usuário e gerando sinal limpo de decisão.
- **Q:** (Gatilho diário — `RF-05`) Como deve operar a virada diária e o gatilho da baixa automática por posologia?
  **R:** Virada à `00:00` no fuso `TZ` (`America/Sao_Paulo` por padrão), com execução *lazy* automática na primeira requisição autenticada do dia e endpoint autenticado pronto para cron/n8n.

## 10. Lacunas

Nenhuma lacuna aberta.

## 11. Histórico de alterações

| Data | Alteração | Autor |
|------|-----------|-------|
| 2026-12-22 | Versão inicial gerada por `/reversa-requirements` a partir de `_reversa_sdd/sdd/estoque-fefo-e-posologia.md` | reversa |
| 2026-12-22 | Esclarecimentos integrados por `/reversa-clarify` (`OQ-01` e gatilho diário `00:00` `TZ`) | reversa |
