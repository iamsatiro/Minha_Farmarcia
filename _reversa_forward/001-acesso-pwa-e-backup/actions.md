# Actions: Acesso, PWA, Infraestrutura Self-Hosted e Backup

> Identificador: `001-acesso-pwa-e-backup`
> Data: `2026-12-22`
> Roadmap: `_reversa_forward/001-acesso-pwa-e-backup/roadmap.md`

## Resumo

| Métrica | Valor |
|---------|-------|
| Total de ações | 27 |
| Paralelizáveis (`[//]`) | 22 |
| Maior cadeia de dependência | 10 |

## Fase 1, Preparação

| ID | Descrição | Dependências | Paralelismo | Arquivo alvo | Confidência | Status |
|----|-----------|--------------|-------------|--------------|-------------|--------|
| T001 | Criar `package.json`, `tsconfig.json`, `next.config.ts` (`output: "standalone"` e header `no-cache` para `/sw.js`) e `postcss.config.mjs` com Next.js 15, React 19, Prisma 6, Tailwind v4, Zod, `archiver`, `lucide-react` e Vitest | - | `[//]` | `package.json` | 🟡 | [X] |
| T002 | Criar `.env.example`, `.gitignore` e `.dockerignore` cobrindo variáveis de autenticação/volumes/ingestão e exclusão de `.env`, `node_modules`, `data/` e `uploads/` | - | `[//]` | `.env.example` | 🟡 | [X] |
| T003 | Criar `vitest.config.ts` com alias `@/` e ambiente Node.js para testes unitários | T001 | `[//]` | `vitest.config.ts` | 🟡 | [X] |
| T004 | Criar `prisma/schema.prisma` (SQLite + modelo `AppConfig` singleton `app_config`), migração inicial `init_app_config` e `prisma/seed.ts` idempotente | T001 | `[//]` | `prisma/schema.prisma` | 🟡 | [X] |
| T005 | Instalar dependências (`npm install`), gerar Prisma Client e aplicar migração inicial mais seed no banco local | T001, T004 | - | `package-lock.json` | 🟡 | [X] |

## Fase 2, Testes

| ID | Descrição | Dependências | Paralelismo | Arquivo alvo | Confidência | Status |
|----|-----------|--------------|-------------|--------------|-------------|--------|
| T006 | Criar testes unitários de assinatura/verificação `mf_session` via Web Crypto HMAC-SHA256, expiração e flag `COOKIE_SECURE` (`RF-02`, `RF-03`) | T003, T005 | `[//]` | `tests/auth-session.test.ts` | 🟡 | [X] |
| T007 | Criar testes unitários do rate limiter em memória (`5` falhas em `15 min` → `429` + `Retry-After`) e limpeza após login válido (`RN-02`) | T003, T005 | `[//]` | `tests/rate-limit.test.ts` | 🟡 | [X] |
| T008 | Criar testes unitários da validação *fail-fast* de variáveis obrigatórias (`RN-03`) e do isolamento de `verifyIngestAuth` (`RF-10`, `RN-07`) | T003, T005 | `[//]` | `tests/env-and-ingest.test.ts` | 🟡 | [X] |
| T009 | Criar testes unitários da validação Zod de `AppConfig` (`defaultCep` 8 dígitos, janelas `critical < warning < info <= 365`, tolerância `0..50%`) (`RF-09`, `RN-05`) | T003, T005 | `[//]` | `tests/config-validation.test.ts` | 🟡 | [X] |
| T010 | Criar testes unitários dos exportadores JSON, CSV (`;` UTF-8 + RFC-4180 + neutralização de fórmulas) e ZIP streaming vazio, populado e com bloqueio de symlink externo (`RF-07`, `RN-06`) | T003, T005 | `[//]` | `tests/backup-export.test.ts` | 🟡 | [X] |

## Fase 3, Núcleo

| ID | Descrição | Dependências | Paralelismo | Arquivo alvo | Confidência | Status |
|----|-----------|--------------|-------------|--------------|-------------|--------|
| T011 | Implementar leitura validada de ambiente (`src/lib/env.ts` com `server-only` e *fail-fast* em produção) e logger JSON estruturado (`src/lib/logger.ts` sem segredos) | T005 | `[//]` | `src/lib/env.ts` | 🟡 | [X] |
| T012 | Implementar singleton Prisma com pragmas SQLite (`WAL`, `busy_timeout=5000`, `foreign_keys=ON`) em `src/lib/db.ts` e helper de volumes locais em `src/lib/storage.ts` | T005 | `[//]` | `src/lib/db.ts` | 🟡 | [X] |
| T013 | Implementar criação e verificação de cookie `mf_session` HMAC-SHA256 via Web Crypto API e serialização respeitando `COOKIE_SECURE` | T011 | `[//]` | `src/lib/auth/session.ts` | 🟡 | [X] |
| T014 | Implementar comparação em tempo constante (`src/lib/auth/password.ts`), rate limiter em memória por IP (`src/lib/auth/rate-limit.ts`) e guarda `verifyIngestAuth` (`src/lib/auth/ingest.ts`) | T011, T013 | `[//]` | `src/lib/auth/password.ts` | 🟡 | [X] |
| T015 | Implementar schema Zod e serviço do singleton `AppConfig` (`getAppConfig`, `updateAppConfig`) | T012 | `[//]` | `src/lib/config/app-config.ts` | 🟡 | [X] |
| T016 | Implementar registro extensível `BACKUP_ENTITIES` (`src/lib/backup/registry.ts`), exportador JSON (`src/lib/backup/json.ts`) e exportador CSV `;` UTF-8 com sanitização de fórmula (`src/lib/backup/csv.ts`) | T012 | `[//]` | `src/lib/backup/registry.ts` | 🟡 | [X] |
| T017 | Implementar gerador ZIP em streaming de `UPLOADS_DIR` com `archiver`, bloqueio de symlinks fora da raiz e contagem `filesCount` | T012 | `[//]` | `src/lib/backup/uploads-zip.ts` | 🟡 | [X] |

## Fase 4, Integração

| ID | Descrição | Dependências | Paralelismo | Arquivo alvo | Confidência | Status |
|----|-----------|--------------|-------------|--------------|-------------|--------|
| T018 | Implementar `src/middleware.ts` (allowlist pública, redirecionamento `307` em páginas, `401` em `/api/*`, limpeza de cookie inválido) e `src/instrumentation.ts` (*fail-fast* no boot) | T013 | `[//]` | `src/middleware.ts` | 🟡 | [X] |
| T019 | Implementar rotas `POST /api/auth/login`, `POST /api/auth/logout` e `GET /api/auth/session` conforme `interfaces/auth-http.md` | T014 | `[//]` | `src/app/api/auth/login/route.ts` | 🟡 | [X] |
| T020 | Implementar rotas `GET /api/health` (pública, `200`/`503`) e `GET`/`PATCH /api/config` conforme `interfaces/health-pwa-http.md` e `interfaces/config-http.md` | T012, T015 | `[//]` | `src/app/api/config/route.ts` | 🟡 | [X] |
| T021 | Implementar rotas `GET /api/backup/export` (`json` e `csv`) e `GET /api/backup/uploads` (ZIP streaming com `X-Backup-Files-Count`) conforme `interfaces/backup-http.md` | T016, T017 | `[//]` | `src/app/api/backup/export/route.ts` | 🟡 | [X] |
| T022 | Implementar manifesto PWA (`src/app/manifest.ts`), ícones PNG `192x192` e `512x512` em `public/icons/` e service worker conservador (`public/sw.js`) | T005 | `[//]` | `public/sw.js` | 🟡 | [X] |
| T023 | Implementar `src/app/globals.css` (Tailwind v4 com variante `.dark`), `src/app/layout.tsx` com script anti-flash de tema no `<head>`, `src/components/theme-provider.tsx` e `src/components/theme-toggle.tsx` | T022 | - | `src/app/layout.tsx` | 🟡 | [X] |
| T024 | Implementar `src/components/pwa-register.tsx`, `src/components/offline-banner.tsx`, `src/components/app-shell.tsx` responsivo e `src/app/(protected)/layout.tsx` | T023 | - | `src/components/app-shell.tsx` | 🟡 | [X] |
| T025 | Implementar páginas `/login` (`login-form.tsx`), `/` protegida com guia inicial de `3 passos` (`onboarding-steps.tsx`) e `/configuracoes` (`settings-panel.tsx` com parâmetros globais e downloads JSON/CSV/ZIP) | T019, T020, T021, T024 | - | `src/app/(protected)/configuracoes/page.tsx` | 🟡 | [X] |

## Fase 5, Polimento

| ID | Descrição | Dependências | Paralelismo | Arquivo alvo | Confidência | Status |
|----|-----------|--------------|-------------|--------------|-------------|--------|
| T026 | Criar `Dockerfile` multi-stage (`node:22-slim`), `docker-entrypoint.sh` (`prisma migrate deploy` + seed idempotente) e `docker-compose.yml` com volumes `/app/data`, `/app/uploads` e `healthcheck` | T004, T025 | `[//]` | `Dockerfile` | 🟡 | [X] |
| T027 | Executar `npm test` (Vitest) e `npm run build`, validar ausência de segredos no bundle cliente (`.next/static`) e registrar resumo final em `Notas de execução` | T006, T007, T008, T009, T010, T018, T025, T026 | - | `tests/backup-export.test.ts` | 🟡 | [X] |

## Notas de execução

- `2026-12-22`: Todas as 27 ações (`T001`–`T027`) concluídas com `allowLegacyEdits: true` e `allowedPaths: []`.
- Ajuste durante execução: `archiver@8.0.0` usa export nomeado `ZipArchive` (pure ESM); adicionada declaração `src/types/archiver.d.ts` e atualizado `src/lib/backup/uploads-zip.ts`.
- Ajuste durante execução: `DATABASE_URL` local corrigido de `file:./data/minha-farmacia.db` para `file:../data/minha-farmacia.db` (Prisma 6 resolve relativo a `prisma/schema.prisma`); no Docker o `docker-compose.yml` usa caminho absoluto `file:/app/data/minha-farmacia.db`.
- Ajuste durante execução: `checkDatabaseHealth()` em `src/lib/db.ts` passou a verificar `prisma.appConfig.count()` além de `SELECT 1` para detectar bancos não migrados.
- Verificações finais: `npm run typecheck` (0 erros), `npm test` (5/5 arquivos, 19/19 testes), `npm run build` (Next.js 15.5.31 standalone OK), 0 segredos em `.next/static/` e smoke test HTTP completo validado (`200/401/307/429`, `COOKIE_SECURE=false`, JSON/CSV/ZIP streaming).

## Histórico de alterações

| Data | Alteração | Autor |
|------|-----------|-------|
| 2026-12-22 | Versão inicial gerada por `/reversa-to-do` | reversa |
