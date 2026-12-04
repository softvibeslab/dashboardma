# Feature: Equipo — pestaña Proyectos y desactivación de personas

**Historia:** `../../stories/2026-12-04-equipo-proyectos-y-desactivacion.md` (HU-equipo-proyectos-01 v1, LISTA)
**Carril:** Contrato CP0-CP5

Pestaña **Proyectos** en `/dashboard/equipo/` (tabla #, Usuario, Correo, Proyectos con edición),
columna y filtro de proyectos en el grid de Personas, y **desactivar/reactivar** personas (baja
lógica `active`, ADR-001) con exclusión de la proyección publicada a V4.

## Estado

| Checkpoint | Artefacto | Estado |
|---|---|---|
| CP0 Intake | `cp0-intake.md` | in-review |
| CP1 SRS | `cp1-srs.md` | in-review |
| CP2 Spec | `cp2-spec.md` + `adr-001-active-tombstone-y-projects-en-people.md` | in-review |
| CP3 Plan | `cp3-implementation-plan.md` | pendiente |
| CP4 Validación | `cp4-validation.md` | pendiente |
| CP5 Cierre | `cp5-closure.md` | pendiente |

Diseño aprobado con la historia v1: `design/wireframes.md`, `design/flujo.md`.
Seed operativo privado (fuera de git): `data/people-projects-seed.json`.
