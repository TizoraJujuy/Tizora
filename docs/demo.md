# Demo y aceptación

## Guion de 3 minutos

| Tiempo | Pantalla y acción | Qué decir |
| --- | --- | --- |
| 0:00–0:30 | Abrir la campaña de 30 libros y señalar escuela, meta y progreso. | «Una escuela rural necesita 30 libros. En Tizora podemos seguir el aporte, la compra y la entrega en la misma campaña». |
| 0:30–1:05 | Cotizar USD 50 y confirmar el total simulado de USD 53,50. Mostrar la meta alcanzada. | «La escuela recibe USD 50 de crédito de demo. La pantalla muestra USD 2 de comisión y USD 1,50 de procesamiento antes de confirmar». |
| 1:05–1:40 | Mostrar compra con comprobante ficticio y entrega confirmada por la escuela. Generar y descargar la rendición. | «Administración registra la compra. La escuela confirma la entrega con su propio acceso. La rendición queda lista para publicar». |
| 1:40–2:25 | Mostrar la publicación confirmada y abrir la transacción en Explorer con Devnet seleccionado. | «El cliente local publica el SHA-256 en Devnet. La transacción es real y los importes del aporte forman parte de una simulación». |
| 2:25–3:00 | Verificar el original y después una copia con un byte cambiado. | «VERIFIED indica que los bytes coinciden con el registro. Al cambiar el archivo, la misma comprobación devuelve MISMATCH». |

## Recorrido

1. Abrir la campaña ficticia de 30 libros. Mostrar meta USD 500 y USD 450 acreditados.
2. Cotizar un aporte neto de USD 50, comisión de USD 2 y costo de USD 1,50. Confirmar expresamente el total simulado de USD 53,50. Comprobar saldo de USD 500 y el estado FUNDED.
3. Registrar como administración una compra ficticia y su comprobante. Confirmar la entrega con la cuenta de la escuela asignada.
4. Generar rendición v1. Descargar los bytes JSON y confirmar que su SHA-256 coincide con la rendición pendiente.
5. Publicar con el script firmado y enviar la firma al backend. Abrir la transacción real en Explorer con `cluster=devnet`. La rendición queda PUBLISHED después de la comprobación.
6. Verificar el original desde la página pública y repetir con una copia alterada. Esperar VERIFIED y MISMATCH, respectivamente. Ejercitar también NOT_FOUND y RPC_ERROR sin simular éxito.

## Publicación para el ensayo integrado

1. Configurar Spring Boot con `SOLANA_IDL_PATH` apuntando al IDL de `blockchain/client/idl/` y con `TIZORA_PROGRAM_ID` igual a su dirección Devnet. Configurar el frontend con la URL de Spring Boot en `NEXT_PUBLIC_API_BASE_URL` y el mismo programa en `NEXT_PUBLIC_TIZORA_PROGRAM_ID`. [Configuración del backend](https://github.com/TizoraJujuy/Tizora/pull/27) · [Prueba de Devnet](blockchain-contract.md#prueba-en-devnet)
2. En el entorno que se va a presentar, abrir **Operaciones de la demo**, generar la rendición y descargar el JSON original. Comprobar su SHA-256 contra el que muestra la pantalla. Ese archivo corresponde a la base de datos de ese entorno.
3. La persona autorizada publica esos mismos bytes desde `blockchain/client/` con el cliente local de Devnet. Indicá la ruta del JSON descargado del entorno del ensayo. El comando lee `campaignId` y `version` de ese archivo. [Cliente de publicación](../blockchain/client/README.md#solana-devnet)

   ```sh
   REPORT_JSON="/ruta/a/la/rendicion.json"
   CAMPAIGN_ID=$(node -p 'JSON.parse(require("node:fs").readFileSync(process.argv[1], "utf8")).campaignId' "$REPORT_JSON")
   REPORT_VERSION=$(node -p 'JSON.parse(require("node:fs").readFileSync(process.argv[1], "utf8")).version' "$REPORT_JSON")
   npm run registry -- publish "$CAMPAIGN_ID" "$REPORT_VERSION" "$REPORT_JSON"
   ```

4. Pegar la firma devuelta en **Confirmar publicación**. En navegador limpio, abrir la campaña y comprobar en su verificador el original, una copia alterada y el enlace de Explorer.

## Pruebas y entrega

- Repetir el aporte con la misma clave y comprobar un solo crédito. Verificar rechazos por rol y por transición de campaña inválida.
- Confirmar que otra autoridad y otra publicación de la misma PDA fallan. Comparar SHA-256 entre archivo descargado y cuenta on-chain.
- Probar las URLs en navegador limpio y conservar evidencia real de program ID, PDA, firma, enlace de Explorer y verificación. Ante una caída de RPC, mostrar el error y, si existe, una evidencia previa identificada como tal.
- Producto valida guion y presentación. El equipo confirma requisitos del portal, despliegues efectivos, video y envío con los organizadores.

## Checklist de ensayo y entrega

- [ ] Producto confirma track, horario, entregables y permisos de acceso al repo según [#5](https://github.com/TizoraJujuy/Tizora/issues/5).
- [ ] El equipo valida el recorrido integrado de [#18](https://github.com/TizoraJujuy/Tizora/issues/18) desde un navegador limpio. Abrir las URLs de la app, el repo y Explorer con la sesión que tendrá el jurado.
- [ ] Ejecutar el guion desde el estado inicial de USD 450. Confirmar el total de USD 53,50 y comprobar que un reintento deja un solo crédito.
- [ ] Comprobar compra, rechazo por rol, entrega, SHA-256 pendiente y el cambio a publicado después de confirmar la firma.
- [ ] Guardar enlace de Explorer, program ID, PDA, firma y hash. Guardar el original y una copia alterada con nombres distintos para repetir la verificación.
- [ ] Ensayar el guion completo con Producto al mando y registrar fecha, duración, participantes y cualquier paso que haya fallado.
- [ ] Si el portal lo requiere, grabar y abrir el video desde una sesión limpia. Mantener contraseñas y claves fuera de la captura.
- [ ] Producto confirma el envío con el equipo y registra hora, enlace o recibo que devuelve el portal.

## Descripción para la entrega

Tizora permite seguir una campaña de una escuela rural desde el aporte hasta la entrega. La demo muestra el desglose de un aporte simulado, registra la compra y la entrega por rol y publica el SHA-256 de la rendición en Solana Devnet. El verificador público comprueba si un archivo coincide con los bytes de la rendición registrada.

El track inscrito y los campos de envío se confirman en la cuenta del equipo. [Preguntas frecuentes de Dev3pack](https://hack.dev3pack.xyz/faq) · [Portal de entrega](https://app.dev3pack.xyz/hackathon/submit)

## Ensayo técnico del 28 de noviembre

El ensayo local se ejecutó entre las 13:10 y las 13:11 ART con perfiles limpios de Edge, Next.js, Spring Boot y una base PostgreSQL 17 nueva. La prueba de integración del backend terminó con un caso aprobado y sin fallos. [Commit del backend ensayado](https://github.com/TizoraJujuy/Tizora/commit/4bc4cc52a43f8a941fb36fc3fc669997655f4d03)

| Tramo ensayado | Resultado |
| --- | --- |
| Campaña seed | USD 450 → USD 500, total simulado de USD 53,50 y un solo crédito al reintentar. Se comprobaron compra, entrega, rechazos 401/403, descarga y SHA-256 con la rendición en `PENDING_CHAIN`. |
| Rendición de prueba publicada | Spring Boot confirmó la firma en Devnet, expuso los bytes exactos por la API y devolvió los mismos metadatos al reintentar. Edge descargó el original desde Spring Boot y obtuvo `VERIFIED`. La copia local alterada devolvió `MISMATCH`. |

Para el ensayo de entrega falta unir ambos tramos en la campaña seed del despliegue final, con Producto al mando. Registrar el enlace desplegado, la firma de esa campaña, la evidencia de grabación si corresponde y el recibo del portal. [Integración #18](https://github.com/TizoraJujuy/Tizora/issues/18)

## Validación técnica local

- En Edge con Spring Boot y PostgreSQL se comprobó la campaña inicial de USD 450 de USD 500, el total de USD 53,50 y un solo crédito al repetir la confirmación con la misma clave. La prueba usó [el commit del backend MVP](https://github.com/TizoraJujuy/Tizora/commit/b99ab69).
- Se comprobaron los rechazos 401 y 403 sin avance de campaña, la compra, la entrega y la coincidencia entre el SHA-256 del JSON descargado y el hash de la rendición pendiente.
- Con respuestas RPC de prueba, el navegador obtuvo `VERIFIED`, `MISMATCH`, `NOT_FOUND` y `RPC_ERROR`.
- Con el código Java del PR #27 y el IDL actualizado de `main`, el verificador del backend aceptó la firma de la rendición de prueba contra el RPC real de Devnet y rechazó un hash alterado y el UUID de la campaña seed. En la API con PostgreSQL, usar esa firma en la campaña seed devolvió `409 CHAIN_PROOF_INVALID`, conservó el SHA-256 y el estado `PENDING_CHAIN`, y el documento pendiente siguió devolviendo 404 al público.
- En Edge se consultó el RPC real de Devnet y se obtuvo `VERIFIED` para los bytes originales de una rendición publicada de prueba y `MISMATCH` para su copia alterada. La publicación de prueba corresponde a la campaña `fd344dca-7982-4377-a192-74768599ac92`. El ensayo integrado sigue esperando la publicación de la campaña seed. [Transacción en Explorer](https://explorer.solana.com/tx/39Ao8g9Wd8ftsd75ZAmZgmLf1S7Sym1TPDHTubAyhDh2uTQedbo9tUSSxECYi1o8WFLSLSadHH5gNH1FU47Ns2SV?cluster=devnet)
  - Programa `E2jfDjosk1FqatTprQU13Soj3yT5yfEXqS28g22mNmGo`
  - PDA `7EL111V5Bui4dZgU4dtCMTn4QwtCqEBCWoykWcuo3fwp`
  - SHA-256 `86ec31a6b66ac9732eccafcff1331ca2a5097636d0afaca04daa9cab8c0d2b81`
