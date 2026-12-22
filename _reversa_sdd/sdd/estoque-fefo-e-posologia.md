# Spec: Estoque por Lote, Validade FEFO, Posologia e Conciliação

> Selo 🟡 PLANEJADO em todos os itens. Fonte primária: `../prd.md`.

**Versão:** 1.0
**Status:** Rascunho
**Autor:** reversa-spec-sdd
**Data:** 2026-12-22
**Reviewers:** Ítalo

---

## 1. Resumo

🟡 Este componente controla o estoque físico por lote e data de validade seguindo a ordenação **FEFO** (*First Expired, First Out*), gera alertas visuais escalonados de vencimento (`30 / 60 / 90 dias`) e de estoque mínimo, executa baixa automática diária idempotente conforme a posologia (contínuo, por dias ou ciclos) e oferece fluxo de conciliação rápida entre saldo virtual e físico.

---

## 2. Contexto e Motivação

**Problema:**
🟡 Medicamentos vencem no armário por falta de visibilidade sobre qual caixa usar primeiro e acabam de surpresa quando não há cálculo confiável de duração. Como o usuário optou por não fazer check-in diário de tomada, a baixa automática por posologia precisa ser acompanhada de conciliação simples para evitar descolamento entre saldo virtual e realidade.

**Evidências:**
🟡 Métrica de `0` unidades perdidas por vencimento no trimestre (`ideation.md`), Premissa 3 (`divergência entre baixa automática e consumo real`) e janela padrão confirmada pelo usuário (`30 dias` crítico / vermelho, `60 dias` atenção / amarelo, `90 dias` informativo).

**Por que agora:**
🟡 O saldo restante em dias alimenta diretamente os alertas da tela inicial e a lista de itens sugeridos pelo simulador **Compra do Mês**.

---

## 3. Goals (Objetivos)

- [ ] 🟡 G-01: Controlar múltiplos lotes por item com validade, saldo remanescente e priorização automática FEFO.
- [ ] 🟡 G-02: Alertar visualmente lotes vencidos, críticos (`<= 30 dias`), em atenção (`<= 60 dias`), informativos (`<= 90 dias`) e itens abaixo do estoque mínimo.
- [ ] 🟡 G-03: Executar baixa automática diária idempotente conforme regras de posologia (`CONTINUO`, `POR_DIAS`, `CICLO`) sem exigir check-in diário.
- [ ] 🟡 G-04: Oferecer conciliação rápida do saldo físico com registro de divergência para calibrar a taxa real de consumo.

**Métricas de sucesso:**
| Métrica | Baseline atual | Target | Prazo |
|---------|---------------|--------|-------|
| 🟡 Unidades perdidas por vencimento no trimestre | 🟡 Sem medição estruturada | 🟡 `0` unidades | 🟡 3 meses |
| 🟡 Idempotência da baixa diária (execuções duplicadas na mesma data) | 🟡 Inexistente | 🟡 `0` baixas duplicadas | 🟡 V1 |
| 🟡 Tempo para conciliar o saldo físico de um item no PWA | 🟡 Manual em planilha | 🟡 `<= 15s` | 🟡 V1 |

---

## 4. Non-Goals (Fora do Escopo)

- 🟡 NG-01: Alarmes sonoros, notificações push ou lembretes de horário de tomada.
- 🟡 NG-02: Check-in obrigatório de cada dose tomada pelo usuário.
- 🟡 NG-03: Controle de temperatura de armazenamento ou leitura de QR Code de rastreabilidade ANVISA/SNCM na V1.
- 🟡 NG-04: Previsão epidemiológica ou ajuste automático de dose clínica (a calibração ajusta apenas a taxa média de consumo real do estoque para fins de planejamento de compra).

---

## 5. Usuários e Personas

**Usuário primário:** 🟡 **Gestor Familiar Self-Hosted** — confere o armário pelo celular ou desktop em poucos toques, precisa saber qual caixa consumir primeiro e conciliar diferenças quando houve esquecimento ou alteração médica de dose.

**Jornada atual (sem a feature):**
🟡 Abre caixas sem olhar validade, esquece lotes antigos no fundo do armário e só descobre falta de medicamento contínuo nos últimos `2` ou `3` dias.

**Jornada futura (com a feature):**
1. 🟡 O usuário cadastra um novo lote com quantidade e data de validade (ou dá entrada via compra confirmada).
2. 🟡 O usuário define a posologia (ex.: `1 comp/dia` contínuo, `2 comp/dia` por `7 dias`, ou ciclo `21 dias ON / 7 dias OFF`).
3. 🟡 O sistema realiza a baixa automática diária sempre no lote mais próximo do vencimento (FEFO).
4. 🟡 Ao notar diferença física no armário, o usuário informa o saldo contado na conciliação rápida e o sistema ajusta os lotes e registra o evento.

---

## 6. Requisitos Funcionais

### 6.1 Requisitos Principais

| ID | Requisito | Prioridade | Critério de Aceite |
|----|-----------|-----------|-------------------|
| RF-01 | 🟡 O sistema deve permitir cadastrar, editar e dar baixa manual (descarte/doação/consumo avulso) em lotes (`StockLot`) contendo `item_id`, `lot_code` (opcional), `expiry_date`, `initial_quantity`, `remaining_quantity`, `unit_cost` (opcional) e `status` (`ATIVO`, `ESGOTADO`, `VENCIDO`, `DESCARTADO`). | Must | Item aceita `>= 2` lotes simultâneos com validades distintas e exibe soma consolidada apenas dos lotes `ATIVO`. |
| RF-02 | 🟡 O sistema deve ordenar e consumir lotes sempre em ordem **FEFO** (`expiry_date ASC`, desempate por `created_at ASC`), destacando visualmente o lote prioritário de uso no card do item. | Must | Com Lote A (`2027-02-01`, `10` un) e Lote B (`2027-08-01`, `30` un), uma baixa de `12` unidades consome `10` de A (`ESGOTADO`) e `2` de B (`28` restantes). |
| RF-03 | 🟡 O sistema deve classificar alertas de validade usando os limiares globais de `AppConfig` (padrão: `<= 0 dias` = `VENCIDO`, `1–30 dias` = `CRITICO`/vermelho, `31–60 dias` = `ATENCAO`/amarelo, `61–90 dias` = `INFORMATIVO`, `> 90 dias` = `OK`). | Must | Alterar `expiry_date` ou limiares em `AppConfig` recalcula imediatamente a classificação e o filtro de alertas. |
| RF-04 | 🟡 O sistema deve calcular a cobertura estimada em dias (`saldo_ativo / consumo_medio_diario`) e sinalizar alerta de **Estoque Mínimo** quando `saldo_ativo <= min_stock_units` ou quando a cobertura projetada cair abaixo do limiar de alerta do item. | Must | Para item com `10` unidades e consumo `1/dia`, exibe cobertura de `10 dias` e alerta quando `min_stock_units >= 10`. |
| RF-05 | 🟡 O sistema deve suportar posologia (`DosageRegimen`) nos modos: `CONTINUO` (dose diária fixa ou fração, ex.: `0,5 comp/dia`), `POR_DIAS` (duração definida por `start_date` e `duration_days`) e `CICLO` (`days_on` ativo seguido de `days_off` pausa a partir de `start_date`). | Must | Testes unitários validam consumo exato em cada modo, incluindo dias de pausa (`0` baixa) em `CICLO` e encerramento após `duration_days` em `POR_DIAS`. |
| RF-06 | 🟡 O sistema deve executar a rotina de baixa automática diária de forma idempotente (via job interno no servidor e trigger *lazy* na primeira requisição autenticada do dia caso o contêiner tenha ficado desligado), gravando `reference_date` única por `(regimen_id, reference_date)` em `StockMovement`. | Must | Executar a rotina `3` vezes no mesmo dia produz exatamente `1` movimento de baixa por posologia ativa; após `3` dias de servidor desligado, recupera as `3` baixas em ordem cronológica. |
| RF-07 | 🟡 O sistema deve oferecer ação de **Conciliação Rápida** onde o usuário informa a quantidade física real contada; o sistema calcula o delta (`físico - virtual`), ajusta o(s) lote(s) em ordem FEFO (ou cria ajuste positivo no lote mais recente), e grava `StockMovement` do tipo `CONCILIACAO` com timestamp e motivo opcional. | Must | Divergência de `-3` unidades reduz `3` do lote FEFO, atualiza imediatamente a cobertura estimada e registra o delta para aprendizado contínuo. |
| RF-08 | 🟡 O sistema deve bloquear a baixa automática de lotes com status `VENCIDO` (preservando-os destacados para descarte manual consciente) e emitir aviso se o saldo de lotes válidos for insuficiente para o consumo do dia. | Must | Lote vencido não é abatido automaticamente; saldo de lotes válidos vai a `0` (nunca negativo) e gera alerta de ruptura. |
| RF-09 | 🟡 O sistema deve permitir visualizar e filtrar o painel principal por severidade de alerta (Vencido, Crítico `<= 30d`, Atenção `<= 60d`, Informativo `<= 90d`, Estoque Mínimo) e por perfil familiar. | Must | Filtros combinados refletem exatamente os itens em risco sem ocultar o lote que disparou o alerta. |
| RF-10 | 🟡 O sistema deve calcular a taxa efetiva de consumo (`effective_daily_rate`) ponderando a posologia teórica com eventuais conciliações registradas nos últimos `90 dias`, sinalizando quando o consumo real divergir em `> 15%` do previsto. | Should | Histórico de conciliações positivas/negativas ajusta a projeção de cobertura sem sobrescrever a posologia original configurada pelo usuário. |

### 6.2 Fluxo Principal (Happy Path)

1. O usuário abre um item cadastrado e adiciona um novo lote com código opcional, validade `2027-03-15` e quantidade `60`.
2. O usuário configura a posologia `CONTINUO` de `2` comprimidos por dia e estoque mínimo de `14` unidades.
3. No dia seguinte (via rotina agendada ou primeiro acesso), o sistema identifica que não existe baixa registrada para a `reference_date` atual.
4. O sistema seleciona o lote `ATIVO` com menor `expiry_date` (FEFO), abate `2` unidades e grava `StockMovement` (`BAIXA_AUTO`).
5. O painel exibe saldo `58` unidades, cobertura de `29 dias` e badge de validade conforme os limiares `30/60/90 dias`.
6. Caso o usuário conte `55` unidades no armário, ele aciona **Conciliar**, digita `55`, confirma, e o sistema registra ajuste de `-3` unidades (`CONCILIACAO`).
7. Resultado: estoque, alertas e cobertura atualizados com rastreabilidade completa de movimentações.

### 6.3 Fluxos Alternativos

**Fluxo Alternativo A — Uso eventual / sem posologia:**
1. O usuário cadastra um item de `Uso Geral` (ex.: analgésico) sem posologia ativa.
2. O sistema mantém o controle FEFO e alertas de validade/estoque mínimo sem executar baixa automática diária; baixas ocorrem manualmente ou por conciliação.

**Fluxo Alternativo B — Contêiner desligado por múltiplos dias:**
1. O servidor UmbrelOS permanece desligado por `4` dias.
2. Ao religar e processar a rotina diária, o sistema identifica as `4` datas pendentes desde `last_deducted_date` e executa as baixas cronologicamente usando uma transação SQLite idempotente.

---

## 7. Requisitos Não-Funcionais

| ID | Requisito | Valor alvo | Observação |
|----|-----------|-----------|------------|
| RNF-01 | Confiabilidade | `100%` de transações atômicas (SQLite `$transaction`) | Evitar saldo inconsistente em falhas de IO |
| RNF-02 | Precisão numérica | Suporte a doses fracionárias (até `3` casas decimais, ex.: `0.5` comp ou `1.25 mL`) | Evitar arredondamento prematuro de dose diária |
| RNF-03 | Performance | Rotina diária processa `500` itens em `<= 2s` | Execução local sem travar requisições da UI |
| RNF-04 | Fuso horário | Cálculo de `reference_date` no timezone configurado (`TZ`, padrão `America/Sao_Paulo`) | Evitar baixa em dia errado por UTC |

---

## 8. Design e Interface

**Componentes afetados:** Painel principal `/`, detalhe do item `/itens/[id]` (aba Lotes & Posologia), modal/drawer de Conciliação Rápida, endpoints `/api/lots`, `/api/regimens`, `/api/stock/reconcile`, `/api/stock/run-daily-deduction`.

**Comportamento esperado:**
- Card do item exibe saldo total válido, cobertura em dias, lote prioritário FEFO e barra/badge colorida de validade (vermelho `<= 30d`, amarelo `31–60d`, azul/neutro `61–90d`).
- Ação **Conciliar** acessível em `1` toque a partir do card no celular.
- Histórico cronológico de movimentações (`ENTRADA`, `BAIXA_AUTO`, `BAIXA_MANUAL`, `CONCILIACAO`, `DESCARTE`) visível no detalhe do item.

**Estados da UI:**
- Estado vazio: se o item não tiver lotes cadastrados, exibe botão para adicionar primeiro lote e aviso de sem saldo.
- Estado de carregamento: spinner no botão de conciliação/baixa manual enquanto a transação conclui.
- Estado de erro: mensagem clara se quantidade informada for negativa, data inválida ou ocorrer conflito de transação.
- Estado de sucesso: atualização otimista/imediata dos saldos e badge de confirmação com delta aplicado.

---

## 9. Modelo de Dados

**Entidades novas ou modificadas:**

```
StockLot {
  id: string (cuid/uuid)
  item_id: string (FK Item)
  lot_code: string | null
  expiry_date: date
  initial_quantity: float
  remaining_quantity: float
  unit_cost: float | null        // custo unitário da entrada, opcional
  source_purchase_id: string | null
  status: enum (ATIVO, ESGOTADO, VENCIDO, DESCARTADO)
  created_at: datetime
  updated_at: datetime
}

DosageRegimen {
  id: string (cuid/uuid)
  item_id: string (FK Item)
  mode: enum (CONTINUO, POR_DIAS, CICLO)
  dose_per_day: float            // ex.: 1.0, 0.5, 2.0
  start_date: date
  duration_days: int | null      // usado em POR_DIAS
  days_on: int | null            // usado em CICLO
  days_off: int | null           // usado em CICLO
  effective_daily_rate: float | null // calibrado via conciliação
  last_deducted_date: date | null
  is_active: boolean
  created_at: datetime
}

StockMovement {
  id: string (cuid/uuid)
  item_id: string (FK Item)
  lot_id: string | null (FK StockLot)
  regimen_id: string | null (FK DosageRegimen)
  type: enum (ENTRADA, BAIXA_AUTO, BAIXA_MANUAL, CONCILIACAO, DESCARTE)
  quantity_delta: float          // positivo para entrada, negativo para saída
  reference_date: date | null    // chave de idempotência para BAIXA_AUTO
  reason: string | null
  created_at: datetime
  // Índice único parcial: (regimen_id, reference_date) quando type == BAIXA_AUTO
}
```

**Migrações necessárias:** Sim — criar `StockLot`, `DosageRegimen` e `StockMovement` com índices em `(item_id, expiry_date)` e unicidade de baixa diária.

---

## 10. Integrações e Dependências

| Dependência | Tipo | Impacto se indisponível |
|-------------|------|------------------------|
| `perfis-e-receitas` (`Item`, `Profile`) | Obrigatória | Não é possível associar lotes ou posologias sem item cadastrado |
| `acesso-pwa-e-backup` (`AppConfig`) | Obrigatória | Fornece os limiares padrão `30/60/90 dias` e timezone do ambiente |
| `simulador-compra-do-mes` (consumidor) | Opcional | Consome saldos e coberturas para sugerir itens da Compra do Mês |

---

## 11. Edge Cases e Tratamento de Erros

| Cenário | Trigger | Comportamento esperado |
|---------|---------|----------------------|
| EC-01: Execução simultânea da rotina diária | Cron e requisição web disparam baixa no mesmo instante | O sistema usa restrição única `(regimen_id, reference_date)` e transação SQLite; segunda tentativa ignora duplicata sem erro ao usuário. |
| EC-02: Saldo insuficiente durante baixa automática | `dose_per_day = 2` e restam apenas `1` unidade em lotes válidos | O sistema consome `1`, marca o lote como `ESGOTADO`, mantém saldo em `0` (nunca negativo) e gera alerta de ruptura com déficit pendente de `1`. |
| EC-03: Todos os lotes restantes estão vencidos | `expiry_date < hoje` para todos os lotes com `remaining_quantity > 0` | O sistema marca lotes como `VENCIDO`, interrompe baixa automática sobre eles e exibe alerta vermelho pedindo descarte/reposição. |
| EC-04: Conciliação com valor negativo ou não numérico | Usuário digita `-5` ou texto na conciliação rápida | O sistema rejeita com HTTP `400` e mensagem de validação exigindo número `>= 0`. |
| EC-05: Alteração de posologia no meio do mês | Usuário troca de `1/dia` para `2/dia` | O sistema encerra ou atualiza `start_date` mantendo intacto o histórico de `StockMovement` já consumido antes da mudança. |
| EC-06: Falha de escrita no SQLite durante baixa em lote | Timeout/lock temporário no banco | O sistema faz rollback integral da transação daquele item e tenta novamente no próximo ciclo sem perder o dia de referência. |

---

## 12. Segurança e Privacidade

- **Autenticação:** todos os endpoints `/api/lots`, `/api/regimens` e `/api/stock/*` exigem sessão autenticada.
- **Autorização:** sessão única doméstica; trigger interno de baixa diária não aceita chamadas externas não autenticadas.
- **Dados sensíveis:** posologias e medicamentos de uso contínuo ficam exclusivamente no SQLite local em `/app/data`.
- **Auditoria:** `StockMovement` funciona como trilha append-only de entradas, baixas, descartes e conciliações.

---

## 13. Plano de Rollout

- **Estratégia:** Deploy integrado na V1 junto ao catálogo de itens e painel inicial.
- **Como reverter (rollback):** desativar a rotina automática via variável `AUTO_DEDUCT_ENABLED=false` (se necessário pausar baixas) ou restaurar snapshot de `/app/data/minha-farmacia.db`.
- **Monitoramento pós-deploy:** conferir nos primeiros `7 dias` se cada posologia gera exatamente `1` registro `BAIXA_AUTO` por dia e validar o primeiro ciclo de conciliação física.

---

## 14. Open Questions

| # | Pergunta | Impacto | Dono | Prazo |
|---|---------|---------|------|-------|
| OQ-01 | 🟡 ⚠️ ABERTO: Deseja que o ajuste da `effective_daily_rate` via conciliação seja aplicado automaticamente após `2` divergências ou apenas exibido como sugestão para confirmação em `1` clique? | Médio | Ítalo | Antes da implementação |

---

## 15. Decisões Tomadas (Decision Log)

| Decisão | Alternativas consideradas | Racional |
|---------|--------------------------|---------|
| 🟡 Janela de validade padrão `30 / 60 / 90 dias` | `15 / 30 / 60` ou sem padrão | Confirmado pelo usuário; dá margem realista para recomprar itens de uso contínuo sem gerar fadiga de alerta. |
| 🟡 Baixa diária híbrida (agendada + trigger *lazy* autenticado) | Apenas cron externo | Garante recuperação automática mesmo se o UmbrelOS for reiniciado ou ficar desligado no horário do job. |
| 🟡 Log `StockMovement` separado do saldo atual do lote | Apenas sobrescrever `remaining_quantity` | Garante rastreabilidade, idempotência diária e base de dados para aprendizado do consumo real. |

---

## Apêndice

### Referências
- `../prd.md` — PRD do projeto `Minha_Farmarcia`
- `../ideation.md` — Premissa 3 (conciliação rápida) e métrica de desperdício zero

### Histórico de Revisões
| Versão | Data | Autor | Mudanças |
|--------|------|-------|---------|
| 1.0 | 2026-12-22 | reversa-spec-sdd | Criação inicial |

---

## Relatório de Avaliação

```text
============================================================
  SPEC QUALITY REPORT
  Arquivo: _reversa_sdd/sdd/estoque-fefo-e-posologia.md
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
