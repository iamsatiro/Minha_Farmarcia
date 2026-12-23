# Roadmap: Simulador "Compra do Mês" e Aprendizado Contínuo

> Identificador: `006-simulador-compra-do-mes`
> Data: `2026-12-22`
> Requirements: `_reversa_forward/006-simulador-compra-do-mes/requirements.md`
> Confidência: 🟢 CONFIRMADO, 🟡 INFERIDO, 🔴 LACUNA

## 1. Resumo da abordagem

A feature implementa o simulador **Compra do Mês** (`/compra-do-mes`) e o painel de aprendizado contínuo (`/decisoes`) sobre os módulos `001`–`005`: (1) sugestão automática da cesta a partir de itens abaixo do estoque mínimo ou com cobertura `< horizonte` (`30`, `60`, `90` dias); (2) solver determinístico exato em `src/lib/purchase/solver.ts` que compara **Melhor Loja Única** vs. **Melhor Cesta Dividida Ótima** aplicando frete fixo, faixa de frete grátis e toggles de retirada grátis por CEP, com opção de incluir combinações pré-aprovadas; (3) confirmação atômica (`POST /api/purchases/confirm`) gravando `PurchaseDecision`, `PurchaseDecisionItem`, `PriceEntry` (`PAGO`) e `StockLot` (`RECEBIDO` ou `PENDENTE_ENTREGA`, com lembrete em `/` e `/decisoes`); e (4) motor de **Melhor Momento de Compra** (`COMPRAR_AGORA`, `BOM_PRECO`, `AGUARDAR`).

## 2. Princípios aplicados

| Princípio | Como a feature se relaciona | Status |
|-----------|------------------------------|--------|
| Sem checkout automático | O simulador gera links diretos para compra manual e confirmação explícita do usuário. | respeita |
| Atomicidade e backup | Confirmação de compra usa `prisma.$transaction`; `purchase_decisions` e `purchase_decision_items` integram `BACKUP_ENTITIES`. | respeita |
| Segurança por sessão única | Rotas `/api/purchase-sim/*`, `/api/purchases/*` e `/api/insights/*` exigem sessão autenticada. | respeita |

## 3. Decisões técnicas

| ID | Decisão | Justificativa | Alternativas descartadas | Confidência |
|----|---------|----------------|--------------------------|-------------|
| D-01 | Solver exato por subconjunto de lojas candidatas (`2^K` com poda) | Garante solução ótima global mesmo com limiares não-lineares de frete grátis (`freeShippingThresholdBrl`) em `< 5ms` para `5`–`8` lojas. | Guloso item-a-item (subótimo com frete grátis). | 🟢 |
| D-02 | Empate exato favorece **Loja Única** (`recommendedStrategy = SINGLE_STORE`) | Menor esforço operacional e risco logístico pelo mesmo valor final. | Empate favorável à cesta dividida. | 🟢 |
| D-03 | Lembrete em `/` e `/decisoes` para pedidos `PENDENTE_ENTREGA` com ação rápida de recebimento | Confirmado pelo usuário (`OQ-01`), evitando esquecer de registrar lote/validade quando a entrega chega. | Exibir apenas em `/decisoes`. | 🟢 |

## 4. Premissas

Nenhuma premissa aberta; `OQ-01` foi esclarecida pelo usuário.

## 5. Delta arquitetural

| Componente | Arquivo de origem no legado | Tipo de mudança | Resumo |
|------------|------------------------------|-----------------|--------|
| Esquema Prisma e Backup | `_reversa_sdd/addenda/005-comparador-dosagens-e-vitaminas.md` | `delta-de-dados` | Adiciona `PurchaseDecision` e `PurchaseDecisionItem` e registra em `src/lib/backup/registry.ts`. |
| Motor do Simulador e Insights | `_reversa_sdd/sdd/simulador-compra-do-mes.md` | `componente-novo` | Novo domínio em `src/lib/purchase/` (`solver.ts`, `buy-timing.ts`, `decisions.ts`). |
| Contratos HTTP do Simulador | `_reversa_sdd/sdd/simulador-compra-do-mes.md` | `contrato-novo` | Novas rotas `/api/purchase-sim/suggest`, `/api/purchase-sim/run`, `/api/purchases/confirm`, `/api/purchases/[id]/receive` e `/api/insights/buy-timing`. |
| Navegação, `/compra-do-mes`, `/decisoes` e `/` | `_reversa_sdd/addenda/003-estoque-fefo-e-posologia.md` | `regra-alterada` | Habilita `/compra-do-mes` em `app-shell.tsx`, cria `/decisoes` e exibe lembrete `PENDENTE_ENTREGA` em `/`. |

## 6. Delta no modelo de dados

- Resumo das mudanças: criação de `purchase_decisions` e `purchase_decision_items` com referências opcionais a `Item`, `Store`, `PriceEntry` e `StockLot`.
- Detalhe completo em: `_reversa_forward/006-simulador-compra-do-mes/data-delta.md`

## 7. Delta de contratos externos

| Contrato | Tipo | Arquivo de detalhe |
|----------|------|--------------------|
| APIs do Simulador Compra do Mês, Decisões e Melhor Momento | HTTP REST JSON | `_reversa_forward/006-simulador-compra-do-mes/interfaces/purchase-sim-http.md` |

## 8. Plano de migração

1. Adicionar `PurchaseDecision` e `PurchaseDecisionItem` em `prisma/schema.prisma`.
2. Criar e aplicar migração `add_purchase_decisions` via `npx prisma migrate deploy`.
3. Executar `npx prisma generate` e validar `npm test` + `npm run build`.

## 9. Riscos e mitigações

| Risco | Impacto | Probabilidade | Mitigação |
|-------|---------|---------------|-----------|
| Itens sugeridos sem cotação em nenhuma loja | baixo | média | Isolar em `unquotedItems` com atalho para `/cotacoes` sem quebrar a simulação dos demais. |
| Falha parcial ao confirmar compra (criar `PriceEntry` sem `StockLot`) | alto | baixa | Executar toda a confirmação dentro de `prisma.$transaction`. |

## 10. Critério de pronto

- [ ] Todas as ações do `actions.md` marcadas `[X]`
- [ ] `npm run typecheck`, `npm test` (Vitest) e `npm run build` passando com 0 erros
- [ ] Smoke test HTTP validando Loja Única vs. Cesta Dividida, frete grátis, confirmação atômica + recebimento pendente, sinal `COMPRAR_AGORA` e backup
- [ ] `regression-watch.md` gerado

## 11. Histórico de alterações

| Data | Alteração | Autor |
|------|-----------|-------|
| 2026-12-22 | Versão inicial gerada por `/reversa-plan` | reversa |
