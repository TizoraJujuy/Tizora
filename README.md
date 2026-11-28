# Tizora

Tizora conecta donantes con escuelas rurales y permite seguir una campaña hasta una rendición verificable en Solana. El MVP usa una campaña ficticia, donaciones y comisiones simuladas, persistencia en PostgreSQL y publicación de una huella SHA-256 en Solana Devnet.

## Monorepo

| Directorio | Componente | Responsable |
| --- | --- | --- |
| `app/` | Next.js, React, TypeScript y Tailwind | @dominox45 |
| `backend/` | API Spring Boot, Maven Wrapper y PostgreSQL | @benitezmauricio |
| `blockchain/` | Programa Anchor y cliente de publicación | @MaxDZ-10 |
| `docs/` | Especificación, contratos y demo | Equipo |

## Arranque y validación

Los contratos de implementación están en `docs/`. La base de `app/` y `backend/` ya está en `main`. Los comandos describen el arranque esperado tras implementar las issues correspondientes. El POM actual usa Java 25 y Spring Boot 4.2.0. La issue de compatibilidad prepara JDK 17 y Spring Boot 3.5.x.

1. Prepará PostgreSQL local con una base `tizora`. Configurá las variables del backend en el entorno usando [el ejemplo](.env.example) y credenciales de demo propias.
2. Con JDK 17, corré `cd backend && ./mvnw test && ./mvnw spring-boot:run`. Comprobá `http://localhost:8080/api/v1/health`.
3. En otra terminal, poné las variables públicas en `app/.env.local`. Corré `cd app && npm ci && npm run dev`. Abrí `http://localhost:3000`. Validá con `npm run lint` y `npm run build`.
4. Con el workspace Anchor implementado, corré `cd blockchain && anchor build && anchor test` para validar localmente. El despliegue y firma Devnet se documentan en el PR de publicación.

## Trabajo y entrega

- [Especificación del MVP](docs/especificacion-mvp.md)
- [Arquitectura y coordinación](docs/architecture.md)
- [Contrato REST](docs/api-contract.md) · [Datos](docs/data-contract.md) · [Solana](docs/blockchain-contract.md)
- [Guion de demo y aceptación](docs/demo.md)
- [Issues del monorepo](https://github.com/TizoraJujuy/Tizora/issues)

Cada issue se desarrolla en su rama y se integra por PR, con comprobaciones documentadas por su responsable. El demo distingue los aportes simulados de la publicación real en Devnet. Una huella coincidente demuestra la integridad de los bytes publicados por la autoridad.
