# Tizora | API y guía de evaluación

Tizora permite seguir el financiamiento, la compra y la entrega de materiales escolares hasta una rendición pública verificable. Spring Boot controla los permisos y las transiciones de la campaña. PostgreSQL conserva los datos y el JSON exacto de la rendición. El programa en Solana Devnet registra el SHA-256 publicado por la autoridad.

`OPEN → FUNDED → PURCHASED → DELIVERED → REPORTED`

| Etapa | Resultado observable |
| --- | --- |
| Campaña abierta | USD 450 acreditados de una meta de USD 500 |
| Aporte | USD 50 netos, USD 2 de comisión y USD 1,50 de procesamiento. Total simulado de USD 53,50 |
| Compra y entrega | `ADMIN` registra la compra del escenario de evaluación. `SCHOOL` confirma la entrega |
| Rendición pendiente | El archivo y su SHA-256 están disponibles para `ADMIN` |
| Rendición publicada | Cualquier persona puede descargar el archivo y comprobar su huella contra la transacción en Explorer |

**Alcance del MVP.** La evaluación sigue la campaña original de ejemplo dentro de un catálogo de diez campañas. Usa aportes sin movimiento de dinero y comprobantes sintéticos. La publicación en Solana Devnet es real. La huella permite verificar la integridad del archivo publicado.

**Evidencia reproducible.** El [registro de Devnet](../docs/blockchain-contract.md#prueba-en-devnet) incluye el programa, la cuenta, el SHA-256 y la transacción confirmada. La prueba de integración consulta ese registro y verifica que la API sirva los bytes originales.

## Billeteras y firma

| Operación | Autorización |
| --- | --- |
| Consultar campañas, cotizar un aporte o verificar una rendición publicada | Acceso público |
| Registrar un aporte, registrar la compra, confirmar la entrega o generar la rendición | JWT Bearer del rol correspondiente |
| Publicar la huella en Solana Devnet | Firma de la billetera autorizada de Tizora desde el cliente de publicación |

Spring Boot recibe la firma pública, verifica la transacción por RPC y publica la rendición en la API después de validar el programa, la autoridad y el SHA-256. Las claves privadas permanecen en el entorno del firmante. El selector de billeteras del frontend no interviene en este flujo.

## Arranque local

Se requiere JDK 17 y una base PostgreSQL dedicada a la evaluación. El repositorio incluye Maven Wrapper. La validación por API usa Python 3. Para firmar una publicación nueva necesitás el [cliente de blockchain](../blockchain/client/README.md) y acceso a la autoridad de Devnet.

Desde `backend/`, copiá [el ejemplo de entorno](../.env.example) si todavía no tenés una configuración local:

```bash
cp -n ../.env.example .env.evaluation
```

Editá `.env.evaluation` como archivo de Bash y completá las variables siguientes. El archivo local está ignorado por Git.

| Variable | Uso |
| --- | --- |
| `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`, `SPRING_DATASOURCE_PASSWORD` | Conexión y credenciales de PostgreSQL |
| `TIZORA_DEMO_ADMIN_USERNAME`, `TIZORA_DEMO_ADMIN_PASSWORD` | Usuario y contraseña de `ADMIN`. El nombre predeterminado es `admin` |
| `TIZORA_DEMO_SCHOOL1_USERNAME`, `TIZORA_DEMO_SCHOOL1_PASSWORD` | Cuenta de la escuela original de Jujuy |
| `TIZORA_DEMO_SCHOOL2_USERNAME`, `TIZORA_DEMO_SCHOOL2_PASSWORD` | Cuenta de la escuela de Salta |
| `TIZORA_DEMO_SCHOOL3_USERNAME`, `TIZORA_DEMO_SCHOOL3_PASSWORD` | Cuenta de la escuela de Tucumán |
| `TIZORA_JWT_SECRET` | Secreto de firma HS256 de al menos 32 bytes. Requerido para arrancar. |
| `TIZORA_CORS_ALLOWED_ORIGIN` | Origen exacto del frontend. Predeterminado `http://localhost:3000` |
| `TIZORA_DEMO_CAMPAIGN_ID` | UUID del seed. Conservá el mismo valor al reiniciar con la misma base |
| `DEMO_RECEIPT_REFS` | Comprobantes permitidos separados por comas. Valor predeterminado `DEMO-001` |
| `SOLANA_IDL_PATH`, `TIZORA_PROGRAM_ID` | Ruta absoluta al IDL y dirección pública del mismo programa. Requeridos para el flujo de publicación |
| `SOLANA_RPC_URL` | RPC de Devnet. Predeterminado `https://api.devnet.solana.com` |

La escuela original mantiene compatibilidad con `TIZORA_DEMO_SCHOOL_USERNAME`, `TIZORA_DEMO_SCHOOL_PASSWORD` y `DEMO_SCHOOL_PASSWORD` cuando faltan sus variables numeradas. Cada cuenta escolar requiere configurar su usuario y su contraseña. Las cuentas y las campañas ya guardadas conservan sus datos al reiniciar.

Para **cada evaluación que vaya a publicar en Devnet**, prepará una base vacía y guardá un UUID nuevo en `.env.evaluation`. La cuenta de Solana de la rendición depende de la campaña y la versión. Volver a usar ese par con un JSON diferente provoca un conflicto. Podés generar el UUID con `python3 -c 'import uuid; print(uuid.uuid4())'`.

Para cargar la configuración del IDL versionado y arrancar desde `backend/`:

```bash
set -a
source ./.env.evaluation
set +a
export SOLANA_IDL_PATH="$(realpath ../blockchain/client/idl/tizora_program.json)"
export TIZORA_PROGRAM_ID="$(python3 -c 'import json, sys; print(json.load(open(sys.argv[1]))["address"])' "$SOLANA_IDL_PATH")"

java -version
./mvnw spring-boot:run
```

Hibernate prepara las tablas en la base de evaluación. El arranque carga tres escuelas verificadas y diez campañas, incluida la campaña original. Las campañas tienen distintos porcentajes de avance y una empieza financiada. El seed conserva el progreso si volvés a iniciar con la misma base y el mismo UUID. En otra terminal:

```bash
curl -fsS http://localhost:8080/api/v1/health
curl -fsS http://localhost:8080/api/v1/campaigns
```

`/health` devuelve `{"status":"UP"}` con una conexión válida a la base. Ante una caída de PostgreSQL devuelve HTTP 503 con el código `DATABASE_UNAVAILABLE`. La prueba real de Devnet se ejecuta por separado.

## Validación por API

Para la etapa de aporte, registrá una cuenta DONOR con la API y configurá `TIZORA_DEMO_DONOR_USERNAME` y `TIZORA_DEMO_DONOR_PASSWORD` en la terminal que ejecuta el script. El script avanza el estado de la campaña. Usá la base dedicada a la evaluación. Desde una segunda terminal en `backend/`:

```bash
set -a
source ./.env.evaluation
set +a

python3 validate_workflow.py --output /tmp/tizora-rendicion-v1.json
```

El script cotiza el aporte, verifica que el reintento con la misma clave devuelve el mismo resultado, registra la compra, confirma la entrega y descarga la rendición `PENDING_CHAIN`. Compara el SHA-256 del archivo con el informado por la API. Al repetir la validación sobre la misma campaña, retoma desde el estado guardado.

La autoridad firma desde `blockchain/client/` con el ID del programa de Devnet y su archivo de firma fuera del repo. Pasale **el archivo exacto** que descargó el script. El comando imprime la firma pública.

```bash
export TIZORA_PROGRAM_ID="$(node -p "require('./idl/tizora_program.json').address")"
npm run registry -- publish "$TIZORA_DEMO_CAMPAIGN_ID" 1 /tmp/tizora-rendicion-v1.json
```

Con esa firma, volvé a `backend/` y confirmá:

```bash
read -r -p 'Firma pública de Devnet: ' FIRMA_DEVNET
python3 validate_workflow.py --signature "$FIRMA_DEVNET" --output /tmp/tizora-rendicion-publica-v1.json
cmp /tmp/tizora-rendicion-v1.json /tmp/tizora-rendicion-publica-v1.json
```

El resultado esperado es campaña `REPORTED`, rendición `PUBLISHED` y un enlace a Explorer. Para mostrar qué detecta el verificador, podés crear una copia con un cambio mínimo y comparar ambas huellas:

```bash
cp /tmp/tizora-rendicion-publica-v1.json /tmp/tizora-rendicion-alterada.json
printf '\n' >> /tmp/tizora-rendicion-alterada.json
sha256sum /tmp/tizora-rendicion-{publica-v1,alterada}.json
```

Si el RPC falla, la rendición permanece pendiente y se puede reintentar. Para mostrar evidencia previa durante la presentación, usá la [publicación de prueba del equipo](../docs/blockchain-contract.md#prueba-en-devnet) e identificala como una transacción anterior.

## Pruebas

```bash
./mvnw test

TIZORA_DEVNET_CLIENT_DIR="$(realpath ../blockchain/client)" \
  ./mvnw -Dtest=DevnetPublicationTests test
```

La suite rápida prueba permisos, transiciones, idempotencia y bytes estables. La prueba optativa carga la rendición de referencia y confirma su firma real en Devnet sin firmar una nueva transacción. Para ejecutar las pruebas de integración sobre PostgreSQL, configurá `TEST_DB_URL`, `TEST_DB_USER` y `TEST_DB_PASSWORD` apuntando a una base de pruebas vacía distinta de la usada en la presentación.

[Contrato REST](../docs/api-contract.md) · [Datos](../docs/data-contract.md) · [Solana](../docs/blockchain-contract.md) · [Escenario de evaluación](../docs/demo.md)
