# Solana

- Usá el [contrato de blockchain](../docs/blockchain-contract.md). Validá Anchor 1.2.2, Solana CLI 4.1.2 y AVM en la primera compilación. Revisá la skill oficial encargada en el backlog.
- Publicá exclusivamente en Devnet, con autoridad de desarrollo y keypair fuera del repo. Inicializá un registro protegido y creá cuentas de rendición por campaña y versión; preservá su inmutabilidad.
- Versioná el IDL generado y sus tipos en `client/idl/`. Coordiná un cliente TypeScript compatible y fixtures de PDA, cuenta y transacción con backend y frontend. Excluí `target/` y keypairs.
- Probá compilación y publicación local, incluyendo autoridad incorrecta y duplicados. Registrá program ID, PDA y firmas públicas reales en la prueba de Devnet.
