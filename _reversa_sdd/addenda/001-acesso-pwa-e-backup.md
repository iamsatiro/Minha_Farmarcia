# Adendo de Entrega: 001-acesso-pwa-e-backup

> Identificador: `001-acesso-pwa-e-backup`
> Data: `2026-12-22T17:13:48.245Z`
> Cenário: `greenfield`

## Vigência

Vigente desde 2026-12-22.

## Resumo da entrega

Esta entrega implementa a base operacional protegida do **Minha Farmácia** (Next.js 15 standalone + TypeScript + Tailwind CSS v4 + Prisma 6 + SQLite WAL em Docker/UmbrelOS): autenticação por senha única configurável via `.env` com cookie `mf_session` HMAC-SHA256 (Web Crypto API) e flag `COOKIE_SECURE`, proteção contra força bruta (`5` tentativas / `15 min` → HTTP `429`), guarda isolada `verifyIngestAuth` para `INGEST_API_TOKEN` em `/api/ingest/*`, aplicativo web progressivo (PWA) instalável com tema claro/escuro/sistema sem flash, configurações globais `AppConfig` (`CEP`, janelas `30/60/90 dias` e tolerância `±5%`), verificação de saúde `/api/health`, exportação de backup local em JSON, CSV (`;` UTF-8) e ZIP em streaming de `/app/uploads`, além de guia inicial de `3 passos`.

**Ações concluídas:** `27` de `27` (`T001`–`T027`, `0` falhas) conforme `_reversa_forward/001-acesso-pwa-e-backup/progress.jsonl`.

## Impacto por artefato da extração

| Artefato | Seção | Tipo de impacto | Delta |
|----------|-------|-----------------|-------|
| `_reversa_sdd/prd.md` | `#4-escopo-in`, `#6-restrições` | `componente-novo` | A fundação self-hosted (`RF-01` a `RF-10`) está implementada em código Next.js 15 + Prisma 6 SQLite + Docker/UmbrelOS, incluindo `COOKIE_SECURE` configurável e backup export-only na V1 (JSON, CSV e ZIP separado de anexos), ver `_reversa_forward/001-acesso-pwa-e-backup/legacy-impact.md`. |
| `_reversa_sdd/sdd/acesso-pwa-e-backup.md` | `#61-requisitos-principais` (`RF-01`–`RF-03`, `RF-10`) | `componente-novo` | Autenticação por senha única, sessão HMAC-SHA256 Web Crypto, rate limit por IP, logout e guarda `verifyIngestAuth` implementados em `src/middleware.ts`, `src/lib/auth/*` e `src/app/api/auth/*`. |
| `_reversa_sdd/sdd/acesso-pwa-e-backup.md` | `#61-requisitos-principais` (`RF-04`, `RF-05`) | `componente-novo` | Manifesto PWA, ícones `192x192`/`512x512`, service worker conservador (`public/sw.js`), banner offline e alternância de tema sem flash implementados no shell responsivo. |
| `_reversa_sdd/sdd/acesso-pwa-e-backup.md` | `#61-requisitos-principais` (`RF-06`, `RF-08`, `RF-09`) e `#9-modelo-de-dados` | `componente-novo` | Banco SQLite com tabela `app_config` (`AppConfig` singleton), seed idempotente, `GET /api/health`, `GET/PATCH /api/config`, tela `/configuracoes` e guia inicial de `3 passos` implementados. |
| `_reversa_sdd/sdd/acesso-pwa-e-backup.md` | `#61-requisitos-principais` (`RF-07`) | `componente-novo` | Exportação JSON, CSV (`;` UTF-8 com neutralização de fórmulas) e ZIP em streaming de `UPLOADS_DIR` implementados via registro extensível `BACKUP_ENTITIES` em `src/lib/backup/*` e `src/app/api/backup/*`. |

## Regras sob vigilância

Observações registradas em `_reversa_forward/001-acesso-pwa-e-backup/regression-watch.md`: `W001`, `W002`, `W003`, `W004`, `W005`, `W006`, `W007`, `W008`, `W009`, `W010`.

## Fontes

- `_reversa_forward/001-acesso-pwa-e-backup/legacy-impact.md`
- `_reversa_forward/001-acesso-pwa-e-backup/regression-watch.md`
- `_reversa_forward/001-acesso-pwa-e-backup/requirements.md`
- `_reversa_forward/001-acesso-pwa-e-backup/progress.jsonl`
