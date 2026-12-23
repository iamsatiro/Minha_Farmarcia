# Onboarding de Teste: Histórico Imutável de Preços e Cotações

> Identificador: `004-historico-precos-e-cotacoes`
> Data: `2026-12-22`

## Passo a passo para validação manual

1. **Verificar lojas padrão (`/lojas`)**:
   - Execute `npx prisma migrate deploy && npx prisma db seed`.
   - Acesse `/lojas` e confirme as `5` lojas (`Pague Menos`, `Drogasil`, `Amazon`, `Mercado Livre`, `iHerb`). Edite o frete fixo ou faixa de frete grátis de uma loja.
2. **Registrar cotação e compra paga (`/cotacoes` ou `/itens/[id]`)**:
   - Registre um kit `3x60` (`quantityPerPack = 60`, `packCount = 3`) de `R$ 90,00` como `PAGO` e confira a prévia e gravação de `R$ 0,5000 / dose`.
   - Registre uma `COTACAO` mais cara e confirme que o **Valor Médio Pago** considera apenas as entradas `PAGO`.
3. **Importar CSV `;` (`/cotacoes`)**:
   - Baixe o modelo CSV `;` na tela, inclua `1` linha válida e `1` linha com preço negativo e faça upload. Confirme que a linha válida é importada e a inválida é reportada com número da linha.
4. **Invalidar registro errado**:
   - Clique em **Invalidar** em uma entrada, informe o motivo e confirme que ela sai das estatísticas, reaparecendo apenas ao marcar **Mostrar invalidados**.
