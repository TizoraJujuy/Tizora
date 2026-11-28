# Arquitectura y coordinación

```text
Browser / Next.js ── REST ── Spring Boot ── PostgreSQL
        │                        │
        └──── lectura RPC ─┐     └── validación RPC ─┐
                          └──────── Solana Devnet ──┘
                                         ↑
                              Script TS local con firma
```

`app/` conserva el App Router y los componentes existentes. Spring Boot compone los DTO, protege las operaciones y mantiene el estado en PostgreSQL. El script TypeScript de `blockchain/client/` publica con una clave local de desarrollo. Next.js consulta Devnet en modo lectura para verificar independientemente. Los contratos [REST](api-contract.md), [datos](data-contract.md) y [Solana](blockchain-contract.md) se revisan juntos cuando cambia una interfaz.

## Secuencia del hackathon

1. Revisar y mergear el PR de contratos. Producto confirma track, cierre, entregables y si corresponde USDC de prueba.
2. En paralelo, backend alinea el POM y prepara la campaña seed, frontend reutiliza la base y los DTO de ejemplo, y blockchain comprueba toolchain, prueba el programa y comparte fixtures.
3. Integrar campaña y donación temprano. En paralelo, completar compra, entrega y rendición. Compartir IDL, program ID y evidencia de una publicación Devnet para avanzar la confirmación Java y el verificador.
4. Congelar funcionalidades al cumplirse el 80% de la ventana efectiva hasta la entrega y dedicar el 20% final a integrar, probar, desplegar y ensayar. Para el corte presencial de las 18:00 ART del 28/11, una ventana operativa de 12:00 a 18:00 da congelamiento a las 16:48. Dev3pack anunció el cierre global a las 04:00 ART del 29/11. Confirmar la hora en el panel y aplicar la misma reserva si se trabaja después del ensayo presencial.
5. Producto lidera la validación y el pitch. Dejar USDC de prueba, logros y beneficios en P1 salvo requisito escrito del track. El camino crítico converge en el reporte guardado y el programa en Devnet, seguidos de confirmación, verificación pública y recorrido E2E.

El primer objetivo es una sola campaña con USD 450 acreditados sobre USD 500. Los roles de demo son administración y escuela. El donante usa la API pública de simulación con idempotencia y límites básicos.

[Anuncio de cierre de Dev3pack](https://x.com/dev3pack/status/2126652707197038875) · [Portal de entrega](https://app.dev3pack.xyz/hackathon/submit)
