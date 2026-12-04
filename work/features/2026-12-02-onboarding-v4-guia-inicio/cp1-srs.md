# SRS (CP1)

**Status:** aprobado (ratificado por el PO el 2026-12-04)
**Feature:** onboarding-v4-guia-inicio
**Owner:** responsable del producto
**Date:** 2026-12-02
**Intake:** `cp0-intake.md`

## 1. Problem

Al entrar a V4, cada persona tiene que descubrir sola qué le toca: preguntas bloqueantes,
criterios por revisar, decisiones o expedientes con bloqueos. Traer un requerimiento de Azure
depende de un modal escondido en la bandeja.

## 2. Users And Needs

| User / Area | Need | Priority |
|---|---|---|
| Integrante con tareas | Ver lo que le toca, priorizado, y llegar en un clic | must |
| Editor sin tareas | Traer un requerimiento de Azure por número o link, con confirmación | must |
| Integrante sin rol editor | Entender por qué no puede importar | must |
| Coordinación | Que lo bloqueante se atienda primero | should |

## 3. Vision

Un acompañante que, desde el login, convierte el estado de cada persona en un siguiente paso
claro y la lleva de un ticket de Azure a un expediente listo para trabajar.

## 4. Needs (Functional)

- NEED-001: Resumir los pendientes del actor, solo de expedientes donde tiene rol.
- NEED-002: Sugerir el siguiente paso con prioridad fija y acceso directo.
- NEED-003: Interpretar un número o un link de Azure y mostrar el resultado.
- NEED-004: Importar con confirmación (botón o «importar»), sin duplicados, y seguir guiando.
- NEED-005: Explicar cada caso de error (sin permiso, link ajeno, sin resultados, Azure caído, límite).

## 5. Needs (Non-Functional)

| Type | Need | Target |
|---|---|---|
| Security | Filtro por rol en el servidor; Azure solo lectura, solo editores, 10/min | pruebas negativas |
| Performance | Estado de la guía | < 500 ms con 200 expedientes |
| Accessibility | Teclado y 390px | sin desbordamiento; foco visible |

## 6. Risks

| Risk | Impact | Likelihood | Mitigation |
|---|---|---|---|
| Recorrer todos los expedientes en cada login | med | low | medición NFR; caché por revisión si hace falta |
| «importar» ambiguo | high | low | solo con un único resultado visible (BR-04) |

## 7. Traceability Matrix

| NEED | Source | Future REQ | Verification |
|---|---|---|---|
| NEED-001 | BR-01, BR-02 | REQ-001 | ESC-01, ESC-04 |
| NEED-002 | BR-01 | REQ-002, REQ-003 | ESC-02, ESC-03, ESC-05 |
| NEED-003 | BR-03 | REQ-004 | ESC-06, ESC-07 |
| NEED-004 | BR-04, BR-05 | REQ-005, REQ-006 | ESC-08, ESC-09 |
| NEED-005 | BR-06, BR-07 | REQ-007 | ESC-10, ESC-11 |

## 8. Human Approval

- [x] Ratificado por el PO. Cita: «ratifico CP1 y CP2» — PO (solicitante, responsable del producto), conversación con el agente (Claude Code), 2026-12-04. Ratificación posterior a la implementación: CP3 a CP5 avanzaron con la historia LISTA, que cubre el mismo alcance.
