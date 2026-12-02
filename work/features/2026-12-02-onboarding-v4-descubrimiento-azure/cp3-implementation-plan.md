# Implementation Plan (CP3)

**Status:** in-progress
**Feature:** onboarding-v4-descubrimiento-azure
**Date:** 2026-12-02
**Spec:** `cp2-spec.md` · **ADR:** `adr-010-discovery-azure-link.md`

## Base Y Rama

- La rama `feat/v4-descubrimiento-azure-20261202` sale de la base de producción vigente al
  iniciar CP4. Hoy es `7ec1dfa` (`release/v4-renombrar-visible-20261202`, D-02 publicado,
  incluye el enriquecimiento de Ecosistema).
- Se trabaja en un worktree aislado `.runtime/v4-descubrimiento-azure` para no interferir
  con otras sesiones; hay worktrees activos de Ecosistema y de correcciones.
- Antes de crear la rama se confirma en el servidor que la revisión publicada sigue siendo
  esa base. Si avanzó, se parte de la nueva.

## Tasks By Team

| Layer | Task | Depends On | Estimate |
|---|---|---|---|
| backend | REQ-001 `discovery` en la vista | — | S |
| backend | REQ-002 cita obligatoria al aceptar en Descubrimiento | — | S |
| backend | REQ-003/004 ruta `azure-link`, acción `source-link-discovery` y hash sin `discovery-link` | REQ-001 | M |
| frontend | REQ-001 etiqueta y filtro; REQ-008 panel «Pasar a Azure» y «Vincular ID»; REQ-005 enlace precargado | REQ-003 | M |
| frontend | REQ-006 pestaña Reporte; REQ-007 PDF por audiencia | REQ-001 | M |
| qa | Regresiones REQ-009 y UAT del piloto SFA (ESC-17) | todo | S |

## Test-First Pairs (TDD)

Comando: `npm run test:v4` (con `npm run check:v4`). Cada par deja una fila RED y otra
GREEN en `cp4-validation.md`.

| ID | AC / REQ | Tarea | Hecha cuando |
|---|---|---|---|
| T01-test | AC-01 / REQ-001 | `case_view_marks_discovery_when_no_azure_source` | FALLA: la vista no expone `discovery` |
| T01-impl | AC-01 | Derivar `discovery` en `caseView` / listado | PASA; suite verde |
| T02-test | AC-06 / REQ-002 | `discovery_accept_requires_approval_quote` | FALLA: aceptar sin cita se permite |
| T02-impl | AC-06 | Validación de la cita en `functional-decision` | PASA; suite verde |
| T03-test | AC-09, AC-13, AC-14 / REQ-003, REQ-004, NFR-07 | `azure_link_attaches_ticket_to_same_case_with_audit`, `azure_link_is_idempotent_per_request`, `azure_link_keeps_acceptance_without_reconciliation` + compatibilidad de `functionalHash` | FALLA: la ruta no existe (404) |
| T03-impl | AC-09, AC-13, AC-14 | Ruta, acción `source-link-discovery` y hash sin `discovery-link` | PASA; suite verde |
| T04-test | AC-07, AC-10, AC-11, AC-16 / REQ-003, NFR-06 | rechazos (no aceptado, ya vinculado, otro proyecto, inexistente, Azure apagado, sin rol editor) + concurrencia | FALLA: rechazos no implementados |
| T04-impl | AC-07, AC-10, AC-11, AC-16 | Validaciones y códigos de error | PASA; suite verde |
| T05-test | AC-02, AC-12 / REQ-009 | `discovery_case_context_and_ecosystem_work_without_ticket`, `import_azure_returns_case_linked_from_discovery` | Regresión: se espera que PASE desde el inicio. Si falla, es un defecto real y se corrige primero |
| T05-impl | AC-02, AC-12 | Solo si T05-test falla | PASA; suite verde |
| T06-test | AC-01, AC-07, AC-08, AC-15, AC-16 / REQ-005, REQ-008, NFR-04 | navegador: etiqueta y filtro, visibilidad del panel, URL precargada exacta, diálogo «Vincular ID», guía tras vincular, teclado | FALLA: elementos inexistentes |
| T06-impl | idem | Interfaz `public/onboarding-v4/` | PASA; suite verde |
| T07-test | AC-03, AC-04, AC-05 / REQ-006, REQ-007, NFR-01, NFR-05 | `report_aggregates_case_data_and_marks_missing_sections`, `report_print_view_filters_sections_by_audience`, `report_requires_session` + fixture grande | FALLA: pestaña Reporte inexistente |
| T07-impl | idem | Pestaña Reporte y estilos de impresión | PASA; suite verde |
| T08 | ESC-17 | UAT con el piloto SFA | Excepción TDD: validación manual del PO con evidencia |

## Contracts

- `POST /api/cases/{id}/azure-link`: nuevo (CP2 REQ-003). No tiene consumidores externos;
  lo usa solo la web V4.
- Campo `discovery` en la vista del caso: aditivo, sin romper a consumidores actuales.
- `functional-decision`: validación adicional solo para los casos en Descubrimiento.

## Repo Paths (spec <-> código)

| REQ | Ruta |
|---|---|
| REQ-001, REQ-004 | `src/onboarding-v4/model.js` (`caseView`, `functionalHash`, acción `source-link-discovery`) |
| REQ-002 | `src/onboarding-v4/model.js` (`functional-decision`) |
| REQ-003 | `src/onboarding-v4/server.js` (ruta `/azure-link`, patrón `mutate`, `chat.sourceChanged`) |
| REQ-005, REQ-008 | `public/onboarding-v4/discovery.js` (nuevo), `app.js` (montaje), `styles.css` |
| REQ-006, REQ-007 | `public/onboarding-v4/report.js` (nuevo), `report-print.css` (nuevo), `index.html` |
| Pruebas | `test/v4-discovery-azure-http.test.js`, `test/v4-discovery-browser.test.js` (nuevos) |
| Docs | `docs/onboarding-v4/wiki/user-guide.md`, `user-manual.md` |

## Branch Strategy

Rama `feat/v4-descubrimiento-azure-20261202` → release `release/v4-descubrimiento-azure-20261202`,
fusionada sobre la base de producción vigente al publicar, igual que en D-02.

## Expected Evidence

- `cp4-validation.md`: filas RED y GREEN de T01–T07 con comando y salida resumida.
- Suite completa V4 en verde y `check:v4` en verde. TRUST 5.
- Capturas del Reporte, del PDF por audiencia y del panel «Pasar a Azure».
- Acta de UAT del piloto SFA (T08).

## Gates

`npm run check:v4`, `npm run test:v4`, TRUST 5 (`/trust5`), `verify-governance --feature`.

## Observability

- Auditoría por caso: `source.link-discovery` (actor, fecha, `workItemId`) y la decisión con
  su cita.
- Los errores de vinculación devuelven códigos explícitos (`approval-required`,
  `already-linked`, `ticket-linked-elsewhere`, `work-item-foreign`, `work-item-not-found`,
  `azure-disabled`) para diagnóstico desde la interfaz.

## Rollback Plan

- Despliegue solo de la web V4 con la receta `deploy/web-deploy.py` (compuerta de
  mantenimiento y respaldo de datos). Rollback: recrear la imagen anterior.
- Datos: los casos vinculados conservan su fuente `discovery-link`. Una versión anterior la
  trataría como fuente normal: el hash cambia y la aceptación queda sin vigencia, pero no
  se pierde nada; se reaprueba. Se documenta en el runbook del despliegue.

## Gate CP3 -> CP4

- [x] Tareas por capa con dependencias.
- [x] Cada AC con su par test → implementación (T01–T07; T08 UAT).
- [x] Contratos definidos (CP2) y versionados en este plan.
- [x] Rama y destino de release definidos.
- [x] Evidencia esperada declarada.
- [x] Rollback descrito.
- [x] Autorización para codificar: CP1/CP2 y ADR-010 ratificados («sigue», 2026-12-02).
