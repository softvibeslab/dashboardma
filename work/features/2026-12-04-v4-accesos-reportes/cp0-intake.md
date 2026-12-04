# CP0 · Accesos a reportes publicados y panel para gestionarlos

**Status:** en desarrollo
**Lane:** Contrato (CP0-CP5)
**Historia:** `work/stories/2026-12-04-v4-accesos-reportes.md` (HU-V4-REPORT-ACCESS, v1, LISTA; `verify-story` OK)
**Rama:** `feat/v4-accesos-reportes-20261204`, desde `release/v4-base-20261204` @ 7f4cb3b (producción 9c7c93a)
**Fecha:** 2026-12-04

## Solicitud

- PO, 2026-12-04: «Lo pueden ver todos los que tengan acceso via login de azure, pero igual crea un dashboard con un crud, donde pueda gestionar el acceso a los reportes generados».
- Decisiones Q-01..Q-03 y aprobación «apruebo la historia de accesos v1» (cita en la historia, sección 22).

## Alcance

Política por caso («Toda la organización» por defecto / «Solo personas autorizadas»), página «Accesos a reportes» para administradores y coordinadores, links para externos desde esa página. Detalle en `cp2-spec.md`; decisión de seguridad en `adr-014-acceso-organizacion-reportes.md`.
