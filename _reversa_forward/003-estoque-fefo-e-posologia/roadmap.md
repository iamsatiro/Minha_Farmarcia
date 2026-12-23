# Roadmap: Estoque por Lote, Validade FEFO, Posologia e Conciliação

> Identificador: `003-estoque-fefo-e-posologia`
> Data: `2026-12-22`
> Requirements: `_reversa_forward/003-estoque-fefo-e-posologia/requirements.md`
> Confidência: 🟢 CONFIRMADO, 🟡 INFERIDO, 🔴 LACUNA

## 1. Resumo da abordagem

A feature estende o núcleo Prisma/SQLite e as rotas protegidas do Next.js 15 entregues em `001-acesso-pwa-e-backup` e `002-perfis-e-receitas` para gerenciar lotes físicos (`StockLot`), regras de posologia (`DosageRegimen`) e trilha imutável de movimentações (`StockMovement`). Toda mutação de saldo ocorre dentro de `prisma.$transaction` seguindo estritamente a ordem FEFO (`expiryDate ASC, createdAt ASC`). A baixa automática diária vira à `00:00` no fuso `TZ` (`America/Sao_Paulo` por padrão) por meio de gatilho *lazy* na primeira requisição autenticada do dia e de endpoint REST dedicado para cron/n8n, com idempotência garantida por índice único `(regimenId, referenceDate)`. Na interface, o usuário gerencia lotes e posologias em `/itens/[id]`, aciona **Conciliação Rápida** em `1` toque, visualiza alertas `30/60/90d` e de estoque mínimo no painel `/` e confirma em `1` clique sugestões de calibração da taxa efetiva de consumo.

## 2. Princípios aplicados

| Princípio | Como a feature se relaciona | Status |
|-----------|------------------------------|--------|
| Self-hosted local-first | Todos os lotes, posologias e movimentações ficam no SQLite local (`/app/data`) e entram no backup JSON/CSV. | respeita |
| Segurança por sessão única | Endpoints `/api/lots*`, `/api/regimens*` e `/api/stock/*` exigem sessão autenticada via middleware/session helper. | respeita |
| Isenção clínica | Calibração de `effectiveDailyRate` exige confirmação em 1 clique e ajusta apenas projeção de estoque/compra, sem alterar prescrição médica. | respeita |

## 3. Decisões técnicas

| ID | Decisão | Justificativa | Alternativas descartadas | Confidência |
|----|---------|----------------|--------------------------|-------------|
| D-01 | Consumo FEFO atômico via `prisma.$transaction` com precisão de `3` casas decimais (`roundQty`) | Evita saldo negativo, corridas entre baixa automática e manual, e erros de ponto flutuante em doses fracionárias (`0.5`, `1.25`). | Atualização sequencial sem transação; arredondamento inteiro. | 🟢 |
| D-02 | Idempotência diária via `@@unique([regimenId, referenceDate])` no SQLite e `referenceDate` (`YYYY-MM-DD`) no fuso `TZ` (`America/Sao_Paulo`) | SQLite permite múltiplos `NULL` em índice único, garantindo unicidade apenas para `BAIXA_AUTO` sem precisar de tabela auxiliar. | Tabela separada de lock diário; comparação por UTC puro. | 🟢 |
| D-03 | Gatilho *lazy* (`ensureDailyDeductionUpToDate`) com cache de data em memória + endpoint `POST /api/stock/run-daily-deduction` | Funciona out-of-the-box no UmbrelOS após reinicializações e sem cron externo, mantendo custo O(1) após a primeira chamada do dia. | Cron obrigatório externo; worker separado em container extra. | 🟢 |
| D-04 | Sugestão de `effectiveDailyRate` com confirmação em `1` clique quando divergência `> 15%` nos últimos `90` dias | Evita distorção silenciosa por mês atípico (viagem/ajuste temporário) e gera sinal limpo de decisão. | Aplicação automática após 2 conciliações; alerta apenas passivo. | 🟢 |
| D-05 | Integração imediata de `stock_lots`, `dosage_regimens` e `stock_movements` em `BACKUP_ENTITIES` | Mantém garantia de backup completo JSON/CSV estabelecida na Feature `001`. | Adiar backup das novas tabelas para fase posterior. | 🟢 |

## 4. Premissas

Nenhuma premissa aberta; todas as `[DÚVIDA]` foram resolvidas na sessão de `/reversa-clarify` de `2026-12-22`.

## 5. Delta arquitetural

| Componente | Arquivo de origem no legado | Tipo de mudança | Resumo |
|------------|------------------------------|-----------------|--------|
| Esquema Prisma e Backup | `_reversa_sdd/addenda/002-perfis-e-receitas.md` | `delta-de-dados` | Adiciona `StockLot`, `DosageRegimen`, `StockMovement` e registra as 3 entidades em `src/lib/backup/registry.ts`. |
| Motor FEFO e Posologia | `_reversa_sdd/sdd/estoque-fefo-e-posologia.md` | `componente-novo` | Novo domínio em `src/lib/stock/` (`fefo.ts`, `regimens.ts`, `deduction.ts`, `alerts.ts`). |
| Contratos HTTP de Estoque | `_reversa_sdd/sdd/estoque-fefo-e-posologia.md` | `contrato-novo` | Novas rotas `/api/lots*`, `/api/regimens*` e `/api/stock/*`. |
| Painel Inicial (`/`) | `_reversa_sdd/addenda/002-perfis-e-receitas.md` | `regra-alterada` | Painel `/` passa a disparar gatilho *lazy* diário, exibir alertas `30/60/90d` / estoque mínimo e filtro por severidade e perfil. |
| Detalhe do Item (`/itens/[id]`) e Catálogo (`/itens`) | `_reversa_sdd/addenda/002-perfis-e-receitas.md` | `regra-alterada` | `/itens/[id]` ganha gestão de lotes, posologia, conciliação rápida em 1 toque, sugestão de taxa efetiva e histórico; `/itens` exibe saldo consolidado e cobertura. |

## 6. Delta no modelo de dados

- Resumo das mudanças: criação das tabelas `stock_lots`, `dosage_regimens` e `stock_movements` vinculadas a `items`, com índices de ordenação FEFO `(item_id, status, expiry_date)` e unicidade `(regimen_id, reference_date)` para idempotência da baixa automática.
- Detalhe completo em: `_reversa_forward/003-estoque-fefo-e-posologia/data-delta.md`

## 7. Delta de contratos externos

| Contrato | Tipo | Arquivo de detalhe |
|----------|------|--------------------|
| APIs de Lotes, Posologia, Baixa Diária, Conciliação e Alertas | HTTP REST JSON | `_reversa_forward/003-estoque-fefo-e-posologia/interfaces/stock-http.md` |

## 8. Plano de migração

1. Adicionar `StockLot`, `DosageRegimen` e `StockMovement` em `prisma/schema.prisma` com relação reversa em `Item`.
2. Gerar migração SQL `add_stock_lots_regimens_movements` via `prisma migrate diff` / `npx prisma migrate deploy` (compatível com execução automática em `docker-entrypoint.sh`).
3. Executar `npx prisma generate` e validar `npm test` + `npm run build` sem impacto em perfis, itens ou receitas já existentes.

## 9. Riscos e mitigações

| Risco | Impacto | Probabilidade | Mitigação |
|-------|---------|---------------|-----------|
| Duplicidade de baixa diária em requisições concorrentes na virada do dia | médio | média | Índice único `(regimen_id, reference_date)` + captura segura de erro `P2002` dentro de `$transaction`. |
| Erro de arredondamento em doses fracionárias (`0.333`, `0.5`) | baixo | média | Função pura `roundQty(n)` (`Math.round(n * 1000) / 1000`) aplicada em toda operação de débito/crédito. |
| Diferença de fuso horário entre servidor UTC e Brasil (`America/Sao_Paulo`) | alto | média | Função `getLocalDateString(date, tz)` baseada em `Intl.DateTimeFormat("en-CA", { timeZone: tz })` retornando `YYYY-MM-DD`. |

## 10. Critério de pronto

- [ ] Todas as ações do `actions.md` marcadas `[X]`
- [ ] `npm run typecheck`, `npm test` (Vitest) e `npm run build` passando com 0 erros
- [ ] Smoke test HTTP em `next start` validando FEFO, idempotência diária (`3x` = `1` baixa), conciliação e backup
- [ ] `regression-watch.md` gerado

## 11. Histórico de alterações

| Data | Alteração | Autor |
|------|-----------|-------|
| 2026-12-22 | Versão inicial gerada por `/reversa-plan` | reversa |
