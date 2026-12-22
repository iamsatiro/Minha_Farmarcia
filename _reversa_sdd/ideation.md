# Ideation, Minha_Farmarcia

> Selo 🟡 PLANEJADO em todos os itens, sujeito a validação.

## Brief original
Quero construir o "Minha Farmácia", um aplicativo web PWA self-hosted (Docker/UmbrelOS, Next.js + TypeScript + SQLite/Prisma, tema claro/escuro) para gestão familiar multi-perfil (Eu, Esposa, Filho, Pet e Uso Geral) de medicamentos, vitaminas e suplementos. O sistema deve controlar estoque por lote e validade (FEFO com alertas visuais), estoque mínimo, baixa automática diária conforme posologia (contínuo, por dias ou ciclos), upload de receitas médicas (PDF/imagem) e link direto da bula na Anvisa. No núcleo financeiro e de economia, deve armazenar histórico imutável de preço por dose e valor médio pago em lojas como Pague Menos, Drogasil, Amazon, Mercado Livre e iHerb (com entrada manual na V1 e base pronta para scraping), comparar genéricos/similares contra o medicamento referência, oferecer um motor de combinação de dosagens alternativas (automático por margem de tolerância + combinações pré-aprovadas, como substituir 188mcg por 150mcg + 37,5mcg), simular a "Compra do Mês" (loja única vs. dividida considerando frete e retirada por CEP) e comparar vitaminas por %VD. Também deve integrar com a Gemini API (extração via prints/notas/rótulos) e registrar decisões de compra para aprendizado contínuo (ajuste de consumo real e sinalização de melhor momento de compra).

## Problema
🟡 Elimina o descontrole na gestão doméstica de medicamentos e suplementos e a perda de dinheiro na recompra: hoje é difícil saber quanto tempo o estoque vai durar, evitar perdas por vencimento, comparar preços reais por dose (entre referência, genérico, kits promocionais e combinações alternativas de dosagens, como substituir `188mcg` por `150mcg + 37,5mcg`) e calcular se o frete anula a economia de dividir a compra entre lojas.

🟡 **Quem sente:** o usuário responsável pelas compras e pelo controle financeiro da casa e sua família (`Eu`, `Esposa`, `Filho` e `Pet`), que dependem de medicamentos de uso contínuo, vitaminas e itens de uso geral.

🟡 **Quando acontece:**
- 🟡 **Na recompra mensal ou emergencial:** ao perceber em cima da hora que um item acabou, ou ao pesquisar em Pague Menos, Drogasil, Amazon, Mercado Livre e iHerb sem saber se o preço atual está barato frente ao histórico, nem se compensa comprar tudo em uma loja vs. dividir a cesta com frete/retirada por CEP.
- 🟡 **Na gestão do dia a dia:** ao precisar consultar rapidamente uma receita médica, bula na Anvisa ou conferir quais caixas/lotes estão perto de vencer.
- 🟡 **No planejamento financeiro:** ao tentar prever o gasto médio mensal com farmácia e otimizar a compra de vitaminas por custo-benefício por dose e `%VD`.

## Valor entregue
🟡 Gerenciar todo o estoque familiar de medicamentos e vitaminas sem perdas por vencimento ou faltas inesperadas, enquanto identifica automaticamente a forma mais barata de recomprar — comparando preço por dose contra o referência, testando combinações alternativas de dosagens e otimizando a cesta entre lojas considerando frete e retirada.

## Alternativas existentes
🟡 **Apps de lembrete de remédios (ex.: Medisafe, Take your Pill, MyTherapy):** focam apenas em alarmes de tomada e adesão básica, sem gestão financeira nem integração de recompra.
🟡 **Comparadores de preço públicos (ex.: Consulta Remédios, Buscapé, Zoom):** mostram preços de prateleira em algumas farmácias, mas não integram marketplaces (Amazon, Mercado Livre, iHerb), não cruzam com o estoque pessoal, não normalizam preço por dose/combinação de dosagens nem simulam cesta única vs. dividida com frete/retirada por CEP.
🟡 **Planilhas manuais (Excel/Google Sheets):** permitem registrar custos e estoques, mas exigem manutenção pesada e não automatizam cálculos complexos, baixa por posologia, FEFO ou otimização de cesta.
🟡 **Projetos open-source isolados:** cada um resolve apenas uma fatia do problema (um foca só em estoque de pet, outro só em scraping de vitamina, outro só em comparação unitária simples), sem unificar multi-perfil familiar, extração via IA (Gemini para prints/notas/rótulos `%VD`) e aprendizado contínuo em ambiente privado self-hosted.

## Público-alvo (bruto)
🟡 O responsável pela gestão doméstica e financeira de uma família (adultos, crianças e pets) que faz uso contínuo de medicamentos e vitaminas, possui perfil analítico e afinidade com ferramentas self-hosted, e busca eliminar perdas por vencimento enquanto maximiza a economia nas recompras mensais.

## Métricas de sucesso
🟡 **Economia financeira mensal:** reduzir em pelo menos `15%` o gasto médio mensal (`R$/mês`) na recompra de medicamentos e vitaminas de uso contínuo em comparação ao preço de referência/histórico anterior (alvo em 3 meses).
🟡 **Desperdício por validade:** manter `0 unidades` perdidas por vencimento no trimestre (`unidades vencidas/trimestre = 0`).

## Premissas a validar
🟡 **1. Atrito na alimentação de dados (V1 manual / Gemini Vision):** se registrar compras, lotes e cotações de preço der mais trabalho do que o tempo economizado na compra, o sistema cai em desuso em poucas semanas e o histórico/aprendizado contínuo perde utilidade por falta de dados.
🟡 **2. Bloqueio de scraping e cálculo dinâmico de frete por CEP (V2):** farmácias e marketplaces (Pague Menos, Drogasil, Amazon, Mercado Livre, iHerb) usam proteções anti-bot (Cloudflare/Captcha) e mudam o HTML com frequência; se o app depender exclusivamente de scraping ao vivo para funcionar, ele quebra — precisa operar bem com regras fixas de frete/retirada, entrada assistida por IA (prints/notas/rótulos) e importação em lote como fallback permanente.
🟡 **3. Divergência entre baixa automática de estoque e consumo real:** como a baixa será automática por posologia (sem check-in diário), se o saldo virtual descolar muito da realidade física (esquecimentos, ajustes de dose pelo médico ou uso eventual) sem um mecanismo de conciliação rápida, os alertas de estoque mínimo e o simulador "Compra do Mês" perdem confiabilidade.

## Notas
🟡 **Arquitetura e plataforma pretendidas:** PWA self-hosted em Docker/UmbrelOS com Next.js + TypeScript + SQLite/Prisma e tema claro/escuro.
🟡 **Gestão clínica/doméstica:** perfis `Eu`, `Esposa`, `Filho`, `Pet` e `Uso Geral`; estoque por lote e validade com FEFO e alertas visuais; estoque mínimo; baixa automática diária conforme posologia (contínuo, por dias ou ciclos); upload de receitas médicas (PDF/imagem) e link direto da bula na Anvisa.
🟡 **Núcleo financeiro e inteligência de compra:** histórico imutável de preço por dose e valor médio pago em lojas como Pague Menos, Drogasil, Amazon, Mercado Livre e iHerb (entrada manual na V1 e base pronta para scraping na V2); comparação de genéricos/similares contra referência; motor de combinação de dosagens alternativas (automático por margem de tolerância + combinações pré-aprovadas, ex.: `188mcg` por `150mcg + 37,5mcg`); simulador "Compra do Mês" (loja única vs. dividida com frete e retirada por CEP); comparação de vitaminas por `%VD`.
🟡 **IA e aprendizado contínuo:** integração com Gemini API para extração via prints/notas/rótulos e registro de decisões de compra para ajuste de consumo real e sinalização de melhor momento de compra.

---
Gerado por reversa-ideator em 2026-12-22T02:08:14.861Z
Fonte: newproject-brief.md
