# Spec Template

**Status:** draft  
**Feature:** `<feature-name>`  
**Product:** `<product-name>`  
**Owner:** `<owner>`  
**Date:** `<yyyy-mm-dd>`

## 1. Problem

Describe the business or user problem. Avoid solution language in this section.

## 2. Users And Areas

| User / Area | Need |
|---|---|
| `<role>` | `<need>` |

## 3. Goal

Define a measurable outcome.

## 4. Scope

Included:

- `<item>`

Excluded:

- `<item>`

## 5. Requirements (Functional)

- REQ-001: When `<event>`, the system shall `<behavior>`.
- REQ-002: If `<condition>`, the system shall `<behavior>`.

## 6. Requirements (Non-Functional)

| Type | Requirement | Target | Verified In |
|---|---|---|---|
| Performance | NFR-001: `<latencia/throughput>` | `<objetivo medible>` | `<CP4 suite>` |
| Security | NFR-002: `<authz, datos, transporte>` | `<control>` | `<CP4 review>` |
| Availability | NFR-003: `<requisito>` | `<objetivo>` | `<CP4>` |
| Accessibility | NFR-004: `<requisito>` | `<objetivo>` | `<CP4>` |

## 7. Security Considerations

- [ ] Datos sensibles identificados (que se guarda, donde, quien accede).
- [ ] Autorizacion definida por endpoint/pantalla (quien puede que).
- [ ] Threat model requerido si toca auth, datos sensibles o superficie externa (`threat-model-template.md`).
- [ ] Sin secretos ni datos reales en esta spec.

## 8. RACI

- Accountable: `<role>`
- Responsible: `<roles>`
- Consulted: `<roles>` (incluir Security si aplica seccion 7)
- Informed: `<roles>`

## 9. Layer Profile

Capas activas de esta feature (de `active_layers` del perfil; lista abierta):

- `<backend | frontend | android | ios | maui | data | infra | custom>`

## 10. Risks

| Risk | Impact | Mitigation |
|---|---|---|
| `<risk>` | `<impact>` | `<mitigation>` |

## 11. Test Plan (initial)

| REQ / NFR | How to verify | Type |
|---|---|---|
| REQ-001 | `<prueba>` | `<unit/integration/e2e/manual>` |
| NFR-002 | `<revision/escaneo>` | `<security review>` |

## 12. Acceptance Criteria

Cada criterio es verificable y apunta a la prueba que lo demuestra (se escribe primero en
CP3/implementacion; `rules-neutral/workflow-tdd.md`).

| ID | Criterion (Given / When / Then) | REQ | Test (nombre) |
|---|---|---|---|
| AC-001 | `<dado / cuando / entonces>` | REQ-001 | `<nombre de la prueba>` |

## Gate CP2 -> CP3

- [ ] Requisitos funcionales y no funcionales con identificador (REQ-/NFR-).
- [ ] Seccion de seguridad completada (o N/A justificado).
- [ ] Criterios de aceptacion testeables, cada uno con su prueba nombrada.
- [ ] Plan de pruebas inicial enlazado a requisitos.
- [ ] Aprobacion humana del accountable.

