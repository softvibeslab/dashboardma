# Feature: guest-access-external-people

Iniciada: 2026-12-04

Capas activas: backend,frontend.

**Historia:** `../../stories/2026-12-01-personas-foraneas-acceso-invitado.md` (LISTA, v2 aprobada 2026-12-04)

## Estado

| Checkpoint | Artefacto | Estado |
|---|---|---|
| CP0 Intake | `cp0-intake.md` | Completo |
| CP1 SRS | `cp1-srs.md` | Aprobado (PO, 2026-12-04) |
| CP2 Spec | `cp2-spec.md` + `adr-001-external-actors-directory-v2.md` + `threat-model.md` | Aprobado (PO, 2026-12-04) |
| CP3 Plan/implementación | `cp3-implementation-plan.md` | Completo (12 pares TDD RED→GREEN, código en src/, public/ y test/) |
| CP4 Validación | `cp4-validation.md` + `evidence/uat-esc11.md` | Evidencia y UAT ESC-11 ejecutados (16/16 PASA, 15 capturas); pendiente visto bueno citable del PO |
| CP5 Cierre | `cp5-closure.md` | Borrador — cierre técnico y memoria completos; el gate queda abierto hasta el visto bueno citable del PO (UAT + D-07) |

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
