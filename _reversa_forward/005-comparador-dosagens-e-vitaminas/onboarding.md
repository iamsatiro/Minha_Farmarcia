# Onboarding de Teste: Comparador de Preços, Combinação de Dosagens e Vitaminas (%VD)

> Identificador: `005-comparador-dosagens-e-vitaminas`
> Data: `2026-12-22`

## Passo a passo para validação manual

1. **Comparação Referência vs. Genérico (`/comparar`)**:
   - Cadastre um item `REFERENCIA` e um `GENERICO` vinculado a ele, registre cotações em `/cotacoes` e acesse `/comparar`.
   - Confira a economia mensal (`30 dias`) em `R$` e `%`.
2. **Motor de Combinação (`188mcg` → `150mcg + 37,5mcg`)**:
   - Cadastre `Levotiroxina 188mcg`, `150mcg` e `37,5mcg` (mesmo princípio ativo), registre cotações para `150mcg` e `37,5mcg` e selecione `188mcg` em `/comparar`.
   - Confira a sugestão `150mcg + 37,5mcg` (`-0,27%`), o banner clínico visível e salve como **Combinação Pré-aprovada**.
3. **Comparação de Vitaminas por `R$/unidade` (`/comparar` aba Vitaminas)**:
   - Em `/itens/[id]` de duas vitaminas, adicione `Vitamina D3` (`2000 UI` e `1000 UI`, com `%VD` opcional) e registre cotações.
   - Na aba **Vitaminas** em `/comparar`, selecione `Vitamina D3` e confira o ranking por `R$ / 1.000 UI` (principal) e `R$/dose` (secundário).
