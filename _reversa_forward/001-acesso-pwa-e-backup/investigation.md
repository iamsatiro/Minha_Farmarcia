# Investigation: Acesso, PWA, Infraestrutura Self-Hosted e Backup

> Identificador: `001-acesso-pwa-e-backup`
> Data: `2026-12-22`
> Roadmap: `_reversa_forward/001-acesso-pwa-e-backup/roadmap.md`

## 1. Versões verificadas no registro npm (2026-12-22)

Ambiente local disponível na VM: Node.js `v22.23.5`, npm `12.2.2`.

| Pacote | Versões consultadas | Escolha recomendada | Racional |
|--------|---------------------|---------------------|----------|
| `next` | `15.5.31` (backport), `16.5.3` (latest) | `^15.5.0` (estável 15.5.x) | Mantém `src/middleware.ts` padrão, ecossistema estável e `output: "standalone"` maduro sem churn de migração do Next 16 (`proxy.ts`). |
| `prisma` / `@prisma/client` | `6.19.3`, `7.10.1` (`prev`), `8.0.0-rc.45` (`latest`) | `^6.19.3` | Evita release candidate (`8.0.0-rc.45`) e evita boilerplate extra de driver adapters do Prisma 7; SQLite nativo funciona com zero fricção. |
| `tailwindcss` | `4.3.5` | `^4.0.0` | CSS-first config (`@import "tailwindcss"`), tokens claros/escuros simples via `@custom-variant dark (&:where(.dark, .dark *));`. |
| `zod` | `4.6.7` | `^4.0.0` | Validação estrita de variáveis de ambiente, payloads de `/api/config` e base compartilhada para futuras rotas de ingestão/IA. |
| `archiver` | `8.0.0` | `^8.0.0` | Geração de ZIP em *stream* sem carregar todos os anexos de `/app/uploads` em memória (melhor que `jszip@3.10.2` em contêiner doméstico). |
| `vitest` | `5.1.2` | `^5.0.0` | Testes unitários rápidos em TypeScript/ESM para sessão HMAC, rate limit, env guard, config e exportação JSON/CSV/ZIP. |

## 2. Alternativas arquiteturais avaliadas

### 2.1 Assinatura e verificação do cookie de sessão (`mf_session`)

- **Formato adotado:** `v1.<expEpochSec>.<base64url(HMAC-SHA256(SESSION_SECRET, "v1.<expEpochSec>"))>`.
- **Por que Web Crypto API (`crypto.subtle`)?**
  - `src/middleware.ts` executa no Edge Runtime do Next.js, onde `node:crypto` não está disponível.
  - Usando `crypto.subtle.importKey`, `crypto.subtle.sign` e `crypto.subtle.verify` (que já compara MAC em tempo constante no motor criptográfico), o mesmo módulo `src/lib/auth/session.ts` atende tanto o Middleware quanto os Route Handlers.
- **Comparação da senha (`APP_PASSWORD`) e do token (`INGEST_API_TOKEN`):**
  - Executada somente em Route Handlers Node.js (`export const runtime = "nodejs"`).
  - Calcula SHA-256 de ambos os lados para garantir buffers de tamanho fixo (`32 bytes`) antes de chamar `crypto.timingSafeEqual`, eliminando vazamento de comprimento da senha.

### 2.2 Política de cache do Service Worker para PWA autenticado

- **Risco analisado:** Service Workers agressivos podem servir HTML antigo contendo dados privados após o logout ou travar redirects `307` para `/login`.
- **Política adotada em `public/sw.js`:**
  - **Network-only (sem cache):** `/api/*`, `/login`, requisições não-`GET`, e qualquer resposta com status `>= 300` ou `401`.
  - **Stale-while-revalidate:** somente `/manifest.webmanifest`, `/icons/*`, e assets versionados `/_next/static/*`.
  - **Navegações HTML (`mode === "navigate"`):** *network-first*; em falha de rede, entrega resposta offline mínima ou shell cacheado **apenas** com banner `"Sem conexão com o servidor doméstico — modo somente leitura"`.
  - **Versionamento:** cache com prefixo `mf-shell-v1`, limpando caches antigos no evento `activate`.

### 2.3 Tema claro/escuro/sistema sem flash (FOUC)

- Preferência salva em `localStorage["mf-theme"]` com valores `light | dark | system` (padrão `system`).
- Script inline síncrono no `<head>` do `src/app/layout.tsx` resolve a classe `.dark` em `document.documentElement` antes da pintura inicial.
- `html` recebe `suppressHydrationWarning` para evitar avisos de hidratação no React 19.

### 2.4 Exportação CSV segura (UTF-8, separador `;`)

- Delimitador `;` para abertura direta em planilhas configuradas para `pt-BR`.
- Escaping RFC-4180: campos contendo `;`, `"`, `\n` ou `\r` são envolvidos em aspas duplas com duplicação `""`.
- Neutralização de injeção de fórmulas (*CSV injection*): strings iniciadas por `=`, `+`, `-`, `@`, `\t` ou `\r` recebem prefixo `'` antes do quoting.
- Datas formatadas em ISO-8601 UTC (`toISOString()`), mantendo fidelidade de round-trip.

### 2.5 Arquitetura de ZIP em streaming (`archiver`)

- O endpoint `GET /api/backup/uploads` verifica se `UPLOADS_DIR` existe (criando-o com `ensureLocalStorage()` se ausente em ambiente local), enumera apenas arquivos regulares dentro de `UPLOADS_DIR` (bloqueando symlinks que apontem para fora da raiz física com `realpath`) e transmite via `PassThrough` adaptado para Web `ReadableStream`.
- Quando `UPLOADS_DIR` está vazio, ainda retorna HTTP `200` com um arquivo ZIP válido vazio e cabeçalho `X-Backup-Files-Count: 0` para permitir tratamento explícito na UI.

## 3. Mapa de arquivos planejados (impacto inicial)

A árvore abaixo orienta o `/reversa-to-do` e o `/reversa-coding` (todos são arquivos **novos** nesta base greenfield):

```text
package.json
tsconfig.json
next.config.ts
postcss.config.mjs
vitest.config.ts
.env.example
.gitignore
.dockerignore
Dockerfile
docker-entrypoint.sh
docker-compose.yml
prisma/
  schema.prisma
  seed.ts
  migrations/
public/
  sw.js
  icons/
    icon-192.png
    icon-512.png
src/
  middleware.ts
  instrumentation.ts
  lib/
    env.ts
    logger.ts
    db.ts
    storage.ts
    auth/
      session.ts
      password.ts
      rate-limit.ts
      ingest.ts
    config/
      app-config.ts
    backup/
      registry.ts
      csv.ts
      json.ts
      uploads-zip.ts
  app/
    globals.css
    layout.tsx
    manifest.ts
    login/
      page.tsx
    (protected)/
      layout.tsx
      page.tsx
      configuracoes/
        page.tsx
    api/
      health/route.ts
      auth/
        login/route.ts
        logout/route.ts
        session/route.ts
      config/route.ts
      backup/
        export/route.ts
        uploads/route.ts
      ingest/
        ping/route.ts          # stub opcional protegido por verifyIngestAuth (ou apenas teste unitário)
  components/
    theme-provider.tsx
    theme-toggle.tsx
    pwa-register.tsx
    offline-banner.tsx
    app-shell.tsx
    login-form.tsx
    settings-panel.tsx
    onboarding-steps.tsx
tests/
  auth-session.test.ts
  rate-limit.test.ts
  env-and-ingest.test.ts
  config-validation.test.ts
  backup-export.test.ts
```

## 4. Fontes e referências

- `_reversa_sdd/prd.md` — Restrições de privacidade, stack e não-objetivos.
- `_reversa_sdd/sdd/acesso-pwa-e-backup.md` — Requisitos RF-01 a RF-10 e edge cases EC-01 a EC-05.
- `_reversa_forward/001-acesso-pwa-e-backup/requirements.md` — Contrato aprovado pós `/reversa-clarify`.
- [Next.js 15 Standalone Output & Middleware Docs](https://nextjs.org/docs/15/app)
- [Prisma 6 SQLite Reference](https://www.prisma.io/docs/orm/overview/databases/sqlite)
