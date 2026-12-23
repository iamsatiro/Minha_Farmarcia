# Interface: Cofre de Receitas Médicas (`prescriptions-http`)

> Identificador: `002-perfis-e-receitas`
> Data: `2026-12-22`
> Requisitos: `RF-05`, `RF-06`, `RF-07`, `RN-05`, `RN-06`

Todas as rotas exigem cookie `mf_session` válido (`HTTP 401` sem sessão).

## 1. `GET /api/prescriptions`

- **Query params opcionais:** `profileId`, `itemId`, `onlyActive` (`true | false`).
- **Resposta `200 OK`:** lista ordenada por `issuedAt DESC, createdAt DESC`, com `profile`, `items` vinculados e `expiryStatus` calculado (`VENCIDA`, `EXPIRANDO_15D`, `ATIVA`, `SEM_VALIDADE`).

## 2. `POST /api/prescriptions`

- **Content-Type:** `multipart/form-data`
- **Campos:**
  - `file` (obrigatório): `PDF`, `JPEG`, `PNG` ou `WebP`, até `15 MB` (`15 * 1024 * 1024` bytes), arquivo original preservado sem compressão.
  - `profileId` (obrigatório), `title` (obrigatório), `prescriberName`, `issuedAt`, `expiresAt`, `isControlled` (`"true"`/`"false"`), `itemIds` (JSON array ou múltiplos campos).
- **Validações no servidor:**
  - Tamanho `> 15 MB` → `413 Payload Too Large`.
  - MIME/assinatura binária (*magic bytes*) incompatível → `400 Bad Request` sem gravar em disco.
  - Gravação atômica em `UPLOADS_DIR/prescriptions/<uuid>.<ext>` com limpeza automática se o `INSERT` no SQLite falhar.
- **Resposta `201 Created`:** registro criado com `items` vinculados.

## 3. `PATCH /api/prescriptions/[id]` e `DELETE /api/prescriptions/[id]`

- `PATCH`: atualiza metadados e vínculos `itemIds` (`200 OK`, `400`, `404`).
- `DELETE`: remove registro no banco e tenta apagar o arquivo físico correspondente (`200 OK`, `404`).

## 4. `GET /api/prescriptions/[id]/file`

- **Comportamento:** resolve `storageKey` dentro de `UPLOADS_DIR/prescriptions` com contenção estrita (`realpath` / `path.basename`) e transmite em streaming.
- **Cabeçalhos:**
  - `Content-Type`: `application/pdf | image/jpeg | image/png | image/webp`
  - `Content-Disposition`: `inline; filename="<safe-original-filename>"`
  - `X-Content-Type-Options: nosniff`
  - `Cache-Control: private, no-store`
- **Erros:** `401` sem sessão, `404` se registro ou arquivo físico ausente no volume.
