# PRD: Minha_Farmarcia

> Selo 🟡 PLANEJADO. Documento gerado a partir de ideation + personas.

**Versão:** 1.0
**Data:** 2026-12-22T02:22:01.793Z
**Autor:** reversa-drafter
**Status:** rascunho

---

## 1. Problema

🟡 O gerenciamento doméstico de medicamentos, vitaminas e suplementos sofre com descontrole de validade/duração e perda de dinheiro nas recompras. Hoje é difícil prever quando o estoque vai acabar, evitar descarte por vencimento, comparar preços reais por dose (entre medicamento referência, genérico/similar, kits promocionais e combinações alternativas de dosagens, como substituir `188mcg` por `150mcg + 37,5mcg`) e verificar se o frete anula a economia ao dividir o pedido entre lojas. Alternativas existentes (apps de alarme, comparadores públicos, planilhas manuais e projetos open-source isolados) não integram estoque familiar multi-perfil com inteligência de compra e entrada assistida por IA em ambiente privado self-hosted.

### Quem sente
🟡 **Gestor Familiar Self-Hosted** (responsável pelas compras e controle financeiro da casa) e sua família (`Eu`, `Esposa`, `Filho`, `Pet` e `Uso Geral`), em três momentos recorrentes:
- 🟡 **Em casa, diante do armário de remédios (celular/PWA):** ao notar poucos comprimidos restantes ou dúvida sobre validade de uma caixa parada.
- 🟡 **No computador, no planejamento financeiro mensal (desktop):** ao abrir abas de Pague Menos, Drogasil, Amazon, Mercado Livre e iHerb para comparar preço por dose, combinações de dosagens e frete/retirada.
- 🟡 **Na rua, em consulta médica ou no balcão da farmácia (celular/PWA):** ao precisar acessar rapidamente uma receita médica (PDF/imagem), consultar uma bula na Anvisa ou validar se uma promoção está abaixo da média histórica paga.

---

## 2. Personas-alvo

🟡 Referência completa em [`personas.md`](./personas.md). Resumo:

- **Gestor Familiar Self-Hosted**: 🟡 Responsável doméstico e financeiro de uma família (adultos, criança e pet) em uso contínuo de medicamentos e vitaminas, nível técnico intermediário (confortável com Docker/UmbrelOS/REST, mas exigindo UX visual simples no PWA diário). Sofre com o descontrole integrado de estoque/validade e perda de tempo e dinheiro na recompra sem comparação automática de preço por dose, combinações alternativas, `%VD` e frete/retirada por CEP.

---

## 3. Métricas de sucesso

🟡 Métricas concretas para avaliar o impacto após 3 meses de uso real (derivadas de [`ideation.md`](./ideation.md)):

| Métrica | Unidade | Alvo | Prazo |
|---|---|---|---|
| 🟡 Economia financeira mensal na recompra de itens de uso contínuo (vs. preço de referência/histórico anterior) | 🟡 `R$/mês` (redução percentual) | 🟡 `>= 15%` de redução | 🟡 3 meses |
| 🟡 Desperdício de medicamentos, vitaminas e suplementos por vencimento | 🟡 `unidades vencidas/trimestre` | 🟡 `0` unidades | 🟡 3 meses |

---

## 4. Escopo (in)

🟡 Funcionalidades incluídas na V1, derivadas de [`ideation.md`](./ideation.md), [`personas.md`](./personas.md) e das respostas de cobertura:

- 🟡 **Gestão multi-perfil familiar:** perfis `Eu`, `Esposa`, `Filho`, `Pet` e `Uso Geral` para segmentação de estoque, posologias e receitas (sem contas de login separadas).
- 🟡 **Controle de estoque por lote e validade (FEFO):** acompanhamento de lotes com data de validade, priorização *First Expired, First Out*, alertas visuais de vencimento próximo/vencido e alertas de estoque mínimo.
- 🟡 **Baixa automática diária e conciliação rápida:** cálculo automático de consumo diário conforme posologia (contínuo, por dias ou ciclos) e fluxo rápido para conciliar divergências entre saldo virtual e estoque físico.
- 🟡 **Receitas médicas e bulas:** upload local de receitas (PDF/imagem) em `/app/uploads`, consulta rápida otimizada para celular (PWA) e link direto para a bula na Anvisa.
- 🟡 **Histórico imutável de preços e entrada de cotações (V1):** armazenamento imutável de preço por dose e valor médio pago em lojas/marketplaces (Pague Menos, Drogasil, Amazon, Mercado Livre e iHerb), com entrada manual, importação em lote (`;`) e endpoints REST preparados para plugar scraping/n8n na V2.
- 🟡 **Comparador referência vs. genérico/similar:** comparação normalizada de preço por dose de genéricos e similares contra o medicamento referência (com histórico próprio).
- 🟡 **Motor de combinação de dosagens alternativas:** sugestões automáticas por margem de tolerância e suporte a combinações pré-aprovadas (ex.: substituir `188mcg` por `150mcg + 37,5mcg`), exibindo aviso de que qualquer troca ou combinação depende de validação médica/farmacêutica.
- 🟡 **Simulador "Compra do Mês":** comparação entre compra em loja única vs. cesta dividida considerando regras configuráveis de frete e retirada por CEP, com direcionamento por link para conclusão manual da compra.
- 🟡 **Comparador de vitaminas e suplementos por `%VD`:** comparação de custo-benefício por dose e percentual de Valor Diário (`%VD`).
- 🟡 **Integração sob demanda com Gemini API (Vision):** extração assistida de dados a partir de prints de preço, notas fiscais, rótulos nutricionais (`%VD`) e receitas, executada exclusivamente no backend quando acionada pelo usuário.
- 🟡 **Registro de decisões de compra e aprendizado contínuo:** registro das compras confirmadas e entradas de novos lotes para ajuste gradual do consumo real e sinalização do melhor momento de compra.
- 🟡 **Experiência PWA, privacidade e backup:** Web App responsivo / PWA com tema claro/escuro, proteção leve por senha única configurável via `.env`, armazenamento local em SQLite (`/app/data`) e exportação de backup em CSV/JSON.

---

## 5. Não-objetivos (out)

🟡 Itens explicitamente **FORA** do escopo da V1:

- 🟡 **Scraping ao vivo de lojas/marketplaces:** fora da V1; a coleta inicial é manual, via importação em lote (`;`) ou assistida por Gemini Vision, mantendo apenas endpoints REST prontos para integração V2 (scraping/n8n).
- 🟡 **Alarmes, notificações push e check-in de tomada:** sem tela ou rotina de lembretes de horário; a baixa ocorre automaticamente conforme posologia.
- 🟡 **Multi-usuário com RBAC/permissões complexas:** os perfis familiares segmentam apenas estoque e medicamentos, sem autenticação individual ou controle granular de permissões.
- 🟡 **Checkout automático nas lojas:** o sistema compara, simula e abre o link do produto; o pagamento e fechamento ocorrem manualmente pelo usuário.
- 🟡 **Prescrição ou recomendação clínica/médica:** apenas cálculos matemáticos e financeiros, sempre acompanhados de disclaimer de validação médica/farmacêutica.
- 🟡 **Apps nativos (App Store / Play Store):** entrega exclusiva como Web App responsivo / PWA.

---

## 6. Restrições

🟡 Restrições técnicas, operacionais, de compliance e lacunas ainda em aberto:

| Tipo | Descrição |
|---|---|
| 🟡 Técnica | 🟡 PWA self-hosted em Docker / UmbrelOS; monólito leve em Next.js + TypeScript + SQLite/Prisma; tema claro/escuro; persistência em volumes locais (`/app/data` para SQLite e `/app/uploads` para receitas); configuração via `.env` (incluindo `GEMINI_API_KEY` restrita ao backend e senha única de acesso); endpoints REST prontos para futura automação via scraping/n8n. |
| 🟡 Prazo | 🟡 [INDEFINIDO, validar com usuário] |
| 🟡 Compliance | 🟡 Uso estritamente pessoal/doméstico (exceção do Art. 4º, I da LGPD), dispensando DPO/fluxos corporativos de consentimento. Requisitos obrigatórios: isolamento em rede local (acesso externo apenas via VPN/rede privada, sem exposição pública direta), senha única via `.env`, zero telemetria ou envio automático para nuvem, envio à Gemini API apenas sob demanda explícita, `GEMINI_API_KEY` exclusiva do backend, backup exportável (CSV/JSON) e disclaimer de isenção clínica. |
| 🟡 Orçamento | 🟡 [INDEFINIDO, validar com usuário] |

---

## 7. Dependências externas

🟡 Serviços, APIs e integrações utilizadas pelo produto:

- 🟡 **Gemini API (Google):** extração estruturada via visão computacional de prints de preço, notas fiscais, rótulos (`%VD`) e receitas, acionada somente sob demanda pelo backend usando `GEMINI_API_KEY`.
- 🟡 **Anvisa (links externos):** referência direta para consulta da bula oficial dos medicamentos.
- 🟡 **Lojas e marketplaces de referência:** Pague Menos, Drogasil, Amazon, Mercado Livre e iHerb — na V1 apenas como origem de dados manuais, importação em lote (`;`), prints e links de saída (sem scraping ao vivo).
- 🟡 **Infraestrutura doméstica:** Docker / UmbrelOS para execução self-hosted e VPN/rede privada (fora do escopo do código) para acesso mobile externo seguro.
- 🟡 **Automação futura (V2, opcional):** consumo dos endpoints REST preparados para scrapers externos ou n8n.

---

## 8. Riscos

🟡 Riscos mapeados a partir das premissas a validar em [`ideation.md`](./ideation.md), da jornada em [`personas.md`](./personas.md) e das restrições de arquitetura:

| Risco | Impacto | Probabilidade | Mitigação proposta |
|---|---|---|---|
| 🟡 Atrito na alimentação manual de dados (compras, lotes e cotações), levando ao abandono e falta de histórico | 🟡 Alto | 🟡 Média | 🟡 Priorizar UX rápida no PWA, entrada assistida sob demanda via Gemini Vision (prints/notas/rótulos) e importação em lote (`;`). |
| 🟡 Bloqueio anti-bot (Cloudflare/Captcha) e quebra de HTML em futura coleta por scraping/frete dinâmico (V2) | 🟡 Médio | 🟡 Alta | 🟡 Manter a V1 independente de scraping; suportar regras configuráveis de frete/retirada por loja e CEP, entrada por IA e importação em lote como fallback permanente. |
| 🟡 Divergência entre baixa automática diária por posologia e consumo físico real (esquecimentos, ajustes médicos, uso eventual) | 🟡 Alto | 🟡 Média | 🟡 Disponibilizar ação rápida de conciliação de saldo no PWA e usar confirmações de compra/reajuste para calibrar a taxa real de consumo. |
| 🟡 Indisponibilidade, custo inesperado ou erro de extração da Gemini API (leituras incorretas de dose, validade ou `%VD`) | 🟡 Médio | 🟡 Média | 🟡 Exibir sempre tela de revisão/confirmação antes de gravar dados extraídos pela IA e garantir fluxo manual completo sem depender da API. |
| 🟡 Interpretação de combinação de dosagens alternativas como recomendação médica | 🟡 Alto | 🟡 Baixa | 🟡 Exibir disclaimer claro de isenção clínica e exigir aprovação explícita do usuário para combinações pré-aprovadas, mantendo o motor restrito a cálculo matemático/financeiro. |
| 🟡 Exposição acidental de receitas ou dados de saúde da família na rede local ou perda de dados em volume SQLite | 🟡 Alto | 🟡 Baixa | 🟡 Manter senha única via `.env`, `GEMINI_API_KEY` só no servidor, acesso externo somente via VPN e exportação periódica de backup (CSV/JSON) dos volumes locais. |

---

## 9. Critérios de aceite (alto nível)

🟡 Cenários verificáveis derivados da jornada da persona **Gestor Familiar Self-Hosted** e das restrições do PRD:

- 🟡 **Dado** um usuário autenticado com a senha única configurada no `.env`, **Quando** cadastra um medicamento com perfil (`Eu`, `Esposa`, `Filho`, `Pet` ou `Uso Geral`), lote, validade, estoque mínimo e posologia (contínuo, por dias ou ciclos), **Então** o sistema passa a exibir a duração estimada, destaca o lote prioritário em ordem FEFO e executa a baixa automática diária.
- 🟡 **Dado** um medicamento cujo saldo virtual divergiu do armário físico ou está próximo do mínimo/vencimento, **Quando** o usuário abre o PWA no celular e aplica a conciliação rápida de saldo, **Então** o estoque é corrigido imediatamente, os alertas visuais são atualizados e a divergência fica registrada para ajuste do consumo real.
- 🟡 **Dado** uma receita médica (PDF ou imagem) anexada em `/app/uploads` e o link da bula na Anvisa cadastrado, **Quando** o usuário acessa o item pelo celular em consulta ou farmácia, **Então** consegue visualizar/abrir a receita e navegar para a bula oficial em poucos toques.
- 🟡 **Dado** um print de preço, nota fiscal ou rótulo enviado explicitamente pelo usuário, **Quando** o backend aciona a Gemini API usando `GEMINI_API_KEY` (sem expô-la ao navegador), **Então** os campos sugeridos (item, loja, preço, quantidade/dose ou `%VD`) são exibidos para revisão antes de gravar no histórico imutável.
- 🟡 **Dado** cotações registradas (manualmente, via CSV `;` ou via IA) para referência, genéricos/similares e dosagens alternativas, **Quando** o usuário compara o item, **Então** vê o preço normalizado por dose contra o referência/histórico médio pago, as combinações alternativas válidas (por margem de tolerância e pré-aprovadas, com aviso de validação médica/farmacêutica) e o custo-benefício por `%VD` para vitaminas.
- 🟡 **Dado** uma lista de itens a recomprar na "Compra do Mês" com cotações de múltiplas lojas e regras de frete/retirada por CEP, **Quando** o usuário executa a simulação, **Então** o sistema compara loja única vs. cesta dividida somando frete/retirada e indica a opção de menor custo total com links diretos para compra manual.
- 🟡 **Dado** uma compra confirmada pelo usuário e entrada dos novos lotes, **Quando** a decisão é registrada, **Então** o histórico imutável de preços é preservado, o estoque é atualizado com o novo lote/validade e o backup exportável (CSV/JSON) reflete os dados atualizados.

---

## Pendências de cobertura

🟡 Itens marcados como `[INDEFINIDO, validar com usuário]` que podem ser refinados antes ou durante a criação das specs técnicas:
- 🟡 **Prazo alvo da V1:** não informado (definir se há meta de data ou ritmo de entregas por marcos).
- 🟡 **Orçamento / cota de uso:** não informado (definir limite desejado para consumo da Gemini API — ex.: camada gratuita vs. paga — e eventuais custos de infraestrutura).
- 🟡 **Parâmetros numéricos padrão (detalhe para `reversa-spec-sdd`):** validar posteriormente a janela padrão de alerta de validade (ex.: 30/60/90 dias), margem de tolerância padrão do motor de combinações de dosagens e regras iniciais de frete/retirada por loja/CEP.

---

Gerado por reversa-drafter em 2026-12-22T02:22:01.793Z
Fontes: ideation.md, personas.md
