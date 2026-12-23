# Interface: Perfis Familiares (`profiles-http`)

> Identificador: `002-perfis-e-receitas`
> Data: `2026-12-22`
> Requisitos: `RF-01`, `RN-01`, `RN-02`

Todas as rotas exigem cookie `mf_session` válido (`HTTP 401` sem sessão).

## 1. `GET /api/profiles`

- **Resposta `200 OK`:** lista de perfis ordenados por `sortOrder ASC, name ASC`, incluindo `_count: { items, prescriptions }`.

## 2. `POST /api/profiles`

- **Request:** `{ "name": "string (1..40)", "isPet"?: boolean, "icon"?: string | null }`
- **Respostas:**
  - `201 Created`: perfil criado.
  - `400 Bad Request`: validação Zod.
  - `409 Conflict`: já existe perfil com o mesmo nome.

## 3. `PATCH /api/profiles/[id]`

- **Request:** `{ "name"?: string, "isPet"?: boolean, "icon"?: string | null, "sortOrder"?: number }`
- **Respostas:** `200 OK`, `400 Bad Request`, `404 Not Found`, `409 Conflict` (nome duplicado).

## 4. `DELETE /api/profiles/[id]`

- **Comportamento:** verifica contagem de `items` e `prescriptions` vinculados.
- **Respostas:**
  - `200 OK`: `{"ok": true}` quando não há vínculos.
  - `409 Conflict`: `{"error": "profile_in_use", "message": "Reatribua os itens e receitas antes de excluir este perfil."}` quando houver vínculos.
  - `404 Not Found`: perfil inexistente.
