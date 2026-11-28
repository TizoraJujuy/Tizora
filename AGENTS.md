# Tizora | Acuerdos de trabajo

- Leé la issue, el AGENTS.md del componente y los contratos de [docs](docs/architecture.md) antes de editar. La [especificación de referencia](docs/especificacion-mvp.md) conserva el contexto de producto. Los contratos del monorepo fijan la interfaz de implementación.
- Creá una rama por issue desde main actualizado y abrí un PR pequeño con `Closes #N` y las comprobaciones ejecutadas. El responsable valida su PR y deja vacía la asignación de revisores. Coordiná los cambios de contrato con los frentes afectados. Evitá push directo a main y force push.
- Trabajá en tu área. dominox45 mantiene `app/`, benitezmauricio mantiene `backend/` y MaxDZ-10 mantiene `blockchain/`, los contratos y la integración. Producto coordina track, aceptación y presentación.
- Preservá el código y los lockfiles existentes. Usá Next.js, Spring Boot como backend de negocio, PostgreSQL y Anchor en Solana Devnet. Registrá las pruebas ejecutadas y sus resultados reales.
- Usá datos ficticios y credenciales de demo privadas. Las claves de firma permanecen fuera del repo. Toda publicación es en Devnet con fondos de prueba. No leas, copies ni imprimas keypairs o secretos.
- Entregá primero el recorrido P0. Activá USDC de prueba como P0 únicamente si lo confirma el track. Congelá funcionalidades al iniciar el último 20% de la ventana de trabajo.
