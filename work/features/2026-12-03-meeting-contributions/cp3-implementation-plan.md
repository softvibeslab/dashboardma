# CP3 · Ejecución por entregas

**Estado:** preparado; implementación pendiente del gate CP2

## Repo Paths

| Área | Código reutilizado | Cambio propuesto |
|---|---|---|
| Contexto | `src/onboarding-v4/model.js`, `knowledge-catalog.js`, `case-brief.js`, `context-files.js`, `context-url.js`; `public/onboarding-v4/context-files-ui.js` | Contexto comercial explícito, estados y conexión documental |
| Preguntas | `question-state.js`, `question-workflow.js`, `question-service.js`, `chat-service.js`, `chat-contract.js`; `public/onboarding-v4/question-workspace.js` | Reformulación, revisión documental y seguimiento |
| Reportes | `src/onboarding-v4/discovery-report.js`, `artifact-html.js`, `server.js`; `public/onboarding-v4/app.js` | Publicación por expediente e histórico |
| Planning | `model.js`, `ecosystem-details.js`, `discovery.js`; nuevo módulo según contrato | WBS revisado; calculadoras externas pendientes |
| Verificación | `test/v4*.test.js`, `test-support/v4-fixture.js` | Ampliar casos sintéticos de integración, HTTP y navegador |

## Pares de tareas

| Par | Prueba RED requerida | Implementación GREEN | Dependencia |
|---|---|---|---|
| T01-test / T01-impl | Propósito adaptación persiste, aparece en contexto y no cambia permisos | Contexto del negocio | CP2 contexto |
| T02-test / T02-impl | Login HTML y acceso denegado nunca cuentan como fuente leída | Captura y estados de fuente | CP2 contexto; Graph para conexión real |
| T03-test / T03-impl | Cambio de fuente obliga a revisar decisión afectada conservando historia | Resolución de contradicción | CP2 contexto |
| T04-test / T04-impl | Reformulación muestra diff, preserva respuesta y revisa su vigencia | Flujo de pregunta | CP2 preguntas |
| T05-test / T05-impl | Respuesta documental propuesta no se confirma ni sobrescribe otra | Revisión de correspondencias | CP2 preguntas |
| T06-test / T06-impl | Vencimiento por fecha y destinatario, sin avisos duplicados | Bandeja y canal acordado | Q-01 |
| T07-test / T07-impl | Invitado no lee otro caso ni otras preguntas | Acceso acotado | CP2 invitados |
| T08-test / T08-impl | Caso sin Azure publica y recupera un reporte autorizado | Identidad de reporte por caso | CP2 reportes |
| T09-test / T09-impl | Segunda publicación conserva primera; otro lector es rechazado | Versionado y autorización | CP2 reportes |
| T10-test / T10-impl | Tarea sin revisión no llega a entrega; horas quedan trazadas | Planning | CP2 planning |
| T11-test / T11-impl | Ejemplos originales reproducen esfuerzo y cronograma | Dos adaptadores de calculadora | Q-03 |
| T12-test / T12-impl | Confirmación y reintento no duplican tareas Azure | Publicación/reconciliación | Q-02 y CP2 Azure |

## E0 ejecutado

Worktree creado desde `aaa9605`. `npm run check:v4` correcto; `npm run test:v4`:
536/536, cero fallas y cero omitidos. Smoke público 7/7. Ver evidencia CP4.

## Orden y cierre

E1, E2 y E4 pueden implementarse en paralelo tras CP2, con propietarios de archivos definidos;
integrar los puntos compartidos de `server.js` y `app.js` secuencialmente. E3 y E5 se dividen
por sus dependencias para no implementar supuestos no decididos. Tras cada par se registra
RED y GREEN reales. Al integrar: suite completa, UX desktop/móvil, TRUST 5 y gobernanza.
La publicación y UAT corporativo se verifican después; una prueba local no los sustituye.
