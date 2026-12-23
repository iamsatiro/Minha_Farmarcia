# Onboarding de Teste: 007 — Extração Assistida via Gemini Vision

## 1. Cenário A — Degradação graciosa (sem `GEMINI_API_KEY`)
1. Garanta que `GEMINI_API_KEY` esteja vazia ou ausente no `.env`.
2. Inicie a aplicação e faça login.
3. Acesse `/configuracoes`: confirme que o card **Integração Gemini Vision** mostra status **Desabilitada** e instrução para configurar `GEMINI_API_KEY` no `.env`.
4. Acesse `/cotacoes`, `/itens/[id]` e `/receitas`: confirme que o botão **"Extrair com IA (Gemini)"** aparece desabilitado com aviso explicativo e que todos os formulários manuais continuam funcionando normalmente.

## 2. Cenário B — Extração ativa com `GEMINI_API_KEY`
1. Defina `GEMINI_API_KEY=<sua-chave>` e `GEMINI_MODEL=gemini-2.5-flash` no `.env` e reinicie o servidor.
2. Em `/configuracoes`, confirme que o status mudou para **Habilitada** exibindo o modelo `gemini-2.5-flash`.
3. **Teste `COTACAO_PRINT` (`/cotacoes`):** Clique em **"Extrair com IA (Gemini)"**, envie um print de produto de farmácia/marketplace, revise os campos extraídos, `confidence` e `warnings`, ajuste se necessário e salve a cotação (`source = GEMINI_VISION`).
4. **Teste `NOTA_FISCAL` (`/cotacoes` ou `/itens`):** Envie foto/PDF de cupom fiscal, vincule ao menos uma linha a um `Item` cadastrado (e marque outra linha como ignorar), confirme e valide que `StockLot` + `PriceEntry` foram criados juntos.
5. **Teste `ROTULO_VD` (`/itens/[id]`):** Envie foto de tabela nutricional de vitamina, revise os nutrientes (`%VD` e unidade) e salve.
6. **Teste `RECEITA` (`/receitas`):** Envie imagem/PDF de receita médica, revise médico/CRM/validade e confirme o salvamento (verificando que o arquivo final foi salvo em `/app/uploads` apenas após confirmar).
7. Retorne a `/configuracoes` e confirme que o contador de extrações em `AiExtractionLog` foi incrementado sem armazenar dados clínicos ou imagens.
