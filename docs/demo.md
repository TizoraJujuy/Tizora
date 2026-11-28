# Demo y aceptación

## Recorrido

1. Abrir la campaña ficticia de 30 libros. Mostrar meta USD 500 y USD 450 acreditados.
2. Cotizar un aporte neto de USD 50, comisión de USD 2 y costo de USD 1,50. Confirmar expresamente el total simulado de USD 53,50. Comprobar saldo de USD 500 y el estado FUNDED.
3. Registrar como administración una compra ficticia y su comprobante. Confirmar la entrega con la cuenta de la escuela asignada.
4. Generar rendición v1. Descargar los bytes JSON y confirmar que su SHA-256 coincide con la rendición pendiente.
5. Publicar con el script firmado y enviar la firma al backend. Abrir la transacción real en Explorer con `cluster=devnet`. La rendición queda PUBLISHED después de la comprobación.
6. Verificar el original desde la página pública y repetir con una copia alterada. Esperar VERIFIED y MISMATCH, respectivamente. Ejercitar también NOT_FOUND y RPC_ERROR sin simular éxito.

## Pruebas y entrega

- Repetir el aporte con la misma clave y comprobar un solo crédito. Verificar rechazos por rol y por transición de campaña inválida.
- Confirmar que otra autoridad y otra publicación de la misma PDA fallan. Comparar SHA-256 entre archivo descargado y cuenta on-chain.
- Probar las URLs en navegador limpio y conservar evidencia real de program ID, PDA, firma, enlace de Explorer y verificación. Ante una caída de RPC, mostrar el error y, si existe, una evidencia previa identificada como tal.
- Producto valida guion y presentación. El equipo confirma requisitos del portal, despliegues efectivos, video y envío con los organizadores.
