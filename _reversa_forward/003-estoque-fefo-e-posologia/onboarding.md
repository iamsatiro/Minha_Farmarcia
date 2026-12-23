# Onboarding de Teste: Estoque por Lote, Validade FEFO, Posologia e Conciliação

> Identificador: `003-estoque-fefo-e-posologia`
> Data: `2026-12-22`

## Passo a passo para validação manual

1. **Preparar ambiente**:
   - Execute `npx prisma migrate deploy` e `npm run dev` (ou `npm run build && npm run start`).
   - Acesse `/login` e entre com a senha configurada.
2. **Cadastrar múltiplos lotes (FEFO)**:
   - Acesse `/itens` e abra qualquer item em `/itens/[id]`.
   - Na seção **Lotes & Validade**, adicione Lote A (`10` unidades, validade daqui a `20` dias) e Lote B (`30` unidades, validade daqui a `180` dias).
   - Verifique que o Lote A é marcado como **Prioritário FEFO** e com alerta **Crítico (`<= 30d`)**.
3. **Configurar posologia e testar baixa idempotente**:
   - Na seção **Posologia**, configure modo `CONTINUO` com `1` unidade/dia e clique em **Executar baixa do dia** (ou recarregue `/`).
   - Confira que o saldo caiu em `1` unidade (abatida do Lote A) e que o histórico registra `BAIXA_AUTO`. Acionar novamente no mesmo dia não gera segunda baixa.
4. **Testar Conciliação Rápida**:
   - Clique em **Conciliar** no card ou detalhe do item, informe a quantidade física contada (ex.: `5` unidades a menos) e confirme.
   - Verifique o ajuste automático no lote FEFO e o registro `CONCILIACAO` no histórico.
5. **Conferir Painel de Alertas (`/`)**:
   - Volte para `/` e filtre os alertas por severidade (`Vencido`, `Crítico`, `Atenção`, `Informativo`, `Estoque Mínimo`) e por perfil familiar.
