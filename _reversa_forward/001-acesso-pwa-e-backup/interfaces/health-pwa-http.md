# Interface: Saúde e Assets do PWA (`health-pwa-http`)

> Identificador: `001-acesso-pwa-e-backup`
> Data: `2026-12-22`
> Requisitos: `RF-04`, `RF-08`, `RNF-01`, `RNF-02`

## 1. `GET /api/health`

- **Autenticação:** pública (usada pelo `healthcheck` do Docker/UmbrelOS).
- **Runtime:** `nodejs`
- **Comportamento:** executa query leve `SELECT 1` no SQLite com timeout implícito curto. Nunca retorna variáveis de ambiente, caminhos absolutos, segredos ou dados de saúde.
- **Resposta `200 OK`:**
  ```json
  {
    "status": "ok",
    "db": "connected",
    "version": "0.1.0"
  }
  ```
- **Resposta `503 Service Unavailable`:**
  ```json
  {
    "status": "error",
    "db": "disconnected",
    "version": "0.1.0"
  }
  ```
- **Cabeçalhos:** `Cache-Control: no-store`.

## 2. `GET /manifest.webmanifest`

- **Autenticação:** pública (`src/app/manifest.ts`).
- **Content-Type:** `application/manifest+json`
- **Campos mínimos:**
  - `name`: `"Minha Farmácia"`
  - `short_name`: `"Farmácia"`
  - `start_url`: `"/"`
  - `display`: `"standalone"`
  - `background_color` e `theme_color` coerentes com tema claro/escuro
  - `icons`: `/icons/icon-192.png` (`192x192`, `image/png`) e `/icons/icon-512.png` (`512x512`, `image/png`).

## 3. `GET /sw.js`

- **Autenticação:** pública (`public/sw.js`).
- **Cabeçalhos:** `Cache-Control: no-cache, no-store, must-revalidate` (configurado em `next.config.ts`).
- **Política de interceptação:**
  - Não intercepta requisições não-`GET`, `/api/*` ou `/login`.
  - Não armazena respostas com status `>= 300` ou `401`.
  - Faz *stale-while-revalidate* apenas para `/manifest.webmanifest`, `/icons/*` e `/_next/static/*`.
  - Para navegações HTML offline, retorna fallback mínimo indicando `"Sem conexão com o servidor doméstico — modo somente leitura"`.
