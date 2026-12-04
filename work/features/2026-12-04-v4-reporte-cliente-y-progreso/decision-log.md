# Decision Log

**Feature:** v4-reporte-cliente-y-progreso

| ID | Fecha | Decisión | Por qué | Decide |
|---|---|---|---|---|
| D-01 | 2026-12-04 | Alcance v2: tablero en el reporte, popup al importar y link externo. Se descartan la URL `/onboarding-v4/reporte/` y la etapa de WBS aparte | Ya publicado por `2026-12-03-v4-reporte-descubrimiento` | PO: «si hazlo y ya implementalo y publicalo» |
| D-02 | 2026-12-04 | Link externo según ADR-013; anula para este caso el «nunca público sin sesión» de la feature anterior | Decisión 1 del PO del 2026-12-03 | PO (mismo mensaje) |
| D-03 | 2026-12-04 | El cliente ve Resumen, Tareas sin personas ni horas, Criterios y pruebas, Fases y Documento; 14 días por defecto, máximo 90; lista privada para compartir con las mismas personas que asignan | Recomendaciones Q-04, Q-06 y Q-07 | PO (mismo mensaje) |
| D-04 | 2026-12-04 | El popup no reintenta etapas fallidas del enriquecimiento; ofrece «Ir al caso», donde ya existe la reanudación. Sí reintenta el reporte | Evita duplicar la lógica de reanudación de jobs | Agente (registrado en la historia, sección 5) |
| D-05 | 2026-12-04 | Tableros por reporte sin acceso propio usan `access/_default.json` (privado). Arranque con la lista de asignadores del tablero SFA | Q-06; sin esto nadie podría asignar en los reportes nuevos | PO (recomendación aprobada) |
| D-06 | 2026-12-04 | En producción se encienden `flag.enabled` y `discoveryReport.auto` de la configuración de enriquecimiento | Decisión 2 del PO («automáticamente al importar») | PO (Q-09, mismo mensaje) |
