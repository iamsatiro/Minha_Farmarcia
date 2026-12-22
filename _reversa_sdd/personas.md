# Personas e Jornadas

> Selo 🟡 PLANEJADO em todos os itens.

## Persona 1: Gestor Familiar Self-Hosted
- **Perfil:** 🟡 Responsável pela gestão doméstica e financeira de uma família (adultos, criança e pet) em uso contínuo de medicamentos e vitaminas, com perfil analítico e afinidade com ferramentas self-hosted, focado em zerar perdas por vencimento e maximizar a economia nas recompras mensais.
- **Contexto:** 🟡 Rotina corrida alternando entre computador (em casa ou no trabalho) e celular via PWA conectado ao seu servidor doméstico (UmbrelOS): aparece em casa diante do armário de remédios ao notar fim de estoque ou dúvida de validade, no desktop durante o planejamento mensal comparando abas de Pague Menos, Drogasil, Amazon, Mercado Livre e iHerb (preço por dose, combinações de dosagens e frete), e na rua pelo celular em consultas médicas ou no balcão da farmácia ao buscar receitas, bulas na Anvisa ou validar promoções contra sua média histórica.
- **Nível técnico:** 🟡 Intermediário, em self-hosting e infraestrutura leve (Docker, `docker-compose`, UmbrelOS, volumes locais, `.env`, chaves de API como Gemini) e em análise financeira/automações (preço por dose, médias históricas, n8n/REST), usando IA para construir e manter o código e exigindo UX visual, rápida e de zero fricção no uso diário via PWA.
- **Dor principal:** 🟡 Descontrole integrado sobre duração e validade do estoque familiar multi-perfil (`Eu`, `Esposa`, `Filho`, `Pet` e `Uso Geral`) somado à perda financeira e de tempo nas recompras por falta de comparação automática de preço real por dose contra referência, combinações alternativas de dosagens (ex.: `150mcg + 37,5mcg` no lugar de `188mcg`), `%VD` de vitaminas e simulação de loja única vs. cesta dividida com frete e retirada por CEP.
- **Objetivo final:** 🟡 Alcançar tranquilidade operacional, previsibilidade financeira e redução de carga mental na gestão da saúde da família — garantindo que nenhum tratamento contínuo da casa seja interrompido por esquecimento e que o orçamento familiar pare de perder dinheiro com compras emergenciais, itens vencidos ou escolhas ineficientes de loja e dosagem, em um sistema privado, autônomo e inteligente.

### Jornada principal
1. 🟡 Cadastrar medicamentos, posologias e receitas por perfil familiar (manual ou via Gemini Vision)
2. 🟡 Acompanhar saldo com baixa automática, alertas de estoque mínimo, validades FEFO e conciliação rápida do estoque físico
3. 🟡 Consultar rapidamente receitas médicas (PDF/imagem) e bulas na Anvisa pelo celular (PWA) em consultas ou na farmácia
4. 🟡 Registrar cotações de lojas e marketplaces manualmente ou por print, nota e rótulo via IA
5. 🟡 Comparar preço real por dose contra referência, combinações alternativas de dosagens e %VD
6. 🟡 Simular a Compra do Mês entre loja única e cesta dividida considerando frete e retirada por CEP
7. 🟡 Confirmar a decisão de compra e dar entrada nos novos lotes para aprendizado contínuo

---
Gerado por reversa-researcher em 2026-12-22T02:17:45.706Z
Fonte: ideation.md
