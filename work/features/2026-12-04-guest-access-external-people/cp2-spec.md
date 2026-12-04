# Spec (CP2)

**Status:** approved
**Feature:** `guest-access-external-people`
**Product:** dashboardma (Dashboard MobilityApps)
**Owner:** Product (Rogelio García, PO)
**Date:** 2026-12-04
**Historia:** `../../stories/2026-12-01-personas-foraneas-acceso-invitado.md` (v2 aprobada)
**SRS:** `cp1-srs.md` · **ADR:** `adr-001-external-actors-directory-v2.md` · **Threat model:** `threat-model.md`

## 1. Problem

Especialistas externos al tenant Azure deben participar en el enriquecimiento de requerimientos del onboarding V4, pero no pueden entrar (todo exige SSO) ni figurar como responsables (identidades solo de Azure); sus aportes viven fuera del expediente, sin trazabilidad.

## 2. Users And Areas

| User / Area | Need |
|---|---|
| Coordinador | Alta y control de foráneos y de sus links de acceso |
| Invitado (foráneo) | Entrar con un link y atender solo lo suyo |
| Equipo interno | Recibir respuestas de invitados dentro del expediente, para confirmarlas |
| Seguridad | Superficie de invitado aislada, auditada y con mínimo privilegio |

## 3. Goal

Un invitado pasa de "link recibido" a "respuesta borrador registrada en el expediente" sin intervención de TI/Azure; 0 accesos de invitado a contenido no asignado (verificado por pruebas ESC-05/07/10 y auditoría).

## 4. Scope

Included:

- CRUD acotado de personas externas en Personas/Equipo (alta, edición, desactivación lógica).
- Asignación de áreas a externos; publicación hacia V4 como actores `guest:{uuid}` (directorio v2, ADR-001).
- Generación/renovación/revocación de link con token (7 días, multiuso, un solo link vigente).
- Modo invitado: canje de token por sesión, vista filtrada (solo preguntas asignadas + contexto mínimo), respuesta como borrador.
- Auditoría e historial de todas las operaciones.

Excluded (no-goals del CP0): correos automáticos, escritura a Azure, confirmación por invitados, etapas posteriores al enriquecimiento, chat Hermes para invitados.

## 5. Requirements (Functional)

Trazan 1:1 con los AC de la historia (sección 11), ya aceptados por el PO.

- REQ-001: Cuando un coordinador registra una persona externa (nombre, correo, organización) con confirmación explícita, el sistema la guarda como `kind: external` con registro en history, sin tocar Azure. [AC-01]
- REQ-002: Si el correo ya existe en externos o en el directorio Azure, el sistema rechaza el alta con mensaje claro. [AC-02]
- REQ-003: Cuando se asignan áreas a una persona externa, el sistema las guarda igual que para personas Azure y la publica a V4 como actor externo (directorio v2, ADR-001) sin alterar el contrato de los actores Azure. [AC-03, AC-09]
- REQ-004: Cuando un coordinador genera un link de invitado, el sistema muestra el token una sola vez, guarda solo su hash con expiración de 7 días, y revoca cualquier link anterior de la misma persona. [AC-04, BR-03, BR-04]
- REQ-005: Cuando alguien abre un link vigente, el sistema canjea el token por una sesión de invitado (cookie HttpOnly) y muestra únicamente los requerimientos y preguntas asignados a su persona o a sus áreas, con contexto mínimo citado e identidad etiquetada "Invitado". [AC-05]
- REQ-006: Si el token está expirado, revocado o no existe, el sistema muestra una única página de acceso inválido, sin datos ni distinción de causa. [AC-06]
- REQ-007: Si una sesión de invitado solicita recursos fuera de su alcance (otros cases, Personas, APIs de coordinación), el sistema responde 403 genérico y audita el intento. [AC-07]
- REQ-008: Cuando un coordinador revoca el link, genera uno nuevo o desactiva a la persona, el acceso del invitado termina de inmediato. [AC-08]
- REQ-009: Cuando un invitado responde una pregunta asignada, el sistema guarda la respuesta como borrador atribuido a su identidad externa, pendiente de confirmación interna. [AC-10]

## 6. Requirements (Non-Functional)

| Type | Requirement | Target | Verified In |
|---|---|---|---|
| Security | NFR-001: token CSPRNG ≥256 bits; solo hash (SHA-256+) en reposo; comparación en tiempo constante; nunca en logs ni URLs internas | 0 apariciones del token en claro | ESC-10 / `guest-token-hygiene.test.js` |
| Security | NFR-002: cookie de invitado HttpOnly+Secure+SameSite, Path restringido a la superficie de invitado; vida ≤ vigencia del token | atributos verificados | ESC-10 |
| Security | NFR-003: denegación por defecto; ningún handler compartido con APIs internas; rate-limit ≤10 canjes/min/IP | revisión + prueba | ESC-07 + security review CP4 |
| Privacy | NFR-004: el invitado ve nombres sin correos; nunca el directorio interno | revisión de payloads de la API de invitado | ESC-05 |
| Auditability | NFR-005: 100 % de operaciones de externos/links en history | inspección en pruebas | ESC-01/04/07 |
| Accessibility | NFR-006: vistas nuevas con roles ARIA, foco y aria-live al nivel actual | revisión manual | CP4 |

## 7. Security Considerations

- [x] Datos sensibles identificados: nombre/correo/organización de externos (datos personales); token de acceso (secreto, solo hash); contenido parcial de requerimientos expuesto fuera del SSO.
- [x] Autorizacion por endpoint/pantalla: gestión de externos y links → rol `coordinator`; vista y respuestas de invitado → sesión de invitado limitada a su personId/áreas; todo lo demás → denegado.
- [x] Threat model requerido (toca auth y superficie externa): `threat-model.md` en esta carpeta.
- [x] Sin secretos ni datos reales en esta spec.

## 8. RACI

- Accountable: Product (Rogelio García, PO)
- Responsible: Backend, Frontend
- Consulted: Security (threat model y revisión CP4), responsable técnico (ADR-001)
- Informed: Equipo del onboarding V4

## 9. Layer Profile

- backend
- frontend

## 10. Risks

| Risk | Impact | Mitigation |
|---|---|---|
| RSK-001 invariante "solo Azure" | high | `kind: external` explícito + regresión (risk-register.md) |
| RSK-002 contrato team-directory | high | ADR-001: directorio v2 compatible con v1; regresión de proyección |
| RSK-003 superficie pública de canje | high | NFR-001..003 + security review CP4 |
| RSK-004 fuga del link | med | 7 días, un link vigente, revocación, nota operativa |

## 11. Test Plan (initial)

| REQ / NFR | How to verify | Type |
|---|---|---|
| REQ-001/002 | `external-person-create.test.js`, `external-person-duplicate.test.js` | integration |
| REQ-003 | `external-person-areas.test.js` (incluye regresión de proyección v1) | integration |
| REQ-004 | `guest-invite-token.test.js` | integration |
| REQ-005 | `guest-view-browser.test.js` | e2e |
| REQ-006 | `guest-token-invalid.test.js` | integration |
| REQ-007 / NFR-003 | `guest-scope-denied.test.js` | integration |
| REQ-008 | `guest-revoke.test.js` | integration |
| REQ-009 | `guest-answer-draft.test.js` | integration |
| NFR-001/002 | `guest-token-hygiene.test.js` | integration |
| NFR-004/005/006 | revisión de payloads + accesibilidad + UAT ESC-11 | manual / security review |

Datos de prueba: DS-01..DS-05 de la historia (validados por el PO). Comandos del perfil: `npm run test:v4`, `npm run check:v4`.

## 12. Acceptance Criteria

Los criterios canónicos son los AC-01..AC-11 de la historia (aceptados). Mapa:

| ID | Criterion (resumen) | REQ | Test (nombre) |
|---|---|---|---|
| AC-01 | Alta de externa sin tocar Azure | REQ-001 | external-person-create.test.js |
| AC-02 | Correo duplicado rechazado | REQ-002 | external-person-duplicate.test.js |
| AC-03 | Áreas asignadas y disponible en V4 | REQ-003 | external-person-areas.test.js |
| AC-04 | Link mostrado una vez; hash en reposo | REQ-004 | guest-invite-token.test.js |
| AC-05 | Invitado ve solo lo asignado | REQ-005 | guest-view-browser.test.js |
| AC-06 | Token inválido → página única | REQ-006 | guest-token-invalid.test.js |
| AC-07 | Fuera de alcance → 403 auditado | REQ-007 | guest-scope-denied.test.js |
| AC-08 | Revocación inmediata | REQ-008 | guest-revoke.test.js |
| AC-09 | Proyección Azure intacta | REQ-003 | external-person-areas.test.js |
| AC-10 | Respuesta borrador atribuida | REQ-009 | guest-answer-draft.test.js |
| AC-11 | Higiene de token y cookie | NFR-001/002 | guest-token-hygiene.test.js |

## Gate CP2 -> CP3

- [x] Requisitos funcionales y no funcionales con identificador (REQ-/NFR-).
- [x] Seccion de seguridad completada.
- [x] Criterios de aceptacion testeables, cada uno con su prueba nombrada.
- [x] Plan de pruebas inicial enlazado a requisitos.
- [x] Aprobacion humana del accountable — Rogelio García (PO), 2026-12-04, cita: "si apruebo sigue con todo" (chat de la sesión; incluye ADR-001 y threat model).
