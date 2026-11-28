# Cliente local de publicación

Requiere Node.js 22.18 o posterior. Ejecutar desde `blockchain/client/`.

```sh
npm ci
npm run check
```

## Solana Devnet

Después de desplegar el programa y versionar el IDL de Devnet, exportá `TIZORA_PROGRAM_ID` con el ID de ese programa y `TIZORA_AUTHORITY_KEYPAIR_PATH` con la ruta del archivo de firma fuera del repositorio. `SOLANA_RPC_URL` permite configurar otro RPC HTTPS de Devnet. El cliente compara el genesis hash del RPC antes de cargar la clave.

```sh
npm run registry -- initialize
npm run registry -- publish fd344dca-7982-4377-a192-74768599ac92 1 fixtures/devnet-report-v1.json
```

El ejemplo usa una rendición ficticia distinta de la campaña seed. Para la demo integrada, usá el archivo exacto que devuelve Spring Boot. El comando calcula SHA-256 sobre sus bytes y devuelve hash, dirección de cuenta, firma y enlace a Explorer. Un reintento con los mismos bytes comprueba la cuenta y busca la firma de la publicación original. Si los bytes difieren, informa el conflicto.

Para una prueba con el programa SBF en `solana-test-validator`, iniciar el validador en `127.0.0.1:8899` con `--upgradeable-program` y una autoridad local de prueba. Ejecutar los mismos comandos con `TIZORA_LOCAL_TEST=1` y la clave de esa autoridad.
