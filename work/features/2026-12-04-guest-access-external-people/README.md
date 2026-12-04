# Feature: guest-access-external-people

Iniciada: 2026-12-04

> **SUPERSEDED (2026-12-04):** la feature se cerró con UAT aprobada, pero al integrarse con la
> base de producción V4 (PR #1) el PO decidió conservar la implementación ya desplegada
> (`question-guests.js`, invitación por pregunta con revisión de propuestas) y retirar el
> código de esta. El expediente se conserva como histórico; ver la última fila del
> `decision-log.md`. Mejoras diferenciales (auditoría JSONL, rate limiting, cookie HMAC
> HttpOnly) = candidato a FTD de endurecimiento sobre `question-guests`.

Capas activas: backend,frontend.

**Historia:** `../../stories/2026-12-01-personas-foraneas-acceso-invitado.md` (LISTA, v2 aprobada 2026-12-04)

## Estado

| Checkpoint | Artefacto | Estado |
|---|---|---|
| CP0 Intake | `cp0-intake.md` | Completo |
| CP1 SRS | `cp1-srs.md` | Aprobado (PO, 2026-12-04) |
| CP2 Spec | `cp2-spec.md` + `adr-001-external-actors-directory-v2.md` + `threat-model.md` | Aprobado (PO, 2026-12-04) |
| CP3 Plan/implementación | `cp3-implementation-plan.md` | Completo (12 pares TDD RED→GREEN, código en src/, public/ y test/) |
| CP4 Validación | `cp4-validation.md` + `evidence/uat-esc11.md` | Completo — UAT ESC-11 16/16 PASA; aprobado por el PO (2026-12-04) |
| CP5 Cierre | `cp5-closure.md` | Completo — UAT y D-07 aprobados ("Apruebo el UAT ESC-11 y D-07 — Rogelio García, PO", chat 2026-12-04); commit `a99f94e` |

## Recorrido CP0 -> CP5

- SDD: ../../../docs/spec-driven-development.md
- Guia: ../../../docs/how-to-run-cp0-cp5.md
- CP0-CP5 vs ai-specs: ../../../docs/cp0-cp5-vs-ai-specs.md
- Ejemplo alineado a tu perfil: ../../../examples/feature-notification-preferences/
- Stack guides (CP3 Repo Paths): ../../../examples/stack-guides/

## Validacion

```bash
./install/verify-governance.sh . --feature work/features/2026-12-04-guest-access-external-people --strict
```

En CP3 completa la seccion **Repo Paths** (ver plantilla y ejemplo feature-notification-preferences).
