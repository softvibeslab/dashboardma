# Risk Register

**Feature:** equipo-proyectos-y-desactivacion
**Owner:** Product (owner_accountable)
**Date:** 2026-12-04

> Riesgo = score Impact x Likelihood. Revisar en CP1, CP3 y CP4.

## Scoring

| Level | Value |
|---|---|
| High | 3 |
| Medium | 2 |
| Low | 1 |

Score = Impact x Likelihood (1-9). Score >= 6 requiere mitigacion antes de avanzar.

## Register

| ID | Risk | Category | Impact | Likelihood | Score | Owner | Mitigation | Status |
|---|---|---|---|---|---|---|---|---|
| RSK-001 | La proyección V4 filtra membresías de más o de menos al desactivar | tech | H | L | 3 | Dev | Pruebas ESC-05/06 + regresión ESC-11; verificación hash/revisión en UI | open |
| RSK-002 | Colisión semántica entre `enabled` (ficha) y `active` (vigencia) | tech | M | M | 4 | Dev | ADR-001; regresión: `enabled` no afecta listas ni proyección | open |
| RSK-003 | Seed re-ejecutado pisa ediciones manuales | data | M | M | 4 | Dev | Guard: rechaza personas con proyectos salvo `--force` (REQ-009) | open |
| RSK-004 | Correos del seed sin match en snapshot (3 con dominio .com.mx) | data | M | L | 2 | Operación | Reporte del seed revisado en CP4 antes de dar por sembrado | open |
| RSK-005 | Texto libre crea variantes de nombre de proyecto | data | L | M | 2 | Dev | Comparación case-insensitive + autocompletado | open |
| RSK-006 | Trabajo en curso ajeno en la rama activa del repo | schedule | M | M | 4 | Usuario | Cambios acotados a src/people, public/equipo, public/people, test, scripts; commit/branch lo decide el usuario | open |
| RSK-007 | Correos reales versionados por error | security | H | L | 3 | Dev | Seed solo en `data/` (git-ignored); ejemplo anonimizado; revisión en CP4/TRUST 5 | open |

## Accepted Risks (Waivers)

| Risk ID | Reason | Approved By | Expires |
|---|---|---|---|
| - | - | - | - |
