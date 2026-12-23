# Contratos HTTP: `/api/ai/*`

Todos os endpoints abaixo exigem **cookie de sessão humana válido** (`getSessionFromRequest`). Chamadas com `INGEST_API_TOKEN` (`Authorization: Bearer ...`) sem cookie de sessão retornam `HTTP 401`.

---

## 1. `GET /api/ai/status`

- **Response `200 OK`:**
```json
{
  "enabled": true,
  "model": "gemini-2.5-flash",
  "stats": {
    "total": 12,
    "ok": 10,
    "errors": 2,
    "byMode": {
      "COTACAO_PRINT": 5,
      "NOTA_FISCAL": 3,
      "ROTULO_VD": 2,
      "RECEITA": 2
    }
  }
}
```

---

## 2. `POST /api/ai/extract`

- **Request:** `multipart/form-data`
  - `mode`: `"COTACAO_PRINT" | "NOTA_FISCAL" | "ROTULO_VD" | "RECEITA"`
  - `file`: `image/jpeg | image/png | image/webp | application/pdf` (máx. `10 MB`)
- **Timeout:** `30s`
- **Response `200 OK`:**
```json
{
  "mode": "COTACAO_PRINT",
  "model": "gemini-2.5-flash",
  "latencyMs": 1420,
  "confidence": "ALTA",
  "warnings": [],
  "data": {
    "store_name": "DROGASIL",
    "product_name": "Vitamina D3 2000UI",
    "brand": "Addera",
    "presentation_text": "Caixa com 30 cápsulas",
    "dose_count": 30,
    "dose_unit": "capsula",
    "price_brl": 49.9,
    "freight_brl": 0,
    "currency_original": "BRL"
  }
}
```
- **Erros mapeados:**
  - `400 Bad Request`: `mode` inválido, arquivo ausente, MIME não suportado ou tamanho > `10 MB`.
  - `401 Unauthorized`: sessão ausente ou tentativa de uso de `INGEST_API_TOKEN`.
  - `422 Unprocessable Entity`: resposta do Gemini não aderente ao schema (`INVALID_OUTPUT`).
  - `429 Too Many Requests`: limite de cota da Gemini API (`RATE_LIMIT`).
  - `502 Bad Gateway`: falha de comunicação com Gemini API (`ERROR`).
  - `503 Service Unavailable`: `GEMINI_API_KEY` ausente no ambiente.
  - `504 Gateway Timeout`: tempo limite de `30s` excedido (`TIMEOUT`).

---

## 3. `POST /api/ai/confirm-receipt`

Persiste atomicamente os itens revisados de uma extração `NOTA_FISCAL` vinculando cada linha escolhida a um `Item` cadastrado.

- **Request (`application/json`):**
```json
{
  "storeId": "clx...",
  "purchaseDate": "2026-12-23",
  "lines": [
    {
      "itemId": "clx...",
      "quantityPacks": 1,
      "unitsPerPack": 30,
      "totalPriceBrl": 49.9,
      "lotCode": "L123",
      "expiryDate": "2027-10-01"
    }
  ]
}
```
- **Response `201 Created`:** `{ "createdLots": 1, "createdPriceEntries": 1 }`
