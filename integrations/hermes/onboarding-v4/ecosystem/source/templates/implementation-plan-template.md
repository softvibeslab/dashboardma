# Implementation Plan Template (CP3)

**Status:** draft  
**Feature:** `<feature-name>`  
**Owner:** `<owner>`  
**Date:** `<yyyy-mm-dd>`  
**Spec:** `<link a la spec CP2>`

> Salida de CP3. La SPEC debe estar aprobada antes de llenar este plan.

## 1. Tasks By Team

| Layer | Task | Owner | Depends On | Estimate |
|---|---|---|---|---|
| backend | `<task>` | `<role>` | `<task-id>` | `<size>` |
| frontend | `<task>` | `<role>` | `<task-id>` | `<size>` |

## 1b. Test-First Pairs (TDD)

Cada comportamiento es un par: la prueba primero y luego la implementacion
(`rules-neutral/workflow-tdd.md`). Comando: `verification.test_cmd` del perfil local.

| ID | AC / REQ | Tarea | Hecha cuando |
|---|---|---|---|
| T01-test | AC-001 | `<escribir prueba de ...>` | `<comando>` FALLA con `<razon esperada>` |
| T01-impl | AC-001 | `<implementar ...>` | `<comando>` PASA y la suite sigue en verde |

## 2. Contracts

| Contract | Producer | Consumer | Version | Status |
|---|---|---|---|---|
| `<api_contract>` | `<layer>` | `<layer>` | `<vX>` | `<draft/agreed>` |

## 3. Repo Paths (spec <-> codigo)

Enlaza cada capa activa con las rutas reales del repo. Así el agente sabe dónde tocar
código y qué gate aplica por carpeta. Usa las reglas de capa disponibles en tu
IDE/copilot; Cursor es solo uno de los adaptadores posibles. Incluye una fila por capa de
`active_layers`; las rutas son las de TU stack y el marco no las prescribe.

| Layer | Repo | Path(s) | Runtime |
|---|---|---|---|
| `<capa-1>` | `<repo>` | `<rutas del modulo en tu repo>` | `<de runtime.<capa-1>>` |
| `<capa-2>` | `<repo>` | `<rutas>` | `<de runtime.<capa-2>>` |

## 4. Branch Strategy

- Base branch: `<branch>`
- Feature branch: `<feature/...>`
- Merge policy: `<squash | merge | rebase>`
- Release target: `<version o sprint>`

## 5. Expected Evidence

| Gate | Evidence | Where |
|---|---|---|
| `<gate>` | `<test report / screenshot / log>` | `<ubicacion>` |

## 6. Gates (from LAYER_PROFILE)

- [ ] `<required_gate-1>`
- [ ] `<required_gate-2>`
- [ ] trust5

## 7. Observability

- Logs: `<que se loguea, sin datos privados>`
- Metrics: `<metrica y umbral>`
- Alerts: `<condicion -> destino>`

## 8. Rollback Plan

`<como se revierte si CP4 falla en produccion o staging>`

## Gate CP3 -> CP4

- [ ] Tareas por capa con owner y dependencias.
- [ ] Cada criterio de aceptacion tiene su par test -> implementacion.
- [ ] Contratos acordados y versionados.
- [ ] Branch y release target definidos.
- [ ] Evidencia esperada declarada por gate.
- [ ] Rollback descrito.
