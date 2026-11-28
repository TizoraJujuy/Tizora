# Frontend

- Conservá `app/` y la estructura Next.js App Router, React, TypeScript y Tailwind. Reutilizá las piezas de `src/shared/` que resulten adecuadas.
- Usá los contratos [REST](../docs/api-contract.md) y [Solana](../docs/blockchain-contract.md). Podés preparar pantallas con ejemplos del contrato mientras se desarrollan la API y el IDL. Retirá los mocks de las rutas de demo antes de integrar.
- La donación funciona sin wallet. Leé datos de negocio desde Spring Boot. El verificador público compara los bytes descargados con la cuenta Devnet usando el IDL generado y un cliente de solo lectura.
- Ejecutá `npm ci`, `npm run lint` y `npm run build` desde este directorio. Probá la campaña, cotización, roles, estados de error y alteración según la issue.
