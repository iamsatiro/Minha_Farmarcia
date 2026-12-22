# Interface: Configurações Globais (`config-http`)

> Identificador: `001-acesso-pwa-e-backup`
> Data: `2026-12-22`
> Requisitos: `RF-09`, `RN-05`

Todas as rotas exigem cookie `mf_session` válido (sem sessão → `HTTP 401`). `INGEST_API_TOKEN` não é aceito.

## 1. `GET /api/config`

- **Runtime:** `nodejs`
- **Comportamento:** retorna o registro singleton `AppConfig` (`id = 1`); se por algum motivo ainda não existir, executa `upsert` criando o registro com defaults (`30 / 60 / 90` dias e `5.0%`).
- **Resposta `200 OK` (`application/json`):**
  ```json
  {
    "id": 1,
    "defaultCep": "01001000",
    "expiryAlertCriticalDays": 30,
    "expiryAlertWarningDays": 60,
    "expiryAlertInfoDays": 90,
    "dosageTolerancePct": 5,
    "updatedAt": "2026-12-22T10:00:00.000Z"
  }
  ```
- **Erros:**
  - `401 Unauthorized`: `{"error": "unauthorized"}`.
  - `503 Service Unavailable`: falha de leitura/escrita no banco SQLite → `{"error": "storage_unavailable", "message": "Não foi possível acessar as configurações locais."}`.

## 2. `PATCH /api/config`

- **Runtime:** `nodejs`
- **Request (`application/json`):** atualização parcial validada com Zod (`strict`):
  ```json
  {
    "defaultCep": "01001-000",
    "expiryAlertCriticalDays": 30,
    "expiryAlertWarningDays": 60,
    "expiryAlertInfoDays": 90,
    "dosageTolerancePct": 5
  }
  ```
- **Regras de validação (após mesclar valores enviados com os atuais):**
  - `defaultCep`: `null`, `""` (convertido para `null`) ou string que após remover hífen/espaços corresponda a `/^\d{8}$/`.
  - `expiryAlertCriticalDays`: inteiro `>= 1`.
  - `expiryAlertWarningDays`: inteiro `> expiryAlertCriticalDays`.
  - `expiryAlertInfoDays`: inteiro `> expiryAlertWarningDays` e `<= 365`.
  - `dosageTolerancePct`: número finito entre `0` e `50`.
- **Respostas:**
  - `200 OK`: retorna o objeto `AppConfig` atualizado.
  - `400 Bad Request`: `{"error": "validation_error", "issues": [{"field": "defaultCep", "message": "..."}]}`.
  - `401 Unauthorized`: `{"error": "unauthorized"}`.
  - `503 Service Unavailable`: falha de escrita no volume `/app/data`.
- **Idempotência:** idempotente (repetir o mesmo `PATCH` resulta no mesmo estado persistido).
