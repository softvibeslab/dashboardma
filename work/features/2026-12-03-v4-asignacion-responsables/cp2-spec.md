# Spec (CP2)

**Status:** ratificado
**Ratificación:** Ratificado por el PO el 2026-12-03 en la sesión de Claude Code: «ratifico CP1, CP2 y ADR-011».
**Feature:** v4-asignacion-responsables
**Date:** 2026-12-03
**Historia:** `work/stories/2026-12-03-asignacion-responsables-compartida.md` (LISTA)
**ADR:** `adr-012-assignment-boards.md`

## Requirements

- **REQ-001** (AC-01, AC-08). `GET /dashboard/onboarding-v4/api/assignment-boards/{boardId}`.
  - Errores de acceso:
    - sin sesión: 401 `authentication`;
    - identidad sin alta en V4: 403 `unassigned`;
    - tablero sin manifiesto: 404 `board-not-found`.
  - Respuesta 200 (`Cache-Control: no-store`):
    `{boardId, title, revision, updatedAt, canAssign, areas[], people[], items[]}`.
    - `areas[]`: `{code, label, teamAreaId, teamAreaName, owner}`. Si el área de Equipo ya
      no existe, `teamAreaName` es `null`.
    - `people[]`: `{actorId, name, areaIds}`, todas las personas con membresía, sin correo.
    - `items[]`: `{key, kind, area, owner, lastChange}`.
    - `owner`: `{actorId, name, source: 'area-leader'|'manual', inArea, inDirectory}` o
      `null`.
    - `lastChange`: `{actor, actorName, at}` o `null`.
    - `canAssign` es verdadero solo si el actor está en la lista privada de asignadores.
- **REQ-002** (AC-02, AC-05, AC-06, AC-10, AC-11, AC-12, AC-16).
  `POST /dashboard/onboarding-v4/api/assignment-boards/{boardId}/actions`.
  - Body: `{expectedRevision, clientRequestId, action, areaCode?, itemKey?, actorId}`.
    - `set-area-owner` (`areaCode`, `actorId|null`): asigna o quita la persona del área.
      Afecta a todas las tareas del área y a las preguntas sin cambio manual.
    - `set-item-owner` (`itemKey` de pregunta, `actorId|null`): cambio manual. `null`
      vuelve al líder del área.
  - Orden de validación:
    1. Origin: 403 `origin`.
    2. Sesión: 401 o 403 como en REQ-001.
    3. Asignador: si no está en la lista, 403 `forbidden` «No estás en la lista de
       asignadores de este tablero».
    4. Cuerpo y acción: 400 `invalid-action`.
    5. Área, ítem y persona:
       - área ausente del manifiesto: 400 `area-not-in-board`;
       - ítem ausente: 400 `item-not-in-board`;
       - ítem de tarea: 400 `item-follows-area`;
       - persona que no está en el directorio: 400 `person-not-in-directory`.
    6. Revisión: 409 `stale-revision`.
    7. Recibo: si el contenido es igual, devuelve el resultado previo; si es distinto, 409
       `request-conflict`.
  - Aplica, incrementa la revisión y agrega a la auditoría
    `{type, actor, at, revision, target, before, after}`.
  - Devuelve la vista de REQ-001.
- **REQ-003** (AC-09, AC-13, AC-15). Lectura del manifiesto y de la lista de asignadores.
  - Manifiesto: `manifests/{boardId}.json` (esquema
    `onboarding.v4.assignment-board-manifest.v1`, a lo sumo 2 000 ítems y 100 áreas).
  - Lista de asignadores: `access/{boardId}.json` (`{schema, assigners}`).
  - Se leen en cada petición, de solo lectura y validados. Si son inválidos: 503
    `board-config-invalid`.
  - La API nunca escribe en ellos ni en el directorio.
- **REQ-004** (AC-03, AC-14, AC-16). Cálculo del dueño efectivo según ADR-012 §4–5.
  - `inArea` compara la membresía del actor con el `teamAreaId` del área del ítem.
  - `inDirectory: false` si el actor ya no tiene membresía en el directorio.
- **REQ-005** (AC-01..AC-08, en el reporte SFA). La página llama a la API con
  `credentials: 'same-origin'`.
  - #tareas, tarjeta «Responsables por área»:
    - una fila por área: área WBS, área de Equipo, selector de persona (las del área
      primero), número de tareas y de subtareas, y último cambio;
    - la columna «Persona» del WBS y el KPI «Subtareas con persona» salen del tablero;
    - el filtro existente de persona sigue funcionando.
  - #bloqueantes: cada tarjeta lleva «Responsable interno» con un selector y la marca «líder
    del área» o «cambiado», más «Volver al líder». Se agrega el filtro «Responsable»
    (incluido «Sin responsable»).
  - Sin `canAssign`: selectores deshabilitados con el texto «Solo lectura: no estás en la
    lista de asignadores de este tablero».
  - Si la API falla: el reporte completo sigue funcionando y las asignaciones dicen «No
    disponible», con un botón «Reintentar».
  - 409 `stale-revision`: recarga el tablero y avisa «Alguien actualizó las asignaciones;
    revisa y vuelve a intentar».
  - Mensajes en un contenedor `aria-live="polite"`.
- **REQ-006** (BR-05, Q-05). `build.py` genera `assignment-board.sfa-rutas-2026.json`
  (manifiesto) junto con `index.html`.
  - Mapa de áreas:
    - PM → `product`
    - UX → `808175d3-c8ef-46eb-85f9-fa7587c44e38` (UX/UI)
    - IN → `devops`
    - DA → `data`
    - BE → `backend`
    - FE → `frontend`
    - AN → `mobile`
    - QA → `qa`
    - SE → `security`
  - Ítems: las 16 preguntas con su área (tabla de la sección 17 del expediente) y las 140
    filas del WBS.
  - La columna `Persona (manual)` del markdown deja de leerse en el reporte.

## Non-Functional Requirements

| ID | Requisito | Verificación |
|---|---|---|
| NFR-01 | GET del tablero SFA (156 ítems, 11 personas) en menos de 300 ms | prueba HTTP con fixture del tamaño real |
| NFR-02 | 100 % de las acciones auditadas con `before` y `after` | aserciones en las pruebas de acciones |
| NFR-03 | `no-store`, Origin y permisos en el servidor | pruebas HTTP de 401, 403 y Origin |
| NFR-04 | Selectores con `<label>`, operables por teclado y mensajes en `aria-live` | prueba de navegador del reporte |
| NFR-05 | Dos acciones concurrentes: una gana y la otra recibe 409, sin pérdida | prueba concurrente |
| NFR-06 | La respuesta no incluye correos | aserción sobre el JSON |

## Security Considerations

- Los permisos los decide el servidor: la lista privada de asignadores. El rol `editor` no
  basta.
- POST con Origin exacto (`publicOrigin`). La sesión es la existente, sin tokens nuevos.
- El manifiesto, la lista de asignadores y el directorio son de solo lectura para la API.
- Datos personales: solo nombre y áreas. Los ids de actor pueden ser correos, por eso la
  lista de asignadores y las identidades no se versionan.
- Alta de Álvaro e Iván: identidad V4 sin roles. Solo pueden leer el tablero y, Álvaro,
  asignar. No pueden editar expedientes.

## RACI

| Rol | R | A | C | I |
|---|---|---|---|---|
| Responsable del producto (PO) | | x | | |
| Agente con el harness | x | | | |
| Operación (despliegue V4, identidades) | x | | | x |
| Asignadores (UAT ESC-14) | x | | x | |

## Layer Profile

Backend V4 (`src/onboarding-v4/assignment-boards.js` nuevo y rutas en `server.js`), el
reporte SFA (`template.html`, `build.py`) y la operación (receta web de V4).

Comandos: `npm run check:v4`, `npm run test:v4` y una prueba de navegador del reporte con
Chrome.

## Acceptance Criteria → Test

| AC | Test |
|---|---|
| AC-01 | `board_assignment_is_shared_across_users` |
| AC-02, AC-03 | `question_owner_defaults_to_area_leader_and_is_editable` |
| AC-04 | `blockers_filter_by_owner_including_unassigned` (navegador) |
| AC-05 | `area_owner_assigns_every_task_of_the_area` |
| AC-06 | `changing_or_clearing_area_owner_reassigns_all_tasks` |
| AC-07 | `assignment_requires_listed_assigner` |
| AC-08 | `assignments_require_session_and_degrade_gracefully` (HTTP + navegador) |
| AC-09, AC-13 | `assignment_rejects_unknown_person_or_item` |
| AC-10 | `assignment_rejects_stale_revision` |
| AC-11 | `assignment_is_idempotent_per_request` |
| AC-12 | `assignment_changes_are_audited` |
| AC-14 | `assignment_survives_directory_change_and_is_flagged` |
| AC-15 | `assignment_never_writes_directory_or_manifest` |
| AC-16 | `manual_question_owner_survives_area_leader_change` |
| ESC-14 | UAT manual con DS-05 |

## Human Approval

- [x] Ratificado (incluye ADR-012): ver encabezado.

## Gate CP2 -> CP3

- [x] Requisitos funcionales y no funcionales con identificador.
- [x] Sección de seguridad completada.
- [x] Cada criterio de aceptación con su prueba nombrada.
- [x] Plan de pruebas enlazado a requisitos.
- [x] Aprobación humana del accountable.
