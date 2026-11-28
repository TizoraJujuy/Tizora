# Registro de rendiciones

El programa Anchor conserva el SHA-256 de cada rendición en una cuenta distinta por campaña y versión. La primera inicialización requiere la autoridad de actualización del programa desplegado mediante el loader actualizable. A partir de ahí, la autoridad guardada en el registro firma cada publicación. El programa no ofrece instrucciones de cierre o modificación de rendiciones.

## Pruebas locales

Desde este directorio, con Anchor 1.2.2 y Solana CLI 4.1.2:

```sh
anchor build --ignore-keys
anchor test --skip-build --skip-deploy --skip-local-validator
```

La compilación genera el SBF y el IDL. Las pruebas cargan el SBF en LiteSVM, crean firmantes locales en memoria y no necesitan RPC ni SOL de prueba. El program ID actual identifica el programa local. El despliegue Devnet fijará la identidad definitiva y regenerará el IDL.

## IDL

El JSON y los tipos generados se versionan en `client/idl/`. Después de cambiar el programa, regenerarlos desde este directorio:

```sh
anchor build --ignore-keys
cp target/idl/tizora_program.json client/idl/
cp target/types/tizora_program*.ts client/idl/
```

Los seeds, el formato de los documentos y la integración con el backend están en el [contrato de blockchain](../docs/blockchain-contract.md).
