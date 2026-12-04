# Spec (CP2)

**Status:** in-review (pendiente de aprobación del PO)
**Feature:** equipo-proyectos-y-desactivacion
**Product:** dashboardma
**Owner:** Product (owner_accountable)
**Date:** 2026-12-04
**Historia:** `work/stories/2026-12-04-equipo-proyectos-y-desactivacion.md` (HU-equipo-proyectos-01 v1, LISTA)

## 1. Problem

La asignación persona→proyecto/app del equipo no vive en el dashboard y las personas que ya no participan siguen visibles en todas las listas y reciben preguntas de V4; no existe baja lógica porque toda identidad del snapshot Azure se muestra siempre.

## 2. Users And Areas

| User / Area | Need |
|---|---|
| Coordinación | Ver/editar proyectos por persona; desactivar/reactivar de forma reversible |
| Miembro interno | Consultar proyectos en modo solo lectura |
| Operación | Sembrar las 25 asignaciones iniciales desde archivo privado |
| PO/Auditoría | Historial de cambios con actor y fecha |

## 3. Goal

Las 25 asignaciones del solicitante quedan visibles y editables en Equipo; una persona desactivada desaparece de las listas activas de Equipo y Personas y del `team-directory.json` publicado (verificable por revisión/hash), y puede reactivarse sin pérdida.

## 4. Scope

Included:

- Pestaña **Proyectos** en `/dashboard/equipo/` (tabla #, Usuario, Correo, Proyectos; búsqueda; filtro por proyecto; drawer de edición).
- Campo `projects: [{project, apps[]}]` y campo `active` en el registro de persona del estado `people.v1`; acciones `person.projects` y `person.active`.
- Columna + filtro Proyectos y filtro "Mostrar: Activas/Desactivadas/Todas" en el grid de Personas de Equipo; efecto equivalente en la vista completa `/dashboard/people`.
- Exclusión de personas `active=false` en la proyección publicada a V4 (sin cambio de esquema).
- Seed único `scripts/seed-people-projects.mjs` desde `data/people-projects-seed.json` (privado) + ejemplo anonimizado en `deploy/`.
- Manual (`docs/people/equipo.md`) y runbook del seed.

Excluded:

- Publicar proyectos a V4 o cambiar el esquema `team-directory`; borrado físico; escritura a Azure; revocación de cuentas/roles; catálogo CRUD de proyectos; cambios en personas externas.

## 5. Requirements (Functional)

- REQ-001: Cuando un usuario con sesión abre la pestaña Proyectos, el sistema mostrará la tabla #, Usuario, Correo, Proyectos de personas activas, ordenada alfabéticamente, renderizando `Proyecto` o `Proyecto · App1, App2` y "Sin proyecto" cuando no haya (BR-01, BR-02).
- REQ-002: Cuando un coordinador guarda `person.projects` con revisión vigente y `confirm:true`, el sistema persistirá las asignaciones, incrementará `revision` y registrará historial before/after (BR-06).
- REQ-003: Si la revisión enviada no es la vigente, el sistema responderá 409 sin cambiar estado y la UI conservará la selección ofreciendo actualizar versión.
- REQ-004: Cuando se carga el grid de Personas, el sistema mostrará los proyectos de cada persona como tags y permitirá filtrar por proyecto.
- REQ-005: Cuando un coordinador confirma la desactivación, el sistema marcará `active=false` (tombstone que persiste ante recargas del snapshot), ocultará a la persona de las listas activas de ambas vistas y republicará la proyección V4 sin sus membresías, conservando áreas/proyectos/historial (BR-03..BR-05).
- REQ-006: Si la publicación a V4 falla tras un cambio de `active`, el sistema conservará la decisión en People y expondrá el estado "pendiente de aplicar en V4" con reintento (patrón existente).
- REQ-007: Cuando un coordinador reactiva a una persona desde el filtro "Desactivadas", el sistema restaurará su visibilidad con las áreas y proyectos previos y devolverá sus membresías a la proyección.
- REQ-008: El diálogo de desactivación declarará el efecto y lo que NO hace (no revoca cuenta Microsoft ni roles de acceso) antes de confirmar (BR-08).
- REQ-009: Cuando se ejecuta el seed, el sistema asignará proyectos por match exacto de correo (case-insensitive) con entrada de historial, reportará los correos sin match sin crear identidades, y rechazará re-ejecutar sobre personas con proyectos salvo `--force` (BR-07, Q-08).
- REQ-010: Si el estado `people.v1` almacenado no tiene `projects`/`active`, el sistema lo cargará con defaults (`[]`, `true`) sin migración ni error.
- REQ-011: Si el actor no tiene rol `coordinator`, el sistema responderá 403 a `person.projects`/`person.active` y la UI mostrará las acciones deshabilitadas.
- REQ-012: El sistema rechazará asignaciones inválidas: proyecto vacío o duplicado en la misma persona; apps duplicadas se normalizan; límites de longitud coherentes con el directorio (proyecto ≤200, app ≤200, ≤50 asignaciones por persona).

## 6. Requirements (Non-Functional)

| Type | Requirement | Target | Verified In |
|---|---|---|---|
| Performance | NFR-001: render y filtros en cliente al volumen del snapshot | ≤10.000 usuarios sin framework nuevo | CP4 revisión + smoke |
| Security | NFR-002: authz coordinador + origen + confirm + revisión; CSP y cabeceras sin cambios; sin scripts inline | 403/409 por prueba; cabeceras intactas | CP4 suite + revisión |
| Availability | NFR-003: decisión nunca se pierde por fallo de proyección | estado pendiente + reintento | CP4 suite (ESC-05/FA-05) |
| Accessibility | NFR-004: roles ARIA y foco como los componentes existentes | tabla role=table; diálogos aria-labelledby; foco al origen | CP4 revisión manual |
| Privacy | NFR-005: correos reales solo en `data/`/`PEOPLE_*` privados | nada real versionado | CP4 revisión |
| Auditability | NFR-006: todo cambio con actor/fecha/before-after | entradas en `history` | CP4 suite |

## 7. Security Considerations

- [x] Datos sensibles identificados: nombres y correos corporativos (snapshot y seed privados, fuera de git); sin datos nuevos de clientes finales.
- [x] Autorizacion definida: lectura con sesión corporativa; escritura (`person.projects`, `person.active`) solo rol `coordinator` + origen válido + `confirm` + revisión vigente; invitados externos sin acceso a estas rutas.
- [x] Threat model: no se requiere nuevo — no cambia autenticación, ni superficie externa, ni se agregan endpoints públicos; aplican los controles del threat model vigente del módulo People (feature 2026-12-04-guest-access). La desactivación NO es control de acceso (BR-08) y el texto de UI lo declara.
- [x] Sin secretos ni datos reales en esta spec (el seed real vive en `data/`, excluido de git).

## 8. RACI

- Accountable: Product (owner_accountable)
- Responsible: Dev (backend+frontend con IA y harness)
- Consulted: Coordinación (solicitante), QA, Security (sección 7), Operación (seed)
- Informed: Equipo

## 9. Layer Profile

- backend (node-esm)
- frontend (html-css-javascript)

## 10. Risks

| Risk | Impact | Mitigation |
|---|---|---|
| Proyección V4 filtra de más/de menos | alto | ESC-05/06 + regresión ESC-11 + verificación hash/revisión en UI |
| Colisión `enabled` vs `active` | medio | nombres separados; regresión: `enabled` no afecta listas ni proyección |
| Seed re-ejecutado pisa ediciones | medio | guard `--force` (REQ-009) |
| Correos sin match (.com.mx) | medio | reporte del seed revisado en CP4 antes de dar por sembrado |
| Texto libre genera variantes de proyecto | bajo | normalización case-insensitive + autocompletado |

## 11. Test Plan (initial)

| REQ / NFR | How to verify | Type |
|---|---|---|
| REQ-001, REQ-004 | aserciones de render (tabla, tags, filtros) en suite browser de People | integration |
| REQ-002, REQ-003, REQ-012 | pruebas de dominio del store (guardar, 409, validaciones) | unit |
| REQ-005, REQ-007 | pruebas de proyección: desactivar excluye membresías; reactivar las devuelve | integration |
| REQ-006 | proyección que falla → estado pendiente + decisión conservada | unit |
| REQ-008 | texto del diálogo (render) + UAT manual | integration/manual |
| REQ-009 | seed con match/sin match/re-ejecución | unit |
| REQ-010 | carga de estado legado | unit |
| REQ-011 | 403 sin rol coordinator | integration |
| NFR-002 | revisión de cabeceras/CSP + pruebas 403/409 | security review |
| NFR-004 | revisión manual de ARIA/foco | manual |

## 12. Acceptance Criteria

Trazan 1:1 con la historia (AC-01..AC-11 aprobados); cada criterio apunta a la prueba que lo demuestra (se escribe primero, CP3).

| ID | Criterion (Given / When / Then) | REQ | Test (nombre) |
|---|---|---|---|
| AC-001 | Dado un usuario con sesión, cuando abre Proyectos, entonces ve la tabla ordenada con tags según BR-02 y "Sin proyecto" | REQ-001 | `projects tab renders assignments and empty state` |
| AC-002 | Dado un coordinador, cuando guarda proyectos, entonces revision+1, historial y tabla actualizada | REQ-002 | `person.projects saves assignments with history` |
| AC-003 | Dado revisión obsoleta, cuando guarda, entonces 409 y selección conservada | REQ-003 | `person.projects rejects stale revision with 409` |
| AC-004 | Dado el grid de Personas, cuando carga, entonces columna Proyectos y filtro funcional | REQ-004 | `people grid shows projects column and filter` |
| AC-005 | Dado persona con binding y áreas, cuando se desactiva y confirma, entonces desaparece de listas activas y sus membresías salen del team-directory | REQ-005 | `deactivated person is excluded from published team-directory` |
| AC-006 | Dado el filtro Desactivadas, cuando reactiva, entonces vuelve con áreas y proyectos previos y a la proyección | REQ-007 | `reactivated person returns to projection with prior areas` |
| AC-007 | Dado un actor sin coordinator, cuando envía person.projects/person.active, entonces 403 y estado intacto; UI deshabilitada | REQ-011 | `non-coordinator gets 403 on person.projects and person.active` |
| AC-008 | Dado persona desactivada, cuando se recarga el snapshot que la incluye, entonces sigue desactivada | REQ-005 | `tombstone survives directory reload` |
| AC-009 | Dado el seed, cuando se ejecuta, entonces asigna por correo con historial y reporta no-matcheados sin crear identidades | REQ-009 | `seed assigns by email and reports unmatched` |
| AC-010 | Dado estado legado sin campos nuevos, cuando el servicio lee, entonces defaults sin error | REQ-010 | `legacy state loads with defaults` |
| AC-011 | Dado el diálogo de desactivación, cuando se muestra, entonces declara efecto y lo que NO hace (BR-08) | REQ-008 | `deactivate dialog states effect and non-effects` |

## Gate CP2 -> CP3

- [x] Requisitos funcionales y no funcionales con identificador (REQ-/NFR-).
- [x] Seccion de seguridad completada.
- [x] Criterios de aceptacion testeables, cada uno con su prueba nombrada.
- [x] Plan de pruebas inicial enlazado a requisitos.
- [ ] Aprobacion humana del accountable (pendiente).
