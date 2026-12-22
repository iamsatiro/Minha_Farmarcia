# Interface: Exportação de Backup Local (`backup-http`)

> Identificador: `001-acesso-pwa-e-backup`
> Data: `2026-12-22`
> Requisitos: `RF-07`, `RN-06`

Todas as rotas exigem cookie `mf_session` válido (`401` sem sessão). `INGEST_API_TOKEN` não é aceito. Na V1 há **apenas exportação** (restauração é feita substituindo o arquivo SQLite em `/app/data`).

## 1. `GET /api/backup/export`

- **Runtime:** `nodejs`
- **Query params:**
  - `format` (obrigatório): `json` ou `csv`.
  - `entity` (obrigatório quando `format=csv`): chave registrada em `BACKUP_ENTITIES` (na Feature `001`: `app_config`).

### 1.1 Modo JSON (`?format=json`)

- **Resposta `200 OK`:**
  - `Content-Type: application/json; charset=utf-8`
  - `Content-Disposition: attachment; filename="minha-farmacia-backup-YYYYMMDD-HHmmss.json"`
  - `Cache-Control: no-store`
  - Corpo:
    ```json
    {
      "schemaVersion": 1,
      "appVersion": "0.1.0",
      "exportedAt": "2026-12-22T10:00:00.000Z",
      "counts": { "app_config": 1 },
      "entities": {
        "app_config": [
          {
            "id": 1,
            "defaultCep": null,
            "expiryAlertCriticalDays": 30,
            "expiryAlertWarningDays": 60,
            "expiryAlertInfoDays": 90,
            "dosageTolerancePct": 5,
            "updatedAt": "2026-12-22T10:00:00.000Z"
          }
        ]
      }
    }
    ```

### 1.2 Modo CSV (`?format=csv&entity=<key>`)

- **Resposta `200 OK`:**
  - `Content-Type: text/csv; charset=utf-8`
  - `Content-Disposition: attachment; filename="minha-farmacia-<entity>-YYYYMMDD-HHmmss.csv"`
  - `Cache-Control: no-store`
  - Regras: UTF-8 sem BOM, separador `;`, quebra de linha `\n`, quoting RFC-4180 para campos com `;`, `"`, `\n` ou `\r`, prefixo `'` em valores texto iniciados por `=`, `+`, `-`, `@`, `\t` ou `\r` (mitigação de injeção de fórmula).

### 1.3 Erros de `/api/backup/export`

- `400 Bad Request`: `format` ausente/inválido ou `entity` ausente quando `format=csv`.
- `401 Unauthorized`: sessão ausente/inválida.
- `404 Not Found`: `entity` não registrada em `BACKUP_ENTITIES` → `{"error": "unknown_entity", "available": ["app_config"]}`.
- `503 Service Unavailable`: falha de leitura no banco SQLite.

## 2. `GET /api/backup/uploads`

- **Runtime:** `nodejs`
- **Comportamento:** gera arquivo ZIP em **streaming** (`archiver`, nível de compressão `6`) com todos os arquivos regulares dentro de `UPLOADS_DIR`, ignorando/bloqueando symlinks que apontem para fora de `UPLOADS_DIR`.
- **Resposta `200 OK`:**
  - `Content-Type: application/zip`
  - `Content-Disposition: attachment; filename="minha-farmacia-uploads-YYYYMMDD-HHmmss.zip"`
  - `Cache-Control: no-store`
  - `X-Backup-Files-Count: <N>` (`0` quando não houver anexos ainda; retorna ZIP válido vazio).
- **Erros:**
  - `401 Unauthorized`: sessão ausente/inválida.
  - `503 Service Unavailable`: `UPLOADS_DIR` inacessível ou erro de leitura em disco (antes de iniciar o stream).
- **Idempotência:** ambas as rotas são somente leitura e idempotentes.
- **Auditoria:** log estruturado no stdout com `event`, `format`/`entity`, `filesCount` ou `counts`, e `status` (sem registrar conteúdo clínico).
