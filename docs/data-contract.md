# Contrato de datos PostgreSQL

Mantener persistencia en `backend/` con JPA. IDs UUID, FKs explícitas y fechas `timestamptz`. Importes persistidos como enteros en unidades menores, tasas con precisión decimal y cálculos en BigDecimal.

| Tabla | Campos mínimos y restricciones |
| --- | --- |
| `schools` | `id`, `name`, `region`, `verification_status`. El registro de SCHOOL crea una escuela `PENDING` en la misma transacción que el usuario. Las escuelas seed conservan `VERIFIED_DEMO`. ADMIN decide `PENDING` → `VERIFIED` o `REJECTED` bajo un bloqueo de escritura en la fila de la escuela. Repetir la misma decisión conserva el estado. |
| `users` | `id`, `email` único (normalizado a minúsculas), `name`, `password_hash` BCrypt, `role` (DONOR, SCHOOL, ADMIN), `school_id` FK para SCHOOL y nulo para los demás roles, `created_at`. Las credenciales demo se configuran por variables de entorno. |
| `campaigns` | `id`, `school_id`, `title`, `description`, `goal_minor` positivo, `currency` USD, `status`, `created_by` FK a `users`, `created_at`, `updated_at`, `funded_at`, `delivery_confirmed_at/by`. |
| `campaign_images` | `id`, `campaign_id` FK con borrado en cascada, `position` para el carrusel, `media_type` validado y `content` como `bytea`. UNIQUE (campaign_id, position). |
| `donations` | `id`, `campaign_id`, `donor_id` opcional, `fiat_currency`, `fiat_amount_minor` total, `net_usd_minor`, `platform_fee_minor`, `processing_fee_minor`, `quote_rate`, `status`, `mode`, `idempotency_key`, datos normalizados y resultado necesarios para replay, `created_at`. UNIQUE (campaign_id, idempotency_key). La firma de liquidación, si se habilita, es única. |
| `donation_waitlist` | `id`, `donor_id` FK a `users`, `queue_position` único, `net_usd_minor`, `fiat_currency`, `status` (`WAITING` o `ASSIGNED`), `idempotency_key`, `created_at`, `assigned_donation_id` FK única y opcional. UNIQUE (donor_id, idempotency_key). |
| `expenses` | `id`, `campaign_id`, `description`, `amount_usd_minor` positivo, `receipt_ref`, `created_at`. P0 registra una compra por campaña. |
| `impact_reports` | `id`, `campaign_id`, `version`, `document_bytes` como `bytea`, `hash_hex`, `pda`, `tx_signature`, `program_id`, `status`, `created_at`, `published_at`. UNIQUE (campaign_id, version). |

## Estados y consistencia

- Bloquear la campaña al agregar, reemplazar o borrar imágenes. Mantener hasta tres imágenes por campaña. La primera subida ocupa la primera posición y las siguientes se agregan al final. Un reemplazo conserva el ID y la posición.

- Los aportes directos nuevos guardan el `donor_id`. Los aportes anteriores y sintéticos pueden conservarlo nulo. Solo participan en el historial los aportes del usuario autenticado.
- La lista no suma acreditaciones hasta asignar. Serializar altas de lista y creación de campañas con un bloqueo sobre la escuela seed original. La creación asigna en orden de `queue_position` y persiste en la misma transacción la campaña, los aportes acreditados y el vínculo de cada entrada `ASSIGNED`. La entrada conserva su ID y el aporte acreditado se muestra una sola vez en el historial.

- Las estadísticas administrativas cuentan campañas por estado y suman únicamente aportes `CREDITED_DEMO` en unidades menores. La API de administración omite los hashes de contraseña.

- Las campañas creadas por API guardan el usuario autor y las fechas de creación y edición. Las filas previas pueden tener estos campos nulos. Usar el mismo bloqueo por campaña para editar meta, borrar y acreditar aportes.

- Campaña: OPEN → FUNDED → PURCHASED → DELIVERED → REPORTED. El progreso suma aportes `CREDITED_DEMO`. Una campaña queda FUNDED al llegar exactamente a la meta. ADMIN registra solo una compra, hasta el neto acreditado. SCHOOL de la campaña confirma entrega. La confirmación de la rendición lleva a REPORTED.
- Donación: CREATED → PAYMENT_SIMULATED → CREDITED_DEMO, o FAILED. Para P0 se confirma en la misma transacción. Serializar las escrituras de donación por campaña, comprobar idempotencia antes del límite restante y actualizar el estado atómicamente. La respuesta a una repetición conserva el resultado inicial.
- Rendición: DRAFT → PENDING_CHAIN → PUBLISHED. Persistir el documento y el hash juntos antes de publicar. PENDING_CHAIN sigue recuperable ante un error RPC. La publicación actualiza firma, PDA y campaña en la misma transacción, previa verificación. La versión 1 es el flujo P0 y el esquema admite nuevas versiones inmutables.
- Seed: tres escuelas `VERIFIED_DEMO` y diez campañas (4 en Jujuy, 3 en Salta y 3 en Tucumán). Incluye la campaña original de 30 libros con su ID, meta inicial `50000` y aporte original `45000`. Las otras campañas tienen IDs estables y aportes sintéticos `CREDITED_DEMO`, con al menos una campaña `FUNDED`. Los reinicios preservan filas, progreso y cuentas existentes.

Ver [REST](api-contract.md) para el formato de respuesta y [Solana](blockchain-contract.md) para los bytes publicados.
