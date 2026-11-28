# Integración del MVP

## Configuración

Usá [.env.example](../.env.example) como referencia. La plantilla distingue las variables públicas de Next.js de las credenciales de PostgreSQL y los roles de demo.

- **Backend local.** Exportá las variables de Spring y ejecutá `./mvnw spring-boot:run` desde `backend/` con Java 17. `SOLANA_IDL_PATH` se resuelve desde el directorio del proceso. Las pantallas de demo usan los usuarios Basic `admin` y `school` con las contraseñas configuradas. El comprobante de ejemplo es `DEMO-001`.
- **Frontend local.** Configurá las variables públicas en `app/.env.local` y arrancá Next.js desde `app/`. `FRONTEND_ORIGIN` debe coincidir con el origen que abre el navegador. `NEXT_PUBLIC_API_BASE_URL` termina en `/api/v1`.
- **Vercel.** Configurá `app/` como Root Directory y habilitá los archivos fuera del directorio raíz para que el build lea el IDL versionado en `blockchain/client/idl/`. Configurá la URL pública HTTPS del backend antes del build. [Configuración de monorepos en Vercel](https://vercel.com/docs/monorepos)
- **Spring alojado.** Prepará un host con Java 17 y PostgreSQL dedicado a la demo. En un checkout completo, el build es `./backend/mvnw -f backend/pom.xml -DskipTests package` y el arranque `java -jar backend/target/backend-0.0.1-SNAPSHOT.jar`. Si el proceso inicia desde la raíz del repo, configurá `SOLANA_IDL_PATH=blockchain/client/idl/tizora_program.json`. Si el host asigna un puerto, exportalo como `SERVER_PORT`. Configurá `FRONTEND_ORIGIN` con el dominio HTTPS de Vercel.
- **Publicación.** Descargá el documento pendiente desde Operaciones como administración. Firmá desde el [cliente local](../blockchain/client/README.md) y pegá la firma en la pantalla. La prueba de Devnet del repositorio usa una campaña distinta. Para repetir el recorrido desde cero usá otro UUID o preservá la base de demo y el documento de la primera publicación.

## Ensayo del recorrido

El ensayo usó Spring Boot con Java 17 y PostgreSQL 16, Next.js en modo producción local y el programa real de Solana Devnet. El frontend pasó lint y build. La prueba HTTP `DevnetPublicationTests` también pasó con PostgreSQL y Devnet.

1. En el navegador, la campaña de ensayo pasó de USD 450 a USD 500. Se confirmaron USD 50 de aporte, USD 2 de comisión y USD 1,50 de procesamiento.
2. Administración registró la compra y la escuela confirmó la entrega. La descarga pendiente quedó reservada al rol de administración.
3. El JSON descargado coincidió byte por byte con el de Spring. El cliente firmó la publicación en Devnet y la pantalla de administración cambió el estado a publicado. La API sirvió los mismos bytes al público.
4. El verificador mostró `VERIFIED` para el original y `MISMATCH` para una copia con la descripción alterada. La campaña seed dio `NOT_FOUND` y conservó su estado inicial de USD 450.

La campaña aislada `f30655e2-231f-4c85-8e9a-ff8bd015f8f1` se usó para preservar la campaña seed de la presentación. La rendición v1 quedó en la PDA `6KJFRDVfXdiZusVTRDT2M4hgTuYuEVgBt15NcVcBa3ce` con SHA-256 `4d05254dd4f80987dc89fb982e69ddeb84e7de31d767c129d52e250bae7eeed8`. [Publicación del ensayo en Explorer](https://explorer.solana.com/tx/nEdTBMZtrcTygguYPT8Ld9oR1VRXi2e5EkCgEonWY8Pbyo4USZwN9RGc7Qgd8icMXV4rGtfPt8GVVYAiC8qWAWD?cluster=devnet)

El ensayo web se ejecutó en localhost. La validación de las URL públicas se hace cuando estén configurados Vercel, Spring y PostgreSQL alojado.
