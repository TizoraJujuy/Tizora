# Integración del MVP

## Configuración

Usá [.env.example](../.env.example) como referencia. La plantilla distingue las variables públicas de Next.js de las credenciales de PostgreSQL y los roles de demo.

- **Backend local.** Exportá las variables de Spring y ejecutá `./mvnw spring-boot:run` desde `backend/` con Java 17. `SOLANA_IDL_PATH` se resuelve desde el directorio del proceso. Las pantallas de demo usan los usuarios Basic `admin` y `school` con las contraseñas configuradas. El comprobante de ejemplo es `DEMO-001`.
- **Frontend local.** Configurá las variables públicas en `app/.env.local` y arrancá Next.js desde `app/`. `FRONTEND_ORIGIN` debe coincidir con el origen que abre el navegador. `NEXT_PUBLIC_API_BASE_URL` termina en `/api/v1`.
- **Vercel.** Configurá `app/` como Root Directory y habilitá los archivos fuera del directorio raíz para que el build lea el IDL versionado en `blockchain/client/idl/`. Configurá la URL pública HTTPS del backend antes del build. [Configuración de monorepos en Vercel](https://vercel.com/docs/monorepos)
- **Spring en Render.** Usá el [Dockerfile del backend](../backend/Dockerfile) y la configuración de despliegue de abajo.
- **Publicación.** Descargá el documento pendiente desde Operaciones como administración. Firmá desde el [cliente local](../blockchain/client/README.md) y pegá la firma en la pantalla. La prueba de Devnet del repositorio usa una campaña distinta. Para repetir el recorrido desde cero usá otro UUID o preservá la base de demo y el documento de la primera publicación.

## Render

Creá un **Web Service** llamado `tizora-api` para `TizoraJujuy/Tizora`, en el mismo workspace y región **Oregon (US West)** de `tizora-db`. Elegí **Docker** y **Free**. Dejá **Root Directory** y **Docker Command** vacíos. Usá `.` como **Docker Build Context Directory** y `backend/Dockerfile` como **Dockerfile Path**. Seleccioná la rama `chore/render-backend` para probar el PR y `main` una vez integrado. [Despliegue Docker en Render](https://render.com/docs/docker)

Configurá **Health Check Path** como `/api/v1/health`. Spring escucha en `0.0.0.0` y usa el `PORT` de Render. El endpoint comprueba que PostgreSQL acepte consultas. [Health checks en Render](https://render.com/docs/health-checks)

| Variable | Valor |
| --- | --- |
| `PORT` | `10000` (valor predeterminado de Render) |
| `SPRING_DATASOURCE_URL` | `jdbc:postgresql://<HOST_INTERNO_DE_TIZORA_DB>:5432/tizora?sslmode=require` |
| `SPRING_DATASOURCE_USERNAME` | `tizora` |
| `SPRING_DATASOURCE_PASSWORD` | Contraseña de `tizora-db` |
| `TIZORA_CORS_ALLOWED_ORIGIN` | Origen HTTPS de Vercel, sin ruta ni barra final |
| `TIZORA_DEMO_ADMIN_USERNAME` | `admin` |
| `TIZORA_DEMO_ADMIN_PASSWORD` | Contraseña elegida para administración |
| `TIZORA_DEMO_SCHOOL_USERNAME` | `school` |
| `TIZORA_DEMO_SCHOOL_PASSWORD` | Contraseña elegida para la escuela |
| `DEMO_RECEIPT_REFS` | `DEMO-001` |
| `TIZORA_DEMO_CAMPAIGN_ID` | `22dacbc0-c724-41fc-a921-bb15141c5780` |
| `SOLANA_RPC_URL` | `https://api.devnet.solana.com` |
| `TIZORA_PROGRAM_ID` | `E2jfDjosk1FqatTprQU13Soj3yT5yfEXqS28g22mNmGo` |
| `SOLANA_IDL_PATH` | `/app/idl/tizora_program.json` (incluido por defecto en la imagen) |

Copiá el **Hostname** interno desde **Connect → Internal** en `tizora-db`. Cargá las contraseñas directamente en Render. Mantené fijo el UUID de campaña para esta base. La firma de las rendiciones sigue en el cliente local. [Conexiones internas a PostgreSQL en Render](https://render.com/docs/postgresql-creating-connecting)

Desde la raíz del repositorio, podés construir la misma imagen con `docker build -f backend/Dockerfile -t tizora-render-backend .`.

En Vercel, configurá `NEXT_PUBLIC_API_BASE_URL=https://<HOST_PUBLICO_DE_RENDER>/api/v1` y volvé a desplegar el frontend. Verificá que **Fluid Compute** esté activo para que las páginas renderizadas en el servidor puedan esperar hasta 120 segundos. Cada consulta al backend tiene un límite de 90 segundos para dar margen al arranque en frío del servicio gratuito. [Arranque en frío en Render](https://render.com/docs/free) · [Duración de funciones en Vercel](https://vercel.com/docs/functions/configuring-functions/duration)

Probá el servicio público con `curl -fsS --max-time 120 https://<HOST_PUBLICO_DE_RENDER>/api/v1/health` y repetí con `/api/v1/campaigns`. El health debe devolver `{"status":"UP"}` y la lista debe incluir la campaña de demo. Abrí Vercel en el navegador y comprobá que cargue la campaña y pueda consultar una cotización.

## Ensayo del recorrido

El ensayo usó Spring Boot con Java 17 y PostgreSQL 16, Next.js en modo producción local y el programa real de Solana Devnet. El frontend pasó lint y build. La prueba HTTP `DevnetPublicationTests` también pasó con PostgreSQL y Devnet.

1. En el navegador, la campaña de ensayo pasó de USD 450 a USD 500. Se confirmaron USD 50 de aporte, USD 2 de comisión y USD 1,50 de procesamiento.
2. Administración registró la compra y la escuela confirmó la entrega. La descarga pendiente quedó reservada al rol de administración.
3. El JSON descargado coincidió byte por byte con el de Spring. El cliente firmó la publicación en Devnet y la pantalla de administración cambió el estado a publicado. La API sirvió los mismos bytes al público.
4. El verificador mostró `VERIFIED` para el original y `MISMATCH` para una copia con la descripción alterada. La campaña seed dio `NOT_FOUND` y conservó su estado inicial de USD 450.

La campaña aislada `f30655e2-231f-4c85-8e9a-ff8bd015f8f1` se usó para preservar la campaña seed de la presentación. La rendición v1 quedó en la PDA `6KJFRDVfXdiZusVTRDT2M4hgTuYuEVgBt15NcVcBa3ce` con SHA-256 `4d05254dd4f80987dc89fb982e69ddeb84e7de31d767c129d52e250bae7eeed8`. [Publicación del ensayo en Explorer](https://explorer.solana.com/tx/nEdTBMZtrcTygguYPT8Ld9oR1VRXi2e5EkCgEonWY8Pbyo4USZwN9RGc7Qgd8icMXV4rGtfPt8GVVYAiC8qWAWD?cluster=devnet)

El ensayo web se ejecutó en localhost. La validación de las URL públicas se hace cuando estén configurados Vercel, Spring y PostgreSQL alojado.
