# Interface: Autenticação, Sessão e Guarda de Ingestão (`auth-http`)

> Identificador: `001-acesso-pwa-e-backup`
> Data: `2026-12-22`
> Requisitos: `RF-01`, `RF-02`, `RF-03`, `RF-10`, `RN-01`, `RN-02`, `RN-03`, `RN-07`

## 1. Matriz de proteção no Middleware (`src/middleware.ts`)

| Padrão de rota | Política | Comportamento sem sessão válida |
|----------------|----------|---------------------------------|
| `/login` | Pública | Renderiza tela de senha (se já autenticado, redireciona para `/`). |
| `/api/auth/login`, `/api/auth/logout`, `/api/health` | Pública | Execução direta do handler. |
| `/manifest.webmanifest`, `/sw.js`, `/icons/*`, `/_next/static/*`, `/_next/image/*`, `/favicon.ico` | Pública | Servido sem autenticação. |
| `/api/ingest/*` | Exige sessão **ou** `Authorization: Bearer <INGEST_API_TOKEN>` | Validação delegada ao Route Handler (`verifyIngestAuth`); middleware deixa passar apenas para o handler retornar `401` se inválido. |
| Demais `/api/*` | Protegida por cookie `mf_session` | Retorna `HTTP 401` JSON `{"error":"unauthorized"}` e limpa cookie se adulterado/expirado. |
| Demais páginas HTML (`/`, `/configuracoes`, etc.) | Protegida por cookie `mf_session` | Redireciona `HTTP 307` para `/login` e limpa cookie se adulterado/expirado. |

## 2. Cookie de sessão `mf_session`

- **Formato do valor:** `v1.<expEpochSec>.<base64url(HMAC-SHA256(SESSION_SECRET, "v1.<expEpochSec>"))>`
- **Atributos obrigatórios:**
  - `HttpOnly`: sempre `true`
  - `SameSite`: `Lax`
  - `Path`: `/`
  - `Max-Age`: `SESSION_MAX_AGE_DAYS * 86400` (padrão `30 * 86400 = 2592000`)
  - `Secure`: `true` quando `COOKIE_SECURE=true`, `false` por padrão (`COOKIE_SECURE=false` para acesso direto na LAN HTTP).

## 3. `POST /api/auth/login`

- **Runtime:** `nodejs`
- **Request (`application/json`):**
  ```json
  { "password": "string (non-empty)" }
  ```
- **Respostas:**
  - `200 OK` (credencial válida): define `Set-Cookie: mf_session=...` e retorna `{"ok": true, "expiresAt": "<ISO 8601>"}`. Limpa contador de falhas daquele IP.
  - `400 Bad Request`: JSON inválido ou `password` vazio → `{"error": "invalid_request", "message": "Informe a senha."}`.
  - `401 Unauthorized`: senha incorreta (após atraso curto `200ms` e comparação `crypto.timingSafeEqual` sobre SHA-256) → `{"error": "invalid_credentials", "message": "Senha inválida."}`.
  - `429 Too Many Requests`: `>= 5` falhas consecutivas do mesmo IP em `15 min` → cabeçalho `Retry-After: <segundos>` e corpo `{"error": "rate_limited", "retryAfterSeconds": 900}`.
- **Idempotência:** não idempotente quanto ao contador de falhas; chamadas válidas renovam o cookie de sessão.
- **Extração de IP:** lê `x-forwarded-for` (primeiro IP) somente se `TRUST_PROXY=true`; caso contrário usa `"local"` (fallback seguro para LAN direta).

## 4. `POST /api/auth/logout`

- **Runtime:** `nodejs`
- **Request:** sem corpo obrigatório.
- **Resposta:** `200 OK` com `Set-Cookie: mf_session=; Max-Age=0; Path=/; HttpOnly; SameSite=Lax` (e `Secure` conforme `COOKIE_SECURE`), corpo `{"ok": true}`.
- **Idempotência:** idempotente (pode ser chamado mesmo sem cookie válido).

## 5. `GET /api/auth/session`

- **Runtime:** `nodejs`
- **Resposta:**
  - `200 OK` (cookie válido): `{"authenticated": true, "expiresAt": "<ISO 8601>"}`.
  - `401 Unauthorized` (ausente/inválido): `{"authenticated": false}`.

## 6. Guarda de ingestão (`verifyIngestAuth` — reservado para `/api/ingest/*`)

- Aceita **exclusivamente** nas rotas `/api/ingest/*` (nenhuma outra rota aceita `Bearer` token):
  1. Cookie `mf_session` válido, **ou**
  2. Header `Authorization: Bearer <token>` quando `INGEST_API_TOKEN` estiver definido e não vazio no `.env`, comparado via `crypto.timingSafeEqual` (SHA-256).
- Se `INGEST_API_TOKEN` estiver vazio/ausente, o header `Bearer` é sempre recusado com `HTTP 401`.
- Uso desse token em `/api/config`, `/api/backup/*` ou rotas de receitas retorna `HTTP 401`.
