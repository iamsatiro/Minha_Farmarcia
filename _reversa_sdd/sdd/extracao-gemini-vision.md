# Spec: Extração Assistida via Gemini Vision

> Selo 🟡 PLANEJADO em todos os itens. Fonte primária: `../prd.md`.

**Versão:** 1.0
**Status:** Rascunho
**Autor:** reversa-spec-sdd
**Data:** 2026-12-22
**Reviewers:** Ítalo

---

## 1. Resumo

🟡 Este componente integra o backend do **Minha Farmácia** à **Gemini API** (visão computacional) exclusivamente **sob demanda explícita do usuário**, permitindo extrair dados estruturados a partir de prints de preço, notas fiscais, rótulos nutricionais (`%VD`) e receitas médicas. A `GEMINI_API_KEY` nunca sai do servidor, e toda extração passa obrigatoriamente por uma tela de revisão e confirmação humana antes de gravar qualquer registro.

---

## 2. Contexto e Motivação

**Problema:**
🟡 A principal ameaça à sobrevivência do produto (Premissa 1 de `ideation.md`) é o atrito na alimentação manual de compras, lotes, cotações e tabelas nutricionais de vitaminas. Digitar `15` campos de um rótulo de suplemento ou de uma nota fiscal longa desencoraja o uso recorrente.

**Evidências:**
🟡 Premissa 1 (`atrito na alimentação de dados`) e requisitos de privacidade em `prd.md` (§6 Restrições: envio somente sob demanda explícita e `GEMINI_API_KEY` exclusiva do backend).

**Por que agora:**
🟡 Reduz o tempo de entrada de cotações e rótulos sem depender de scraping ao vivo (fora da V1), atuando também como fallback permanente contra bloqueios anti-bot na V2.

---

## 3. Goals (Objetivos)

- [ ] 🟡 G-01: Extrair JSON estruturado com validação de schema (Zod) para 4 modos explícitos: `COTACAO_PRINT`, `NOTA_FISCAL`, `ROTULO_VD` e `RECEITA`.
- [ ] 🟡 G-02: Garantir que a `GEMINI_API_KEY` permaneça estritamente no backend (`.env`) e que nenhuma imagem seja enviada sem clique explícito do usuário no botão de extração.
- [ ] 🟡 G-03: Exibir tela de revisão editável com destaque de campos de baixa confiança antes de persistir qualquer dado no banco de dados.
- [ ] 🟡 G-04: Manter degradação graciosa completa: se a chave não estiver configurada ou a API falhar, o aplicativo continua 100% utilizável no modo manual e CSV `;`.

**Métricas de sucesso:**
| Métrica | Baseline atual | Target | Prazo |
|---------|---------------|--------|-------|
| 🟡 Exposição de `GEMINI_API_KEY` no frontend/bundle cliente | 🟡 N/A | 🟡 `0` ocorrências | 🟡 V1 |
| 🟡 Persistência direta de saída de IA sem confirmação humana | 🟡 N/A | 🟡 `0` gravações automáticas | 🟡 V1 |
| 🟡 Tempo médio de resposta do endpoint de extração em rede normal | 🟡 Manual (~2 min digitação) | 🟡 `<= 15s` (timeout em `30s`) | 🟡 V1 |

---

## 4. Non-Goals (Fora do Escopo)

- 🟡 NG-01: Envio automático em segundo plano de receitas ou fotos recém-anexadas para a Gemini API sem ação explícita do usuário.
- 🟡 NG-02: Interpretação clínica, diagnóstico ou sugestão de posologia a partir da leitura de receitas médicas (apenas extração literal de texto/campos para revisão).
- 🟡 NG-03: Armazenamento permanente dos prints temporários de preço após extração (exceto quando o usuário escolher anexar uma receita médica em `/app/uploads`).
- 🟡 NG-04: Treinamento ou *fine-tuning* de modelos próprios com dados da família.

---

## 5. Usuários e Personas

**Usuário primário:** 🟡 **Gestor Familiar Self-Hosted** — confortável em configurar `GEMINI_API_KEY` no `.env` do UmbrelOS e que utiliza a câmera do celular ou prints no desktop para acelerar o registro de cotações, compras e vitaminas.

**Jornada atual (sem a feature):**
🟡 Digita manualmente nome, preço, quantidade, loja, lote, validade e tabela nutricional inteira de cada vitamina.

**Jornada futura (com a feature):**
1. 🟡 O usuário envia um print de anúncio, foto de nota fiscal, foto de rótulo `%VD` ou receita e seleciona o tipo de extração.
2. 🟡 O usuário confirma o aviso de envio sob demanda à Gemini API e aciona **Extrair com IA**.
3. 🟡 O sistema processa a imagem no backend usando `GEMINI_API_KEY`, valida o JSON retornado e devolve campos pré-preenchidos.
4. 🟡 O usuário revisa, corrige eventuais divergências (ex.: vírgula decimal ou data de validade) e confirma a gravação no módulo correspondente.

---

## 6. Requisitos Funcionais

### 6.1 Requisitos Principais

| ID | Requisito | Prioridade | Critério de Aceite |
|----|-----------|-----------|-------------------|
| RF-01 | 🟡 O sistema deve oferecer endpoint autenticado `POST /api/ai/extract` recebendo `multipart/form-data` com imagem (`JPG`, `JPEG`, `PNG`, `WebP`) ou `PDF` (até `10 MB`) e o campo `mode` (`COTACAO_PRINT`, `NOTA_FISCAL`, `ROTULO_VD`, `RECEITA`). | Must | Payload com formato inválido ou `> 10 MB` retorna HTTP `400` sem chamar a Gemini API. |
| RF-02 | 🟡 O sistema deve ler `GEMINI_API_KEY` e `GEMINI_MODEL` (padrão configurável via `.env`) exclusivamente no servidor, verificando ausência da chave antes de exibir a ação como ativa na UI (`GET /api/ai/status` retorna apenas `{ enabled: boolean, model: string }`). | Must | Inspeção do HTML/JS entregue ao navegador não contém o valor de `GEMINI_API_KEY`; sem chave configurada, a UI desabilita o botão com instrução clara de `.env`. |
| RF-03 | 🟡 O sistema deve exigir ação explícita do usuário ("Enviar para análise na Gemini API") exibindo aviso conciso de que a imagem selecionada será enviada ao serviço externo do Google exclusivamente para extração. | Must | Apenas selecionar ou anexar o arquivo no input não dispara nenhuma chamada ao endpoint `/api/ai/extract`. |
| RF-04 | 🟡 O sistema deve instruir a Gemini API a retornar JSON estrito conforme o `mode`, validando a resposta com Zod no backend: `COTACAO_PRINT` (loja, nome do produto, preço total, qtd embalagem, qtd caixas, concentração); `NOTA_FISCAL` (loja, data, lista de itens com qtd, preço e lote/validade se presentes); `ROTULO_VD` (nome, porção, lista de nutrientes com quantidade, unidade e `%VD`); `RECEITA` (prescritor, data, lista de medicamentos e posologia literal sugerida). | Must | Se a resposta da IA vier malformada ou fora do schema Zod, o backend tenta `1` reparse seguro e, se inválido, retorna HTTP `502` com trecho legível sem gravar no banco. |
| RF-05 | 🟡 O sistema deve retornar ao frontend os campos extraídos com sinalizador `confidence` (`ALTA`, `MEDIA`, `BAIXA`) e `warnings` (ex.: "unidade `%VD` não visível") em uma **tela de revisão obrigatória** editável pelo usuário antes de confirmar a gravação em `PriceEntry`, `StockLot`, `VitaminNutrient` ou `Item`. | Must | O endpoint `/api/ai/extract` nunca executa `INSERT`/`UPDATE` nas tabelas de negócio (`Item`, `StockLot`, `PriceEntry`, `VitaminNutrient`). |
| RF-06 | 🟡 O sistema deve descartar imediatamente o buffer temporário da imagem após a resposta da Gemini API nos modos `COTACAO_PRINT`, `NOTA_FISCAL` e `ROTULO_VD` (não salvando em disco). | Must | Nenhum print ou foto de rótulo temporário permanece em `/app/uploads` após conclusão da requisição. |
| RF-07 | 🟡 O sistema deve registrar apenas metadados operacionais de uso (timestamp, `mode`, sucesso/erro, latência) em log local opcional (`AiExtractionLog`), sem armazenar a imagem nem o conteúdo sensível da receita. | Should | Usuário consegue visualizar contador de extrações do mês nas Configurações para acompanhar consumo da cota Gemini. |
| RF-08 | 🟡 No modo `COTACAO_PRINT`, o sistema deve sugerir correspondência com um `Item` já cadastrado (por nome/princípio ativo/concentração) permitindo ao usuário trocar ou criar novo item durante a revisão. | Should | Print de "Puran T4 150mcg" pré-seleciona o item correspondente cadastrado no catálogo quando houver match textual. |

### 6.2 Fluxo Principal (Happy Path)

1. O usuário abre o modal **Importar com IA** (a partir de Cotações, Estoque, Comparador `%VD` ou Receitas).
2. O usuário escolhe o modo (ex.: `COTACAO_PRINT`) e seleciona uma captura de tela da Drogasil no celular ou desktop.
3. O sistema valida localmente tipo/tamanho e exibe o aviso de envio sob demanda para a Gemini API.
4. O usuário clica em **Extrair com IA**.
5. O backend envia a imagem para a Gemini API usando `GEMINI_API_KEY`, valida o JSON com Zod e devolve os campos sugeridos + nível de confiança.
6. O usuário revisa os campos editáveis, ajusta o que for necessário e clica em **Confirmar e Salvar**.
7. Resultado: registro persistido com `source = GEMINI_VISION` e imagem temporária descartada do servidor.

### 6.3 Fluxos Alternativos

**Fluxo Alternativo A — `GEMINI_API_KEY` não configurada:**
1. O usuário sobe o app no UmbrelOS sem preencher `GEMINI_API_KEY` no `.env`.
2. O sistema informa em `/api/ai/status` que a integração está desabilitada, mantendo o fluxo manual e importação CSV `;` integralmente funcionais.

**Fluxo Alternativo B — Nota fiscal com múltiplos itens:**
1. O usuário envia foto de cupom fiscal contendo `4` medicamentos/vitaminas.
2. O sistema devolve uma lista editável onde o usuário marca/desmarca cada linha, vincula ao item correspondente do catálogo e confirma a gravação em lote.

---

## 7. Requisitos Não-Funcionais

| ID | Requisito | Valor alvo | Observação |
|----|-----------|-----------|------------|
| RNF-01 | Timeout externo | `30s` por chamada à Gemini API | Evitar requisições presas em conexões instáveis |
| RNF-02 | Segurança | `GEMINI_API_KEY` restrita ao runtime do servidor | Nunca prefixada com `NEXT_PUBLIC_` |
| RNF-03 | Privacidade | Zero persistência de imagens temporárias de IA | Processamento em memória |
| RNF-04 | Limite de arquivo | Máximo `10 MB` por imagem/PDF enviado | Validação por tamanho e magic bytes |

---

## 8. Design e Interface

**Componentes afetados:** Modal/drawer reutilizável **Extrair com IA** (acessível em `/cotacoes`, `/itens/[id]`, `/comparar/vitaminas` e `/receitas`), contador de uso em `/configuracoes` e endpoints `/api/ai/status`, `/api/ai/extract`.

**Comportamento esperado:**
- Pré-visualização da imagem selecionada ao lado dos campos extraídos (desktop) ou acima do formulário (mobile).
- Campos com confiança `BAIXA` ou `warnings` recebem destaque visual amarelo para atenção na revisão humana.
- Botão secundário **Cancelar e descartar** sempre disponível.

**Estados da UI:**
- Estado vazio: área de seleção/arrastar arquivo ou captura por câmera com descrição dos 4 modos suportados.
- Estado de carregamento: estado de processamento claro com mensagem de espera e botão de cancelar requisição (AbortController).
- Estado de erro: mensagem legível (chave ausente, limite de cota `429`, timeout, imagem ilegível) com botão **Preencher manualmente**.
- Estado de sucesso: formulário de revisão preenchido com destaque de origem `Gemini Vision`.

---

## 9. Modelo de Dados

**Entidades novas ou modificadas:**

```
AiExtractionLog {
  id: string (cuid/uuid)
  mode: enum (COTACAO_PRINT, NOTA_FISCAL, ROTULO_VD, RECEITA)
  model_used: string
  status: enum (OK, INVALID_OUTPUT, RATE_LIMIT, TIMEOUT, ERROR)
  latency_ms: integer
  created_at: datetime
  // Não armazena imagem, prompt completo ou texto clínico sensível
}
```

**Migrações necessárias:** Sim — criar tabela `AiExtractionLog`.

---

## 10. Integrações e Dependências

| Dependência | Tipo | Impacto se indisponível |
|-------------|------|------------------------|
| Google Gemini API (`GEMINI_API_KEY`) | Opcional | Extração assistida fica indisponível; fluxos manuais e CSV `;` continuam operando 100% |
| `historico-precos-e-cotacoes` / `perfis-e-receitas` / `comparador-dosagens-e-vitaminas` | Consumidores | Recebem os dados confirmados na revisão humana usando suas próprias rotas e validações |

---

## 11. Edge Cases e Tratamento de Erros

| Cenário | Trigger | Comportamento esperado |
|---------|---------|----------------------|
| EC-01: Limite de cota/rate limit da Gemini API | Resposta HTTP `429` do provedor Google | O sistema registra `RATE_LIMIT` em `AiExtractionLog`, retorna HTTP `429` com mensagem amigável sugerindo tentar depois ou usar entrada manual/CSV. |
| EC-02: Timeout ou indisponibilidade da Gemini API | Sem resposta em `30s` ou erro HTTP `5xx` | O sistema aborta a requisição, registra `TIMEOUT`/`ERROR`, retorna HTTP `504`/`502` e mantém a opção de preenchimento manual intacta. |
| EC-03: Foto borrada, ilegível ou sem conteúdo compatível | Modelo retorna campos nulos ou JSON inválido perante Zod | O sistema retorna os campos legíveis com `confidence = BAIXA` ou HTTP `422` orientando enviar imagem mais nítida ou digitar manualmente. |
| EC-04: Preço em formato brasileiro ou dólares (`US$`) | Print da iHerb exibe `US$ 18,50` ou `$18.50` | O sistema preserva `currency_original = USD` e `price_original = 18.50`, exigindo que o usuário informe/confirme o valor final em `R$` na revisão. |
| EC-05: Tentativa de uso sem `GEMINI_API_KEY` | Endpoint chamado diretamente sem variável definida no `.env` | O sistema retorna HTTP `503` com erro claro sem tentar chamar a API externa. |

---

## 12. Segurança e Privacidade

- **Autenticação:** `/api/ai/status` e `/api/ai/extract` exigem cookie de sessão válido.
- **Autorização:** sessão única doméstica; `INGEST_API_TOKEN` não tem acesso ao endpoint de IA.
- **Dados sensíveis:** aviso explícito antes de cada envio para a Gemini API; imagens temporárias nunca ficam gravadas em `/app/uploads` pelos modos de extração; `GEMINI_API_KEY` jamais é exposta ao navegador ou gravada em logs.
- **Auditoria:** `AiExtractionLog` armazena apenas metadados operacionais (modo, modelo, status, latência e data).

---

## 13. Plano de Rollout

- **Estratégia:** Deploy opcional e desacoplado na V1 (habilitado automaticamente apenas quando `GEMINI_API_KEY` está presente no `.env`).
- **Como reverter (rollback):** remover ou comentar `GEMINI_API_KEY` no `.env` e reiniciar o contêiner desativa imediatamente a integração sem afetar nenhum outro módulo.
- **Monitoramento pós-deploy:** acompanhar o contador e taxa de falha/latência em `AiExtractionLog` nas Configurações durante os primeiros `30 dias` para validar limites de cota gratuita/paga.

---

## 14. Open Questions

| # | Pergunta | Impacto | Dono | Prazo |
|---|---------|---------|------|-------|
| OQ-01 | 🟡 ⚠️ ABERTO: Qual modelo padrão da Gemini API deseja configurar em `GEMINI_MODEL` no `.env.example` (ex.: família Flash para menor custo/latência na camada gratuita)? | Baixo | Ítalo | Antes da implementação |

---

## 15. Decisões Tomadas (Decision Log)

| Decisão | Alternativas consideradas | Racional |
|---------|--------------------------|---------|
| 🟡 Envio sob demanda explícita com revisão humana obrigatória | Processamento automático em background | Respeita a privacidade dos dados médicos e evita corrupção do histórico por alucinação de OCR/LLM. |
| 🟡 Processamento em memória sem gravar prints em disco | Salvar todos os prints enviados em `/app/uploads` | Evita crescimento desnecessário do volume local com imagens descartáveis. |
| 🟡 Validação estrita com Zod no backend | Confiar diretamente no JSON retornado pela IA | Garante contratos tipados e erros controlados na UI quando o modelo foge do formato esperado. |

---

## Apêndice

### Referências
- `../prd.md` — PRD do projeto `Minha_Farmarcia`
- `../ideation.md` — Premissa 1 (redução de atrito na alimentação de dados)

### Histórico de Revisões
| Versão | Data | Autor | Mudanças |
|--------|------|-------|---------|
| 1.0 | 2026-12-22 | reversa-spec-sdd | Criação inicial |

---

## Relatório de Avaliação

```text
============================================================
  SPEC QUALITY REPORT
  Arquivo: _reversa_sdd/sdd/extracao-gemini-vision.md
============================================================

  SCORE TOTAL: 100.0/100  —  ⭐ Excelente — Pronta para implementação

  BREAKDOWN POR DIMENSÃO:
  Dimensão             Score      Peso     Contribuição
  --------------------------------------------------
  Completude           100%       30%     30.0/pt
  Testabilidade        100%       25%     25.0/pt
  Clareza              100%       20%     20.0/pt
  Escopo               100%       15%     15.0/pt
  Edge Cases           100%       10%     10.0/pt

  ✅ PONTOS FORTES:
     ✅ Seção 1 (Resumo) presente e preenchida
     ✅ Seção 2 (Contexto) presente e preenchida
     ✅ Seção 3 (Goals) presente e preenchida
     ✅ Seção 4 (Non-Goals) presente e preenchida
     ✅ Seção 5 (Usuários) presente e preenchida

============================================================
```
