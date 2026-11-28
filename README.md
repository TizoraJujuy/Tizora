# Tizora

Tizora permite seguir el financiamiento, la compra y la entrega de materiales para escuelas rurales hasta una rendición pública verificable. El MVP usa un escenario de evaluación con aportes y comisiones simulados. Los registros se conservan en PostgreSQL y la huella SHA-256 de la rendición se publica en Solana Devnet.

## Monorepo

| Directorio | Componente | Responsable |
| --- | --- | --- |
| `app/` | Next.js, React, TypeScript y Tailwind | @dominox45 |
| `backend/` | API Spring Boot, Maven Wrapper y PostgreSQL | @benitezmauricio |
| `blockchain/` | Programa Anchor y cliente de publicación | @MaxDZ-10 |
| `docs/` | Especificación, contratos y criterios de evaluación | Equipo |

## Arranque y validación

Los contratos de implementación están en `docs/`. El backend usa Java 17, Spring Boot 3.5.16 y PostgreSQL. El [README del backend](backend/README.md) incluye el arranque, la validación por API y la prueba de publicación en Devnet.

1. Prepará PostgreSQL local con una base `tizora`. Configurá las variables del backend con [el archivo de ejemplo](.env.example) y credenciales propias para administración y escuela.
2. Con JDK 17, corré `cd backend && ./mvnw test && ./mvnw spring-boot:run`. Comprobá `http://localhost:8080/api/v1/health`.
3. En otra terminal, poné las variables públicas en `app/.env.local`. Corré `cd app && npm ci && npm run dev`. Abrí `http://localhost:3000`. Validá con `npm run lint` y `npm run build`.
4. Para compilar Anchor y ejecutar las pruebas locales, seguí el [README de blockchain](blockchain/README.md). El despliegue y la firma Devnet se documentan en el PR de publicación.

## Trabajo y entrega

- [Especificación del MVP](docs/especificacion-mvp.md)
- [Arquitectura y coordinación](docs/architecture.md)
- [Contrato REST](docs/api-contract.md) · [Datos](docs/data-contract.md) · [Solana](docs/blockchain-contract.md)
- [Escenario y criterios de aceptación](docs/demo.md)
- [Issues del monorepo](https://github.com/TizoraJujuy/Tizora/issues)

La [evidencia en Devnet](docs/blockchain-contract.md#prueba-en-devnet) incluye la transacción confirmada y los datos necesarios para verificar la integridad del archivo publicado.
