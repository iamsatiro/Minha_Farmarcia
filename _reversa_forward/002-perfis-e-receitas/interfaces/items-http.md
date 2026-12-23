# Interface: Catálogo de Itens (`items-http`)

> Identificador: `002-perfis-e-receitas`
> Data: `2026-12-22`
> Requisitos: `RF-02`, `RF-03`, `RF-04`, `RN-03`, `RN-04`

Todas as rotas exigem cookie `mf_session` válido (`HTTP 401` sem sessão).

## 1. `GET /api/items`

- **Query params opcionais:** `profileId`, `category` (`MEDICAMENTO | VITAMINA | SUPLEMENTO`), `archived` (`true | false | all`, padrão `false`), `q` (busca textual em `name`, `activeIngredient`, `brand`).
- **Resposta `200 OK`:** lista de itens com `profile`, `referenceItem` resumido e contagem de receitas vinculadas.

## 2. `POST /api/items`

- **Request (`application/json`):**
  ```json
  {
    "profileId": "cuid",
    "name": "Levotiroxina Sódica 150mcg",
    "category": "MEDICAMENTO",
    "drugType": "GENERICO",
    "activeIngredient": "Levotiroxina sódica",
    "brand": "Merck",
    "dosageValue": 150,
    "dosageUnit": "mcg",
    "presentation": "comprimido",
    "referenceItemId": "cuid | null",
    "anvisaLeafletUrl": "https://consultas.anvisa.gov.br/... | null",
    "minStockUnits": 15,
    "dosageTolerancePct": 5,
    "allowHalfPill": false,
    "notes": "Tomar em jejum"
  }
  ```
- **Validações:** `anvisaLeafletUrl` aceita apenas `https://`; `referenceItemId` não pode ser igual ao próprio item e deve existir se informado.
- **Respostas:** `201 Created`, `400 Bad Request` (validação Zod / URL inválida / referência inválida).

## 3. `GET /api/items/[id]`

- **Resposta `200 OK`:** item completo com `profile`, `referenceItem`, `equivalents` (genéricos/similares irmãos) e `prescriptions` vinculadas. `404` se inexistente.

## 4. `PATCH /api/items/[id]`

- **Comportamento:** atualização parcial validada com Zod (`strict`), incluindo arquivamento (`isArchived: true/false`) e bloqueio de autorreferência (`referenceItemId === id` → `400`).

## 5. `DELETE /api/items/[id]`

- **Comportamento:** realiza arquivamento lógico (`isArchived = true`) preservando histórico (`RN-04`). Retorna `200 OK` com o item arquivado.
