# Contrato de blockchain

Solana Devnet, programa `tizora_program`, Rust con Anchor 1.2.2, CLI 4.1.2 y AVM. Validar las versiones en una compilación antes de fijar la combinación. Versionar IDL generado y tipos en `blockchain/client/idl/`. La integración TypeScript usa una familia de cliente validada contra el IDL real. La plantilla de `app/` trae un SDK y un IDL de ejemplo que deberán validarse o sustituirse en las issues de integración.

## Instrucciones y cuentas

- `initialize_registry`: crea la PDA con semilla UTF-8 `registry` y guarda `authority: Pubkey` y `bump: u8`. Requiere un deployer autorizado verificable, por ejemplo un firmante que sea la autoridad de actualización del programa mediante el ProgramData correcto.
- `publish_report(campaign_key: [u8;32], version: u32, document_hash: [u8;32])`: la autoridad debe firmar y coincidir con el registro. Requiere versión mayor o igual a 1. Crea una cuenta por campaña y versión, sin instrucción de cierre ni sobrescritura.
- PDA del reporte: semillas UTF-8 `report`, `campaign_key` y los cuatro bytes little-endian de `version`. `campaign_key = SHA-256(UTF-8(UUID canónico en minúsculas))`.
- La cuenta guarda `campaign_key`, `version`, `document_hash`, `publisher: Pubkey`, `timestamp: i64` y `bump: u8`. Validar propietario y discriminador. El IDL generado fija el layout. Compartir una cuenta y una transacción de ejemplo con backend y frontend. Registrar una revisión incrementa la versión y conserva la cuenta anterior.

Vector común de derivación. Para UUID `1cafe660-5f30-4a6b-bcf7-e65c97edda76`, versión 1, los bytes de versión son `01000000` en hex y el hash de campaña es `61990477fe50b2f455f4951796eb2c7a6e3be04fe8b3a6af9b8752a7cb8b0cc9`. La PDA final depende del program ID publicado.

## Archivo de rendición

JSON público UTF-8 sin BOM, con `schemaVersion` = 1, `campaignId`, `version`, `currency` = USD, `goalMinor`, `creditedMinor`, `expenses` y `deliveryConfirmedAt`. Cada gasto incluye `description`, `amountUsdMinor` y `receiptRef` de demo, ordenados por fecha y UUID como desempate. Generar una vez en Java, guardar los bytes exactos y calcular SHA-256 sobre esos bytes. La API expone el hash como 64 hex minúsculas. La instrucción recibe los 32 bytes decodificados. El navegador usa Web Crypto sobre el archivo descargado.

## Publicación, reconciliación y verificación

1. ADMIN genera el reporte PENDING_CHAIN. El script TypeScript local deriva la PDA, firma `publish_report` con la autoridad Devnet y devuelve firma y PDA. Ante una respuesta perdida, consulta la PDA. Reutiliza una publicación compatible y recupera su firma consultando el historial de esa cuenta.
2. ADMIN llama a `/confirm` con la firma. Spring usa RPC Devnet y exige transacción exitosa con commitment `confirmed` o superior. Comprueba la instrucción del program ID configurado sobre la PDA esperada y su firmante, el registro de autoridad, el propietario y discriminador de cuenta, campaña, versión, editor y bytes del hash. Una firma de otra cuenta, un RPC caído o una confirmación incompleta mantienen el estado pendiente. Almacenar prueba y estado publicados juntos.
3. El navegador obtiene bytes, valida la derivación y lee cuenta y registro en Devnet con el IDL. Devuelve VERIFIED si coinciden los bytes, MISMATCH si difiere el documento o la prueba disponible es incompatible, NOT_FOUND si falta la publicación o su cuenta y RPC_ERROR si falla la consulta. Permite probar un archivo local sin subirlo. Explorer usa `https://explorer.solana.com/tx/<signature>?cluster=devnet`.

Mantener la clave local fuera del repositorio y usar SOL de prueba. La autoridad de actualización conserva capacidad para cambiar el programa. El hash permite verificar los bytes publicados por la autoridad Tizora.
