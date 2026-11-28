# Contrato REST del MVP

Prefijo `/api/v1`. JSON y UTF-8 salvo la descarga de rendición. UUID canónico en minúsculas, fechas ISO 8601 UTC, importes en unidades menores y como strings decimales. Los DTO públicos omiten datos de donantes y credenciales. El backend escucha en 8080 y autoriza el origen de la app para la demo.

| Método y ruta | Acceso | Entrada y respuesta correcta |
| --- | --- | --- |
| GET /health | Público | 200 `{"status":"UP"}` |
| GET /campaigns | Público | 200 array de `CampaignSummary` |
| GET /campaigns/{id} | Público | 200 `CampaignDetail` |
| POST /campaigns/{id}/donations/quote | Público, con límite | `DonationInput` → 200 `DonationQuote` |
| POST /campaigns/{id}/donations | Público, con límite | `DonationInput`, `acceptedTotalMinor` y header `Idempotency-Key` → 201 `DonationResult`, 200 en repetición válida |
| POST /campaigns/{id}/expenses | ADMIN | `description`, `amountUsdMinor`, `receiptRef` → 201 `CampaignDetail` |
| POST /campaigns/{id}/delivery | SCHOOL de la campaña | Sin body → 200 `CampaignDetail` |
| POST /campaigns/{id}/reports | ADMIN | Sin body → 201 `ReportMetadata` pendiente, 200 al recuperar la misma versión ya generada |
| POST /campaigns/{id}/reports/{version}/confirm | ADMIN | `{"signature":"<base58>"}` → 200 `ReportMetadata` publicado, mismo resultado al repetir la firma válida |
| GET /campaigns/{id}/reports/{version} | Público una vez publicado | 200 `ReportMetadata` |
| GET /campaigns/{id}/reports/{version}/document | ADMIN mientras está pendiente, luego público | 200 con bytes originales, `Content-Type: application/json; charset=utf-8` |

## Campañas y aportes

```json
{
  "id": "1cafe660-5f30-4a6b-bcf7-e65c97edda76",
  "title": "30 libros para una escuela rural",
  "school": {"id": "06f61b2c-d187-45c7-91a9-b0f8b192a73b", "name": "Escuela rural de demo", "region": "Jujuy"},
  "goalMinor": "50000",
  "creditedMinor": "45000",
  "currency": "USD",
  "status": "OPEN",
  "demo": true
}
```

`CampaignDetail` agrega `description`, `timeline` (array de `{type, at}`, orden cronológico, tipos `OPENED`, `FUNDED`, `PURCHASED`, `DELIVERED`, `REPORTED`) y `report` (último `ReportMetadata` publicado o `null`).

`DonationInput` tiene `netUsdMinor` positivo (USD centavos) y `fiatCurrency`. USD alcanza para P0. En este ejemplo la cotización USD→USD es exacta. Usar BigDecimal, comisión del 4% redondeada HALF_UP al centavo y procesamiento fijo de 150 centavos USD. El backend autoriza hasta el saldo disponible. Si se habilita otra moneda, documentar la tasa, el redondeo y sus ejemplos en el mismo PR.

```json
{
  "netUsdMinor": "5000",
  "fiatCurrency": "USD",
  "netFiatMinor": "5000",
  "platformFeeMinor": "200",
  "processingFeeMinor": "150",
  "totalMinor": "5350",
  "quoteRate": "1",
  "mode": "SIMULATED"
}
```

`DonationResult` devuelve `{id, status, creditedMinor, campaignStatus, quote}`. Spring recalcula la cotización. Si el total aceptado ya difiere, devuelve 409 y solicita una nueva cotización. Una clave idempotente por campaña reproduce el resultado original si coincide la solicitud, incluso si la campaña avanzó de estado, y devuelve 409 para un payload diferente. La compra acepta un `receiptRef` de la lista de comprobantes sintéticos admitidos por la demo.

## Rendición y acceso

`ReportMetadata` tiene `{campaignId, version, status, hashHex, pda, signature, cluster, programId, createdAt}`. Los tres campos de chain `pda`, `signature` y `programId` pueden ser `null` antes de confirmar. `cluster` es `devnet`. El recurso público responde 404 hasta publicación. La confirmación comprueba programa, transacción, PDA y contenido como define el [contrato Solana](blockchain-contract.md).

Usar HTTP Basic de demo para ADMIN y SCHOOL, vía HTTPS si se despliega. El backend obtiene rol y escuela de credenciales válidas. La interfaz mantiene la credencial temporalmente en memoria y la envía únicamente al backend autorizado. CORS permite el origen configurado y los headers `Authorization`, `Content-Type` e `Idempotency-Key`. Moderar cotizaciones y aportes con límites simples.

Errores con `{code, message, requestId}`.

| HTTP | Códigos de ejemplo |
| --- | --- |
| 400 | VALIDATION_ERROR |
| 401 / 403 | UNAUTHENTICATED / FORBIDDEN |
| 404 | NOT_FOUND |
| 409 | INVALID_STATE, GOAL_EXCEEDED, QUOTE_CHANGED, IDEMPOTENCY_CONFLICT, CHAIN_PROOF_INVALID |
| 429 | RATE_LIMITED |
| 503 | RPC_UNAVAILABLE, CHAIN_NOT_CONFIRMED |
