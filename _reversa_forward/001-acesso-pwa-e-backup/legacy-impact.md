# Legacy Impact: 001-acesso-pwa-e-backup

> **Feature greenfield, sem legado pré-existente. Âncora: prd.md + specs SDD.**
> Data: `2026-12-22`
> Identificador: `001-acesso-pwa-e-backup`
> Política de edição (`.reversa/reversa-config.json`): `allowLegacyEdits: true`, `allowedPaths: []` (liberação irrestrita confirmada pelo usuário).

## Arquivos criados

| Arquivo afetado | Componente | Tipo | Severidade | Justificativa |
|-----------------|------------|------|------------|---------------|
| `package.json`, `package-lock.json`, `tsconfig.json`, `next.config.ts`, `postcss.config.mjs`, `vitest.config.ts` | `_reversa_sdd/sdd/acesso-pwa-e-backup.md` | componente-novo | LOW | Configuração inicial Next.js 15 standalone, TypeScript strict, Tailwind v4 e Vitest. |
| `.env.example`, `.gitignore`, `.dockerignore`, `Dockerfile`, `docker-entrypoint.sh`, `docker-compose.yml` | `_reversa_sdd/sdd/acesso-pwa-e-backup.md` | componente-novo | MEDIUM | Empacotamento Docker/UmbrelOS com volumes `/app/data` e `/app/uploads` e healthcheck. |
| `prisma/schema.prisma`, `prisma/migrations/20261222000000_init_app_config/migration.sql`, `prisma/migrations/migration_lock.toml`, `prisma/seed.ts` | `_reversa_sdd/sdd/acesso-pwa-e-backup.md` | componente-novo | MEDIUM | Baseline Prisma 6 SQLite com singleton `AppConfig` (`id=1`) e defaults `30/60/90` dias e `±5%`. |
| `src/lib/env.ts`, `src/lib/logger.ts`, `src/instrumentation.ts` | `_reversa_sdd/sdd/acesso-pwa-e-backup.md` | componente-novo | HIGH | Validação *fail-fast* de `APP_PASSWORD`/`SESSION_SECRET` em produção e logger JSON com redação de segredos. |
| `src/lib/db.ts`, `src/lib/storage.ts`, `src/lib/config/app-config.ts` | `_reversa_sdd/sdd/acesso-pwa-e-backup.md` | componente-novo | MEDIUM | Singleton Prisma com pragmas WAL/`busy_timeout`/`foreign_keys`, diretório de uploads e serviço `AppConfig`. |
| `src/lib/auth/session.ts`, `src/lib/auth/password.ts`, `src/lib/auth/rate-limit.ts`, `src/lib/auth/ingest.ts`, `src/middleware.ts` | `_reversa_sdd/sdd/acesso-pwa-e-backup.md` | componente-novo | HIGH | Sessão HMAC-SHA256 Web Crypto, comparação em tempo constante, rate limit `5/15min` e guarda `verifyIngestAuth`. |
| `src/app/api/auth/login/route.ts`, `src/app/api/auth/logout/route.ts`, `src/app/api/auth/session/route.ts` | `_reversa_sdd/sdd/acesso-pwa-e-backup.md` | componente-novo | HIGH | Endpoints de autenticação por senha única e cookie configurável via `COOKIE_SECURE`. |
| `src/app/api/health/route.ts`, `src/app/api/config/route.ts` | `_reversa_sdd/sdd/acesso-pwa-e-backup.md` | componente-novo | MEDIUM | Healthcheck público (`SELECT 1` + `appConfig.count()`) e API REST de configurações globais. |
| `src/lib/backup/registry.ts`, `src/lib/backup/csv.ts`, `src/lib/backup/json.ts`, `src/lib/backup/uploads-zip.ts`, `src/types/archiver.d.ts`, `src/app/api/backup/export/route.ts`, `src/app/api/backup/uploads/route.ts` | `_reversa_sdd/sdd/acesso-pwa-e-backup.md` | componente-novo | MEDIUM | Exportadores locais JSON, CSV (`;` UTF-8 + proteção contra fórmulas) e ZIP streaming de uploads. |
| `src/app/manifest.ts`, `public/sw.js`, `public/icons/icon-192.png`, `public/icons/icon-512.png` | `_reversa_sdd/sdd/acesso-pwa-e-backup.md` | componente-novo | LOW | Manifesto PWA instalável, ícones PNG e service worker conservador (sem cache de API/auth). |
| `src/app/globals.css`, `src/app/layout.tsx`, `src/components/*.tsx`, `src/app/login/page.tsx`, `src/app/(protected)/layout.tsx`, `src/app/(protected)/page.tsx`, `src/app/(protected)/configuracoes/page.tsx` | `_reversa_sdd/sdd/acesso-pwa-e-backup.md` | componente-novo | LOW | Interface responsiva claro/escuro sem flash, guia de 3 passos, `/login` e `/configuracoes`. |
| `tests/*.test.ts`, `tests/mocks/server-only.ts` | `_reversa_sdd/sdd/acesso-pwa-e-backup.md` | componente-novo | LOW | 19 testes unitários cobrindo sessão, rate limit, env/ingest, `AppConfig` e backup JSON/CSV/ZIP. |

## Diff conceitual por componente

### `_reversa_sdd/sdd/acesso-pwa-e-backup.md`
Feature greenfield inaugurando a aplicação Next.js 15 standalone + Prisma 6 SQLite. Foram criados o middleware Edge com verificação HMAC-SHA256 via Web Crypto API, as rotas de autenticação e rate limiting por IP, a tabela `app_config` (singleton), a verificação pública `/api/health`, os três fluxos de exportação de backup (JSON, CSV `;` UTF-8 e ZIP streaming de `/app/uploads`), o PWA instalável com tema claro/escuro/sistema sem flash e os arquivos de containerização Docker/UmbrelOS.

## Preservadas

Nenhuma regra 🟢 pré-existente (projeto greenfield, sem código legado anterior).

## Modificadas

Nenhuma regra 🟢 pré-existente modificada (projeto greenfield, sem código legado anterior).
