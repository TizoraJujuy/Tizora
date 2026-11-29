# Contrato REST del MVP

Prefijo `/api/v1`. JSON y UTF-8 salvo la descarga de rendición. UUID canónico en minúsculas, fechas ISO 8601 UTC, importes en unidades menores y como strings decimales. Los DTO públicos omiten datos de donantes y credenciales. El backend escucha en 8080 y autoriza el origen de la app para la demo.

| Método y ruta | Acceso | Entrada y respuesta correcta |
| --- | --- | --- |
| GET /health | Público | 200 `{"status":"UP"}` |
| POST /auth/register | Público | 201 `UserView` |
| POST /auth/login | Público | 200 `{token, user}` |
| GET /auth/me | Bearer | 200 `UserView` |
| GET /campaigns | Público | 200 array de `CampaignSummary` |
| GET /campaigns/{id} | Público | 200 `CampaignDetail` |
| POST /campaigns/{id}/donations/quote | Público, con límite | `DonationInput` → 200 `DonationQuote` |
| POST /campaigns/{id}/donations | Bearer, con límite | `DonationInput`, `acceptedTotalMinor` y header `Idempotency-Key` → 201 `DonationResult`, 200 en repetición válida |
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

Enviar `Authorization: Bearer <token>` por HTTPS. El JWT vence a los 15 minutos y contiene el ID del usuario en `sub`, su `role` y, para `SCHOOL`, `schoolId`. CORS admite `Authorization`, `Content-Type` e `Idempotency-Key`. Moderar cotizaciones y aportes con límites simples.

Errores con `{code, message, requestId}`.

| HTTP | Códigos de ejemplo |
| --- | --- |
| 400 | VALIDATION_ERROR |
| 401 / 403 | UNAUTHORIZED / FORBIDDEN |
| 404 | NOT_FOUND |
| 409 | EMAIL_ALREADY_REGISTERED, INVALID_STATE, GOAL_EXCEEDED, QUOTE_CHANGED, IDEMPOTENCY_CONFLICT, CHAIN_PROOF_INVALID |
| 429 | RATE_LIMITED |
| 503 | RPC_UNAVAILABLE, CHAIN_NOT_CONFIRMED |


## Registro e inicio de sesión

`POST /auth/register` recibe `role` (`SCHOOL` o `DONOR`), `email`, `name` y `password` (8 caracteres como mínimo y 72 bytes como máximo). Para `SCHOOL` también exige `schoolName` y `region` y crea la escuela en estado `PENDING`. El registro de `ADMIN` devuelve 403 y un correo duplicado devuelve 409.

```json
{"role":"SCHOOL","email":"escuela@example.test","name":"Representante de demo","password":"<contraseña>","schoolName":"Escuela de Ejemplo","region":"Jujuy"}
```

La respuesta 201 tiene el mismo formato que la respuesta 200 de `GET /auth/me`. Para `ADMIN` y `DONOR`, `schoolId` vale `null`.

```json
{"id":"33333333-3333-4333-8333-333333333333","email":"escuela@example.test","name":"Representante de demo","role":"SCHOOL","schoolId":"44444444-4444-4444-8444-444444444444"}
```

`POST /auth/login` recibe `{"email":"escuela@example.test","password":"<contraseña>"}` y devuelve, por ejemplo:

```json
{"token":"<jwt>","user":{"id":"33333333-3333-4333-8333-333333333333","email":"escuela@example.test","name":"Representante de demo","role":"SCHOOL","schoolId":"44444444-4444-4444-8444-444444444444"}}
```
