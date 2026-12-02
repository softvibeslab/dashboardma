# Validation Report Template (CP4)

**Status:** draft  
**Feature:** `<feature-name>`  
**Owner:** `<owner>`  
**Date:** `<yyyy-mm-dd>`  
**Plan:** `<link al implementation plan CP3>`

> Salida de CP4. Valida pruebas, seguridad, evidencia y TRUST 5 antes de cerrar.

## 1. Test Results

| Suite | Type | Result | Coverage / Notes |
|---|---|---|---|
| `<suite>` | `<unit/integration/e2e/manual>` | `<pass/fail/blocked>` | `<dato>` |

### Evidencia TDD (RED -> GREEN)

Salida observada por cada par del plan CP3. `verify-governance --feature <carpeta> --strict`
exige al menos una fila RED y una GREEN llenas, o `Excepcion TDD: <tipo> - <razon>` (tipo spike|visual|config|docs|datos|ops; si hay codigo productivo, RED -> GREEN).

| Tarea | Fase | Comando | Resultado observado |
|---|---|---|---|
| T01 | RED | `<comando>` | `<resumen de la salida que falla>` |
| T01 | GREEN | `<comando>` | `<resumen de la salida que pasa>` |

## 2. Findings

| ID | Severity | Description | Status |
|---|---|---|---|
| FND-001 | `<high/med/low>` | `<hallazgo>` | `<open/fixed/accepted/refuted>` |

Hallazgos serios (high/med): antes de bloquear, un verificador independiente
(`finding-verifier`) intenta refutarlos; solo bloquean los reproducidos o trazados.

## 3. Security Review

- [ ] Sin secretos hardcoded.
- [ ] Inputs validados.
- [ ] Logs sin datos privados.
- [ ] Threat model revisado (`<link>` si aplica).

## 4. TRUST 5

- [ ] Tested
- [ ] Readable
- [ ] Unified
- [ ] Secured
- [ ] Trackable

Detalle en `../core/trust5-checklist.md`.

## 5. Waivers

| Gate / Finding | Reason | Approved By | Expires |
|---|---|---|---|
| `<gate>` | `<por que se acepta el riesgo>` | `<role>` | `<yyyy-mm-dd>` |

## 6. Advance Decision

- Decision: `<advance | block | advance-with-waiver>`
- Decided by: `<role>` — Date: `<yyyy-mm-dd>`

## Gate CP4 -> CP5

- [ ] Resultados de pruebas registrados, con evidencia TDD RED -> GREEN.
- [ ] Hallazgos clasificados por severidad.
- [ ] Seguridad revisada.
- [ ] TRUST 5 completo o waiver aprobado.
- [ ] Decision de avance tomada por accountable.
