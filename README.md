# Tizora

Tizora permite seguir una campaña de materiales escolares desde el aporte hasta la entrega y consultar la rendición que la respalda. El caso de evaluación usa una campaña de 30 libros para una escuela rural de Jujuy.

El MVP registra **aportes simulados** y publica **una huella SHA-256 real en Solana Devnet**. Cualquiera puede comparar el archivo descargado con la huella publicada. La escuela confirma la recepción de los materiales desde su cuenta.

## Recorrido para el jurado

| Etapa | Resultado observable |
| --- | --- |
| Campaña | USD 450 acreditados de una meta de USD 500. |
| Aporte | USD 50 netos completan la meta. Con USD 2 de comisión y USD 1,50 de procesamiento, el total simulado es USD 53,50. Repetir el mismo pedido conserva un solo aporte. |
| Compra y entrega | Administración registra la compra. La escuela confirma la recepción. La línea de tiempo muestra el avance. |
| Rendición | Administración genera el JSON y la autoridad de Tizora firma la publicación de su huella en Devnet. Spring Boot verifica la firma antes de habilitar la descarga pública. |
| Verificación | El archivo original da `VERIFIED`. Si se modifica su contenido, el verificador devuelve `MISMATCH`. |

Consultar la campaña, simular un aporte y verificar una rendición publicada son operaciones públicas. La billetera autorizada de Tizora firma la publicación desde el cliente de blockchain.

**Evidencia disponible.** El recorrido web completo se verificó en localhost con Next.js, Spring Boot y PostgreSQL. La publicación de la rendición de prueba se confirmó en Devnet. [Recorrido probado y configuración de despliegue](docs/integracion.md) · [Transacción confirmada en Explorer](https://explorer.solana.com/tx/39Ao8g9Wd8ftsd75ZAmZgmLf1S7Sym1TPDHTubAyhDh2uTQedbo9tUSSxECYi1o8WFLSLSadHH5gNH1FU47Ns2SV?cluster=devnet)

## Cómo probarlo en local

1. Prepará PostgreSQL y configurá las variables privadas del backend desde [el archivo de ejemplo](.env.example). Seguí la [guía del backend](backend/README.md) para arrancar Spring Boot con Java 17. El endpoint de salud está en `http://localhost:8080/api/v1/health`.
2. Con Node.js 22, entrá en `app/`, copiá `.env.example` a `.env.local` y verificá que `NEXT_PUBLIC_API_BASE_URL` sea `http://localhost:8080/api/v1`. Ejecutá `npm ci` y `npm run dev`. Abrí la aplicación en `http://localhost:3000`.
3. Para recorrer la API sin el frontend, usá [el script de validación](backend/validate_workflow.py). Para comprobar la transacción ya publicada, seguí [la prueba de integración de Devnet](backend/README.md#pruebas), que usa la firma existente y solo consulta la red.

## Componentes

| Directorio | Stack | Responsabilidad |
| --- | --- | --- |
| [`app/`](app/) | Next.js, React, TypeScript y Tailwind CSS | Campañas, aportes, operaciones y verificador público |
| [`backend/`](backend/) | Java 17, Spring Boot, Spring Security y PostgreSQL | Reglas de negocio, permisos, persistencia y confirmación por RPC |
| [`blockchain/`](blockchain/) | Solana Devnet, Rust y Anchor | Registro de huellas y cliente de publicación |
| [`docs/`](docs/) | Especificación y contratos | [API REST](docs/api-contract.md), [datos](docs/data-contract.md) y [programa Solana](docs/blockchain-contract.md) |

[Especificación del MVP](docs/especificacion-mvp.md) · [Escenario de evaluación](docs/demo.md) · [Issues del proyecto](https://github.com/TizoraJujuy/Tizora/issues)
