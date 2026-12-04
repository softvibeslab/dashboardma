# Spec (CP2)

**Status:** aprobada (ratificada por el PO el 2026-12-04)
**Feature:** onboarding-v4-mis-areas
**Product:** dashboardma — onboarding V4
**Owner:** responsable del producto
**Date:** 2026-12-01

> Basada en `cp1-srs.md` y en la historia LISTA
> `work/stories/2026-12-01-onboarding-v4-mis-areas.md` (AC/ESC/DS aceptados por el PO).

## 1. Problem

Ver `cp1-srs.md` §1: sin autoservicio de áreas, cada integrante nuevo depende del
coordinator y su primera sesión en V4 llega vacía.

## 2. Users And Areas

Ver historia §6 (matriz de roles). Resumen: integrante con binding (autoservicio propio),
integrante sin binding (solo aviso), coordinator (sin cambios), agente (solo propone),
guarda el modelo de un escritor en People.

## 3. Goal

Un actor nuevo con binding queda con membresía (áreas + principal) sin coordinator; sus
áreas son editables desde su nombre; una propuesta del agente aplicada cambia su membresía;
todo verificado por la suite y UAT (ESC-01..ESC-09).

## 4. Scope

Included / Excluded: historia §5 (incluye asistente de primera sesión, acción self en
People, marca de onboarding, menú de identidad con "Mis áreas" y "Cerrar sesión",
operación de chat `team.my-areas`, pruebas y documentación; excluye terceros, altas,
gestión de áreas desde V4, roles/grants, chat global).

## 5. Requirements (Functional)

- REQ-001: Cuando un actor autenticado con binding no tenga membresía ni marca de onboarding, V4 mostrará el modal de bienvenida con las áreas activas.
- REQ-002: Cuando el actor pulse "Ahora no", el sistema registrará la posposición en la persona y volverá a ofrecer el modal en la siguiente sesión; quien completó o ya tiene áreas no lo verá.
- REQ-003: People expondrá la acción `person.areas.self`: guarda áreas + principal + estado de onboarding SOLO de la persona vinculada por binding al actor de la sesión, sin rol coordinator, respetando revisión, confirm y la regla de principal (1 área → automática; varias → obligatoria entre ellas; 0 → sin completar).
- REQ-004: Tras guardar, People republicará la proyección `team-directory` (esquema v1 sin cambios) y V4 reflejará la membresía.
- REQ-005: El estado de onboarding (completado/pospuesto, con fecha) vivirá en la persona de People (decisión Q-01).
- REQ-006: El bloque de identidad del sidebar será un botón con menú accesible: nombre, email, "Mis áreas" (editor precargado) y "Cerrar sesión".
- REQ-007: "Cerrar sesión" usará el endpoint de logout existente y redirigirá según el modo (sso / local-review).
- REQ-008: El contrato del chat aceptará la operación `team.my-areas` (áreas resultantes + principal) únicamente para el actor de la sesión del chat, con áreas activas existentes; `ask` no puede producirla.
- REQ-009: Aplicar la propuesta (clic humano existente) ejecutará el cambio por el mismo camino self y dejará recibo; el agente nunca ejecuta por sí mismo.
- REQ-010: El perfil Hermes (AGENTS.md/SOUL.md/skill + profile.json + worker) se actualizará de forma consistente para permitir proponer áreas propias y rechazar terceros/archivadas con explicación; sus tools siguen siendo de solo lectura (catálogo de áreas + membresía propia).
- REQ-011: Un actor sin binding verá el aviso "pide acceso al coordinator" sin selección ni alta automática; la acción self sin binding o con persona ajena devolverá error claro sin cambios.

## 6. Requirements (Non-Functional)

| Type | Requirement | Target | Verified In |
|---|---|---|---|
| Security | NFR-001: binding validado en servidor; Origin en POST; sin cambios de roles/grants | pruebas negativas | CP4 |
| Integrity | NFR-002: escritura atómica, conflicto de revisión sin éxito falso, reintento | ESC-08 | CP4 |
| Stack | NFR-003: sin CDN; CSP self; estáticos en lista blanca; archivos en `check:v4` | suite | CP4 |
| Accessibility | NFR-004: teclado completo; 390px sin desbordamiento; foco visible | ESC-09 | CP4/UAT |
| Privacy | NFR-005: fixtures example.com; sin datos reales | revisión | CP4 |

## 7. Security Considerations

- [x] Datos sensibles: nombre/email SSO, membresías; sin campos nuevos sensibles.
- [x] Autorizacion por endpoint: `person.areas.self` → binding de sesión (servidor); logout → sesión propia; apply de propuesta → humano dueño de la sesión del chat.
- [x] Threat model: no se requiere documento nuevo; superficie acotada a una acción self; los controles se prueban con ESC-05/ESC-07 (revisión de seguridad en CP4).
- [x] Sin secretos ni datos reales en esta spec.

## 8. RACI

- Accountable: responsable del producto (PO).
- Responsible: desarrollo (backend People/V4, frontend V4) + QA.
- Consulted: coordinator (bindings), seguridad.
- Informed: equipo que usa V4.

## 9. Layer Profile

- backend (People + V4 + worker/perfil Hermes)
- frontend (V4)

## 10. Risks

Ver `cp1-srs.md` §6 (acción self acotada, consistencia del perfil Hermes, Origin entre
bases, WIP sin commitear).

## 11. Test Plan (initial)

| REQ / NFR | How to verify | Type |
|---|---|---|
| REQ-001..002, 005 | `onboarding_modal_shown_only_for_pending_actor` | HTTP + browser |
| REQ-003..004 | `self_areas_first_login_saves_membership_and_republishes`; `self_areas_primary_rules_and_archived_excluded` | HTTP + unit |
| REQ-006..007 | `identity_menu_my_areas_edits_preloaded_membership` (incluye logout) | browser |
| REQ-008..010 | `chat_proposal_team_my_areas_validates_and_applies`; `chat_proposal_rejects_third_party_and_archived_area` | integración |
| REQ-011 | `self_action_rejects_foreign_person_and_missing_binding` | HTTP |
| NFR-002 | `revision_conflict_and_publish_failure_keep_truth` | HTTP |
| NFR-004 | UAT ESC-09 con capturas | manual |

## 12. Acceptance Criteria

Los criterios plenos y aceptados viven en la historia §11 (AC-01..AC-11) con sus pruebas
nombradas en §19. Mapa AC → REQ:

| AC | REQ | Test (nombre) |
|---|---|---|
| AC-01 | REQ-001 | `onboarding_modal_shown_only_for_pending_actor` (+ ESC-01) |
| AC-02 | REQ-003 | `self_areas_primary_rules_and_archived_excluded` |
| AC-03 | REQ-003..004 | `self_areas_first_login_saves_membership_and_republishes` |
| AC-04 | REQ-002, 005 | `onboarding_modal_shown_only_for_pending_actor` |
| AC-05 | REQ-006 | `identity_menu_my_areas_edits_preloaded_membership` |
| AC-06 | REQ-011 | `self_action_rejects_foreign_person_and_missing_binding` |
| AC-07 | REQ-008..009 | `chat_proposal_team_my_areas_validates_and_applies` |
| AC-08 | REQ-008, 010 | `chat_proposal_rejects_third_party_and_archived_area` |
| AC-09 | NFR-002 | `revision_conflict_and_publish_failure_keep_truth` |
| AC-10 | NFR-004 | UAT ESC-09 |
| AC-11 | REQ-007 | `identity_menu_my_areas_edits_preloaded_membership` |

## Gate CP2 -> CP3

- [x] Requisitos funcionales y no funcionales con identificador (REQ-/NFR-).
- [x] Seccion de seguridad completada.
- [x] Criterios de aceptacion testeables, cada uno con su prueba nombrada.
- [x] Plan de pruebas inicial enlazado a requisitos.
- [x] Aprobacion humana del accountable. Cita: «ratifico CP1 y CP2» — PO (solicitante, responsable del producto), conversación con el agente (Claude Code), 2026-12-04. Ratificación posterior a la implementación: CP3 a CP5 avanzaron con la historia LISTA, que cubre el mismo alcance.
