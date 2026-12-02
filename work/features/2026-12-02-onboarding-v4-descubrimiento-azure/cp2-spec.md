# Spec (CP2)

**Status:** ratificado
**Ratificación:** Ratificado por el PO el 2026-12-02 en la sesión de Claude Code: «sigue», en respuesta directa a «Para empezar el código (CP4) necesito que ratifiques CP1 y CP2, incluido el ADR-010».
**Feature:** onboarding-v4-descubrimiento-azure
**Date:** 2026-12-02
**Historia:** `work/stories/2026-12-02-onboarding-v4-descubrimiento-antes-de-azure.md` (LISTA, v2)
**ADR:** `adr-010-discovery-azure-link.md`

Los criterios aceptados están en las secciones 11–14 de la historia (AC-01..AC-16,
ESC-01..ESC-17, DS-01..DS-06).

## Requirements

- **REQ-001** (AC-01): la vista del caso (`GET /api/cases` y `GET /api/cases/{id}`) expone
  `discovery: true` cuando el caso no tiene ninguna fuente Azure. Es un valor derivado, no
  editable.
  - La interfaz muestra la etiqueta «Descubrimiento · sin Azure» en «Mi trabajo», «Equipo»
    y el detalle, y agrega el filtro «Sin Azure» en el cliente.
- **REQ-002** (AC-06): en `functional-decision` con `decision: 'accept'` sobre un caso con
  `discovery: true`, el `reason` (cita) es obligatorio.
  - Sin cita: 400 `approval-quote-required` «Escribe la cita de aprobación».
  - La cita se guarda en la decisión existente, sin campo nuevo. `return` no cambia (ya
    exige motivo).
- **REQ-003** (AC-07, AC-09..AC-11, AC-13, AC-14, AC-16):
  `POST /api/cases/{id}/azure-link` `{expectedRevision, clientRequestId, workItemId}`.
  1. Solo editor: 403.
  2. Si la lectura de Azure no está disponible: 503 `azure-disabled` «No se puede leer
     Azure ahora; intenta más tarde».
  3. Si el caso ya tiene fuente Azure: 409 `already-linked`.
  4. Si no se cumple `accepted(s)`: 409 `approval-required` «Primero se aprueba el
     análisis».
  5. Lee el work item con el lector existente:
     - inexistente o ilegible: 400 `work-item-not-found`;
     - de otro proyecto: 400 `work-item-foreign`.
  6. Unicidad (ADR-010 §5): 409 `ticket-linked-elsewhere` con `{caseId, title}` del otro
     caso.
  7. Aplica `source-link-discovery` (ADR-010 §1–3): misma versión funcional, aceptación
     vigente y auditoría `source.link-discovery`; luego `chat.sourceChanged`.
  8. Es idempotente por `clientRequestId` con el patrón `mutate`. Si se repite con otro
     contenido: 409 `request-conflict`.
  9. Devuelve la vista del caso.
- **REQ-004** (AC-14): `functionalHash` excluye las fuentes `origin: 'discovery-link'`; la
  entrega y la vista las incluyen. `azure-refresh` no cambia (ADR-010 §4).
- **REQ-005** (AC-08): «Crear en Azure» arma en el cliente la URL
  `https://dev.azure.com/MobileappsAmerica/agileNestCorp/_workitems/create/{Tipo}`.
  - Campos precargados:
    - `[System.Title]` = título;
    - `[System.Description]` = necesidad (recortada) + enlace
      `…/dashboard/onboarding-v4/#case/{id}`;
    - `[System.Tags]` = `Descubrimiento V4`.
  - Selector de tipo Epic, Feature o User Story; por defecto Epic.
  - URL total ≤ 2 000 caracteres: se recorta solo la necesidad.
  - Se abre en una pestaña nueva (`noopener`) y no hace ninguna petición a Azure.
- **REQ-006** (AC-03, AC-05): pestaña «Reporte» compuesta en el cliente desde
  `GET /api/cases/{id}` y `GET /api/cases/{id}/ecosystem/artifacts`, sin endpoint nuevo.
  - Secciones: estado y aprobación (aprobador, fecha y cita), indicadores (preguntas
    bloqueantes abiertas, criterios aceptados de N, escenarios, fuentes), necesidad,
    preguntas bloqueantes, criterios y escenarios, fuentes y artefactos de Ecosistema.
  - Una sección vacía muestra «Sin información». Hereda la autenticación del detalle.
- **REQ-007** (AC-04): «⤓ PDF» con selector de audiencia (Ejecutivos, Comercial, Técnico,
  Completo).
  - Aplica una clase de audiencia y llama a `window.print()` con `@media print`.
  - Las secciones se muestran u ocultan según la tabla W-3 de la historia.
  - Pie con título, «Funcional v{n}» y fecha.
- **REQ-008** (AC-07, AC-16): el panel «Pasar a Azure» se ve solo si `discovery &&
  accepted && editor`.
  - El diálogo «Vincular ID» acepta un número o un link (con el parser de enlaces de
    Azure de la guía).
  - Antes de confirmar muestra «Título · #ID · proyecto», con la búsqueda de solo lectura
    que ya existe.
- **REQ-009** (AC-02, AC-12, AC-15): regresión, sin cambio de contrato.
  - Contexto, análisis y Ecosistema funcionan sin ticket.
  - `import-azure` devuelve el caso vinculado desde Descubrimiento.
  - La guía no ofrece «Pasar a Azure» después de vincular.

## Non-Functional Requirements

| ID | Requisito | Verificación |
|---|---|---|
| NFR-01 | Reporte de un caso con 50 criterios, 50 escenarios y 30 preguntas listo en menos de 2 s | prueba de navegador con fixture grande (T07) |
| NFR-02 | Ninguna escritura en Azure | doble del lector sin métodos de escritura + revisión de código (T03, T06) |
| NFR-03 | Auditoría de la vinculación y de la cita | aserciones HTTP en T02 y T03 |
| NFR-04 | Panel, diálogo y selector operables con teclado, con etiquetas y retorno de foco | prueba de navegador T06/T07 |
| NFR-05 | Reporte y PDF solo con sesión; respuestas `private, no-store` | T07 (401/redirección) |
| NFR-06 | Dos vinculaciones concurrentes del mismo ticket dejan exactamente un vínculo | prueba HTTP concurrente T04 |
| NFR-07 | Compatibilidad: el `functionalHash` de los casos existentes no cambia | prueba de compatibilidad T03 |

## Security Considerations

- Roles validados en el servidor: editor para vincular y aprobador asignado para decidir
  (regla actual). La verificación de Origin en los POST ya existe.
- La lectura de Azure queda restringida al proyecto configurado (política `project`). No hay
  tokens nuevos ni escritura.
- No se puede tomar un ticket ya vinculado a otro caso (409). El mensaje expone solo el
  título y el id del otro caso, que ya son visibles en la bandeja.
- La URL precargada lleva el título y la necesidad hacia Azure, dentro del mismo tenant
  corporativo. No incluye adjuntos ni datos del contexto.

## RACI

| Rol | R | A | C | I |
|---|---|---|---|---|
| Responsable del producto (PO) | | x | | |
| Agente con el harness (backend y frontend V4) | x | | | |
| QA / UAT piloto SFA | x | | x | |
| Operación (despliegue web-only) | x | | | x |

## Layer Profile

Backend V4 (`src/onboarding-v4/`) y frontend V4 (`public/onboarding-v4/`). Comandos:
`npm run check:v4` y `npm run test:v4`.

## Acceptance Criteria → Test

| AC | Test |
|---|---|
| AC-01 | `case_view_marks_discovery_when_no_azure_source` (HTTP) + navegador T06 |
| AC-02 | `discovery_case_context_and_ecosystem_work_without_ticket` (HTTP) |
| AC-03, AC-04 | `report_aggregates_case_data_and_marks_missing_sections`, `report_print_view_filters_sections_by_audience` (navegador) |
| AC-05 | `report_requires_session` (HTTP + navegador) |
| AC-06 | `discovery_accept_requires_approval_quote` (HTTP) |
| AC-07 | `azure_link_rejected_until_case_accepted` (HTTP) + navegador |
| AC-08 | `azure_create_link_prefills_title_description_and_tag` (navegador) |
| AC-09 | `azure_link_attaches_ticket_to_same_case_with_audit` (HTTP) |
| AC-10, AC-11 | `azure_link_rejects_ticket_linked_to_other_case`, `azure_link_rejects_foreign_missing_or_unavailable` (HTTP) |
| AC-12 | `import_azure_returns_case_linked_from_discovery` (HTTP) |
| AC-13 | `azure_link_is_idempotent_per_request` (HTTP) |
| AC-14 | `azure_link_keeps_acceptance_without_reconciliation` (HTTP) |
| AC-15 | `guide_after_link_suggests_enrichment_step` (navegador) |
| AC-16 | `azure_link_forbidden_without_editor_role` (HTTP) |
| ESC-17 | UAT manual con el piloto SFA |

## Human Approval

- [x] Ratificado (incluye ADR-010): ver encabezado.

## Gate CP2 -> CP3

- [x] Requisitos funcionales y no funcionales con identificador.
- [x] Sección de seguridad completada.
- [x] Cada criterio de aceptación con su prueba nombrada.
- [x] Plan de pruebas enlazado a requisitos.
- [x] Aprobación humana del accountable.
