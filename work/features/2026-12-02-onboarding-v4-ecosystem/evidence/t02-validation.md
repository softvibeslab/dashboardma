# T02 — Enriquecimiento durable y contexto compartido

## Resultado del alcance

Implementados ocho pasos con estado persistente, lectura acotada por etapa, metodología registrada, consolidación de propuestas, revisión/aplicación exacta, preguntas por área y recibos idempotentes. El servicio no cambia responsables ni aprueba funcional o checkpoints. La aplicación parcial es única; el resto se regenera sobre el expediente actual.

Archivos principales: `ecosystem-service.js`, `ecosystem-contract.js`, `ecosystem-routes.js` y `ecosystem-details.js` en `src/onboarding-v4/`. Las fuentes de detalles se integran en `knowledge-catalog.js`; sus dependencias y fundamento se conservan en el flujo existente de preguntas/diagnóstico. La integración HTTP y proyección de checkpoints pertenece al coordinador.

## Evidencia ejecutada

- Servicio: 17 pruebas de comportamiento aprobadas después de los RED registrados en CP4.
- HTTP: 2 pruebas contra servidor real y transporte Hermes determinista; autenticación/origen, crear, consultar, reanudar, incorporar, replay, privacidad y artefactos.
- Probe: 2 autoverificaciones con proveedor inyectado. La segunda reproduce fallo tras dos etapas y conserva solo el directorio temporal sintético; una llamada explícita de reanudación ejecuta seis etapas y no repite las terminadas.
- Conocimiento: 6 pruebas que cubren acceso, última versión, contexto/campos/metodología, presupuesto y fundamento. Una hipótesis no puede convertirse en detalle o respuesta sustentada mediante otra cita.
- Regresión acoplada: `node --test test/v4-ecosystem-service.test.js test/v4-ecosystem-jobs-http.test.js test/v4-ecosystem-probe.test.js test/v4-ecosystem-knowledge.test.js test/v4-knowledge-catalog.test.js test/v4-questions*.test.js test/v4-ecosystem-progress.test.js` → 60/60 en [salida](t02-shared-context-regression.txt).
- Regresión posterior al control de fundamento en diagnóstico: `node --test test/v4-ecosystem-knowledge.test.js test/v4-diagnosis*.test.js test/v4-questions-http.test.js` → 33/33 en [salida](t02-diagnosis-basis-green.txt).

Estas cantidades describen ejecuciones distintas y no se suman como pruebas únicas. El cierre global y el resultado del proveedor real se registran por separado en CP4.

## Límites concretos

| Límite | Comportamiento |
|---|---|
| 20 jobs por caso | Incluye trabajos anteriores. No hay purga silenciosa ni endpoint de archivado agregado. Al alcanzar capacidad se requiere revisión operativa. |
| 3 intentos por etapa | Solo mediante reanudación explícita. Una etapa completada no se vuelve a inferir. |
| 34 000 bytes por entrada | Mantiene margen frente al límite nativo de 40 000; no se ampliaron límites del worker. |
| 14 000 bytes de captura por etapa | Fuentes y cobertura quedan trazables. La lectura efectiva se acredita con el tool trace, no por aparecer en el manifiesto. |
| 6000 caracteres en texto propose | Instrucciones metodológicas y resúmenes previos se acotan por etapa. |
| 2000 tokens de salida nativa | Conservado. No se aumenta el presupuesto para cubrir el documento completo en una sola inferencia. |
| 100 recibos / 1000 versiones de detalles | Límites aditivos del expediente, con error explícito al alcanzar capacidad. |
| 50 tareas locales simultáneas | Límite de admisión del servicio; el perfil comparte la cola nativa existente. |

## Fuentes incorporadas y privacidad

Solo `acceptedDetails`, última versión vigente, produce fuentes `ecosystem.<caseId>.<sectionId>` con alcance `case`. Se verifica huella de selección/contexto, metodología y campos citados. Los trabajos, capturas, propuestas pendientes y borradores privados no se enumeran como fuentes.

Los metadatos conservan `basis` y `decisionState: incorporated-not-approved`; el nombre de la fuente indica sustento, hipótesis o pendiente. Estas etiquetas se conservan aunque se recupere solo un extracto. La prioridad del apartado consultado mejora su presencia dentro del presupuesto; la cobertura declara omisiones. El acceso sigue dependiendo del catálogo y de permisos del expediente.

Una pregunta que cita un detalle incorpora una dependencia de su versión/huella; cambiarlo o invalidar sus fuentes hace caducar la confirmación. Al consolidar operaciones se separan las claves locales por etapa y se conserva la relación criterio↔escenario.

## Probe de proveedor real

`scripts/v4-ecosystem-real-smoke.mjs` utiliza configuración de transporte existente, identidad y fuentes sintéticas y un `CaseStore` bajo el directorio temporal del sistema. No abre `/app/data` ni un caso productivo. Registra tamaños, duración, estado, cantidades y tipos de referencias; no imprime credenciales ni respuesta nativa.

Si falla, conserva el directorio y `last-native-request.json` sintético con permisos `0600`. La salida informa la ruta; el operador puede ejecutar una segunda invocación con `V4_SMOKE_RESUME_STATE=<ruta-temporal-informada>`. Valida marcador, ruta temporal, identidad y fuentes antes de reanudar con nueva solicitud. No hay reintento automático. El éxito elimina el directorio temporal.

La primera ejecución real completó dos etapas y recibió `profile-unavailable` en la tercera. Ese código no identifica por sí solo la causa interna: puede representar un error del adaptador. No se afirma una caída del proveedor ni una causa raíz sin evidencia. El estado conservó las etapas terminadas y detuvo las restantes.

La segunda ejecución, dirigida por el coordinador, terminó **8/8 etapas**, produjo **14 operaciones, 10 apartados y 3 preguntas**, y validó incorporación sintética explícita y replay idempotente. Registró cero escrituras de casos productivos y cero aprobaciones automáticas. La entrada por etapa estuvo entre 14 218 y 16 808 bytes, por debajo del límite local de 34 000. Véase [salida del proveedor real](real-provider.txt). Las fuentes Azure/texto y su extracción eran fixtures sintéticos; la inferencia sí utilizó el proveedor real.
