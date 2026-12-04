# SRS (CP1)

**Status:** aprobado (ratificado por el PO el 2026-12-04)
**Feature:** onboarding-v4-mis-areas
**Owner:** responsable del producto
**Date:** 2026-12-01
**Intake:** `cp0-intake.md`

> Requiere aprobacion humana antes de CP2. La historia asociada ya está LISTA
> (`work/stories/2026-12-01-onboarding-v4-mis-areas.md`, aprobación en su sección 22); la
> ratificación explícita de este SRS por el PO queda registrada abajo cuando ocurra.

## 1. Problem

Una persona nueva entra a V4 autenticada pero sin áreas: las vistas por área no le
funcionan hasta que un coordinator la configura desde Equipo. No puede declarar sus áreas
ni corregirlas por sí misma, y el agente del chat tampoco puede ayudarle con eso.

## 2. Users And Needs

| User / Area | Need | Priority |
|---|---|---|
| Integrante nuevo (con binding) | Elegir sus áreas y principal en su primera sesión | must |
| Integrante existente | Editar sus áreas desde su nombre; cerrar sesión | must |
| Integrante en un expediente | Pedir el cambio de SUS áreas al agente y aplicarlo | should |
| Integrante sin binding | Entender qué le falta (pedir acceso al coordinator) | must |
| Coordinator | Conservar su control actual desde Equipo | must |
| Seguridad | Autoservicio limitado a la propia persona, validado en servidor | must |

## 3. Vision

Cada integrante queda operativo en V4 desde su primera sesión, dueño de sus propias áreas
por UI o vía el agente, sin tocar el modelo de un solo escritor (People) ni los permisos.

## 4. Needs (Functional)

- NEED-001: Detectar la primera sesión (sin membresía ni marca) y ofrecer el asistente de áreas.
- NEED-002: Guardar áreas + principal de la PROPIA persona sin rol coordinator, vía People.
- NEED-003: Recordar el estado del onboarding (completado/pospuesto) en la persona (People).
- NEED-004: Editar las propias áreas desde un menú en el bloque del nombre; cerrar sesión.
- NEED-005: Permitir que el agente proponga el cambio de áreas propias y que el humano lo aplique.
- NEED-006: Informar con claridad al actor sin binding, sin crear personas automáticamente.

## 5. Needs (Non-Functional)

| Type | Need | Target |
|---|---|---|
| Security | Autoservicio solo con binding de sesión; validación en servidor; agente sin ejecución directa | pruebas negativas AC-06/AC-08 |
| Integrity | Un escritor (People), escritura atómica, revisión/confirm; sin éxito falso | AC-09 |
| Stack | Vanilla JS, sin CDN, CSP self, estáticos en lista blanca, `check:v4` | suite |
| Accessibility | Teclado completo; sin desbordamiento a 390px | AC-10 |
| Privacy | Fixtures sintéticos example.com; identidad solo tras SSO | revisión |

## 6. Risks

| Risk | Impact | Likelihood | Mitigation |
|---|---|---|---|
| Acción self mal acotada (editar a terceros) | high | low | Autorización por binding en servidor + prueba negativa dedicada |
| Perfil Hermes inconsistente (lista fija de skills/tools validada por el worker) | med | med | Actualizar profile.json + worker + AGENTS.md juntos; prueba de capacidades |
| Origin/CORS entre bases V4 y People al llamar directo | med | med | Verificar en CP3; fallback aprobado: proxy en V4 (Q-06) |
| WIP sin commitear en la rama | med | med | Coordinar con el flujo de publicación vigente |

## 7. Traceability Matrix

| NEED | Source (CP0) | Future REQ (CP2) | Verification |
|---|---|---|---|
| NEED-001 | Historia §7 flujo 1-2 | REQ-001..002 | ESC-01, ESC-03 |
| NEED-002 | Historia §5, BR-02/BR-04 | REQ-003..004 | ESC-01, ESC-05 |
| NEED-003 | Q-01 aprobada | REQ-005 | ESC-03 |
| NEED-004 | Historia §5, Q-05 | REQ-006..007 | ESC-04 |
| NEED-005 | Historia FA-04, Q-04 | REQ-008..010 | ESC-06, ESC-07 |
| NEED-006 | Q-03 aprobada | REQ-011 | ESC-05, FA-02 |

## 8. Human Approval

- [x] Problema y necesidades validados con accountable: ratificado por el PO el 2026-12-04. Referencia: la historia LISTA ya aprobada cubre
  el mismo alcance (sección 22 del expediente).
- Approved by: PO (solicitante, responsable del producto) — Date: 2026-12-04 — Cita: «ratifico CP1 y CP2» — PO (solicitante, responsable del producto), conversación con el agente (Claude Code), 2026-12-04. Ratificación posterior a la implementación: CP3 a CP5 avanzaron con la historia LISTA, que cubre el mismo alcance.

## Gate CP1 -> CP2

- [x] Problema escrito sin solucion.
- [x] Necesidades funcionales y no funcionales listadas.
- [x] Riesgos visibles.
- [x] Matriz de trazabilidad iniciada.
- [x] Aprobacion humana registrada (ratificación del PO, 2026-12-04).
