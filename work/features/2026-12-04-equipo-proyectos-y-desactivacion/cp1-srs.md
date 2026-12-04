# SRS (CP1)

**Status:** in-review (pendiente de aprobación del PO)
**Feature:** equipo-proyectos-y-desactivacion
**Owner:** Product (owner_accountable)
**Date:** 2026-12-04
**Intake:** `cp0-intake.md`

> Software Requirements Specification. Salida de CP1. Requiere aprobacion humana antes de CP2.

## 1. Problem

La coordinación no tiene en el dashboard la asignación persona→proyecto/app del equipo (vive en hojas sueltas), y las personas que ya no participan siguen apareciendo en todas las listas y recibiendo preguntas del onboarding V4, porque toda identidad del snapshot Azure se muestra siempre y no existe baja lógica.

## 2. Users And Needs

| User / Area | Need | Priority |
|---|---|---|
| Coordinación | Ver y mantener en qué proyectos/apps trabaja cada persona | must |
| Coordinación | Retirar de listas y de V4 a quien ya no participa, de forma reversible | must |
| Miembro interno | Consultar proyectos del equipo sin poder editarlos | should |
| Operación | Cargar una sola vez las 25 asignaciones existentes sin captura manual | should |
| PO/Auditoría | Rastrear quién cambió proyectos o estado y cuándo | must |

## 3. Vision

Equipo es el lugar único donde coordinación ve y mantiene áreas, proyectos y vigencia de cada persona; lo que V4 consume refleja solo a las personas activas.

## 4. Needs (Functional)

- NEED-001: Consultar por persona sus proyectos con apps, con búsqueda y filtro por proyecto (pestaña Proyectos y grid de Personas).
- NEED-002: Editar las asignaciones proyecto·apps de una persona con control de concurrencia y auditoría.
- NEED-003: Desactivar una persona (baja lógica reversible) con confirmación explícita del efecto.
- NEED-004: Excluir a las personas desactivadas de las listas activas de ambas vistas (Equipo y Personas) y de la proyección publicada a V4, conservando su historial.
- NEED-005: Reactivar a una persona recuperando áreas y proyectos previos.
- NEED-006: Sembrar las asignaciones iniciales por correo desde un archivo privado, reportando los no-matcheados.
- NEED-007: Cargar estados `people.v1` previos sin migración manual.

## 5. Needs (Non-Functional)

| Type | Need | Target |
|---|---|---|
| Performance | Render y filtros en cliente con el volumen del snapshot | hasta 10.000 usuarios (límite ya validado por el server) sin framework nuevo |
| Availability | Fallo al republicar a V4 no pierde la decisión | patrón existente "pendiente de aplicar en V4" + reintento |
| Security | Escritura solo coordinador, origen válido, confirm y revisión vigente; sin cambios de CSP | 403/409 verificados por prueba; cabeceras intactas |
| Accessibility | Nuevos componentes con los mismos roles ARIA y manejo de foco que los existentes | tabla role=table, diálogos aria-labelledby, foco al origen |
| Privacy | Correos reales solo en archivos privados (`data/`, `PEOPLE_*`) | ningún correo real versionado en git |
| Auditability | Todo cambio con actor, fecha, before/after | entradas en `history` |

## 6. Risks

| Risk | Impact | Likelihood | Mitigation |
|---|---|---|---|
| Filtrado de proyección V4 incorrecto (de más o de menos) | high | low | ESC-05/06/11; verificación de hash/revisión existente en UI |
| Colisión semántica `enabled` vs `active` | med | med | nombres/docs separados; prueba de regresión de que `enabled` no afecta proyección |
| Seed pisa ediciones manuales si se re-ejecuta | med | med | el script rechaza personas con proyectos salvo `--force` (Q-08) |
| Correos del seed sin match en snapshot (3 dominios .com.mx) | med | low | reporte previo a escribir; revisión en CP4 |
| Variantes de nombre de proyecto por texto libre | low | med | comparación normalizada en mayúsculas/minúsculas; autocompletado |
| Rama activa con trabajo en curso ajeno | med | med | cambios acotados a `src/people/`, `public/equipo/`, `public/people/`, `test/`, `scripts/`; commit/branch lo decide el usuario |

## 7. Traceability Matrix

| NEED | Source (CP0) | Future REQ (CP2) | Verification |
|---|---|---|---|
| NEED-001 | Tabla del solicitante; historia AC-01, AC-04 | REQ-001, REQ-004 | ESC-01, ESC-04 |
| NEED-002 | Historia AC-02, AC-03 | REQ-002, REQ-003 | ESC-02, ESC-03 |
| NEED-003 | Historia AC-05, AC-11 | REQ-005, REQ-008 | ESC-05 |
| NEED-004 | Historia AC-05, AC-08; Q-03 | REQ-005, REQ-006 | ESC-05, ESC-08 |
| NEED-005 | Historia AC-06 | REQ-007 | ESC-06 |
| NEED-006 | Historia AC-09; seed privado | REQ-009 | ESC-09 |
| NEED-007 | Historia AC-10 | REQ-010 | ESC-10 |

## 8. Human Approval

- [ ] Problema y necesidades validados con accountable.
- Approved by: Pendiente — Date: -
- Nota: el contenido proviene íntegro de la historia HU-equipo-proyectos-01 v1 ya aprobada; este checkpoint requiere su propia aprobación explícita del PO.

## Gate CP1 -> CP2

- [x] Problema escrito sin solucion.
- [x] Necesidades funcionales y no funcionales listadas.
- [x] Riesgos visibles.
- [x] Matriz de trazabilidad iniciada.
- [ ] Aprobacion humana registrada (pendiente).
