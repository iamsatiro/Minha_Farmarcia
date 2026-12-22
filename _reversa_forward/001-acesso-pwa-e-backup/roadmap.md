# Roadmap: Acesso, PWA, Infraestrutura Self-Hosted e Backup

> Identificador: `001-acesso-pwa-e-backup`
> Data: `2026-12-22`
> Requirements: `_reversa_forward/001-acesso-pwa-e-backup/requirements.md`
> Confidência: 🟢 CONFIRMADO, 🟡 INFERIDO, 🔴 LACUNA

## 1. Resumo da abordagem

A feature `001-acesso-pwa-e-backup` inaugura o repositório greenfield do **Minha Farmácia** como um monólito leve em **Next.js 15 (`output: "standalone"`, App Router) + React 19 + TypeScript (`strict: true`) + Tailwind CSS v4 + Prisma 6 + SQLite**, empacotado em imagem multi-stage Docker (`node:22-slim`) pronta para UmbrelOS. A proteção de acesso combina validação *fail-fast* de `APP_PASSWORD` e `SESSION_SECRET` no boot de produção, comparação de senha em tempo constante no Node.js (`crypto.timingSafeEqual`), rate limiting em memória por IP (`5` falhas em `15 min` → HTTP `429`) e cookie de sessão `mf_session` assinado com HMAC-SHA256 via **Web Crypto API** (compatível tanto com Edge Middleware quanto com Route Handlers). A camada de dados persiste `AppConfig` singleton em `/app/data/minha-farmacia.db` (modo WAL) com `prisma migrate deploy` automático na inicialização, enquanto o shell responsivo entrega PWA instalável (`manifest.ts` + `public/sw.js` conservador com banner offline), tema claro/escuro/sistema sem flash e exportação local em três fluxos: JSON completo, CSV (`;` UTF-8) por entidade e ZIP em streaming (`/app/uploads`) via `archiver`.

## 2. Princípios aplicados

O arquivo `.reversa/principles.md` ainda não existe neste projeto; portanto, não há conflito com princípios formais registrados. As diretrizes abaixo foram verificadas contra as restrições fundadoras de `_reversa_sdd/prd.md#6-restrições`:

| Princípio | Como a feature se relaciona | Status |
|-----------|------------------------------|--------|
| Self-hosted local sem telemetria (`_reversa_sdd/prd.md#6-restrições`) | Dados e anexos ficam apenas em `/app/data` e `/app/uploads`, sem chamadas externas obrigatórias ou sincronização em nuvem. | respeita |
| Zero segredos no cliente (`_reversa_sdd/prd.md#6-restrições`) | `APP_PASSWORD`, `SESSION_SECRET` e `INGEST_API_TOKEN` são lidos exclusivamente no servidor; nenhuma chave usa prefixo `NEXT_PUBLIC_`. | respeita |
| Simplicidade sem RBAC (`_reversa_sdd/prd.md#5-não-objetivos-out`) | Sessão única doméstica controlada por senha única no `.env`, evitando contas, papéis e recuperação por e-mail. | respeita |
| Backup portátil local (`_reversa_sdd/prd.md#4-escopo-in`) | Exportação em JSON, CSV (`;` UTF-8) e ZIP separado dos anexos, sem fluxo de restauração pela UI na V1. | respeita |

## 3. Decisões técnicas

| ID | Decisão | Justificativa | Alternativas descartadas | Confidência |
|----|---------|----------------|--------------------------|-------------|
| D-01 | Adotar **Next.js 15 (`^15.5.0`, App Router, `output: "standalone"`)** com React 19, TypeScript `strict` e Tailwind CSS v4 | Linha estável com suporte padrão a `src/middleware.ts`, bundle enxuto para contêiner e alinhamento direto com a stack planejada no PRD. | Next.js 16 (mudança de `middleware.ts` para `proxy.ts` sem ganho para a V1); SPA + API separada (mais complexidade operacional no UmbrelOS). | 🟡 |
| D-02 | Adotar **Prisma 6 (`^6.19.3`)** com SQLite (`provider = "sqlite"`), modo `WAL`, `busy_timeout=5000` e `foreign_keys=ON` | Estável e zero-boilerplate para SQLite em arquivo único (`/app/data/minha-farmacia.db`), evitando instabilidade de RC e configuração extra de driver adapter. | Prisma 8 RC (`8.0.0-rc.45`, pré-release); Prisma 7 (exige driver adapter extra sem benefício para SQLite local); Postgres externo (peso desnecessário no UmbrelOS). | 🟡 |
| D-03 | Assinar e validar o cookie `mf_session` (`v1.<expEpochSec>.<base64url(HMAC-SHA256)>`) com **Web Crypto API (`crypto.subtle`)** e `COOKIE_SECURE` configurável (padrão `false`) | O mesmo verificador roda em Edge Middleware e em Route Handlers Node.js sem dependências externas; `COOKIE_SECURE=false` garante funcionamento direto no IP da LAN e `true` habilita proteção sob proxy HTTPS. | Módulo `crypto` do Node no middleware (incompatível com Edge Runtime); sessão em tabela SQLite (consulta extra ao banco em toda navegação); JWT de biblioteca externa (dependência desnecessária). | 🟡 |
| D-04 | Comparar `APP_PASSWORD` e `INGEST_API_TOKEN` com `crypto.timingSafeEqual` (normalizando digests SHA-256) e aplicar rate limiter em memória por IP (`5` falhas / `15 min` → HTTP `429`) | Mitiga *timing attacks* e força bruta sem adicionar Redis ao stack doméstico. | Redis externo (overengineering para instância única); comparação direta `===` (vulnerável a comparação não constante). | 🟡 |
| D-05 | Validar `APP_PASSWORD` e `SESSION_SECRET` com política *fail-fast* no boot de produção (`instrumentation.ts` / helper `getEnv`) | Impede que o serviço suba desprotegido ou com segredo vazio no UmbrelOS (`RN-03`). | Gerar segredo aleatório em boot (invalidaria sessões a cada restart); desativar auth silenciosamente (viola segurança). | 🟡 |
| D-06 | Implementar alternância de tema (`light`, `dark`, `system`) com chave `mf-theme` em `localStorage` e script inline síncrono no `<head>` | Aplica a classe `.dark` antes da primeira pintura (SSR + hidratação), eliminando flash de tema errado (`RF-05`). | Aplicar tema apenas em `useEffect` (causa flash claro/escuro); armazenar tema no SQLite (impede tema imediato em `/login` sem sessão). | 🟡 |
| D-07 | Entregar PWA com `src/app/manifest.ts` (`/manifest.webmanifest`), ícones `192x192` e `512x512` em `public/icons/` e `public/sw.js` conservador (rede obrigatória para `/api/*`, `/login` e redirecionamentos `3xx`; *stale-while-revalidate* apenas para assets públicos estáticos) + banner offline | Viabiliza instalação na tela inicial e aviso de leitura offline sem risco de cachear respostas autenticadas ou vazar dados após logout (`RF-04`). | `next-pwa` / Workbox complexo (dependências frágeis em build Next 15); cachear páginas SSR autenticadas (risco de exibir dados antigos pós-logout). | 🟡 |
| D-08 | Exportar backup via três endpoints (`GET /api/backup/export?format=json`, `GET /api/backup/export?format=csv&entity=<nome>` e `GET /api/backup/uploads` em streaming ZIP com `archiver@^8`) apoiados por um registro extensível `BACKUP_ENTITIES` | Mantém consumo de RAM baixo ao compactar `/app/uploads`, protege CSV contra injeção de fórmulas (`=`, `+`, `-`, `@`) e permite que os módulos `002`–`007` pluguem suas entidades sem reescrever o exportador. | `jszip` carregando todos os anexos em RAM (risco de OOM em receitas grandes); ZIP único misturando JSON e binários (contraria decisão do `/reversa-clarify`). | 🟡 |
| D-09 | Implementar utilitário `verifyIngestAuth(request)` para `Authorization: Bearer <INGEST_API_TOKEN>` e reservar guarda explícita apenas para `/api/ingest/*` | Prepara o contrato para scraping/n8n na V2 (`RF-10`) garantindo isolamento estrito (retorna `401` em qualquer rota fora de `/api/ingest/*`). | Usar `APP_PASSWORD` em automações externas (expõe credencial humana); misturar token de ingestão com cookie de sessão. | 🟡 |
| D-10 | Empacotar runtime com `Dockerfile` multi-stage (`node:22-slim`), `docker-entrypoint.sh` executando `prisma migrate deploy` + seed idempotente e `docker-compose.yml` com volumes `./data:/app/data`, `./uploads:/app/uploads` e `healthcheck` em `/api/health` | Inicialização previsível no UmbrelOS com reinício automático (`restart: unless-stopped`) e separação clara entre código imutável e dados persistidos. | Rodar `next dev` em produção (lento e alto consumo de RAM); embutir banco dentro da camada do contêiner (perda de dados ao atualizar imagem). | 🟡 |

## 4. Premissas

Não há marcadores `[DÚVIDA]` pendentes em `_reversa_forward/001-acesso-pwa-e-backup/requirements.md` (todas as lacunas foram resolvidas na sessão `/reversa-clarify` de `2026-12-22`). Registram-se apenas duas premissas operacionais de implementação:

| Premissa | Origem (`requirements.md` seção) | Risco se errada |
|----------|----------------------------------|-----------------|
| Extração do IP no rate limiter confia em `x-forwarded-for` somente quando `TRUST_PROXY=true` (padrão `false`, usando `request.ip` ou bucket `"local"` quando ausente em dev/LAN direta). | `§4 RN-02` e `§6 Segurança` | Atrás de proxy reverso sem `TRUST_PROXY=true`, múltiplos clientes na rede compartilhariam o mesmo contador de tentativas até ajustar a variável no `.env`. |
| Na Feature `001`, a única entidade de banco existente é `app_config`; portanto, `GET /api/backup/export?format=json` e `format=csv&entity=app_config` cobrem `100%` dos registros existentes hoje, e as features `002`–`007` registrarão suas entidades no array central `BACKUP_ENTITIES`. | `§5 RF-07` e `§9 Esclarecimentos` | Se uma feature futura esquecer de registrar sua tabela em `BACKUP_ENTITIES`, a exportação ficaria incompleta; mitigado por teste unitário verificando alinhamento no registro. |

## 5. Delta arquitetural

Por se tratar de base greenfield, ainda não existe `_reversa_sdd/architecture.md`; os componentes abaixo são novos e ancorados na spec `_reversa_sdd/sdd/acesso-pwa-e-backup.md`:

| Componente | Arquivo de origem no legado | Tipo de mudança | Resumo |
|------------|------------------------------|-----------------|--------|
| `auth-session-guard` | `_reversa_sdd/sdd/acesso-pwa-e-backup.md#61-requisitos-principais` | componente-novo | Middleware Edge + rotas `/api/auth/login`, `/api/auth/logout`, `/api/auth/session`, rate limiter em memória e helper `verifyIngestAuth`. |
| `storage-prisma-sqlite` | `_reversa_sdd/sdd/acesso-pwa-e-backup.md#9-modelo-de-dados` | componente-novo | Schema Prisma 6 SQLite, singleton `AppConfig`, seed idempotente, helper `ensureLocalStorage()` e rotas `/api/config` e `/api/health`. |
| `app-shell-pwa` | `_reversa_sdd/sdd/acesso-pwa-e-backup.md#8-design-e-interface` | componente-novo | Shell responsivo (sidebar desktop / bottom nav mobile), `/login`, `/` (guia de 3 passos quando vazio), `/configuracoes`, seletor de tema sem flash, `manifest.ts`, ícones e `public/sw.js` com banner offline. |
| `backup-exporter` | `_reversa_sdd/sdd/acesso-pwa-e-backup.md#61-requisitos-principais` | componente-novo | Registro extensível `BACKUP_ENTITIES`, exportadores JSON e CSV (`;` UTF-8 com sanitização de fórmula) e streaming ZIP de `/app/uploads` via `archiver`. |
| `docker-umbrelos-runtime` | `_reversa_sdd/sdd/acesso-pwa-e-backup.md#13-plano-de-rollout` | componente-novo | `Dockerfile` multi-stage (`node:22-slim`), `docker-entrypoint.sh`, `docker-compose.yml`, `.env.example`, `.dockerignore` e `.gitignore` da aplicação. |

## 6. Delta no modelo de dados

- Resumo das mudanças: criação da baseline Prisma 6 (`provider = "sqlite"`) com a tabela `app_config` (registro singleton `id = 1` contendo `default_cep`, `expiry_alert_critical_days = 30`, `expiry_alert_warning_days = 60`, `expiry_alert_info_days = 90`, `dosage_tolerance_pct = 5.0` e `updated_at`), configuração de pragmas SQLite (`WAL`, `busy_timeout=5000`, `foreign_keys=ON`) e definição do registro `BACKUP_ENTITIES` para futuras tabelas.
- Detalhe completo em: `_reversa_forward/001-acesso-pwa-e-backup/data-delta.md`

## 7. Delta de contratos externos

| Contrato | Tipo | Arquivo de detalhe |
|----------|------|--------------------|
| `auth-http` (`/api/auth/*`, middleware e guarda `/api/ingest/*`) | HTTP | `_reversa_forward/001-acesso-pwa-e-backup/interfaces/auth-http.md` |
| `config-http` (`GET/PATCH /api/config`) | HTTP | `_reversa_forward/001-acesso-pwa-e-backup/interfaces/config-http.md` |
| `backup-http` (`GET /api/backup/export` e `GET /api/backup/uploads`) | HTTP / arquivo | `_reversa_forward/001-acesso-pwa-e-backup/interfaces/backup-http.md` |
| `health-pwa-http` (`GET /api/health`, `/manifest.webmanifest`, `/sw.js`) | HTTP | `_reversa_forward/001-acesso-pwa-e-backup/interfaces/health-pwa-http.md` |

## 8. Plano de migração

1. Inicializar o projeto Node/Next.js 15 (`package.json`, `tsconfig.json`, `next.config.ts`, `postcss.config.mjs`, Tailwind v4, Vitest, `.env.example`) e fixar dependências estáveis (`next@^15.5.0`, `prisma@^6.19.3`, `@prisma/client@^6.19.3`, `zod@^4`, `archiver@^8`, `lucide-react`).
2. Criar `prisma/schema.prisma` com o modelo `AppConfig` e gerar a migração inicial `init_app_config` (`prisma/migrations/`).
3. Criar `prisma/seed.ts` idempotente (`upsert` de `AppConfig` com `id = 1` e defaults `30/60/90` dias e `5.0%`).
4. Configurar `docker-entrypoint.sh` para garantir existência de `/app/data` e `/app/uploads`, executar `prisma migrate deploy` e `prisma db seed` (idempotente) antes de subir `node server.js`.
5. Validar reinício completo do contêiner preservando volumes locais e verificar que `AppConfig` editado não é sobrescrito pelo seed nem perdido no restart.

## 9. Riscos e mitigações

| Risco | Impacto | Probabilidade | Mitigação |
|-------|---------|---------------|-----------|
| Incompatibilidade do módulo `crypto` do Node no Edge Middleware do Next.js | alto | alta | Usar exclusivamente Web Crypto API (`crypto.subtle`) em `src/lib/auth/session.ts`; reservar Node `crypto.timingSafeEqual` apenas para Route Handlers (`runtime = "nodejs"`). |
| Erro de permissão ou lock SQLite em `/app/data` e `/app/uploads` no UmbrelOS | alto | média | Definir `PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000;`, garantir `chown`/permissão de escrita no `Dockerfile` para o diretório de volumes e retornar HTTP `503` limpo em falhas de IO. |
| Service Worker cachear rotas autenticadas ou respostas `307` de redirecionamento | alto | média | Restringir cache do `public/sw.js` estritamente a assets estáticos públicos (`/manifest.webmanifest`, `/icons/*`, `/_next/static/*`) e usar `network-only` para `/api/*`, `/login` e navegações HTML sensíveis. |
| Vazamento acidental de `APP_PASSWORD`, `SESSION_SECRET` ou `GEMINI_API_KEY` no bundle cliente | alto | baixa | Isolar leitura de env em `src/lib/env.ts` com `server-only`, proibir prefixo `NEXT_PUBLIC_` para segredos e adicionar verificação no teste/build. |
| Pico de memória ao compactar diretório `/app/uploads` grande em ZIP | médio | baixa | Transmitir o ZIP diretamente em stream (`archiver` + `ReadableStream` / `PassThrough`), evitando bufferizar o arquivo inteiro na memória. |
| Quebra de planilha ou injeção de fórmula em exportação CSV | médio | média | Usar UTF-8 com BOM opcional? Não — manter UTF-8 sem BOM com escaping RFC-4180 para `;`, aspas e quebras de linha, e prefixar com apóstrofo valores iniciados por `=`, `+`, `-`, `@`. |

## 10. Critério de pronto

- [ ] Todas as ações do `actions.md` marcadas `[X]`
- [ ] `cross-check.md` (se executado) sem CRITICAL nem HIGH
- [ ] `regression-watch.md` gerado
- [ ] Suíte Vitest cobrindo sessão HMAC, rate limit `429`, `COOKIE_SECURE`, `verifyIngestAuth`, validação de `AppConfig`, CSV (`;` UTF-8 + formula escaping), JSON e ZIP vazio/populado 100% verde
- [ ] `npm run build` concluído com zero erros de TypeScript e zero segredos no client bundle
- [ ] Re-extração reversa executada e sem regressão vermelha (recomendado, não obrigatório)

## 11. Histórico de alterações

| Data | Alteração | Autor |
|------|-----------|-------|
| 2026-12-22 | Versão inicial gerada por `/reversa-plan` | reversa |
