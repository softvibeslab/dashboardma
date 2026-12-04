# Decision Log

**Feature:** v4-asignacion-responsables

| ID | Fecha | Decisión | Por qué | Decide |
|---|---|---|---|---|
| D-01 | 2026-12-03 | En `act()` el recibo se revisa antes que la revisión (CP2 REQ-002 los lista al revés) | Si el recibo va después, un reintento idéntico tras un guardado exitoso recibe 409 `stale-revision` y no es idempotente (AC-11). La prueba `assignment_is_idempotent_per_request` lo cubre. Por la misma razón, la validación de la persona va después del recibo (T06, `idempotent_retry_survives_person_leaving_directory`) | PO: ratificado el 2026-12-03, «si a todo» (sesión de Claude Code) |
| D-02 | 2026-12-03 | Riesgo de coordinación: otra sesión preparó `8c4de36` y `c0ad2fe` de V4 en el servidor, sin desplegar | Si se despliegan después sin esta rama, el tablero desaparece de V4 (el almacén queda intacto). Mitigación: al publicar, leer la revisión en producción y fusionar sobre ella; avisar a quien opera esa otra rama | PO / operación |
| D-03 | 2026-12-03 | En el reporte, la búsqueda de texto del WBS incluye el nombre de la persona | REQ-005 pide que «el filtro existente de persona siga funcionando», pero el WBS no tenía filtro de persona; la búsqueda por nombre es lo mínimo que lo cumple. **Decidido:** se agrega además un selector «Persona» en el WBS (con «Sin asignar») | PO: «si a todo», 2026-12-03 |
| D-04 | 2026-12-03 | El gate de la Fase 6 (`cp3-fase6-wbs-asignacion.md`) sigue pidiendo «persona asignada (sección 1)» y la tabla de personas del markdown deja de leerse | REQ-006 retira la columna manual. **Decidido:** se actualiza el texto del gate para que apunte al tablero de V4 | PO: «si a todo», 2026-12-03 |
| D-05 | 2026-12-03 | La tarjeta «Responsables por área» va arriba en #tareas, después de los KPI, y reemplaza «Personas por área» | Es la acción principal pedida; el mapa de calor y el WBS siguen debajo sin cambios | Agente (presentación) |
| D-06 | 2026-12-03 | Commit de la rama y publicación (fusión sobre la versión en producción, reinicio de V4, altas privadas de Álvaro e Iván, manifiesto y lista de asignadores, reporte con respaldo) | Autorizado por el PO | PO: «si a todo», 2026-12-03 |
| D-07 | 2026-12-03 | En la historia, el correo dentro de la cita del PO (Q-01) se reemplazó por «[correo omitido]» antes del commit | Privacidad por defecto: el correo identifica a una persona y no hace falta en Git; el resto de la cita queda textual | Agente (regla de privacidad de gobernanza) |
