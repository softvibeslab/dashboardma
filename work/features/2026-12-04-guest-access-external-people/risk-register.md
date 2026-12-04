# Risk Register

**Feature:** `guest-access-external-people`
**Owner:** Product (Rogelio García, PO)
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
| RSK-001 | Relajar la invariante "identidades solo de Azure" del People store abre huecos en validaciones que hoy la asumen | tech | H | M | 6 | Backend | Tipo `kind: external` explícito; revisar cada consumidor del store; regresión sobre `person.save` y proyección | open |
| RSK-002 | Extender el contrato `team-directory` (v2 con actores externos) rompe la publicación People→V4 para todo el equipo | dependency | H | M | 6 | Backend | ADR en CP2 antes de CP3; compatibilidad con v1; pruebas de regresión de proyección (ESC-03/AC-09) | open |
| RSK-003 | Superficie pública nueva (canje de token) expuesta a internet sin SSO | security | H | M | 6 | Seguridad | NFR-01..03 y NFR-06 de la historia (token ≥256 bits hasheado, cookie HttpOnly, denegación por defecto, rate-limit); revisión del agente `security` en CP4 | open |
| RSK-004 | Fuga del link por el canal donde el coordinador lo comparta | security | M | M | 4 | Product | Vigencia 7 días, un solo link vigente, revocación inmediata, nota operativa de buenas prácticas (historia sección 20) | open |
| RSK-005 | Sesiones de invitado en memoria se pierden al reiniciar el proceso | tech | L | H | 3 | Backend | Aceptado en v1: el invitado reabre su link; documentarlo | accepted |
| RSK-006 | El rate-limit del canje (`POST /api/guest/session`) se llavea por `req.socket.remoteAddress`; detrás de Traefik (deploy preview/prod) esa IP es siempre la del proxy → bucket ÚNICO de 10 intentos/min para todos: un atacante sin autenticación puede bloquear el canje de links de todos los invitados (DoS acotado, auto-recuperable en 60 s). El threat model §4 dice "≤10/min/IP", que no se cumple por-IP en esa topología. Hallazgo del gate TRUST 5 (2026-12-04), CONFIRMADO y reproducido por `finding-verifier` (trace: `src/onboarding-v4/server.js:178-179`, `deploy/onboarding-v4-preview.override.yml:9-15`). Atenuantes: solo afecta el canje (sesiones ya emitidas siguen vía cookie) y el bucket global hace la protección anti fuerza bruta MÁS estricta. **Resolución (2026-12-04, D-11):** se implementó la opción (a) — es la única compatible con la spec aprobada (NFR-003 exige límite "por IP"); la (b) habría cambiado un requisito aprobado y se descartó. Llave del bucket: `remoteAddress + última entrada de X-Forwarded-For` (la escribe el salto más cercano; el cliente no puede alterarla anteponiendo valores). Verificado RED→GREEN en `v4-guest-http` T13. Residual: con acceso DIRECTO al proceso (sin proxy) un atacante puede rotar XFF y multiplicar sus propios buckets — no puede starvear a otros (remoteAddress particiona) y la fuerza bruta sigue siendo inviable contra tokens de 256 bits | security | M | M | 4 | Seguridad + PO | Opción (a) implementada; residual documentado en threat model §6 | mitigated |

## Accepted Risks (Waivers)

| Risk ID | Reason | Approved By | Expires |
|---|---|---|---|
| RSK-005 | El costo de persistir sesiones no se justifica en v1; el link multiuso vigente permite recuperar el acceso al instante | PO (recomendación aceptada en bloque, chat 2026-12-03) | 2027-06-30 (revisar si hay quejas de invitados) |
