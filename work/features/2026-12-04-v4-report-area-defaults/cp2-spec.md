# CP2 — Responsables de áreas con trabajo

**Status:** propuesto, no aprobado
**Version:** v1
**Date:** 2026-12-04
**Historia:** work/stories/2026-12-04-v4-report-area-defaults.md
**Diseno:** design/wireframe-area-owners.html y design/responsible-area-flow.mmd

## Regla propuesta para revisión

Mostrar el área si tiene al menos una tarea padre o una subtarea. Conservar el responsable elegido para el área; si todavía no hay elección, usar la persona de respaldo solicitada por el usuario, resuelta mediante configuración privada y el directorio.

Esta propuesta adopta la definición BR-04 vigente de líder: responsable asignado al área en el reporte. Q-01 debe confirmarse antes de aprobar. No presume líderes globales inexistentes.

## Requisitos

- **REQ-01 / AC-01:** «Responsables por área» contiene exactamente las áreas para las que existe una fila de `DATA.wbs` con el código correspondiente. Incluye áreas con sólo padres o sólo hojas; excluye 0/0.
- **REQ-02 / AC-02:** un responsable guardado conserva su prioridad, incluso si no coincide con el respaldo. No se copia liderazgo de otro tablero.
- **REQ-03 / AC-03:** un área con trabajo y sin elección previa obtiene como responsable efectivo el actor de respaldo configurado; nombre y pertenencia se resuelven desde Equipo. No se busca por coincidencia de nombre ni se incrustan identidades reales en HTML/código.
- **REQ-04 / AC-04:** la resolución es compartida en servidor. Selector, filas WBS y KPI concuerdan para dos usuarios diferentes. No se crean escrituras o auditorías ficticias por abrir el reporte.
- **REQ-05 / AC-05:** se conserva «Sin asignar» explícito. La ausencia inicial de elección y una eliminación manual son diferentes: se aprovecha la trazabilidad existente para distinguirlas. Las preguntas con responsable manual mantienen su elección.
- **REQ-06 / AC-06:** el filtro de visibilidad afecta únicamente esta tabla. El manifiesto y las áreas de preguntas se conservan; un área con sólo preguntas no aparece como área con tareas ni recibe respaldo por esta regla.
- **REQ-07 / AC-07:** sin trabajo se muestra un estado vacío claro en esa sección, sin selectores de áreas ajenas.
- **REQ-08 / AC-08:** el reporte existente enlazado por el usuario recibe el cambio de presentación sin repetir inferencias ni alterar WBS, criterios, análisis o versiones guardadas. Se conserva la verificación del hash del artefacto original. El mecanismo concreto se registra en ADR antes de implementar.
- **REQ-09 / AC-09:** se conservan sesión, permisos de asignación, Origin, revisión esperada, idempotencia y auditoría de cambios manuales. Las vistas externas para clientes siguen sin personas/asignaciones.
- **REQ-10 / AC-10:** la configuración de respaldo sólo se habilita cuando el actor existe en el directorio; nunca se inventa una identidad. La ausencia de configuración conserva el comportamiento previo.

## Contratos existentes

Se reutilizan GET `/api/assignment-boards/{boardId}` y POST `/api/assignment-boards/{boardId}/actions` y sus permisos. La nueva regla cambia la resolución de `owner`, no necesita una ruta para asignar cada subtarea. Se conservará el significado de las acciones manuales existentes.

El manifiesto debe representar también áreas que sólo tienen tareas padre; su versión actual admite ítems `task`, pero el generador sólo incorpora hojas. La actualización debe conservar claves y asignaciones existentes.

## Criterios y pruebas previstas

| AC | Prueba |
|---|---|
| AC-01, AC-07 | `responsible_areas_include_parent_or_leaf_work_only` |
| AC-02, AC-03 | `configured_owner_precedes_valid_default_owner` |
| AC-04 | `default_owner_is_consistent_for_users_tasks_and_kpis` |
| AC-05 | `explicit_unassignment_and_manual_question_owner_survive_defaults` |
| AC-06 | `question_only_areas_remain_available_without_task_rows` |
| AC-08 | `published_report_assignment_presentation_preserves_stored_content` |
| AC-09 | Regresiones HTTP y navegador de asignaciones y reporte para cliente |
| AC-10 | `invalid_or_absent_default_never_creates_an_identity` |

## Aprobación humana

- [ ] Q-01 respondida.
- [ ] Historia, diseño y CP2 aprobados explícitamente por el PO.

No se ha iniciado implementación. La aprobación se registrará con cita y canal después de presentar esta versión.
