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

## Equipo

Build Station San Salvador de Jujuy — Dev3pack Global Hackathon:

| Integrante | GitHub | Rol |
| --- | --- | --- |
| @dominox45 | [github.com/dominox45](https://github.com/dominox45) | Frontend (`app/` · Next.js, React, TypeScript, Tailwind) |
| @benitezmauricio | [github.com/benitezmauricio](https://github.com/benitezmauricio) | Backend (`backend/` · Spring Boot, Java, PostgreSQL) |
| @MaxDZ-10 | [github.com/MaxDZ-10](https://github.com/MaxDZ-10) | Blockchain (`blockchain/` · Rust, Anchor, Solana Devnet) |
| @LuisMPlus | [github.com/LuisMPlus](https://github.com/LuisMPlus) | Producto, integración y demo |

## Tecnologías

| Capa | Stack y herramientas |
| --- | --- |
| **Frontend** | Next.js 15 (App Router + Turbopack), React 19, TypeScript, Tailwind CSS v4, Zod, `@solana/wallet-adapter-react`, `@solana/web3.js`, `@coral-xyz/anchor`, Privy Auth |
| **Backend** | Java 17+, Spring Boot 3.5.x, Spring Security (JWT OAuth2 Resource Server), Spring Data JPA / Hibernate, Maven Wrapper |
| **Base de datos** | PostgreSQL (producción / local) y H2 en modo PostgreSQL (pruebas automatizadas) |
| **Blockchain** | Rust, Anchor 1.2.2, Solana CLI, programa `tizora_program` desplegado en **Solana Devnet**, verificación SHA-256 (`MessageDigest` / Web Crypto) |
| **Calidad** | JUnit 5, Spring MockMvc, ESLint, Next.js typecheck & production build |

## Arquitectura

La arquitectura separa la **lógica de negocio y datos privados (off-chain)** en Spring Boot + PostgreSQL de la **prueba pública de integridad y publicación autorizada (on-chain)** en Solana Devnet:

```mermaid
flowchart LR
    User["Donante / Escuela / Admin"] -->|"HTTPS / UI"| Next["Frontend (Next.js App Router)"]
    Next -->|"REST / JSON + JWT"| API["Backend (Spring Boot)"]
    API -->|"JPA / Hibernate"| DB[("PostgreSQL")]
    API -->|"Validación JSON-RPC"| Solana["Solana Devnet (tizora_program / Anchor)"]
    Next -->|"Lectura pública RPC (Verify)"| Solana
    Signer["Cliente TS local (Autoridad Tizora)"] -->|"publish_report (SHA-256 + PDA)"| Solana
```

- **Frontend (`app/`):** Interfaz web, flujo de donación (anónimo, con wallet conectada o con sesión), gestión de campañas y verificador público independiente contra Solana Devnet.
- **Backend (`backend/`):** Concentra reglas de negocio, validación de transiciones de estado (`OPEN → FUNDED → PURCHASED → DELIVERED → REPORTED`), idempotencia de aportes, generación de JSON público con SHA-256 y confirmación on-chain.
- **Blockchain (`blockchain/`):** Programa Rust + Anchor que registra de forma inmutable las huellas SHA-256 y versiones de rendiciones en cuentas PDA (`["report", campaign_key, version]`).

## Diagrama UML (Modelo de Dominio)

```mermaid
classDiagram
    class School {
        +UUID id
        +String name
        +String region
        +String verificationStatus
    }

    class AppUser {
        +UUID id
        +String email
        +String name
        +Role role "ADMIN | SCHOOL | DONOR"
        +UUID schoolId
    }

    class Campaign {
        +UUID id
        +String title
        +String description
        +long goalMinor
        +Status status "OPEN | FUNDED | PURCHASED | DELIVERED | REPORTED"
        +Instant deliveryConfirmedAt
    }

    class Donation {
        +UUID id
        +UUID donorId "Opcional (null si es anónima)"
        +long netUsdMinor
        +long platformFeeMinor
        +long processingFeeMinor
        +String idempotencyKey
        +String status
        +Instant creditedAt
    }

    class Expense {
        +UUID id
        +String description
        +long amountUsdMinor
        +String receiptRef
        +Instant createdAt
    }

    class ImpactReport {
        +UUID id
        +int version
        +String hashHex
        +String pda
        +String txSignature
        +Status status "PENDING_CHAIN | PUBLISHED"
    }

    School "1" --> "0..*" AppUser : representa
    School "1" --> "0..*" Campaign : publica
    AppUser "0..1" --> "0..*" Donation : realiza (opcional)
    Campaign "1" --> "0..*" Donation : recibe
    Campaign "1" --> "0..*" Expense : registra
    Campaign "1" --> "0..*" ImpactReport : rinde
```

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
