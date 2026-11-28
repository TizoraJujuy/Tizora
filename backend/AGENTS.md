# Backend

- Conservá el Maven Wrapper y el paquete existente `kernelitos.backend`. El objetivo es compilar con JDK 17 y fijar un parche estable de Spring Boot 3.5.x en la issue de compatibilidad.
- Spring Boot aplica las reglas, autenticación, CORS e idempotencia. PostgreSQL mantiene el estado. Seguí los contratos [REST](../docs/api-contract.md), [datos](../docs/data-contract.md) y [Solana](../docs/blockchain-contract.md).
- Calculá dinero con BigDecimal y enteros en unidades menores. Persistí los bytes de la rendición una vez y validá la publicación en Devnet con RPC antes de acreditarla como publicada.
- Ejecutá `./mvnw test` con JDK 17 desde este directorio y comprobá el arranque de demo contra PostgreSQL cuando corresponda. Guardá las credenciales de demo en variables del entorno.
