# Tizora | Especificación del MVP
Doná a una escuela, seguí el impacto.
Dev3pack Global Hackathon · Build Station San Salvador de Jujuy · 28/11/2026
Versión 1.0 | Alcance exclusivo: MVP de hackathon | Documento de coordinación
## 01. Decisiones cerradas y propósito
Esta especificación reúne los acuerdos de producto y desarrollo. Tres integrantes programan y un cuarto coordina producto, validación y presentación.
**Producto.** Tizora conecta donantes con escuelas rurales que necesitan recursos concretos: libros, conectividad, calefacción y otros materiales educativos. Permite seguir una campaña desde la solicitud y recaudación hasta la compra, recepción y rendición verificable. Comenzamos en Jujuy, con posibilidad futura de escalar a otras regiones.
**Problema.** Pedidos dispersos y escasa visibilidad, dificultad de colaborar desde otras regiones o países y falta de rendiciones accesibles que permitan comprobar el destino de los fondos. No se pretende reemplazar las obligaciones educativas del Estado.
**Propuesta diferencial.** Una experiencia sin wallet para el donante; infraestructura de liquidación en USDC sobre Solana como visión del producto; rendiciones con huellas SHA-256 y versiones registradas en un programa propio de Solana. La cadena prueba integridad y publicación autorizada, no que una factura sea verdadera ni que exista una entrega física.
**Alcance de hoy.** Construir una campaña completa con pagos fiat y conversión simulados, persistencia real y publicación/verificación real de una rendición en Devnet. Una transferencia de USDC de prueba es deseable (P1), y pasa a P0 si el track la exige. No operar dinero real ni Mainnet.
**Estado de decisiones.** Los contratos de [REST](api-contract.md), [datos](data-contract.md) y [Solana](blockchain-contract.md) definen las interfaces del monorepo. Confirmar con los organizadores requisitos y rúbrica del track.
## 02. Actores, valor y modelo de negocio
- Escuela: publica o comunica necesidades, justifica el presupuesto y confirma la recepción. En la demo, una cuenta escolar autorizada y datos ficticios.
- Donante: selecciona campaña, aporta en moneda local admitida, consulta el neto y costos, sigue el resultado sin gestionar criptomonedas. Datos individuales privados en la aplicación; importes de transferencias on-chain son públicos.
- Administración Tizora: verifica instituciones, aprueba campañas, registra compras y publica rendiciones. Para la demo, rol de prueba con autenticación básica.
- Organización receptora: cooperadora o fundación habilitada que, en producción, recibe fondos y administra compras. Proveedor comercial entrega bienes. No usar cuentas personales de docentes como receptor por defecto.
- Aliados y empresas: podrían patrocinar campañas, financiar la operación o aportar beneficios. Son clientes potenciales, no acuerdos confirmados.

---

## 02. Modelo de negocio y fidelización (continuación)
El modelo económico futuro combina comisión transparente sobre aportes, patrocinios y servicios de gestión de impacto para empresas y fundaciones (B2B2C). Las escuelas no pagarían inicialmente. Un 4% ilustrativo de USD 10.000 netos al mes generaría USD 400 de ingresos antes de costos; no es una previsión ni garantía de rentabilidad. Deben validarse costos, demanda, regulación y canales de pago antes de producción. No implementar facturación ni cobro real en este hackathon.
Logros compartibles sin mostrar montos personales y beneficios acumulados de aliados (por ejemplo, acceso a cursos tras donar USD 50 entre campañas) son P1, simulados, sin NFT ni recompensa financiera. Los aliados deberían financiar los beneficios, nunca descontarlos de la ayuda a las escuelas. No prometer alianzas reales.
## 03. Alcance funcional y prioridades
P0 = requerido para la demo base. P1 = solo cuando P0 funciona. Fuera de alcance = no desarrollar hoy.

| Prioridad | Funcionalidad y criterio mínimo |
| --- | --- |
| P0 | Landing y listado público; al menos una campaña ficticia completa, con meta, progreso neto y línea de tiempo. |
| P0 | Formulario de aporte; moneda, cotización simulada, desglose de costos y confirmación explícita. |
| P0 | Backend registra donación simulada una sola vez, actualiza recaudación y muestra estado; PostgreSQL real. |
| P0 | Registrar compra y comprobante ficticio; confirmar entrega con rol escolar autorizado. |
| P0 | Generar archivo de rendición pública; calcular SHA-256 de los bytes exactos; guardar versión y publicar hash en el programa Anchor en Devnet. |
| P0 | Verificador público lee cuenta on-chain, compara hash real, distingue coincidencia, alteración y ausencia/error de RPC. Link al Explorer. |
| P0 | Programa y API con pruebas mínimas; README reproducible, datos demo, repositorio público conforme a reglas y demo ejecutable. |
| P1 | Transferencia real de USDC de prueba (P0 si el track lo requiere); altas de escuelas/campañas desde interfaz, logros, beneficios simulados, historial visual de versiones. |
| P1 | Segunda firma escolar on-chain, si no compromete la integración; versión 2 visible y verificable. |

Fuera de alcance: pagos reales, on/off-ramp real, escrow, custodia, conversiones reales, KYC/KYB de producción, NFTs, token propio, x402 salvo requisito explícito, microservicios, Kafka, Redis, Kubernetes, apps móviles nativas, panel empresarial completo, funcionamiento offline y convenios reales. Docker no es requisito. Flyway y almacenamiento remoto de archivos son opcionales, no bloqueantes.
**Guion de demo.** Escuela rural ficticia necesita 30 libros; meta USD 500 netos. Seed inicial de USD 450 de aportes simulados. Donante aporta USD 50 netos; la meta llega a USD 500. Admin registra compra, escuela confirma entrega; se genera reporte v1 y publica hash real en Devnet. Abrir Explorer; verificar original; alterar una copia y mostrar fallo. Si se implementa USDC, mostrar una transferencia real de prueba vinculada a la donación, sin afirmar que hubo pago fiat real.
**Criterio de éxito.** Priorizar un flujo integrado frente a cantidad de pantallas. La demo debe distinguir cada operación real de cada simulación. Si falla Devnet, mostrar error honesto y conservar evidencia de una transacción previa real si existe; no inventar firmas ni resultados.

---

## 04. Stack tecnológico y responsabilidades

| Componente | Decisión para el MVP |
| --- | --- |
| Frontend | Next.js (App Router), React, TypeScript. Tailwind CSS recomendado. Next.js reemplaza Vite, no React. |
| Backend | Java 17 + Spring Boot; versión de mantenimiento 3.5.x propuesta si el equipo la domina. Maven Wrapper. |
| API | REST/JSON; DTOs, Bean Validation, Spring Security básico. Java concentra reglas de negocio. |
| Persistencia | PostgreSQL + Spring Data JPA/Hibernate. Instancia compartida alojada (p. ej. Supabase), o local si es más fácil. |
| Documentos | Comprobantes ficticios estáticos; rendición exacta almacenada en DB como bytes o archivo persistente. Storage remoto opcional. |
| Blockchain | Rust + Anchor 1.2.2, Solana CLI 4.1.2, Devnet. AVM para compatibilidad. |
| Integración | Cliente TS de Anchor compatible con IDL; Java consulta RPC para validación, opción de adaptador si hace falta. |
| Pagos | Fiat y FX simulados; USDC de prueba opcional/según track. No proveedor financiero real. |
| Desarrollo | Git/GitHub, skill Solana, npm, Cargo y Maven Wrapper. |
| Despliegue | Vercel para Next.js; Railway o Render para Spring Boot; PostgreSQL alojado. Confirmar disponibilidad, costos y reglas de entrega. |

No introducir Next.js como otro backend de negocio, Express, NestJS, Prisma ni Supabase Auth si ya usan Spring Security. Un Route Handler de Next.js puede actuar como proxy mínimo si hace falta, no duplicar reglas. Frontend jamás accede directamente a PostgreSQL ni maneja claves privadas.
## Arquitectura de componentes
```text
Donante / Escuela / Administración
                |
       Next.js + React + TS
                | REST / JSON
          Spring Boot (Java)
          /             \\
 PostgreSQL          Integración Solana
 JPA/Hibernate       RPC + cliente Anchor TS
                          |
                    Solana Devnet
                    Rust + Anchor
```
Los documentos y datos privados quedan off-chain. Next.js puede leer el registro público de Solana para verificar de manera independiente. Spring Boot valida cualquier confirmación antes de marcarla como publicada. No existe una segunda base de datos de negocio.

---

## 05. Repositorios y estructura compartida
Organización del equipo: https://github.com/TizoraJujuy.
El monorepositorio público [TizoraJujuy/Tizora](https://github.com/TizoraJujuy/Tizora) reúne componentes, contratos, issues y PRs. Cada componente se compila y despliega de forma independiente.
```text
Tizora/
  app/                       # Next.js (responsable A)
    src/app/                 # campañas, donar, escuela, admin, verify
    src/shared/components/  # UI y componentes compartidos
    src/shared/lib/         # API, tipos, cliente público Solana
    package.json
    package-lock.json
  backend/                   # Spring Boot (responsable B)
    src/main/java/kernelitos/backend/

    src/main/resources/
    src/test/
    pom.xml
    mvnw
    mvnw.cmd
    .mvn/
  blockchain/                # Anchor + integración (responsable C)
    programs/tizora_program/
    tests/
    client/                  # cliente TS y script autorizado
    Anchor.toml
    Cargo.toml
    Cargo.lock
  docs/
    api-contract.md          # DTO, rutas, errores, estados
    data-contract.md         # PostgreSQL, transiciones e idempotencia
    blockchain-contract.md   # IDL, PDA, program ID, red
    demo.md                  # seed, pasos y evidencias
    architecture.md
  AGENTS.md                  # acuerdos de trabajo
  README.md
  .env.example
  .gitignore
```
El IDL y los tipos generados se versionan en `blockchain/client/idl/`. Definir el consumo reproducible desde el frontend y excluir los artefactos de compilación.

---

## 06. Contrato de datos y estados (propuesta)
Modelo mínimo de PostgreSQL. Usar UUID para identificadores; timestamps UTC (ISO 8601 en API); relaciones por FK. No publicar correos, nombres de estudiantes ni datos bancarios.

| Entidad | Campos y reglas relevantes |
| --- | --- |
| users | id, role (DONOR/SCHOOL/ADMIN), school_id opcional; credenciales de demo protegidas. |
| schools | id, name, region, verification_status; CUE ficticio/omitido en demo, sin suplantar escuela real. |
| campaigns | id, school_id, title, description, goal_minor, currency=USD, status, delivery_confirmed_at/by; progreso a partir de aportes acreditados. |
| donations | id, campaign_id, donor_id opcional, fiat_currency, fiat_amount_minor, net_usd_minor, platform_fee_minor, processing_fee_minor, quote_rate, status, idempotency_key, settlement_signature opcional. |
| expenses | id, campaign_id, description, amount_usd_minor, receipt_ref (documento ficticio), fecha. |
| impact_reports | id, campaign_id, version, document_bytes/ref, hash_hex, pda, tx_signature, status, created_at; UNIQUE(campaign_id, version). |

**Importes.** Java BigDecimal para cotizaciones y cálculos; persistir dinero en unidades mínimas enteras o decimal exacto. USD centavos, ARS centavos y USDC 6 decimales; 50 USD = 5000 centavos = 50.000.000 unidades USDC bajo cotización de demo 1:1. API serializa importes como strings decimales de enteros para evitar pérdidas de precisión. Redondeo explícito y coherente. No float/double para dinero.
**Estados de campaña:** OPEN -> FUNDED -> PURCHASED -> DELIVERED -> REPORTED. Seed inicial OPEN. Solo admin registra compra; escuela de la campaña confirma entrega; admin publica reporte. Verificar monto disponible, no sobrepasar objetivo en demo (rechazar exceso); no saltar estados. Una corrección crea una nueva versión sin borrar v1. Si el usuario decide simplificar v2 visual, el registro por versión debe seguir siendo inmutable a nivel del programa.
**Estados de donación:** CREATED -> PAYMENT_SIMULATED -> CREDITED_DEMO, o FAILED. Si hay transferencia USDC real: PAYMENT_SIMULATED -> SETTLEMENT_PENDING -> ONCHAIN_CONFIRMED -> CREDITED_DEMO. El backend debe distinguir modo simulado y modo Devnet; no contar dos veces el mismo aporte o una firma repetida. Error RPC no equivale a éxito. Reintentos idempotentes.
**Estados de rendición:** DRAFT -> PENDING_CHAIN -> PUBLISHED; si falla, FAILED/PENDING_CHAIN recuperable. Guardar el archivo antes de publicar; tras confirmación, guardar firma y PDA. No marcar PUBLISHED antes de comprobar programa, cuenta y hash en Devnet. Si una transacción se confirma pero se pierde respuesta, reconciliar consultando PDA antes de reintentar.

---

## 07. Contrato REST y comunicación
Rutas propuestas bajo /api/v1. Antes de programar, los tres acuerdan estos nombres y los ejemplos en docs/api-contract.md. Los cambios de contrato requieren revisión cruzada, no adaptación unilateral. Spring Boot usa puerto local 8080, Next.js 3000 (si libres). CORS solo para los orígenes de la demo, no comodín con credenciales.

| Método y ruta | Resultado esperado |
| --- | --- |
| GET /campaigns | Lista pública con id, título, meta, neto acreditado, estado y escuela. |
| GET /campaigns/{id} | Detalle, línea de tiempo y rendición si existe. |
| POST /campaigns/{id}/donations/quote | Cotización de demo con neto, moneda, costos y total. |
| POST /campaigns/{id}/donations | Registra aporte de demo; recibe quote/importe y clave idempotente. Backend recalcula y valida. |
| POST /campaigns/{id}/expenses | Admin registra compra ficticia y referencia. |
| POST /campaigns/{id}/delivery | Escuela autorizada confirma recepción. |
| POST /campaigns/{id}/reports | Admin genera bytes de reporte y hash, estado pendiente. |
| POST /campaigns/{id}/reports/{v}/confirm | Admin adjunta firma de publicación; backend verifica on-chain antes de confirmar. |
| GET /campaigns/{id}/reports/{v} | Metadatos públicos: hash, PDA, firma, red, versión. |
| GET /campaigns/{id}/reports/{v}/document | Bytes exactos del JSON público, sin regenerarlos. |
| GET /health | Salud del backend; no exponer secretos. |

Para la cotización de ejemplo: neto 5000 centavos USD, comisión Tizora 200 y costo simulado 150 (costo ilustrativo fijo en ese ejemplo), total 5350. No confundir comisiones con fondos destinados a la escuela. Si el equipo usa porcentaje sobre total en lugar de costo fijo, documentar fórmula y ajustar ejemplos. Mostrar moneda local y equivalencia USDC con la etiqueta SIMULACIÓN.
Ejemplo de DTO público de campaña (importes en centavos, strings):
```json
{"id":"<uuid>","title":"30 libros para una escuela rural",
 "goalMinor":"50000","creditedMinor":"45000",
 "currency":"USD","status":"OPEN","demo":true}
```
Errores JSON consistentes: code, message, requestId; 400 validación, 401/403 autorización, 404 inexistente, 409 estado incompatible o conflicto, 503 servicio externo no disponible. No exponer stack traces. Rutas mutables solo con roles autorizados (donación demo con límites e idempotencia); verificar acceso en servidor, no confiar en un rol enviado por React.

---

## 08. Programa de Solana y verificación
Nombre propuesto: tizora_program. Programa Rust + Anchor en Devnet. La autoridad Tizora es una wallet de desarrollo nueva, sin fondos reales. La escuela confirma inicialmente en Spring Boot. El programa no administra fondos en el MVP base.
- initialize_registry: inicializar PDA de registro con autoridad autorizada; limitar inicialización al deployer esperado (o mecanismo equivalente probado), evitar que un tercero se apropie del registro. Registrar autoridad y bump.
- publish_report: firmante debe coincidir con autoridad del registro; crear PDA nueva para campaña y versión. Validar version >= 1, hash de exactamente 32 bytes. No permitir sobrescribir ni cerrar cuentas de reporte. Para simplificar, una sola instrucción sirve tanto para v1 como revisiones; alias publish_revision no necesario. Backend controla orden consecutivo; si se promete secuencia on-chain, incorporar y probar contador por campaña.
- Leer: cliente deriva PDA, obtiene cuenta y valida propietario (program ID), discriminador, campaign ID, versión, hash y autoridad; no se requiere instrucción de lectura dedicada.
**PDA propuesta:** registry = [b"registry"]; report = [b"report", campaign_key (32 bytes), version.to_le_bytes() (u32)]. campaign_key = SHA-256 de UUID canónico lowercase UTF-8. Definir y probar mismo algoritmo en Java/TS/Rust. Guardar campaign_key, version, document_hash [u8;32], publisher Pubkey, timestamp i64 y bump. IDL generado por Anchor es contrato de serialización; no improvisar discriminadores ni layout.
**Archivo de rendición:** JSON público UTF-8, versión fija, campaignId, currency, goalMinor, creditedMinor, expenses (orden estable), deliveryConfirmedAt, version y referencia a comprobante público de demo. Generar una vez, serializar de forma estable, guardar bytes exactos. SHA-256 se calcula en Java con MessageDigest y en el navegador con Web Crypto sobre el archivo descargado (no sobre JSON parseado y reserializado). Hash hex lowercase 64 caracteres; convertir a 32 bytes antes de enviar al programa.
**Publicación:** Spring Boot genera reporte pendiente; C firma publicación con wallet autorizada desde cliente TS local o adaptador protegido; guarda firma/PDA y reporta al backend. Java consulta RPC y verifica cuenta, red, programa, versión, autoridad y hash; comprobar transacción confirmada/finalizada y vínculo con la cuenta (no aceptar una firma cualquiera). Para la demo se recomienda flujo firmado local en lugar de construir un segundo servidor con claves; automatización solo si da tiempo y es segura. Interfaz admin muestra pasos pendientes. Si se usa firma desde navegador, wallet de admin explícita, jamás del donante.
**Verificación:** página pública obtiene bytes, deriva PDA o comprueba derivación, consulta Devnet, compara los 32 bytes. Mostrar VERIFIED / MISMATCH / NOT_FOUND / RPC_ERROR. Link https://explorer.solana.com/tx/<signature>?cluster=devnet. No presentar una coincidencia como garantía de autenticidad física. Una autoridad de actualización del programa conserva poder sobre su código; documentarlo.

---

## 09. Pagos: arquitectura futura vs. demostración
Visión acordada: la comunidad dona en moneda local o medio de pago compatible sin wallet; un proveedor financiero autorizado convierte a USDC y liquida en Solana; el receptor institucional puede convertir a moneda local para comprar recursos. Se muestra monto neto, costos de procesamiento/conversión y comisión Tizora antes de pagar. Esto exige on-ramp, off-ramp, conciliación, devoluciones, permisos y cobertura por país; ninguna integración comercial está confirmada.
**MVP:** NO conectar tarjetas, bancos, Mercado Pago, Bridge, Transak ni proveedores reales. Un adaptador MockPaymentProvider registra la confirmación simulada. Una cotización de demo fija documentada permite expresar ARS/EUR/USD; se puede limitar a USD para P0 si las otras monedas retrasan la entrega y explicitar esa limitación. No mostrar la palabra pagado sin la etiqueta de prueba.
**USDC de prueba (P1 salvo track):** conseguir fondos de prueba desde faucet oficial de Circle y SOL de Devnet para comisiones; verificar mint oficial de USDC Devnet en documentación de Circle, decimales y programa de token correcto. El responsable C crea cuenta receptora de demo y utiliza SPL Token Program existente para transferir. No crear token propio. Verificar destinatario, mint, unidades, firma, red y confirmación antes de acreditar; impedir reuso de firma. Usar solo fondos de prueba. Si no se consigue faucet, mantener pago simulado y rendición real; no fabricar una transferencia. Las cantidades de transferencias públicas no son privadas, aunque no se exponga identidad de donante.
## 10. Integración Java - Solana: decisión práctica
La librería TypeScript de Anchor y su IDL reducen el trabajo manual de construir instrucciones. La documentación del cliente @anchor-lang/core advierte compatibilidad con web3.js v1 y spl-token legacy. La skill reciente también recomienda Kit y clientes modernos; no mezclar generaciones de SDK sin comprobar el IDL y las versiones exactas. Elegir una familia compatible tras un smoke test (publicar y leer una cuenta), fijar versiones y lockfiles. Si Anchor 1.2.2 utiliza otra ruta compatible según su plantilla/release, documentarla y usarla de forma coherente.
Recomendación: blockchain/client/ con script TS para publicar; Spring Boot consulta JSON-RPC para validar el resultado; frontend usa lector TS para verificar públicamente. Si el equipo ya tiene un SDK Java funcional, puede usarlo sin agregar servicios. Un adaptador TS HTTP protegido puede automatizar más adelante; no es necesario para P0. El documento no presupone que se haya compilado Anchor, que exista un program ID o que la wallet tenga fondos: se debe obtener evidencia real durante el desarrollo.

---

## 11. Trabajo paralelo: tres desarrolladores, cuatro personas

| Frente | Responsabilidad propuesta |
| --- | --- |
| A - Frontend (@dominox45) | Next.js, UX, consumo de API, campaña/donación, panel simple, verificación pública con apoyo de C. Mantiene app/. |
| B - Backend (@benitezmauricio) | Spring Boot, PostgreSQL, seed, reglas, pagos mock, roles, generación de reporte, RPC de confirmación con apoyo de C. Mantiene backend/. |
| C - Blockchain e integración (@MaxDZ-10) | Anchor, pruebas, IDL, cliente TS, publicación Devnet, eventual USDC de prueba, documentación de integración. Mantiene blockchain/. |
| D - Producto y demo (sin PC) | Validar mensaje, priorizar, hablar con mentor, ensayar pitch, dirigir QA presencial y verificar flujo con A/B/C. Sin asignar issues de código. |


**Modo de trabajo.** Revisar los contratos API y blockchain antes de programar en paralelo. Cada integrante usa su clon y una rama por issue. Mantener main ejecutable con PR pequeños, pruebas y revisión de un compañero. Coordinar los cambios de raíz e interfaces compartidas. Evitar force push y preservar el trabajo de otros integrantes.
**Secuencia.** Confirmar track, permisos y contratos. Reutilizar los componentes existentes, desarrollar con DTO y fixtures en paralelo y compartir pronto el program ID y el IDL. Reservar el último 20% para integración, pruebas, despliegue y demo. La transferencia USDC pasa al camino crítico si el track la exige. Ver [coordinación y horario](architecture.md).
## 12. Acuerdos de trabajo
Antes de editar, revisar AGENTS.md, la rama actual, los contratos del componente y la issue.
- Trabajar solo en el alcance asignado; si se necesita modificar otra área, coordinar antes. No instalar herramientas globales ni usar sudo; dependencias de proyecto sí, con autorización de red y lockfiles. No cambiar versiones sin justificar y avisar.
- Hacer cambios pequeños, ejecutar pruebas y reportar comandos, resultados y bloqueos reales. No afirmar que se desplegó o pasó una prueba si no ocurrió. No sustituir una integración real por mock sin etiquetarlo.
- No hacer push a main, crear recursos remotos, ejecutar deployment ni mover fondos sin autorización explícita. La excepción es la tarea específica aprobada por el equipo para Devnet. No Mainnet.

---

## 13. Skill recomendada por el hackathon
La skill oficial de Solana Foundation reúne referencias de Anchor, herramientas, clientes, IDL, tokens, pagos, pruebas y seguridad. Validar igualmente la compilación y las pruebas del proyecto.
Desde la raíz del repo, cada desarrollador puede instalarla, después de revisar el código fuente y permisos de instalación:
```bash
npx skills add https://github.com/solana-foundation/solana-dev-skill
```
Preferir alcance de proyecto. Verificar el archivo SKILL.md y registrar la versión revisada. Para compartir una copia versionada, acordar licencia y commit de origen. Si no se puede instalar, consultar la documentación oficial.

## 14. Entorno y configuración reproducible
Verificar JDK 17, Node y npm en cada equipo. Validar Anchor 1.2.2, Solana CLI 4.1.2 y Platform Tools en la primera compilación. Fijar las versiones y mantenerlas durante la integración.
```bash
java -version; node -v; npm -v; git --version
rustc --version; cargo --version; avm --version
anchor --version; solana --version; avm platform-tools resolve
solana config get
```
En backend usar ./mvnw test y ./mvnw spring-boot:run. En frontend npm ci, npm run dev y npm run build. En blockchain usar anchor build y anchor test. Configurar el entorno de pruebas local y desplegar expresamente a Devnet con fondos de prueba. Generar un keypair de desarrollo fuera del repositorio.

---

## 15. Variables, secretos y controles de seguridad

| Variable propuesta | Uso y exposición |
| --- | --- |
| NEXT_PUBLIC_API_BASE_URL | URL pública del backend, nunca incluir tokens. |
| NEXT_PUBLIC_SOLANA_RPC_URL | Endpoint público sin credenciales privadas. |
| NEXT_PUBLIC_TIZORA_PROGRAM_ID | Program ID público real después de deployment. |
| SPRING_DATASOURCE_URL / SPRING_DATASOURCE_USERNAME / SPRING_DATASOURCE_PASSWORD | Solo backend; secretos en host, no frontend. |
| SOLANA_RPC_URL / TIZORA_PROGRAM_ID | Configuración de backend/cliente; usar Devnet. |
| TIZORA_AUTHORITY_KEYPAIR_PATH | Solo local o servidor protegido; ruta externa al repo. |
| DEMO_MODE | Activado para la demo; sin dinero real ni datos de menores. |

Versionar .env.example con placeholders. Ignorar archivos de entorno locales, dependencias, compilaciones y keypairs. Versionar el IDL y los manifiestos. Mantener claves privadas, tokens y credenciales fuera del historial. Usar la librería local para firmar y registrar program ID, PDA y firmas públicas. Si se expone un secreto, revocarlo y rotarlo.
Para demo pública: datos sintéticos, roles autenticados para escrituras, acceso público de lectura, límites simples a donaciones/acciones; ningún endpoint abierto que permita firmar o gastar fondos sin autorización. Si no se consigue seguridad mínima, dejar acciones administrativas locales o protegidas y publicar solo lectura. Evitar datos de menores, facturas reales y cualquier PII en cadena. Validar entrada, permisos e idempotencia en backend; restricciones de autoridad en Anchor. No guardar datos sensibles en logs.
## 16. Pruebas de aceptación y definición de terminado
- Frontend: listado/estado correcto, cotización visible antes de confirmar, etiquetas simuladas, errores sin mostrar éxito falso; build de producción correcto.
- Backend: seed consistente, validación de aporte y comisión; reintento no duplica; acceso admin/escuela no autorizado rechazado; transición inválida rechazada; hash del archivo descargado coincide con el guardado.
- Anchor: autoridad válida publica; otra firma es rechazada; segunda creación de misma PDA falla; versiones distintas conservan hash anterior; cuenta leída tiene owner y datos esperados. Probar local antes del deploy.
- E2E: campaña 450 -> 500, compra, entrega, reporte, publicación Devnet confirmada, verificación correcta y alteración rechazada. Si USDC incluido, verificar transferencia y reuso de firma rechazado.
- Entrega: README con requisitos, instalación y comandos, arquitectura, modo demo, program ID, firma real, enlaces de deployment si existen, limitaciones y prueba de alteración. Video de respaldo de flujo real si hay tiempo. No inventar repos, URLs, transacciones ni resultados.

---

## 17. Checklist de decisiones antes de ejecutar issues
1. Confirmar con mentor los requisitos del track, entregables, hora de cierre y si se exige USDC de prueba u otra integración específica.
2. Usar main como base de las ramas por issue en el monorepo oficial.
3. Producto coordina pitch, QA y el contacto con los organizadores.
4. Revisar contratos de API, datos e IDL, comprobar herramientas y preparar PostgreSQL para demo.
5. Usar el backlog de GitHub y ordenar los PR por dependencias.
6. Priorizar el flujo completo, mantener simulación explícita y guardar evidencia real de la cadena. Si falta tiempo, quitar P1, no sacrificar verificación ni seguridad.
## 18. Fuentes y documentación

- Organización del equipo: https://github.com/TizoraJujuy
- Evento compartido: https://luma.com/77sgrkkh
- Skill de Solana Foundation: https://github.com/solana-foundation/solana-dev-skill

- Anchor: https://www.anchor-lang.com/docs
- Release 1.2.2: https://www.anchor-lang.com/docs/updates/release-notes/1-2-2
- Cliente TS: https://www.anchor-lang.com/docs/clients/typescript
- Solana: https://solana.com/docs
- Faucet SOL: https://faucet.solana.com/
- Faucet USDC: https://faucet.circle.com/
- Circle: https://developers.circle.com/
- Next.js: https://nextjs.org/docs
- Spring Boot: https://docs.spring.io/spring-boot/
- PostgreSQL: https://www.postgresql.org/docs/



**Principio final:** un donante sin wallet, una necesidad concreta, una rendición verificable en Solana. El MVP debe ser pequeño, demostrable y honesto sobre sus límites.
