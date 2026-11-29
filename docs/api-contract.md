# Contrato REST del MVP

Prefijo `/api/v1`. JSON y UTF-8 para operaciones JSON. Las subidas de imágenes usan multipart y las descargas pueden devolver bytes. UUID canónico en minúsculas, fechas ISO 8601 UTC, importes en unidades menores y como strings decimales. Los DTO públicos omiten datos de donantes y credenciales. El backend escucha en 8080 y autoriza el origen de la app para la demo.

| Método y ruta | Acceso | Entrada y respuesta correcta |
| --- | --- | --- |
| GET /health | Público | 200 `{"status":"UP"}` |
| POST /auth/register | Público | 201 `UserView` |
| POST /auth/login | Público | 200 `{token, user}` |
| GET /auth/me | Bearer | 200 `UserView` |
| GET /campaigns | Público | `q` y `status` opcionales → 200 array de `CampaignSummary` |
| POST /campaigns | SCHOOL verificada | JSON `title`, `goalMinor`, `description` opcional → 201 `CampaignDetail` |
| PATCH /campaigns/{id} | SCHOOL dueña | JSON con campos opcionales → 200 `CampaignDetail` |
| DELETE /campaigns/{id} | SCHOOL dueña o ADMIN | Sin body → 204 sin contenido |
| GET /schools | ADMIN o SCHOOL | 200 array de escuelas |
| GET /campaigns/availability | Público | 200 `{openCampaigns, allFunded}` |
| POST /donations/waitlist | DONOR | `netUsdMinor`, `fiatCurrency`, `accept` y header `Idempotency-Key` → 201 o 200 |
| GET /me/donations | DONOR | 200 array de aportes propios |

| GET /admin/users | ADMIN | 200 array de `UserView` |
| GET /admin/schools | ADMIN | 200 array de escuelas |
| PATCH /admin/schools/{id}/verification | ADMIN | `verificationStatus` → 200 escuela actualizada |
| GET /admin/stats | ADMIN | 200 resumen de campañas y aportes |
| GET /campaigns/{id} | Público | 200 `CampaignDetail` |
| POST /campaigns/{id}/images | SCHOOL dueña | Multipart `file` → 201 `CampaignDetail` |
| PUT /campaigns/{id}/images/{imageId} | SCHOOL dueña | Multipart `file` → 200 `CampaignDetail` |
| DELETE /campaigns/{id}/images/{imageId} | SCHOOL dueña | Sin body → 204 sin contenido |
| GET /campaigns/{id}/images/{imageId} | Público | 200 bytes de la imagen con su `Content-Type` |
| POST /campaigns/{id}/donations/quote | Público, con límite | `DonationInput` → 200 `DonationQuote` |
| POST /campaigns/{id}/donations | DONOR, con límite | `DonationInput`, `acceptedTotalMinor` y header `Idempotency-Key` → 201 `DonationResult`, 200 en repetición válida |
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

`CampaignDetail` agrega `description`, `images`, `timeline` (array de `{type, at}`, orden cronológico, tipos `OPENED`, `FUNDED`, `PURCHASED`, `DELIVERED`, `REPORTED`) y `report` (último `ReportMetadata` publicado o `null`).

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

`DonationResult` devuelve `{id, status, creditedMinor, campaignStatus, quote}`. Spring recalcula la cotización. Si el total aceptado ya difiere, devuelve 409 y solicita una nueva cotización. Una clave idempotente por campaña reproduce el resultado original si coinciden el donante y la solicitud, incluso si la campaña avanzó de estado, y devuelve 409 para un payload diferente. La compra acepta un `receiptRef` de la lista de comprobantes sintéticos admitidos por la demo.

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

## Gestión y búsqueda de campañas

`POST /campaigns` crea una campaña `OPEN` con la escuela del token y cero acreditado. La escuela debe tener estado `VERIFIED` o `VERIFIED_DEMO`. El título tiene entre 3 y 80 caracteres después de quitar espacios exteriores. La descripción tiene hasta 2000 caracteres y la meta es un entero positivo en centavos de USD, de hasta 18 dígitos.

```json
{"title":"Biblioteca para el aula","goalMinor":"35000","description":"Libros para la sala de lectura."}
```

Ejemplo de respuesta 201, también aplicable a PATCH con los campos actualizados:

```json
{
  "id":"1cafe660-5f30-4a6b-bcf7-e65c97edda76",
  "title":"Biblioteca para el aula",
  "description":"Libros para la sala de lectura.",
  "school":{"id":"11111111-1111-4111-8111-111111111111","name":"Escuela Rural de Ejemplo","region":"Jujuy","verificationStatus":"VERIFIED_DEMO"},
  "goalMinor":"35000",
  "creditedMinor":"0",
  "currency":"USD",
  "status":"OPEN",
  "demo":true,
  "timeline":[{"type":"OPENED","at":"2026-11-28T22:00:00Z"}],
  "images":[],
  "report":null
}
```

`PATCH /campaigns/{id}` acepta, por ejemplo, `{"title":"Biblioteca para dos aulas","description":""}`. Los campos omitidos o nulos conservan su valor. Una descripción vacía la limpia. Solo se edita en `OPEN`. Un cambio de meta requiere que la campaña no tenga aportes registrados.

`DELETE /campaigns/{id}` responde 204 si está `OPEN` y sin aportes. La campaña precargada tiene un aporte seed y se conserva. La edición o eliminación con un estado incompatible devuelve 409 `INVALID_STATE`. Una escuela que intenta operar sobre una campaña ajena recibe 403.

`GET /campaigns?q=biblioteca%20rural&status=OPEN` devuelve un array de `CampaignSummary`. Todas las palabras deben aparecer como subcadenas en el título, la descripción o el nombre de la escuela, sin distinguir mayúsculas ni acentos. Sin parámetros, devuelve todas las campañas. Una base de demo recién inicializada incluye diez campañas precargadas de tres escuelas.

`GET /schools` recibe el token Bearer y devuelve, por ejemplo:

```json
[{"id":"11111111-1111-4111-8111-111111111111","name":"Escuela Rural de Ejemplo","region":"Jujuy","verificationStatus":"VERIFIED_DEMO"}]
```

## Imágenes de campaña

Para agregar o reemplazar una imagen, enviá una única parte `file` como `multipart/form-data` y el token de la escuela dueña. Ejemplo:

```bash
curl -X POST -H "Authorization: Bearer $TOKEN" -F 'file=@aula.png' \
  "$BACKEND_ORIGIN/api/v1/campaigns/$CAMPAIGN_ID/images"
```

Tanto la respuesta de escritura como el detalle público devuelven `images` en el orden del carrusel. Una campaña sin imágenes devuelve `[]`. Ejemplo del campo:

```json
{"images":[{"id":"33333333-3333-4333-8333-333333333333","url":"/api/v1/campaigns/1cafe660-5f30-4a6b-bcf7-e65c97edda76/images/33333333-3333-4333-8333-333333333333"}]}
```

Resolvé cada URL contra el origen del backend. El GET público devuelve la imagen con tipo `image/png`, `image/jpeg` o `image/webp` y 404 si se borró o pertenece a otra campaña. PUT conserva ID, posición y URL. DELETE devuelve 204 y libera un lugar. El límite es 3 imágenes de hasta 2 MiB y 25 megapíxeles cada una. La API valida el contenido. Una imagen inválida devuelve 400 `INVALID_IMAGE`, un archivo que supera el tamaño devuelve 413 `IMAGE_TOO_LARGE`, y un cuarto archivo devuelve 409 `IMAGE_LIMIT_REACHED`.

## Disponibilidad, lista de espera y aportes propios

`GET /campaigns/availability` es público. `allFunded` es verdadero cuando hay al menos una campaña y ninguna está `OPEN`. Ejemplo:

```json
{"openCampaigns":0,"allFunded":true}
```

`POST /donations/waitlist` requiere un Bearer de rol `DONOR` y una clave `Idempotency-Key` de 1 a 100 caracteres. Admite USD y las mismas unidades menores que la cotización. Ejemplo de solicitud:

```json
{"netUsdMinor":"5000","fiatCurrency":"USD","accept":true}
```

Con `accept: true`, devuelve 201 si todas las campañas están financiadas. El aporte en espera todavía no se acredita a ninguna campaña:

```json
{"id":"33333333-3333-4333-8333-333333333333","status":"WAITING","message":"aporte registrado, en espera de una nueva campaña"}
```

El mismo donante puede repetir la solicitud con la misma clave y el mismo importe y moneda. Recibe 200 con el estado actual, que puede ser `ASSIGNED` con `message: null`. Una clave reutilizada con otro importe devuelve 409 `IDEMPOTENCY_CONFLICT`. Si hay campañas abiertas, una solicitud nueva devuelve 409 `WAITLIST_UNAVAILABLE`. Con `accept: false` devuelve 200 `{"id":null,"status":"DECLINED","message":null}` sin guardar datos.

Al crear una campaña, el backend asigna aportes enteros por orden de llegada y aplica la cotización vigente. Si el primer aporte pendiente supera el saldo de la meta, ese aporte y los siguientes permanecen en espera. La respuesta de creación ya refleja el importe asignado y el estado resultante.

`GET /me/donations` devuelve aportes directos `CREDITED_DEMO` y aportes de la lista en estado `WAITING` o `ASSIGNED`, sin duplicarlos y ordenados por fecha descendente. Ejemplo:

```json
[{"id":"33333333-3333-4333-8333-333333333333","status":"WAITING","campaignId":null,"netUsdMinor":"5000","fiatCurrency":"USD","createdAt":"2026-11-28T22:00:00Z","message":"aporte registrado, en espera de una nueva campaña"}]

## Administración de escuelas y usuarios

Todas las rutas `/admin` requieren `Authorization: Bearer <token>` del rol `ADMIN`. Devuelven 401 sin autenticación y 403 para otros roles.

`GET /admin/users` devuelve los datos de la cuenta, su rol y escuela, por ejemplo:

```json
[{"id":"33333333-3333-4333-8333-333333333333","email":"escuela@example.test","name":"Representante de demo","role":"SCHOOL","schoolId":"44444444-4444-4444-8444-444444444444"}]
```

`GET /admin/schools` devuelve todas las escuelas ordenadas por nombre. Ejemplo:

```json
[{"id":"44444444-4444-4444-8444-444444444444","name":"Escuela de Ejemplo","region":"Jujuy","verificationStatus":"PENDING"}]
```

`PATCH /admin/schools/{id}/verification` recibe `{"verificationStatus":"VERIFIED"}` para aprobar o `{"verificationStatus":"REJECTED"}` para rechazar una escuela pendiente. Responde 200 con la escuela actualizada:

```json
{"id":"44444444-4444-4444-8444-444444444444","name":"Escuela de Ejemplo","region":"Jujuy","verificationStatus":"VERIFIED"}
```

Repetir la misma decisión devuelve 200. Cambiar una decisión final o modificar una escuela seed devuelve 409 `INVALID_STATE`. Una escuela inexistente devuelve 404 `SCHOOL_NOT_FOUND`. La aprobación habilita la creación de campañas.

`GET /admin/stats` cuenta las campañas por estado y suma los aportes acreditados del backend, en unidades menores de USD. Ejemplo:

```json
{"campaignsByStatus":{"OPEN":1,"FUNDED":0,"PURCHASED":0,"DELIVERED":0,"REPORTED":0},"totalCreditedMinor":"45000","currency":"USD"}
```

## Editor y revisión de campañas STORY

Las campañas públicas devuelven `publicationStatus: "PUBLISHED"` y mantienen `status` para el estado financiero. El alta anterior sigue creando una campaña pública. STORY usa un alta separada y su meta sale del presupuesto estimado.

| Método y ruta | Rol | Resultado |
| --- | --- | --- |
| POST /school/campaigns | SCHOOL verificada | 201 con borrador y `rowVersion: 0`. JSON `title` y `templateKey` opcional (`STORY`). |
| GET /school/campaigns | SCHOOL verificada | Listado de las campañas STORY propias. |
| GET /school/campaigns/{id} | SCHOOL propietaria | Detalle privado. |
| PUT /school/campaigns/{id} | SCHOOL propietaria | Guarda el contenido y reemplaza los recursos con el JSON de edición. |
| PUT /school/campaigns/{id}/images/{slot} | SCHOOL propietaria | Carga o reemplaza `BANNER`, `DESCRIPTION` o `CLOSING`. |
| POST /school/campaigns/{id}/images/gallery | SCHOOL propietaria | Agrega una foto, hasta cuatro en galería. |
| DELETE /school/campaigns/{id}/images/{imageId} | SCHOOL propietaria | Quita una foto. Recibe `rowVersion` como query param. |
| GET /school/campaigns/{id}/images/{imageId} | SCHOOL propietaria | Bytes privados con `Cache-Control: no-store`. |
| POST /school/campaigns/{id}/submit | SCHOOL propietaria | Recibe `rowVersion` y pasa a `PENDING_REVIEW`. |
| GET /admin/campaigns | ADMIN | Lista STORY, con filtro `publicationStatus` opcional. |
| GET /admin/campaigns/{id} | ADMIN | Detalle privado para revisión. |
| GET /admin/campaigns/{id}/images/{imageId} | ADMIN | Bytes privados con `Cache-Control: no-store`. |
| POST /admin/campaigns/{id}/review | ADMIN | Recibe `rowVersion` y `decision` (`APPROVE` o `REQUEST_CHANGES`). Para devolución exige `note`. |

La carga multipart usa `file`, `altText`, `rowVersion` y `caption` opcional. Las escrituras devuelven el detalle actualizado. Una versión desactualizada devuelve 409 `VERSION_CONFLICT`. El detalle privado incluye `reviewNote` y URLs privadas. El detalle público agrega los campos STORY y URLs públicas al aprobar. Las campañas privadas devuelven 404 al consultar públicamente su detalle, sus fotos o una cotización. Ver [modelo y JSON de edición](../backend/campaign-story.md).
