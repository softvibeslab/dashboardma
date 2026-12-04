# Evidencia T01/T02 — dominio y persistencia V4

Fecha: 2026-11-26. Contrato: CP2 aprobado; rama `feature/onboarding-v4-team`.

Solo datos sintéticos de `test-support/v4-fixture.js` y directorios temporales del sistema. No se usaron sesiones corporativas, archivos de estados previos, Azure real ni proveedores IA.

| Par | Estado | Comando | Salida observada |
|---|---|---|---|
| T01/T02 | RED | `node --test test/v4-model.test.js test/v4-store.test.js` | exit 1; 12 tests, 0 pass, 12 fail, 0 skipped. Aserciones esperadas `V4 must implement createCase` y `V4 must implement isolated CaseStore` (`undefined` frente a `function`). Los imports ausentes se capturaron y la ausencia se verificó por contrato, sin error de sintaxis como causa del RED. Duración 46.910208 ms. |
| T01/T02 | GREEN | `node --test test/v4-model.test.js test/v4-store.test.js` | Tras implementar modelo/store: exit 0; 12 tests, 12 pass, 0 fail, 0 skipped. Duración 1881.882209 ms. |
| T01 | RED | `node --test test/v4-model.test.js` | Dos escenarios adicionales reprodujeron defectos de implementación: replay de importación idéntica después de actividad devolvía `stale-revision`; ID válido `constructor` producía versión de criterio no numérica por lookup heredado de Object. 11 tests, 9 pass, 2 fail, 0 skipped; exit 1; duración 54.682834 ms. |
| T01/T02 | GREEN | `node --test test/v4-model.test.js test/v4-store.test.js` | Corregida la implementación sin cambiar expectativas: recibo persistente incluso para importación sin cambio y contador con lookup de propiedad propia. exit 0; 14 tests, 14 pass, 0 fail, 0 skipped; duración 1929.583458 ms. |
| T01/T02 | CHECK | `node --check src/onboarding-v4/model.js` y `node --check src/onboarding-v4/store.js` | Ambos exit 0. |
| T01 — revisión | RED | `node --test test/v4-model.test.js` | Reproducciones adicionales: historial previo a importación incluía fuente nueva; refresh cambiaba el binding propio sin incrementar criterionVersion; respuesta propia guardada por formulario no registraba answeredBy. exit 1; 14 tests, 11 pass, 3 fail, 0 skipped; duración 58.116042 ms. |
| T01/T02 — revisión | GREEN | `node --test test/v4-model.test.js test/v4-store.test.js` | Implementación corregida manteniendo expectativas: historial toma sujeto anterior exacto; refresh incrementa solo versiones de criterios cuyos bindings cambian; autor/fecha de respuesta los fija el servidor. exit 0; 17 tests, 17 pass, 0 fail, 0 skipped; duración 1849.669292 ms. `node --check src/onboarding-v4/model.js` exit 0. |

## Comportamientos cubiertos

- Borradores autenticados; DTOs con campos permitidos y rechazo de campos de servidor forjados.
- Asignaciones y respuesta exclusiva a la pregunta propia sin permiso global de edición.
- Aceptación funcional independiente de fases técnicas, con revisión por criterio y revisores asignados/independientes.
- Versiones monotónicas de sujeto, cambio de revisor y ciclo A→B→A sin reactivar decisiones.
- Comentarios con autor/revisión/versiones de sujeto y resolución conservada; comentar/preparar handoff no invalidan el sujeto funcional.
- Paquete histórico inmutable después de editar el funcional.
- Conflictos por revisión, replay exacto y conflicto de idempotencia por payload distinto.
- Referencias inválidas, criterios duplicados, IDs inseguros y QA falsamente ejecutado rechazados.
- Refresh de fuente sin sobrescribir contenido humano y reconciliación explícita antes de revisión.
- Historial inicial con el hash/fuentes previos reales; cambio de fuente propia incrementa versión de criterio sin atribuir al importador autoría de su texto; respuesta propia desde formulario conserva autoría de servidor.
- Permisos derivados de identidades configuradas y DTO de identidades sin tokens/tenant/oid privados.
- Archivos independientes, reinicio, cola serial que se recupera de errores y 12 escrituras concurrentes sin actualización perdida.
- Límite de 200 expedientes, integridad de ID/esquema, rechazo de traversal/symlink y centinela externo intacto.

## Límites

Esta evidencia verifica modelo y store. HTTP, navegador, integraciones y regresión de V3 corresponden a los otros pares de CP3. El store requiere un único proceso escritor; las mutaciones compuestas deben ejecutarse dentro de `CaseStore.serial`. No se afirma coordinación entre procesos ni protección contra un administrador del host.
