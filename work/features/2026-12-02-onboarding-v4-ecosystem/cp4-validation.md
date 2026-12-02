# CP4 Validation

**Status:** validated · publicación verificada

## Evidencia TDD

| Tarea | Fase | Comando | Resultado observado |
|---|---|---|---|
| T01 | RED | `node --test test/v4-ecosystem-methodology.test.js` | 6 aserciones fallaron por ausencia del bundle/pin; sin errores de sintaxis. [Salida](evidence/methodology-red.txt). |
| T01 | GREEN | Mismo comando | 6/6: recursos canónicos, hashes/pin, rutas, 24 apartados y 8 instrucciones acotadas. [Salida](evidence/methodology-green.txt). |
| T01 | GREEN | `node scripts/build-v4-ecosystem-bundle.mjs --source /Users/rogergv/Documents/SoftvibesLab/px-onboarding-mob-gen --check` | Los 27 recursos, manifiesto y pin coinciden con el commit fijado. [Salida](evidence/methodology-reproducible.txt). |
| T02 | RED | `node --test test/v4-ecosystem-service.test.js` | 11 fallos de comportamiento por ausencia del servicio durable; sin error de compilación. [Salida](evidence/t02-service-red.txt). |
| T02 | GREEN | Mismo comando | 11/11: ocho etapas, selección exacta, criterio/escenario, recibos, privacidad, vigencia, interrupción y artefacto. [Salida](evidence/t02-service-green.txt). |
| T02 | RED | `node --test test/v4-ecosystem-service.test.js` | 2 fallos adicionales: detalles junto a pregunta deduplicada no invalidaban aceptación y el botón de reanudación ignoraba el agotamiento de la primera etapa pendiente. [Salida](evidence/t02-service-edge-red.txt). |
| T02 | GREEN | Mismo comando | 15/15; incluye bundle canónico dentro del presupuesto, máximo tres intentos y edición humana durante inferencia. [Salida](evidence/t02-service-edge-green.txt). |
| T02 | RED | `node --test test/v4-ecosystem-service.test.js` | Colisión entre claves locales de operación de etapas diferentes. [Salida](evidence/t02-stage-keys-red.txt). |
| T02 | GREEN | Mismo comando | 16/16; claves separadas por etapa, relación criterio/escenario conservada. [Salida](evidence/t02-stage-keys-green.txt). |
| T02 | RED | `node --test test/v4-ecosystem-service.test.js` | Admitía ocho etapas cuando faltaba la capacidad nativa de diagnóstico. [Salida](evidence/t02-capability-red.txt). |
| T02 | GREEN | `node --test test/v4-ecosystem-service.test.js test/v4-ecosystem-jobs-http.test.js test/v4-ecosystem-probe.test.js` | 20/20 en ese punto: 17 de servicio, 2 HTTP y autoverificación inicial del probe. [Salida](evidence/t02-capability-green.txt). |
| T02 | GREEN | `node --test test/v4-ecosystem-jobs-http.test.js` | 2/2 contra servidor HTTP real y Hermes determinista: iniciar/consultar/aplicar/reanudar, privacidad, origen, recibos, progreso y CP. [Salida](evidence/t02-jobs-http.txt). |
| T02 | RED | `node --test test/v4-ecosystem-probe.test.js` | El fallo del probe descartaba el estado requerido para diagnosticar y reanudar. [Salida](evidence/t02-probe-resume-red.txt). |
| T02 | GREEN | Mismo comando | 2/2: conserva payload sintético 0600 y reanuda explícitamente solo seis etapas tras dos terminadas; limpia al completar. Proveedor inyectado, no prueba de inferencia real. [Salida](evidence/t02-probe-resume-green.txt). |
| T02 | RED | `node --test test/v4-ecosystem-knowledge.test.js` | 5 fallos: detalles incorporados ausentes del catálogo, sin vigencia/privacidad/presupuesto ni dependencia para respuestas. [Salida](evidence/t02-knowledge-red.txt). |
| T02 | GREEN | Mismo comando | 5/5: fuentes compartidas por caso, solo versión vigente, etiquetas, acceso, presupuesto y caducidad de confirmaciones. [Salida](evidence/t02-knowledge-green.txt). |
| T02 | RED | `node --test test/v4-ecosystem-knowledge.test.js` | Una hipótesis citada podía etiquetarse como sustentada en nuevo detalle o diagnóstico. [Detalles](evidence/t02-knowledge-basis-red.txt) y [diagnóstico](evidence/t02-diagnosis-basis-red.txt). |
| T02 | GREEN | `node --test test/v4-ecosystem-knowledge.test.js test/v4-diagnosis*.test.js test/v4-questions-http.test.js` | 33/33: fundamento preservado también en diagnóstico compartido y regresión del flujo de preguntas. [Salida](evidence/t02-diagnosis-basis-green.txt). |
| T02 | GREEN | Regresión acoplada de servicio/HTTP/probe/conocimiento, catálogo existente, preguntas y progreso | 60/60; incluye browser previo de preguntas. Comando y límites en [reporte T02](evidence/t02-validation.md), [salida](evidence/t02-shared-context-regression.txt). |
| T03 | RED | `node --test test/v4-ecosystem-progress.test.js` | Reprodujo diagnóstico oculto por preguntas existentes, falsa aceptación y handoff ignorado. [Salida](evidence/progress-independent-red.txt). |
| T03 | RED | `node --test test/v4-ecosystem-checkpoints.test.js` | 7 PASS / 4 FAIL: huellas CP0/CP1 omitían partes del documento, fecha futura cercana y credenciales URL permitidas. [Salida](evidence/checkpoints-independent-red.txt). |
| T03 | RED | `node --test test/v4-ecosystem-progress.test.js test/v4-ecosystem-checkpoints.test.js` | 25 PASS / 1 FAIL: detalle desactualizado seguía contando como completo pese a invalidación de sus campos fuente. [Salida](evidence/provenance-independent-red.txt). |
| T03 | RED | `node --test test/v4-ecosystem-checkpoints.test.js` | 14 PASS / 2 FAIL: parámetros de autenticación en evidencia y No aplica exportado como Pendiente. [Salida](evidence/export-evidence-independent-red.txt). |
| T01/T03 | GREEN | `node --test test/v4-ecosystem-methodology.test.js test/v4-ecosystem-progress.test.js test/v4-ecosystem-checkpoints.test.js test/v4-ecosystem-progress-http.test.js` | 37/37 PASS; incluye recorrido CP0→CP5 con decisiones independientes, 24 apartados, recibos idempotentes, invalidación A-B-A, datos parciales y dependencias. [Salida](evidence/progress-checkpoints-independent-green.txt). |
| T04 | RED | `node --test test/v4-ecosystem-ui.test.js` | 5 fallos esperados antes de implementar progreso, CP, revisión y actividad. [Salida](evidence/ui-red.txt). |
| T04 | RED | `node --test test/v4-ecosystem-ui.test.js` | Reprodujo falta de explicación de detalle incorporado y estado incierto después de observar el job. [Salida](evidence/ui-details-red.txt). |
| T04 | RED | `node --test test/v4-ecosystem-ui.test.js test/v4-ecosystem-browser.test.js` | Reprodujo detalle obsoleto sin aviso y error de borrador silenciado al registrar un CP. [Salida](evidence/ui-stale-draft-red.txt). |
| T04 | RED | `node --test test/v4-ecosystem-browser.test.js` | El acceso Enriquecer funcional del chat no abría la confirmación del pipeline completo. [Salida](evidence/ui-chat-shortcut-red.txt). |
| T04 | RED | `node --test test/v4-ecosystem-ui.test.js` | Reanudar con respuesta perdida dejaba el indicador fallido aunque el servidor confirmaba ejecución. [Salida](evidence/ui-resume-red.txt). |
| T04 | GREEN | `node --test test/v4-ecosystem-ui.test.js test/v4-hermes-activity.test.js` | 17/17 PASS: porcentajes del servidor, pendientes, requisitos, permisos CP, texto escapado, selecciones, explicación de recibos, vigencia y recuperación de actividad. [Salida](evidence/ui-green.txt). |
| T04 | GREEN | `node --test test/v4-chat-e2e.test.js test/v4-ecosystem-browser.test.js` | 2/2 Chrome PASS: fixture completa y servidor HTTP/persistencia reales con Hermes determinista; chat/resumen, ocho etapas, selección parcial, CP, sin aprobación automática, borradores, foco, teclado y 390 px. [Salida](evidence/ui-browser.txt). |
| T04 | GREEN | `node --check public/onboarding-v4/ecosystem-ui.js` + checks de app/chat; `git diff --check` | Sin errores de sintaxis ni whitespace. Capturas inspeccionadas y resultados detallados en [validación UI](evidence/ui-validation.md). |

Revisión independiente y límites: [informe T01/T03](evidence/independent-progress-checkpoints-review.md). Los datos/evidencias de las pruebas son sintéticos; estas pruebas no sustituyen la validación de un producto del usuario ni registran CP reales en producción.

## TRUST 5

### Evidencia backend (T02)

| Pilar | Evidencia ejecutada y resultado |
|---|---|
| Tested | RED→GREEN por etapas durables, vigencia, selección, reanudación y contexto compartido; 60 pruebas acopladas y 33 posteriores de fundamento/diagnóstico aprobadas. |
| Readable | Manual de usuario y administración, contratos por etapa y [reporte de límites T02](evidence/t02-validation.md). Los mensajes de fallo no exponen respuestas privadas del proveedor. |
| Unified | Se reutilizan `validateProposal`, `applyProposal`, acciones de preguntas, catálogo autorizado y recibos del expediente; ninguna aprobación ni asignación proviene del modelo. |
| Secured | Actor y permisos reales, origen HTTP, fuentes realmente leídas, versiones/huellas, capturas privadas excluidas; hipótesis/pending permanecen identificadas al volver al contexto. |
| Trackable | Metodología fijada, IDs de solicitudes y etapas, artefactos de propuesta, recibo de incorporación y salidas RED/GREEN. El probe real usa únicamente un expediente temporal sintético. |

### Evidencia UI (T04)

| Pilar | Evidencia ejecutada y resultado |
|---|---|
| Tested | RED→GREEN arriba: 17 unitarias/actividad y 2 Chrome aprobadas. El browser con servidor real ejecutó chat, resumen, pipeline de ocho etapas y aplicación parcial. Datos sintéticos; Hermes determinista en esta prueba, sin sustituir validación del proveedor real. |
| Readable | Textos y [manual usuario/administración](../../../docs/onboarding-v4/ecosystem.md) en español; estado, fuente, hipótesis, vigencia y confirmación diferenciados. Capturas desktop/móvil inspeccionadas. |
| Unified | Porcentajes provienen de stageProgress servidor; se reutilizan API de recibos, actor/permisos, diálogos y preservación de borradores existentes. Botones del chat, sección de ayuda y etapa convergen al pipeline; Completar sección conserva propuesta puntual. |
| Secured | Pruebas de escape de texto del modelo; canApprove/canEdit del servidor; aplicación bloqueada con borradores; selección explícita; no envío al preparar guía o abrir enriquecimiento; solicitudes inciertas conservan identificador. Evidencia solo sintética. |
| Trackable | CP2, diagrama y wireframes enlazados con [informe T04](evidence/ui-validation.md), salidas RED/GREEN y seis capturas; prueba previa adaptada explícitamente al contrato ecosystem. |

Cierre global pendiente a cargo del responsable de integración: regresión completa, gates del proyecto, proveedor real y publicación. Este resumen acredita el alcance UI, no declara aprobada una historia del usuario ni desplegada la versión.

## Validación integrada

- `npm run check:v4`: PASS, sintaxis de todos los módulos y scripts nuevos.
- `node --test --test-concurrency=1 test/v4*.test.js`: **461/461 PASS**, 0 fallos, 0 omitidas, 101.3s. [Salida final](evidence/regression-final.txt). Se serializan los navegadores para evitar contención de Chrome; mismos archivos de la suite configurada.
- Primera regresión: 440/442; se actualizó el caso E2E del enriquecimiento al nuevo contrato aprobado y se cerró la invalidación de procedencia. La salida inicial se conserva.
- Proveedor real: ocho etapas, 14 operaciones, 10 apartados, 3 preguntas; incorporación sintética idempotente. [Evidencia y límites](evidence/real-provider-validation.md).
- Gobierno estricto: PASS; historia LISTA y adaptadores sincronizados. [Salida](evidence/governance.txt).
- Revisión visual: escritorio y 390px inspeccionados; no desbordamiento de diálogos, foco y borradores conservados. [Capturas](evidence/screenshots/).

## TRUST 5 integrado

| Dimensión | Evidencia ejecutada |
|---|---|
| Tested | 461 pruebas, smoke de ocho etapas con Hermes real y controles de reanudación/inferencia obsoleta. |
| Readable | Módulos por metodología, servicio, dominio, UI; manual usuario/administración y revisión independiente. |
| Unified | Un flujo completo desde contexto y chat; se conservan editar/eliminar, preguntas por área, grafos y revisión existente. |
| Secured | Acceso por catálogo/actor, proyección privada, idempotencia, revisión independiente, presupuesto y rechazo de referencias sin lectura. |
| Trackable | Historia/CP0–CP5, commit metodológico y hashes, recibos, versiones, RED→GREEN y artefactos revisables. |

La validación automática del producto no sustituye las decisiones humanas de los requerimientos procesados por V4. Ningún CP de un requerimiento real fue aprobado durante estas pruebas.

## Preparación operativa

15/15 pruebas offline del despliegue: gate de nuevas escrituras, espera de trabajos, snapshot, rollback y retención del gate ante restauración incompleta. Bundle verificado dentro de imagen durante prepare. [Revisión independiente](evidence/deploy-readonly-review.md), [salida](evidence/deploy-gate-green.txt). El drain observa trabajos persistidos y no promete contar todos los handlers HTTP de Azure todavía en lectura; el límite y seguimiento quedan declarados en esa revisión.

Los recursos metodológicos canónicos se conservan byte por byte, incluidos saltos Markdown y espacios finales del repositorio fuente; no se normalizan porque invalidaría el pin. `git diff HEAD^ HEAD --check -- src public scripts Dockerfile.onboarding-v4 Dockerfile.onboarding-v4.dockerignore package.json test` pasó para código/configuración productivos.

## Verificación publicada

Imagen saludable, bundle27 verificado, diez controles públicos PASS y reapertura del guardado confirmada. Caso solicitado: proyección de cinco etapas/seis CP/24 apartados sin modificación de bytes persistidos. El respaldo y los 19 archivos productivos coinciden durante el corte. [Acta](publication.md).

## Seguimiento posterior del caso real

La [auditoría inicial conservada](evidence/live-run/README.md), con [dashboard histórico y seguimiento](evidence/live-run/qa-dashboard.html), registró 11 comprobaciones de proyección/integridad, diez públicas y disponibilidad de Hermes/extractor. En ese momento, revisión 36 / versión funcional 6, faltaba sesión Microsoft para generar e incorporar.

**Actualización del 2026-12-02:** el recorrido autenticado completó **8/8 etapas**, incorporó **0 campos, 5 apartados y 1 pregunta** y dejó un diagnóstico vigente en revisión **49 / versión funcional 7**. Las dos respuestas confirmadas anteriores permanecen idénticas y vigentes. La [auditoría final de 14 comprobaciones PASS](../2026-12-02-v4-hermes-finalization-budget/evidence/live-run/README.md) y su [dashboard](../2026-12-02-v4-hermes-finalization-budget/evidence/live-run/qa-dashboard.html) conservan la evidencia posterior. El diagnóstico es parcial: 6 fuentes leídas, 5 parcialmente, ninguna sin leer o procesar dentro de la captura; 0 preguntas nuevas.

Avance guardado: Contexto 50%, Funcional 25%, Preguntas 66%, Revisión 20% y Entrega 0%. El bloqueo inicial de acceso quedó resuelto; esta validación no aprueba el requerimiento, cierra sus CP ni sustituye sus pendientes humanos. El JSON inicial y sus fechas permanecen intactos; el cierre de entrega del portal se conserva.
