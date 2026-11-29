# Tizora

![Un libro abierto y una escuela rural entre montañas de Jujuy](docs/assets/tizora-portada.webp)

[Probar en local](#arranque-y-validación) · [Ver evidencia en Devnet](docs/blockchain-contract.md#prueba-en-devnet) · [Recorrido de evaluación](docs/demo.md)

Tizora permite seguir el financiamiento, la compra y la entrega de materiales para escuelas rurales hasta una rendición pública verificable. El MVP usa un escenario de evaluación con aportes y comisiones simulados. Los registros se conservan en PostgreSQL y la huella SHA-256 de la rendición se publica en Solana Devnet.

Se puede consultar la campaña, simular un aporte y verificar una rendición sin conectar una billetera. La autoridad de Tizora firma la publicación en Devnet.

## Monorepo

| Directorio | Componente | Responsable |
| --- | --- | --- |
| `app/` | Next.js, React, TypeScript y Tailwind | @dominox45 |
| `backend/` | API Spring Boot, Maven Wrapper y PostgreSQL | @benitezmauricio |
| `blockchain/` | Programa Anchor y cliente de publicación | @MaxDZ-10 |
| `docs/` | Especificación, contratos y criterios de evaluación | Equipo |

## Arranque y validación

El frontend en `app/` consume la API de Spring Boot. El [README del backend](backend/README.md) cubre el arranque con Java 17, PostgreSQL y la validación por API. La [guía de integración](docs/integracion.md) cubre el recorrido web, la publicación y la verificación.

1. Prepará PostgreSQL con una base `tizora`. Exportá las variables del [archivo de ejemplo](.env.example), incluidas las contraseñas de `admin` y `school`.
2. Con JDK 17, corré `cd backend && ./mvnw test && ./mvnw spring-boot:run`. Comprobá `http://localhost:8080/api/v1/health`.
3. En otra terminal, poné las variables públicas en `app/.env.local`. Corré `cd app && npm ci && npm run dev`. Abrí `http://localhost:3000`. Validá con `npm run lint` y `npm run build`.
4. Para compilar Anchor y ejecutar las pruebas locales, seguí el [README de blockchain](blockchain/README.md). La [guía de integración](docs/integracion.md) incluye la prueba en localhost y la configuración de despliegue.

## Usuarios de prueba (demo)

Al iniciar el backend, `DemoSeed` crea automáticamente un usuario de prueba por cada rol (si no se sobrescriben mediante variables de entorno en `.env`):

| Rol | Usuario | Contraseña por defecto | Alcance en la demo |
| --- | --- | --- | --- |
| `ADMIN` | `admin` | `admin1234` | Verificación de escuelas, registro de gastos y publicación de rendiciones |
| `SCHOOL` | `school` | `school1234` | Gestión de campañas de la escuela y confirmación de entregas |
| `DONOR` | `donor` | `donor1234` | Aportes identificados, historial de donaciones y lista de espera |

> También es posible donar de forma anónima (sin iniciar sesión), opcionalmente conectando una wallet de Solana Devnet.

## Trabajo y entrega

- [Especificación del MVP](docs/especificacion-mvp.md)
- [Arquitectura y coordinación](docs/architecture.md)
- [Contrato REST](docs/api-contract.md) · [Datos](docs/data-contract.md) · [Solana](docs/blockchain-contract.md)
- [Escenario y criterios de aceptación](docs/demo.md)
- [Issues del monorepo](https://github.com/TizoraJujuy/Tizora/issues)

La [prueba en Devnet](docs/blockchain-contract.md#prueba-en-devnet) incluye el archivo original, su SHA-256 y la transacción confirmada.
