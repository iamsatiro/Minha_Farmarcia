# Onboarding de Teste: Simulador "Compra do Mês" e Aprendizado Contínuo

> Identificador: `006-simulador-compra-do-mes`
> Data: `2026-12-22`

## Passo a passo para validação manual

1. **Simular Compra do Mês (`/compra-do-mes`)**:
   - Acesse `/compra-do-mes`, selecione o horizonte (`30`, `60` ou `90 dias`), ajuste quantidades ou ative retirada grátis em farmácias e clique em **Simular**.
   - Compare **Loja Única** vs. **Cesta Dividida** com frete detalhado e links diretos.
2. **Confirmar compra (`RECEBIDO` ou `PENDENTE_ENTREGA`)**:
   - Clique em **Confirmar Compra**, escolha `PENDENTE_ENTREGA` (ou `RECEBIDO` com lote/validade) e salve.
   - Se `PENDENTE_ENTREGA`, confira o lembrete no início (`/`) e em `/decisoes` e clique em **Registrar recebimento** para dar entrada no lote.
3. **Acompanhar Aprendizado (`/decisoes`)**:
   - Veja economia acumulada, aderência às recomendações e sinais de **Melhor Momento de Compra** (`COMPRAR_AGORA`, `BOM_PRECO`, `AGUARDAR`).
