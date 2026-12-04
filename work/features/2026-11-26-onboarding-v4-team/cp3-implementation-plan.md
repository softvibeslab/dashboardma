# CP3 — plan de implementación V4

**Status:** implemented
**Feature:** onboarding-v4-team
**Date:** 2026-11-26
**Spec:** [CP2 aprobada](cp2-spec.md)
**Historia:** ../../stories/2026-11-26-onboarding-v4-team.md

La aprobación «si» del responsable del producto quedó registrada; verify-story devolvió LISTA. Se implementa el paquete v1 en la rama feature/onboarding-v4-team, desde 1480139040d42a939149abb60ba0c4e5f0c7e0c5. Implementación de los pares T01–T10 completada; la evidencia está en CP4 y el alcance de cierre en CP5.

## Tareas por capa y pares TDD

| Par | Capa / responsable | AC | Test primero (RED) | Implementación (GREEN) |
|---|---|---|---|---|
| T01-test / T01-impl | Backend / agente de dominio | AC-04, AC-05, AC-06, AC-07 | Validación de ficha, roles, revisión exacta y A→B→A | Modelo puro y decisiones por versión de sujeto |
| T02-test / T02-impl | Backend / agente de dominio | AC-02, AC-07 | Dos expedientes, persistencia, conflictos e idempotencia | Store por expediente con escritor serial |
| T03-test / T03-impl | Backend / agente principal | AC-01, AC-04, AC-06 | HTTP de sesión, permiso, Origin y decisiones | Servidor V4 y rutas CP2 |
| T04-test / T04-impl | Backend / agente de integraciones | AC-03, AC-08 | Snapshots, metadata-only, generación explícita y obsolescencia | Proyección de adaptadores Azure/DocumentaryAI |
| T05-test / T05-impl | Backend / agente principal | AC-09 | Exportación y entrega aceptada inmutable | Exportadores y endpoints autenticados |
| T06-test / T06-impl | Frontend / agente de interfaz | AC-02, AC-10 | Bandeja, filtros y vistas por identidad | UI Mi trabajo/Equipo y navegación |
| T07-test / T07-impl | Frontend / agente de interfaz | AC-03, AC-04, AC-05 | Editar, responder pregunta propia y comentar | Editores y acciones contextualizadas |
| T08-test / T08-impl | Frontend / agente de interfaz | AC-06, AC-07, AC-09 | Revisión, conflictos, vigencia y entrega | Acciones con permisos/versión y preservación de borradores |
| T09-test / T09-impl | Integración / equipo | AC-08, AC-10 | Estados reales de fuente/IA, propuesta sin adoptar | Conexión UI-HTTP con incorporación explícita |
| T10-test / T10-impl | QA / equipo | AC-01–AC-10 | Recorrido real con fixtures, teclado y dos tamaños | Corregir implementación hasta pasar; no alterar expectativas |

Los tests se escribirán y ejecutarán antes del comportamiento correspondiente. Una ausencia de módulo se observará mediante una aserción explícita del contrato, no se aceptará un error de sintaxis como RED. Evidencia observada por grupo en CP4 y logs locales del feature.

## Contratos y Repo Paths

Contratos HTTP, datos, permisos y estados: CP2 v1 aprobada. Modelo: createCase, applyAction, caseView y funciones de hash/bloqueo; store serializa operaciones por aplicación. UI consume los endpoints CP2 y nunca decide autorización por su cuenta. Adaptadores no modifican los módulos heredados.

| Capa | Repo Paths | Runtime |
|---|---|---|
| Backend | src/onboarding-v4/model.js, store.js, server.js, integrations.js | Node.js >=20, ES modules, HTTP nativo |
| Frontend | public/onboarding-v4/index.html, app.js, styles.css | HTML/CSS/JavaScript nativo |
| QA | test/v4-*.test.js, test-support/v4-fixture.js | node:test y navegador disponible |
| Documentación | docs/onboarding-v4, work/features/2026-11-26-onboarding-v4-team | Markdown español |

## Gates y evidencia

Perfil local: team-bootstrap/project-profile.local.yml. Gates nuevos: npm run test:v4, npm run check:v4. Regresión de módulos reutilizados y suite del repo, sin inferencia pagada. Navegador con fixtures y capturas locales; integraciones reales y despliegue no se afirman sin ejecución. TRUST 5 y verify-governance --strict antes del cierre.

## Observabilidad y reversión

Errores JSON con código y revisión vigente cuando corresponda; eventos audit con actor y versión, sin credenciales. V4 tiene puerto, ruta y datos propios; detener su proceso local revierte la ejecución sin tocar V3. No hay migración ni cambio de proxy productivo. Los datos del piloto se conservan; no hay borrado automático para ocultar fallos.

## Retoma del desarrollo — 2026-11-26

Solicitud: «ayudame a retomar el desarrollo de el dasboard v4» (conversación con el responsable del producto). Se continúa el contrato aprobado, sin nuevas rutas, roles ni modelos. La base local pasa 78/78 pruebas; la revisión adicional reproduce defectos de preservación de borradores cubiertos por REQ-010 / AC-07 / AC-10. La publicación sigue pendiente de acceso SSH autorizado al servidor de iamobilityappsinc.com.

| Par | Capa | Test primero (RED) | Implementación (GREEN) |
|---|---|---|---|
| R01-test / R01-impl | Frontend | Guardar una respuesta descarta otra respuesta/comentario/guía pendiente; un re-render también puede borrarlos | Conservar borradores independientes y retirar solo el contenido enviado y confirmado |
| R02-test / R02-impl | Frontend | Texto escrito durante un POST funcional desaparece al recibir la respuesta | Mantener las ediciones posteriores al contenido enviado como pendientes |
| R03-test / R03-impl | Frontend | Tras 409, reintentar envía siempre la revisión antigua | Comparación entre base, borrador y versión del equipo; combinar cambios no solapados y exigir elección explícita ante solapamientos antes de guardar con la revisión vigente |
| R04-test / R04-impl | QA | Una redirección del middleware de acceso no demuestra que V4 esté desplegada | Smoke público de solo lectura que comprueba configuración SSO, HTML/assets V4 y rechazo JSON de API privada sin sesión |

R01–R03 incluyen declaraciones de secciones, campos compuestos y contexto original del comentario. No se vuelve a publicar silenciosamente un comentario viejo sobre otro sujeto. R04 no sigue el login, no usa credenciales, no importa fuentes ni ejecuta inferencia. Evidencia nueva en CP4 y `evidence/resume-*.md`; implementación UI en `public/onboarding-v4`, smoke en `scripts/v4-deployed-smoke.mjs` y pruebas `test/v4-*.test.js`. Los gates existentes siguen vigentes.
