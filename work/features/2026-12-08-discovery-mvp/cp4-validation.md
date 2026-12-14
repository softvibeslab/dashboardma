# CP4 · Validación

**Status:** in-progress

## Evidencia TDD

| Tarea | Fase | Comando | Resultado observado |
|---|---|---|---|
| T01 | RED | `node --test test/v4-discovery-onboarding-service.test.js` | Seis fallos HTTP 404 por rutas ausentes; sin error de import/sintaxis. [Log](evidence/backend-red.log). |
| T01 | GREEN | Tests de servicio y Azure | 11/11 PASS, incluyendo worker real retenido, elegibilidad Azure revocada, idempotencia y duplicadas administradas. [Log](evidence/backend-green.log). |
| T01b | RED | Regresión de código de área desconocido | Lookup `constructor` heredado; debe conservar etiqueta sin asignación. [Log](evidence/backend-area-red.log). |
| T01b | GREEN | Tests de servicio | Lookup limitado a propiedades propias; incluido en 11/11 PASS. |
| T02 | RED | `node --test test/v4-discovery-onboarding-ui.test.js` | Flujo de tres pasos ausente antes de crear módulo. [Log](evidence/ui-red.log). |
| T03 | RED | Browser real contra snapshot exacto de `d9eddc4` | Falló por ausencia de entrada «Preparar tarea», con la aplicación cargada sin error de import. [Log](evidence/browser-red.log). |
| T03b | RED | `node --test test/v4-discovery-onboarding-integration.test.js` | El dashboard no mostraba participación ni pendientes; un fallo esperado y un caso sin cambios PASS. [Log](evidence/integration-red.log). |

Excepcion TDD: documentación, wireframes y receta operativa; código productivo requiere RED/GREEN.

## TRUST 5

- [ ] Tested: RED/GREEN, regresión completa y UAT.
- [ ] Readable: textos, contratos y revisión.
- [ ] Unified: modelos/roles/endpoints existentes reutilizados.
- [ ] Secured: aislamiento de caso, permisos, invitación explícita y hash inmutable.
- [ ] Trackable: historia, CP2, ADR, SHA y evidencia.

## Decisiones de integración y regresión

El requisito nuevo sustituye la apertura automática de la guía anterior por el MVP. Los tests de aquella guía conservan su recorrido manual, foco y protección de borradores; el E2E nuevo valida la entrada automática. `?guideReport=reportId`, usado por HTML ya publicado, ahora abre el MVP de esa versión sin modificar el reporte histórico. La demo de ocho escenas mantiene su entrada explícita y la consulta manual de la guía previa.

El dashboard recibe un resumen operativo después de guardar participación o incorporar preguntas. Los borradores del wizard forman parte del aviso de salida global; sus propias actualizaciones no lo bloquean ni reinician el contenido analizado.
