# SRS (CP1)

**Status:** ratificado
**Ratificación:** Ratificado por el PO el 2026-12-03 en la sesión de Claude Code: «ratifico CP1, CP2 y ADR-011».
**Feature:** v4-asignacion-responsables
**Date:** 2026-12-03
**Historia:** `work/stories/2026-12-03-asignacion-responsables-compartida.md` (LISTA)

## Problem

Las preguntas y las tareas de un reporte de descubrimiento no tienen responsable visible para
el equipo. El reporte es estático y la columna «Persona» se llena a mano en markdown. Nadie
puede ver, con la misma fuente, quién atiende cada bloqueante ni qué persona lleva cada área,
y no queda rastro de los cambios.

## Needs

- NEED-001: Ver las asignaciones vigentes de un tablero, iguales para cualquier usuario con
  sesión.
- NEED-002: Asignar una persona por área. Todas las tareas y subtareas del área la toman
  automáticamente.
- NEED-003: Cada pregunta toma al líder de su área. Un asignador puede cambiarla por cualquier
  persona de Equipo y volver al líder.
- NEED-004: Solo las personas de Equipo pueden recibir asignaciones, y solo los asignadores
  autorizados pueden asignar.
- NEED-005: Filtrar las preguntas por responsable.
- NEED-006: Trazar cada cambio (quién, cuándo, antes y después).
- NEED-007: Reutilizar el mismo recurso después desde V4 (un identificador de tablero
  genérico).

## Non-Functional Needs

- Lectura en menos de 300 ms con el tablero SFA (NFR-01).
- Auditoría completa (NFR-02).
- `no-store`, verificación de Origin y permisos en el servidor (NFR-03).
- Selectores accesibles por teclado (NFR-04).
- Escritura atómica y serializada (NFR-05).
- Solo id, nombre y áreas de cada persona, sin correo (NFR-06).

## Risks

| Risk | Impact | Mitigation |
|---|---|---|
| La lista de asignadores con identificadores personales termina en Git | high | La lista vive en configuración privada del servidor; el manifiesto en Git solo lleva ítems y áreas (ADR-012 §3) |
| El manifiesto y el reporte se desincronizan | med | `build.py` genera ambos; el despliegue instala los dos con hash verificado |
| La sesión no llega a V4 desde `/dashboard/enrich/sfa/` | med | Cookie con `Path=/dashboard` (verificado en código); request real en CP4; plan B: servir el reporte desde V4 |
| El alta de identidades exige reiniciar V4 | med | Receta web con compuerta, drenado y respaldo; ventana corta |
| Una persona sale de Equipo con asignaciones vivas | low | Se conserva y se marca «Fuera del área en Equipo» (AC-14) |

## Traceability

| Need | Criterios de la historia |
|---|---|
| NEED-001 | AC-01, AC-08 |
| NEED-002 | AC-05, AC-06 |
| NEED-003 | AC-02, AC-03, AC-16 |
| NEED-004 | AC-07, AC-09, AC-13 |
| NEED-005 | AC-04 |
| NEED-006 | AC-10, AC-11, AC-12 |
| NEED-007 | AC-15 y contrato genérico en CP2 |
| Bordes | AC-14 |

## Human Approval

- [x] Ratificado: ver encabezado.

## Gate CP1 -> CP2

- [x] Problema escrito sin solución.
- [x] Necesidades funcionales y no funcionales listadas.
- [x] Riesgos visibles.
- [x] Matriz de trazabilidad.
- [x] Aprobación humana registrada.
