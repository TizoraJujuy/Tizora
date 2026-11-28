# Backend de Tizora

Se requiere JDK 17 y una base PostgreSQL dedicada al entorno de demo. Hibernate crea el
esquema inicial en esa base. El seed crea una campaña OPEN de USD 450 sobre USD 500 y
conserva el progreso al volver a arrancar.

Configurá `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME` y
`SPRING_DATASOURCE_PASSWORD`. Definí `DEMO_ADMIN_PASSWORD` y `DEMO_SCHOOL_PASSWORD`
para habilitar los usuarios Basic `admin` y `school`. `FRONTEND_ORIGIN` usa
`http://localhost:3000` por defecto y `DEMO_RECEIPT_REFS` usa `DEMO-001`.

```bash
./mvnw test
./mvnw spring-boot:run
curl http://localhost:8080/api/v1/health
curl http://localhost:8080/api/v1/campaigns
```

Para probar el flujo sobre PostgreSQL, ejecutá `./mvnw test` con
`TEST_DB_URL`, `TEST_DB_USER` y `TEST_DB_PASSWORD` apuntando a una base vacía
de pruebas. La prueba acredita el aporte y modifica los datos de esa base.

Para confirmar publicaciones, configurá `SOLANA_IDL_PATH` con el IDL generado para
el programa desplegado y `TIZORA_PROGRAM_ID` con su dirección pública.
`SOLANA_RPC_URL` apunta a Devnet por defecto. El backend consulta la prueba a partir
de la firma que envía ADMIN. La publicación se firma desde el cliente separado.

La prueba de integración en Devnet usa el IDL y la rendición de prueba versionados.
Desde `backend/`, con `blockchain/client` disponible en el checkout, ejecutá:

```bash
TIZORA_DEVNET_CLIENT_DIR="$(realpath ../blockchain/client)" ./mvnw -Dtest=DevnetPublicationTests test
```

La prueba consulta el RPC público y confirma la firma existente. Si configurás
`TEST_DB_URL`, usá una base de pruebas vacía.
