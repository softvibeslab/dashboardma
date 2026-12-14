# CP1 — Contexto y necesidades

**Status:** propuesta

## Necesidades

- NEED-01: identificar sólo las áreas que tienen trabajo en el reporte.
- NEED-02: contar con una persona predeterminada cuando no se ha configurado responsable.
- NEED-03: respetar las decisiones manuales y mantener la misma persona en toda la vista compartida.

## Fuentes consultadas

| Fuente | Aporte |
|---|---|
| Reporte enlazado por el usuario, pestaña Tareas, revisión mediante Chrome | Nueve filas de responsables; sólo tres tienen trabajo |
| `discovery-report-template.html:668` | Render de todas las áreas, conteos desde WBS, selector y guardado existentes |
| `assignment-boards.js:92` | Proyección de responsables compartidos por área e ítem |
| `team-directory.js` y `src/people/v4-directory.js` | Áreas y membresías; ausencia de liderazgo global |
| Historia aprobada `2026-12-03-asignacion-responsables-compartida.md`, BR-04 | Definición vigente de líder por reporte |
| `discovery-report.js:115` | Verificación del hash del HTML publicado |

## Límites

La propuesta no define líderes organizacionales nuevos. No rehace el análisis, cambia las tareas generadas ni reemplaza decisiones manuales. Q-01 sigue pendiente de respuesta y el contrato de aprobación.
