# ADR-001: Actores externos en el directorio de equipo V4 (schema v2)

**Status:** accepted (PO, 2026-12-04 — "si apruebo sigue con todo", junto con la aprobación de CP2)
**Date:** 2026-12-04
**Owner:** Backend (consultado: responsable técnico; aprueba: PO)

## Context

El contrato `onboarding.v4.team-directory.v1` (`src/onboarding-v4/team-directory.js`) publica membresías de áreas por `actorId`, y la proyección desde Personas (`src/people/v4-directory.js`) solo emite membresías de personas con binding a una identidad Azure (tid/oid) del archivo de identidades de V4. Las personas foráneas (sin cuenta Azure) deben ser asignables como "Persona responsable" de preguntas del enriquecimiento (REQ-003/AC-03) sin romper la publicación existente (AC-09). El PO decidió (historia, Q-05) extender el directorio con un espacio de actores externos.

## Decision

Crear el schema `onboarding.v4.team-directory.v2`, superconjunto de v1:

1. Los actores externos usan el prefijo reservado `guest:` en `actorId` (`guest:{uuid}`, donde `{uuid}` es el id de la persona externa en el People store). El patrón de identificadores actual (`ID` regex) ya admite `:`, por lo que v1 no necesita cambios de validación para leerlos.
2. El directorio v2 agrega una sección `externalActors` con los datos mínimos de presentación (`actorId`, `name`, sin correo) para que V4 pueda mostrar al responsable sin consultar Personas.
3. La proyección de Personas publica a los externos activos con áreas igual que a los vinculados Azure, sin requerir binding; los bindings Azure quedan intactos.
4. El server V4 trata a un `actorId` con prefijo `guest:` como identidad no-SSO: solo una sesión de invitado cuyo token pertenezca a esa persona puede actuar con ese actorId, y solo dentro de su alcance.
5. Compatibilidad: el hash de contenido (`teamDirectoryHash`) y la validación se versionan; un consumidor v1 que reciba un documento v2 sin externos lo procesa idéntico. La migración es aditiva: no se reescriben membresías existentes.

## Consequences

### Positive

- Los externos son asignables como responsables sin tocar Azure ni los bindings existentes.
- El prefijo `guest:` hace imposible confundir un actor externo con uno SSO en autorización.
- Migración aditiva y reversible: quitar externos devuelve un documento equivalente a v1.

### Negative

- Dos schemas conviven durante la transición; `validateTeamDirectory` y `teamDirectoryHash` deben versionarse y probarse en regresión (RSK-002).
- Los nombres de externos viajan en el directorio publicado: revisar NFR-004 (sin correos) en cada emisión.

### Neutral

- El People store sigue siendo la única fuente de verdad de externos; V4 solo consume la proyección.

## Alternatives

| Alternative | Reason Accepted / Rejected |
|---|---|
| Schema v2 con prefijo `guest:` + `externalActors` | **Aceptada** — mínima superficie de cambio, compatible, autorización inequívoca |
| Invitados B2B en Azure AD | Rechazada — administración del tenant por invitado, visibilidad excesiva, el filtro "solo lo asignado" habría que construirlo igual (historia, sección 1) |
| Identidades externas falsas en el archivo de identidades V4 (tid/oid sintéticos) | Rechazada — rompe el significado de los bindings, riesgo de confusión con SSO, viola unicidad tid/oid |
| Canal paralelo separado del team-directory (archivo aparte solo de externos) | Rechazada — dos fuentes de membresía por área, doble validación/hash y deriva entre ambas |

## Validation

- `external-person-areas.test.js` (ESC-03): publica externos y verifica que las membresías Azure y su hash no cambian (AC-09).
- Prueba de regresión: documento v2 sin externos produce el mismo contenido efectivo que v1.
- `guest-scope-denied.test.js` (ESC-07): un actorId `guest:` nunca autoriza fuera de su alcance.
