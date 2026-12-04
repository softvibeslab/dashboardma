# Implementation Plan (CP3)

**Status:** draft
**Feature:** onboarding-v4-mis-areas
**Owner:** responsable del producto
**Date:** 2026-12-01
**Spec:** `cp2-spec.md`

> Historia LISTA (verify-story PASS, 2026-12-01). El código inicia con los pares TDD de
> abajo; CP1/CP2 esperan la ratificación formal del PO registrada en sus gates.

## 1. Tasks By Team

| Layer | Task | Owner | Depends On | Estimate |
|---|---|---|---|---|
| backend | B1: acción `person.areas.self` en People (binding, regla principal, marca de onboarding) + republicación | Dev backend | — | M |
| backend | B2: exposición del estado de onboarding/membresía propia al frontend V4 (en `/api/access` o endpoint propio) + verificación Origin entre bases (Q-06; fallback proxy) | Dev backend | B1 | S |
| backend | B3: operación `team.my-areas` en el contrato del chat (validación + apply → camino self + recibo) | Dev backend | B1 | M |
| backend | B4: worker Hermes: tool de lectura (áreas activas + membresía propia) + profile.json + AGENTS.md/SOUL.md/skill consistentes | Dev backend | B3 | M |
| frontend | F1: modal de bienvenida (estados: selección, sin binding, error/reintento, pospuesto) | Dev frontend | B2 | M |
| frontend | F2: menú de identidad (nombre, email, "Mis áreas", "Cerrar sesión") + editor precargado | Dev frontend | B2 | M |
| frontend | F3: tarjeta de propuesta del agente (patrón existente) + textos de rechazo | Dev frontend | B3 | S |
| qa | Q1: fixtures DS-01/DS-02 + suite HTTP/unit/browser; evidencia RED→GREEN en cp4 | QA | — | M |
| docs | D1: manual de usuario (primera sesión, Mis áreas, agente) + referencia del contrato del chat | Tech writer | F1..F3 | S |

## 1b. Test-First Pairs (TDD)

Comandos: `npm run test:people`, `npm run test:v4`, `npm run check:v4`. Evidencia RED y
GREEN por par en `cp4-validation.md`.

| ID | AC / REQ | Tarea | Hecha cuando |
|---|---|---|---|
| T01-test | AC-03 / REQ-003..004 | `self_areas_first_login_saves_membership_and_republishes` (People) | FALLA: acción `person.areas.self` desconocida |
| T01-impl | AC-03 | Implementar acción self en People + republicación | PASA; `test:people` verde |
| T02-test | AC-02 / REQ-003 | `self_areas_primary_rules_and_archived_excluded` | FALLA: reglas no aplicadas en el camino self |
| T02-impl | AC-02 | Reusar regla de principal + exclusión de archivadas | PASA |
| T03-test | AC-06 / REQ-011 | `self_action_rejects_foreign_person_and_missing_binding` | FALLA: la acción no valida binding |
| T03-impl | AC-06 | Autorización por binding de sesión en servidor | PASA |
| T04-test | AC-01, AC-04 / REQ-001..002, 005 | `onboarding_modal_shown_only_for_pending_actor` (V4) | FALLA: V4 no expone estado de onboarding |
| T04-impl | AC-01, AC-04 | Estado en API de V4 + marca completado/pospuesto | PASA |
| T05-test | AC-05, AC-11 / REQ-006..007 | `identity_menu_my_areas_edits_preloaded_membership` (browser) | FALLA: no existe menú ni editor |
| T05-impl | AC-05, AC-11 | Menú de identidad + editor + logout | PASA |
| T06-test | AC-07 / REQ-008..009 | `chat_proposal_team_my_areas_validates_and_applies` | FALLA: operación no permitida en el contrato |
| T06-impl | AC-07 | Validación + apply de `team.my-areas` | PASA |
| T07-test | AC-08 / REQ-008, 010 | `chat_proposal_rejects_third_party_and_archived_area` | FALLA: validación acepta lo que no debe |
| T07-impl | AC-08 | Reglas de rechazo + textos del perfil | PASA |
| T08-test | AC-09 / NFR-002 | `revision_conflict_and_publish_failure_keep_truth` | FALLA: éxito falso o pérdida en conflicto |
| T08-impl | AC-09 | Manejo de conflicto/reintento sin éxito falso | PASA |
| T09 | AC-10 / NFR-004 | UAT ESC-09 (manual, capturas escritorio + 390px + teclado) | Excepción TDD: validación manual registrada en cp4 |

## 2. Contracts

| Contract | Producer | Consumer | Version | Status |
|---|---|---|---|---|
| People `person.areas.self` (payload: areas[], primaryAreaId, onboarding, revision, confirm) | People | V4 frontend (o proxy V4) | v1 | draft |
| Chat op `team.my-areas` (areas[], primaryAreaId; solo actor de la sesión) | chat-contract | Hermes worker / UI chat | v1 | draft |
| Proyección `onboarding.v4.team-directory.v1` | People | V4 | v1 | agreed (sin cambios) |

## 3. Repo Paths (spec <-> codigo)

| Layer | Repo | Path(s) | Runtime |
|---|---|---|---|
| backend (People) | dashboardma | `src/people/store.js`, `src/people/server.js`, `src/people/v4-directory.js` | node-esm |
| backend (V4) | dashboardma | `src/onboarding-v4/server.js`, `chat-contract.js`, `chat-service.js`, `team-directory.js` | node-esm |
| backend (agente) | dashboardma | `scripts/onboarding-v4-hermes-worker.py`, `integrations/hermes/onboarding-v4/` | python |
| frontend | dashboardma | `public/onboarding-v4/index.html`, `app.js`, css, archivo nuevo del modal/menú (agregar a lista blanca de estáticos y a `check:v4`) | html-css-javascript |
| tests | dashboardma | `test/v4-*.test.js`, `test/people*.test.js`, `test-support/v4-fixture.js` | node:test |

## 4. Branch Strategy

- Base branch: `feature/onboarding-v4-team` (rama de trabajo vigente del producto)
- Feature branch: trabajo directo en la rama vigente, coordinado con el flujo de
  publicación existente (releases por checkout aislado)
- Merge policy: el flujo de publicación vigente del producto
- Release target: siguiente publicación de V4

## 5. Expected Evidence

| Gate | Evidence | Where |
|---|---|---|
| TDD | Filas RED/GREEN por par con comando y salida | `cp4-validation.md` |
| Suites | `test:people`, `test:v4`, `check:v4` en verde | `evidence/` |
| UAT | Capturas ESC-09 (escritorio, 390px, teclado) | `evidence/uat/` |
| Seguridad | Resultado de ESC-05/ESC-07 + revisión | `cp4-validation.md` |
| TRUST 5 | Checklist ejecutado | `cp5-closure.md` |

## 6. Gates (from LAYER_PROFILE)

- [ ] `npm run check:v4` (build/lint del perfil)
- [ ] `npm run test:v4` y `npm run test:people` verdes
- [ ] verify-governance --strict de la feature
- [ ] trust5

## 7. Observability

- Logs: acción self con actor/persona/resultado (sin datos personales extra); aplicación de
  propuestas con recibo (patrón existente).
- Metrics: no se agregan nuevas; conteos visibles vía history de People.
- Alerts: no aplica (producto interno).

## 8. Rollback Plan

Frontend y acción self son aditivos: revertir el release restaura el comportamiento previo
(asignación solo por coordinator). Los datos escritos (membresías, marca de onboarding) son
válidos para el modelo actual y no requieren migración inversa; la marca de onboarding es
ignorada por el código anterior.

## Gate CP3 -> CP4

- [x] Tareas por capa con owner y dependencias.
- [x] Cada criterio de aceptacion tiene su par test -> implementacion (T09 con excepción TDD declarada: UAT manual).
- [x] Contratos declarados y versionados (v1 draft; se marcan agreed al implementarse).
- [x] Branch y release target definidos.
- [x] Evidencia esperada declarada por gate.
- [x] Rollback descrito.
