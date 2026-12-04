# Spec (CP2)

**Status:** aprobada (ratificada por el PO el 2026-12-04)
**Feature:** onboarding-v4-guia-inicio
**Owner:** responsable del producto
**Date:** 2026-12-02

Criterios y escenarios aceptados: `work/stories/2026-12-02-onboarding-v4-guia-inicio.md`, secciones 11–14.

## Requirements (Functional)

- REQ-001: `GET /api/guide/state` devuelve, para el actor autenticado, `needsAreas`, `counts` (blockingQuestions, criteriaToReview, decisions, ownedWithBlockers, proposals), `suggestions` (≤ 5; `type`, `caseId`, `caseTitle`, `tab`, `text`), `canImport` y `azureAvailable`. Solo cuenta expedientes donde el actor tiene rol (filtro «mine» vigente).
- REQ-002: Las sugerencias siguen BR-01; la interfaz muestra 3 y «Ver todos (N)».
- REQ-003: El panel se abre al iniciar sesión, después del modal de Mis áreas; el botón «Mi siguiente paso» (con contador) lo reabre; «Ocultar por ahora» lo suprime durante la sesión del navegador.
- REQ-004: `POST /api/guide/azure/lookup {input}` interpreta un id, un link (`dev.azure.com`, `*.visualstudio.com`, `_workitems/edit/{id}`) o un título (BR-03) y devuelve `{kind, items:[{id,title,project,existingCaseId}]}`. Un link de otra organización o proyecto devuelve 422.
- REQ-005: La tarjeta ofrece «Importar este requerimiento» y «Buscar otro», o «Ya lo tienes: abrir»; «importar», «importa», «sí» o «si» importan solo con un único resultado no importado (BR-04).
- REQ-006: La importación usa `POST /api/cases/import-azure` (idempotente); al terminar abre el expediente y la guía muestra su siguiente paso.
- REQ-007: Buscar e importar requieren `editor` (403). Hay un límite de 10 búsquedas por minuto por actor (429). Azure no disponible devuelve 503 y se ofrece crear el requerimiento manualmente. Una entrada inválida devuelve 400.

## Requirements (Non-Functional)

| Type | Requirement | Target | Verified In |
|---|---|---|---|
| Security | NFR-001 | filtro por rol en el servidor; Origin en POST; límite de frecuencia | HTTP |
| Performance | NFR-002 | estado < 500 ms con 200 expedientes | prueba de carga sintética |
| Accessibility | NFR-003 | teclado, `aria-live`, 390px | navegador / UAT |

## Security Considerations

- [x] Datos: solo expedientes donde el actor ya tiene rol; ningún dato nuevo expuesto.
- [x] Autorización: guía para cualquier autenticado; Azure solo para editores.
- [x] Sin threat model nuevo: la superficie de Azure ya existe; se agrega el límite de frecuencia.

## Acceptance Criteria → Test

| AC | REQ | Test |
|---|---|---|
| AC-01, AC-05 | REQ-003 | `guide_browser_flow` |
| AC-02 | REQ-002 | `guide_suggestions_follow_priority_and_limits` |
| AC-03 | REQ-002 | `guide_browser_flow` |
| AC-04 | REQ-001 | `guide_state_lists_only_actor_pending_in_priority_order` |
| AC-06, AC-07 | REQ-004 | `guide_azure_lookup_parses_id_and_links_and_rejects_foreign`, `guide_browser_flow` |
| AC-08, AC-09 | REQ-005, REQ-006 | `guide_browser_flow`, `guide_import_is_idempotent_and_resumes_existing` |
| AC-10 | REQ-004, REQ-007 | `guide_azure_lookup_parses_id_and_links_and_rejects_foreign` |
| AC-11 | REQ-007 | `guide_azure_lookup_rate_limits_per_actor` |
| AC-12 | NFR-003 | UAT ESC-12 |

## Gate CP2 -> CP3

- [x] REQ/NFR con identificador; seguridad; AC con su prueba nombrada.
- [x] Ratificación humana. Cita: «ratifico CP1 y CP2» — PO (solicitante, responsable del producto), conversación con el agente (Claude Code), 2026-12-04. Ratificación posterior a la implementación: CP3 a CP5 avanzaron con la historia LISTA, que cubre el mismo alcance.
