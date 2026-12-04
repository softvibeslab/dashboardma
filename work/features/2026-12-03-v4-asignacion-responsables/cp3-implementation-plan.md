# Implementation Plan (CP3)

**Status:** in-progress
**Feature:** v4-asignacion-responsables
**Date:** 2026-12-03
**Spec:** `cp2-spec.md` · **ADR:** `adr-012-assignment-boards.md`

## Base Y Rama

- Rama `feat/v4-assignment-boards-20261203` en el worktree `.runtime/v4-asignacion`.
- Parte de `a7869eb`, la imagen de V4 en producción el 2026-12-03, que incluye el
  Descubrimiento (`550891b`).
- Otra sesión preparó en el servidor `8c4de36` y `c0ad2fe` (rama
  `fix/v4-context-evidence-budget-20261202`), sin desplegarlas.
- Antes de publicar se vuelve a leer la revisión en producción y se fusiona sobre ella. Si
  esa otra sesión despliega después sin esta rama, el tablero desaparece de V4. Queda como
  riesgo de coordinación en `decision-log.md`.

## Tasks By Team

| Layer | Task | Depends On | Estimate |
|---|---|---|---|
| backend | `src/onboarding-v4/assignment-boards.js`: manifiesto, acceso, almacén, vista y acciones | — | M |
| backend | Rutas en `server.js` | módulo | S |
| reporte | `build.py` genera el manifiesto; `template.html` carga y escribe el tablero en #tareas y #bloqueantes | API | M |
| ops | Alta de identidades (V4 y Equipo), instalación del manifiesto y de la lista de asignadores, despliegue web | todo | S |
| qa | Pruebas HTTP y de navegador; UAT ESC-14 | todo | S |

## Test-First Pairs (TDD)

Comandos:

- `node --test test/v4-assignment-boards-http.test.js` (worktree);
- `node --test work/features/2026-12-01-sfa-rutas-2026/dashboard/test/report-assignments.browser.test.mjs`
  (reporte, con `V4_ROOT` apuntando al worktree).

| ID | AC | Prueba | Hecha cuando |
|---|---|---|---|
| T01-test | AC-01, AC-02, AC-07, AC-08 | `board_assignment_is_shared_across_users`, `assignment_requires_listed_assigner`, `assignments_require_session_and_degrade_gracefully` | FALLA: 404, la ruta no existe |
| T01-impl | | Módulo + rutas GET/POST | PASA |
| T02-test | AC-03, AC-05, AC-06, AC-16 | `question_owner_defaults_to_area_leader_and_is_editable`, `area_owner_assigns_every_task_of_the_area`, `changing_or_clearing_area_owner_reassigns_all_tasks`, `manual_question_owner_survives_area_leader_change` | FALLA |
| T02-impl | | Dueño efectivo | PASA |
| T03-test | AC-09, AC-10, AC-11, AC-12, AC-13, AC-14, AC-15 + NFR | rechazos, revisión, idempotencia, auditoría, cambio de directorio, solo lectura, sin correos, `no-store`, rendimiento | FALLA |
| T03-impl | | Validaciones y auditoría | PASA |
| T04-test | AC-01..AC-08 (UI) | navegador: selectores en #tareas y #bloqueantes, filtro, solo lectura, «No disponible», 409 | FALLA: elementos inexistentes |
| T04-impl | | `template.html` + `build.py` | PASA |
| T05 | ESC-14 | UAT con DS-05 | Excepción TDD: validación manual del PO |

## Expected Evidence

- Filas RED y GREEN de T01–T04 en `cp4-validation.md`.
- Suite V4 completa en verde y `check:v4`.
- Capturas del reporte.
- Despliegue con smoke.
- TRUST 5.

## Rollback Plan

- V4: recrear la imagen anterior con la receta web. El almacén de tableros es un directorio
  aparte que una versión anterior ignora.
- Identidades: restaurar el respaldo de los archivos privados de roles y de vínculos.
- Reporte: restaurar `index.html` desde el respaldo; sin la API, queda en solo lectura con
  «No disponible».

## Gate CP3 -> CP4

- [x] Tareas por capa con dependencias.
- [x] Cada AC con su par de prueba e implementación.
- [x] Contratos definidos (CP2).
- [x] Rama y base definidas.
- [x] Evidencia esperada declarada.
- [x] Rollback descrito.
- [x] Autorización para codificar: historia LISTA y CP1/CP2/ADR-012 ratificados.
