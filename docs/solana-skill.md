# Skill de desarrollo de Solana

La referencia revisada es [Solana Development Skill 2.8.0](https://github.com/solana-foundation/solana-dev-skill/blob/c9da2624cc6baca5c8c2123ea50d92ef19f1c917/skills/solana-dev/SKILL.md), publicada por Solana Foundation. Para Tizora, consultar sus guías de Anchor, validación de cuentas, pruebas locales e IDL.

## Instalación local opcional

1. Abrir el repositorio de Tizora y ejecutar el comando del [README oficial](https://github.com/solana-foundation/solana-dev-skill/blob/c9da2624cc6baca5c8c2123ea50d92ef19f1c917/README.md).

   ```sh
   npx skills add solana-foundation/solana-dev-skill
   ```

2. Elegir alcance de proyecto y verificar que el directorio de instalación contenga `solana-dev/SKILL.md`. Comparar la versión instalada con la referencia revisada.
3. Si la instalación no está disponible, seguir las guías oficiales de [Anchor 1.2.2](https://www.anchor-lang.com/docs/updates/release-notes/1-2-2) y de su [cliente TypeScript](https://www.anchor-lang.com/docs/clients/typescript).

## Aplicación en Tizora

- Mantener Anchor 1.2.2 y Solana CLI 4.1.2. AVM resolvió Platform Tools v1.57 para esa versión de Solana CLI. Se comprobó que los binarios de Anchor, Solana y Rust arrancan.
- En [#6](https://github.com/TizoraJujuy/Tizora/issues/6), comprobar `anchor build` y las pruebas locales de autoridad y cuentas por versión. La compilación del programa queda pendiente de esa issue.
- En [#9](https://github.com/TizoraJujuy/Tizora/issues/9), probar el cliente TypeScript con el IDL generado y fijar sus versiones después de publicar y volver a leer una cuenta en Devnet.
