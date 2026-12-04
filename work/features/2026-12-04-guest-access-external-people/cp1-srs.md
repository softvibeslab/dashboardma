# SRS (CP1)

**Status:** approved
**Feature:** `guest-access-external-people`
**Owner:** Product (Rogelio García, PO)
**Date:** 2026-12-04
**Intake:** `cp0-intake.md`
**Historia:** `../../stories/2026-12-01-personas-foraneas-acceso-invitado.md` (LISTA, v2 aprobada)

> Software Requirements Specification. Salida de CP1. Requiere aprobacion humana antes de CP2.

## 1. Problem

El enriquecimiento de requerimientos del onboarding V4 depende de respuestas de especialistas que no pertenecen al tenant Azure de la organización (personal del cliente, consultores). Hoy no pueden entrar al dashboard (todo exige SSO Microsoft) ni figurar como responsables (las identidades solo proceden de Azure), así que sus respuestas llegan por correo o chat, fuera del expediente, sin trazabilidad ni estado.

## 2. Users And Needs

| User / Area | Need | Priority |
|---|---|---|
| Coordinador del equipo | Dar de alta personas foráneas, asignarles áreas y controlar su acceso (crear, renovar, revocar) sin tocar Azure | must |
| Persona foránea (invitado) | Entrar con un solo link, sin cuenta ni instalación, y ver/atender únicamente sus preguntas asignadas | must |
| Miembro interno del equipo | Ver las respuestas del invitado dentro del expediente, atribuidas y marcadas como de invitado, para confirmarlas | must |
| Seguridad / Product | Garantizar que un invitado jamás accede a contenido no asignado ni a datos internos (correos, otros requerimientos) | must |

## 3. Vision

Cualquier especialista externo participa en el enriquecimiento de un requerimiento abriendo un link temporal que le muestra exactamente su trabajo pendiente — nada más — y sus aportes quedan trazados en el expediente como los de cualquier miembro, con confirmación interna.

## 4. Needs (Functional)

- NEED-001: Gestionar personas foráneas (alta, edición, desactivación) en la vista de Personas, distinguidas de las identidades Azure.
- NEED-002: Asignar áreas a personas foráneas con el mismo mecanismo que a las personas Azure, y que queden asignables como responsables de preguntas en V4.
- NEED-003: Generar, renovar y revocar un link de acceso con token por persona foránea, con vigencia limitada y un solo link vigente.
- NEED-004: Permitir al invitado entrar con su link sin SSO y ver únicamente los requerimientos y preguntas asignados a su persona o a sus áreas, con contexto mínimo citado.
- NEED-005: Permitir al invitado responder sus preguntas como borrador atribuido a su identidad externa, con confirmación reservada al equipo interno.
- NEED-006: Negar y auditar todo acceso del invitado fuera de su alcance; página única de acceso inválido sin fuga de información.
- NEED-007: Registrar en el historial todas las operaciones sobre foráneos y links (quién, qué, cuándo).

## 5. Needs (Non-Functional)

| Type | Need | Target |
|---|---|---|
| Security | Token y sesión de invitado resistentes a robo y fuerza bruta | Token ≥256 bits CSPRNG, solo hash en reposo, comparación en tiempo constante; cookie HttpOnly+Secure+SameSite con Path restringido; rate-limit ≤10 canjes/min por IP (NFR-01/02/06 de la historia) |
| Security | Superficie de invitado aislada de las APIs internas | Denegación por defecto; ningún handler compartido con coordinación (NFR-03) |
| Privacy | Sin exposición de identidades internas al invitado | Nombres sin correos; nunca el directorio completo (NFR-05, Q-07) |
| Auditability | Operaciones trazables | 100 % de operaciones de foráneos/links en history con actor y timestamp (NFR-04) |
| Accessibility | Vistas nuevas al nivel de las existentes | Roles ARIA, foco, mensajes aria-live (NFR-07) |
| Availability | Pérdida de sesión tolerable | El invitado recupera acceso reabriendo su link vigente (RSK-005 aceptado) |

## 6. Risks

| Risk | Impact | Likelihood | Mitigation |
|---|---|---|---|
| Relajar la invariante "solo Azure" del People store | high | med | RSK-001: tipo `kind: external` explícito + regresión (risk-register.md) |
| Romper el contrato team-directory People→V4 | high | med | RSK-002: ADR + directorio v2 compatible (CP2) |
| Superficie pública de canje de token | high | med | RSK-003: NFR de seguridad + revisión security en CP4 |
| Fuga del link compartido | med | med | RSK-004: vigencia 7 días, revocación, nota operativa |

## 7. Traceability Matrix

| NEED | Source (CP0) | Future REQ (CP2) | Verification |
|---|---|---|---|
| NEED-001 | Historia AC-01, AC-02, BR-01 | REQ-001 | ESC-01, ESC-02 |
| NEED-002 | Historia AC-03, AC-09, Q-05 | REQ-002 | ESC-03 |
| NEED-003 | Historia AC-04, AC-08, BR-03, BR-04 | REQ-003 | ESC-04, ESC-08 |
| NEED-004 | Historia AC-05, AC-06, BR-02, Q-02 | REQ-004 | ESC-05, ESC-06 |
| NEED-005 | Historia AC-10, BR-07, Q-01 | REQ-005 | ESC-09 |
| NEED-006 | Historia AC-07, AC-11, BR-05 | REQ-006 | ESC-07, ESC-10 |
| NEED-007 | Historia BR-06, NFR-04 | REQ-007 | ESC-01, ESC-04 (history) |

## 8. Human Approval

- [x] Problema y necesidades validados con accountable.
- Approved by: Rogelio García (PO) — Date: 2026-12-04
- Cita textual: "si apruebo sigue con todo" — chat de la sesión, 2026-12-04 (aprueba CP1 y CP2 y autoriza continuar el ciclo).

## Gate CP1 -> CP2

- [x] Problema escrito sin solucion.
- [x] Necesidades funcionales y no funcionales listadas.
- [x] Riesgos visibles.
- [x] Matriz de trazabilidad iniciada.
- [x] Aprobacion humana registrada.
