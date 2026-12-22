# Spec: Acesso, PWA, Infraestrutura Self-Hosted e Backup

> Selo 🟡 PLANEJADO em todos os itens. Fonte primária: `../prd.md`.

**Versão:** 1.0
**Status:** Rascunho
**Autor:** reversa-spec-sdd
**Data:** 2026-12-22
**Reviewers:** Ítalo

---

## 1. Resumo

🟡 Este componente define a base operacional do **Minha Farmácia** como Web App responsivo / PWA self-hosted em Docker/UmbrelOS (Next.js + TypeScript + SQLite/Prisma), garantindo proteção leve por senha única via `.env`, alternância de tema claro/escuro, persistência em volumes locais (`/app/data` e `/app/uploads`) e exportação/restauração de backup em CSV e JSON.

---

## 2. Contexto e Motivação

**Problema:**
🟡 O usuário precisa operar o aplicativo em casa (rede local) e na rua via VPN (celular/PWA), sem expor dados sensíveis de saúde e receitas médicas à internet pública e sem depender de serviços de nuvem. Sem uma camada explícita de persistência local, proteção básica por senha e backup exportável, há risco de acesso acidental na rede local ou perda de todo o histórico em falha de contêiner.

**Evidências:**
🟡 Definido em `prd.md` (§4 Escopo, §6 Restrições) e `personas.md` (Gestor Familiar Self-Hosted com experiência em Docker, UmbrelOS, volumes locais e `.env`).

**Por que agora:**
🟡 Trata-se da fundação estrutural necessária para que todos os demais componentes persistam dados em SQLite, sirvam anexos locais com segurança e entreguem experiência PWA instalável em desktop e celular.

---

## 3. Goals (Objetivos)

- [ ] 🟡 G-01: Disponibilizar aplicação containerizada em Docker/UmbrelOS com inicialização automática e migrações Prisma sobre SQLite em `/app/data`.
- [ ] 🟡 G-02: Proteger rotas de UI e endpoints REST com autenticação leve por senha única configurada via `.env` (sem RBAC multi-usuário).
- [ ] 🟡 G-03: Entregar experiência PWA responsiva com manifest, ícones, service worker de shell e tema claro/escuro persistido por dispositivo.
- [ ] 🟡 G-04: Permitir exportação completa de backup local em JSON e CSV (UTF-8 com separador `;`) sem telemetria externa.

**Métricas de sucesso:**
| Métrica | Baseline atual | Target | Prazo |
|---------|---------------|--------|-------|
| 🟡 Tempo de boot do contêiner até resposta `200 OK` em `/api/health` | 🟡 Inexistente | 🟡 `<= 15s` | 🟡 V1 |
| 🟡 Integridade da exportação de backup JSON (contagem de registros restaurados vs. exportados) | 🟡 Inexistente | 🟡 `100%` | 🟡 V1 |
| 🟡 Exposição de segredos (`.env` / `GEMINI_API_KEY` / senha) no bundle cliente | 🟡 Inexistente | 🟡 `0` ocorrências | 🟡 V1 |

---

## 4. Non-Goals (Fora do Escopo)

- 🟡 NG-01: Autenticação multi-usuário com contas individuais, recuperação de senha por e-mail ou RBAC granular (perfis familiares servem apenas para segmentação de estoque).
- 🟡 NG-02: Exposição direta à internet pública, emissão automática de certificado TLS ou proxy reverso embutido (o acesso externo ocorre via VPN/rede privada do usuário).
- 🟡 NG-03: Aplicativos nativos para App Store ou Play Store (entrega exclusiva como PWA).
- 🟡 NG-04: Sincronização automática de backup em serviços de nuvem de terceiros (Google Drive, S3, etc.) ou telemetria de uso.
- 🟡 NG-05: Uso offline completo com sincronização bidirecional de escrita em fila (o service worker garante shell/instalação PWA e leitura em cache de telas já abertas; mutações exigem conectividade com o servidor doméstico).

---

## 5. Usuários e Personas

**Usuário primário:** 🟡 **Gestor Familiar Self-Hosted** — perfil intermediário em Docker, `docker-compose`, UmbrelOS e variáveis de ambiente (`.env`), que acessa o app pelo computador no planejamento mensal e pelo celular (PWA) em casa, consultas médicas e farmácia.

**Jornada atual (sem a feature):**
🟡 Planilhas locais e PDFs espalhados em pastas dificultam consulta fora de casa e não oferecem proteção dedicada nem backup estruturado por entidade.

**Jornada futura (com a feature):**
1. 🟡 O usuário sobe o contêiner no UmbrelOS com `.env` configurado e volumes mapeados para `/app/data` e `/app/uploads`.
2. 🟡 O usuário instala o PWA no celular e informa a senha única para abrir a sessão autenticada.
3. 🟡 O usuário alterna entre tema claro e escuro conforme o ambiente.
4. 🟡 O usuário exporta periodicamente o backup local em JSON ou CSV.

---

## 6. Requisitos Funcionais

### 6.1 Requisitos Principais

| ID | Requisito | Prioridade | Critério de Aceite |
|----|-----------|-----------|-------------------|
| RF-01 | 🟡 O sistema deve exigir autenticação via senha única definida em `APP_PASSWORD` no `.env` para acessar qualquer página protegida ou endpoint `/api/*` (exceto `/login`, `/api/auth/login`, `/api/health` e assets públicos do PWA). | Must | Requisições sem cookie de sessão válido redirecionam páginas para `/login` e retornam HTTP `401` em endpoints `/api/*`. |
| RF-02 | 🟡 O sistema deve criar sessão autenticada com cookie `HttpOnly`, `SameSite=Lax` e assinatura HMAC derivada de `SESSION_SECRET`, respeitando duração configurável (`SESSION_MAX_AGE_DAYS`, padrão `30 dias`). | Must | Após login válido, o cookie contém flag `HttpOnly` e `SameSite=Lax`, e mantém sessão ativa após recarregar o PWA. |
| RF-03 | 🟡 O sistema deve fornecer endpoint `POST /api/auth/logout` que invalida o cookie de sessão no cliente e redireciona o usuário para `/login`. | Must | Após logout, acessar `/` redireciona para `/login` e chamadas `/api/*` retornam HTTP `401`. |
| RF-04 | 🟡 O sistema deve disponibilizar manifest PWA válido (`/manifest.webmanifest`), ícones em `192x192` e `512x512` e service worker que habilite instalação na tela inicial em Android/iOS/desktop. | Must | O navegador reconhece o app como instalável sem erros de console no manifest ou registro do service worker. |
| RF-05 | 🟡 O sistema deve oferecer alternância manual entre tema claro, escuro e seguir sistema, persistindo a preferência localmente no navegador sem piscar tema incorreto no carregamento inicial. | Must | Ao selecionar tema escuro e recarregar a página, o fundo escuro é aplicado imediatamente na primeira renderização. |
| RF-06 | 🟡 O sistema deve persistir o banco SQLite em `/app/data/minha-farmacia.db` (caminho configurável via `DATABASE_URL`) e anexos de receitas em `/app/uploads`, executando migrações Prisma automaticamente na inicialização do contêiner. | Must | Ao reiniciar ou recriar o contêiner preservando volumes, os registros e arquivos permanecem íntegros e acessíveis. |
| RF-07 | 🟡 O sistema deve permitir exportar backup completo do banco em JSON (`GET /api/backup/export?format=json`) e exportação tabular por entidade em CSV UTF-8 com separador `;` (`GET /api/backup/export?format=csv&entity=<nome>`). | Must | O arquivo baixado contém `Content-Disposition: attachment`, timestamp no nome e 100% dos registros ativos e históricos. |
| RF-08 | 🟡 O sistema deve disponibilizar endpoint `GET /api/health` retornando status HTTP `200`, estado da conexão SQLite e versão da aplicação sem expor segredos ou dados clínicos. | Should | Com banco acessível retorna `{"status":"ok","db":"connected"}`; com banco inacessível retorna HTTP `503`. |
| RF-09 | 🟡 O sistema deve oferecer página de configurações centralizando o CEP padrão da residência, a janela padrão de alerta de validade (`30/60/90 dias`), a margem padrão de tolerância de dosagem (`±5%`) e os atalhos de exportação de backup. | Should | Alterações salvas em configurações persistem na tabela `AppConfig` e passam a ser usadas imediatamente pelos módulos dependentes. |
| RF-10 | 🟡 O usuário deve poder configurar um token opcional `INGEST_API_TOKEN` via `.env` para autenticar futuras chamadas REST automatizadas (scraping/n8n na V2) em endpoints de ingestão de cotações. | Could | Quando `INGEST_API_TOKEN` estiver definido, o header `Authorization: Bearer <token>` é aceito exclusivamente nos endpoints de ingestão permitidos. |

### 6.2 Fluxo Principal (Happy Path)

1. O usuário inicializa o stack via `docker compose up -d` com as variáveis `APP_PASSWORD`, `SESSION_SECRET`, `DATABASE_URL` e `UPLOADS_DIR` preenchidas.
2. O sistema aplica as migrações Prisma no SQLite em `/app/data` e passa a responder `200 OK` em `/api/health`.
3. O usuário acessa a aplicação pelo navegador do celular ou desktop e é direcionado para `/login`.
4. O usuário informa a senha única e confirma o acesso.
5. O sistema valida a senha em tempo constante, grava o cookie de sessão seguro e abre o dashboard principal respeitando o tema escolhido.
6. O usuário abre a área de Configurações, ajusta o CEP padrão e aciona o download de backup JSON/CSV.
7. Resultado: sessão autenticada ativa, PWA pronto para instalação, preferências salvas e backup baixado localmente.

### 6.3 Fluxos Alternativos

**Fluxo Alternativo A — Senha incorreta com limitação de tentativas:**
1. O usuário envia uma senha inválida em `/login`.
2. O sistema incrementa o contador de falhas em memória por IP, aguarda atraso curto e exibe mensagem genérica de credencial inválida (sem revelar comprimento ou dica da senha).
3. Após `5` tentativas consecutivas em `15 min`, o sistema bloqueia novas tentativas daquele IP por `15 min` retornando HTTP `429`.

**Fluxo Alternativo B — Flag `AUTH_DISABLED` não permitida por padrão:**
1. Se `APP_PASSWORD` não estiver definida na inicialização, o sistema recusa iniciar em modo de produção com log explícito de configuração obrigatória.

---

## 7. Requisitos Não-Funcionais

| ID | Requisito | Valor alvo | Observação |
|----|-----------|-----------|------------|
| RNF-01 | Performance | `P95 <= 300ms` | Carregamento de rotas SSR e queries SQLite em rede local |
| RNF-02 | Disponibilidade | Reinício automático (`restart: unless-stopped`) | Operação contínua em servidor doméstico UmbrelOS |
| RNF-03 | Segurança | Zero segredos no client bundle; cookie `HttpOnly` + `SameSite=Lax` | Comparação de senha com `crypto.timingSafeEqual` |
| RNF-04 | Acessibilidade | Contraste `>= 4.5:1` nos temas claro e escuro | Conformidade WCAG 2.1 AA para texto e alertas visuais |
| RNF-05 | Compatibilidade | Layout responsivo `>= 360px` (mobile) até `>= 1440px` (desktop) | Alvos de toque com altura mínima `44px` no PWA |

---

## 8. Design e Interface

**Componentes afetados:** Tela `/login`, shell de navegação responsivo (barra inferior no mobile / barra lateral no desktop), seletor de tema claro/escuro, página `/configuracoes`, `/manifest.webmanifest`, `sw.js` e endpoints `/api/auth/*`, `/api/health`, `/api/backup/export`, `/api/config`.

**Comportamento esperado:**
- A tela `/login` exibe apenas campo de senha, botão de entrada e identificação do aplicativo.
- A barra de navegação principal destaca os módulos: Painel/Estoque, Receitas, Cotações/Comparar, Compra do Mês e Configurações.
- O seletor de tema alterna instantaneamente entre Claro, Escuro e Sistema.

**Estados da UI:**
- Estado vazio: na primeira execução sem itens cadastrados, a página inicial exibe guia compacto de 3 passos (cadastrar perfil/item, informar lote, configurar CEP).
- Estado de carregamento: indicadores de carregamento discretos (skeleton/spinner) ao autenticar, salvar configurações ou gerar backup.
- Estado de erro: banner legível com motivo e ação sugerida (ex.: senha inválida, bloqueio temporário `429`, falha ao gerar exportação).
- Estado de sucesso: confirmação visual (toast) ao salvar configurações ou concluir exportação de backup.

---

## 9. Modelo de Dados

**Entidades novas ou modificadas:**

```
AppConfig {
  id: integer (singleton = 1)        // configuração global da residência
  default_cep: string | null         // CEP padrão (8 dígitos) para regras de frete
  expiry_alert_critical_days: int    // padrão: 30
  expiry_alert_warning_days: int     // padrão: 60
  expiry_alert_info_days: int        // padrão: 90
  dosage_tolerance_pct: float        // padrão: 5.0 (±5%)
  updated_at: datetime
}
```

**Migrações necessárias:** Sim — migração inicial Prisma criando `AppConfig` com registro seed singleton (`id = 1`).

---

## 10. Integrações e Dependências

| Dependência | Tipo | Impacto se indisponível |
|-------------|------|------------------------|
| Docker / UmbrelOS + volumes locais (`/app/data`, `/app/uploads`) | Obrigatória | Aplicação não sobe ou não persiste dados sem montagem correta de volumes |
| SQLite (via Prisma ORM) | Obrigatória | `/api/health` retorna HTTP `503` e operações de leitura/escrita retornam erro explícito |
| VPN / rede privada do usuário | Opcional (externa ao código) | Acesso permanece funcional na rede local LAN; uso externo na rua depende da VPN ativa |

---

## 11. Edge Cases e Tratamento de Erros

| Cenário | Trigger | Comportamento esperado |
|---------|---------|----------------------|
| EC-01: Variáveis obrigatórias ausentes | `APP_PASSWORD` ou `SESSION_SECRET` vazias no boot | O sistema interrompe inicialização em modo produção com mensagem clara no log listando a variável ausente. |
| EC-02: Força bruta em `/login` | `>= 5` senhas incorretas do mesmo IP em `15 min` | O sistema retorna HTTP `429` com tempo restante para nova tentativa, sem derrubar sessões já válidas. |
| EC-03: Volume `/app/data` sem permissão de escrita ou disco cheio | Falha de IO ao gravar no SQLite | O sistema retorna HTTP `503`, registra erro estruturado no log e preserva integridade do arquivo existente sem corromper o backup anterior. |
| EC-04: Queda de conectividade no celular (fora da VPN / sem rede) | Requisição `fetch` sofre timeout ou erro de rede | O service worker mantém o shell carregado e a UI exibe banner offline informando que consultas em cache são apenas leitura e gravações exigem reconexão. |
| EC-05: Cookie expirado ou adulterado | `SESSION_SECRET` rotacionada ou token HMAC inválido | O middleware limpa o cookie, retorna HTTP `401` em `/api/*` e redireciona páginas protegidas para `/login`. |

---

## 12. Segurança e Privacidade

- **Autenticação:** senha única via `APP_PASSWORD` no `.env`, validada no backend com comparação em tempo constante.
- **Autorização:** sessão única doméstica; endpoints `/api/ingest/*` podem opcionalmente aceitar `INGEST_API_TOKEN` para automação futura (V2).
- **Dados sensíveis:** receitas e registros de saúde permanecem exclusivamente em volumes locais sem telemetria. Cookie de sessão usa `HttpOnly` e `SameSite=Lax`. Flag `Secure` deve ser ativada via `COOKIE_SECURE=true` quando acessado via HTTPS/VPN com TLS.
- **Auditoria:** logs estruturados no stdout do contêiner para falhas de login, erros de IO e exportações de backup (sem registrar senhas ou tokens).

---

## 13. Plano de Rollout

- **Estratégia:** Deploy local self-hosted em contêiner único no UmbrelOS via `docker compose up -d --build`.
- **Como reverter (rollback):** antes de atualizar imagem em produção, exportar backup JSON e copiar `/app/data/minha-farmacia.db`; para reverter, restaurar a tag anterior da imagem e o snapshot do banco SQLite.
- **Monitoramento pós-deploy:** validar `/api/health` (`200 OK`), realizar login/logout, testar alternância de tema e confirmar download do backup JSON nas primeiras `24h`.

---

## 14. Open Questions

| # | Pergunta | Impacto | Dono | Prazo |
|---|---------|---------|------|-------|
| OQ-01 | 🟡 ⚠️ ABERTO: O backup exportado deve incluir também um `.zip` com os arquivos de receitas de `/app/uploads` ou apenas os metadados/banco na V1? | Médio | Ítalo | Antes da implementação |
| OQ-02 | 🟡 ⚠️ ABERTO: A aplicação será publicada atrás de proxy HTTPS (Tailscale Serve / Caddy) no UmbrelOS para ativar `COOKIE_SECURE=true` por padrão? | Baixo | Ítalo | Antes do deploy V1 |

---

## 15. Decisões Tomadas (Decision Log)

| Decisão | Alternativas consideradas | Racional |
|---------|--------------------------|---------|
| 🟡 Monólito leve Next.js + TypeScript + SQLite/Prisma em Docker | Microsserviços ou Postgres externo | Menor consumo de RAM/disco no UmbrelOS, backup em arquivo único e manutenção simples. |
| 🟡 Senha única via `.env` com cookie HMAC | Login multi-usuário com RBAC | Atende ao uso doméstico privado com mínima fricção e sem gestão de contas. |
| 🟡 Exportação CSV com separador `;` e UTF-8 | Separador `,` | Compatibilidade direta com Excel em pt-BR sem quebrar números decimais com vírgula. |

---

## Apêndice

### Referências
- `../prd.md` — PRD do projeto `Minha_Farmarcia`
- `../personas.md` — Persona `Gestor Familiar Self-Hosted`
- `../ideation.md` — Brainstorm e métricas de sucesso

### Histórico de Revisões
| Versão | Data | Autor | Mudanças |
|--------|------|-------|---------|
| 1.0 | 2026-12-22 | reversa-spec-sdd | Criação inicial |

---

## Relatório de Avaliação

```text
============================================================
  SPEC QUALITY REPORT
  Arquivo: _reversa_sdd/sdd/acesso-pwa-e-backup.md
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
