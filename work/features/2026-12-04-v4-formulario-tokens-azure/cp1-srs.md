# CP1 · Requisitos (SRS)

**Fuente única:** `work/stories/2026-12-04-v4-formulario-tokens-azure.md` (LISTA). Este documento solo resume; la historia manda.

## Necesidad / problema

Onboarding V4 solo lee Azure DevOps con el token heredado de `MobileappsAmerica/agileNestCorp`. Para importar requerimientos de `MobilityAppsInc` (y de todos los proyectos de `MobileappsAmerica`) hace falta un token de lectura por organización, y la persona que administra Azure debe poder entregarlo sin chat, correo ni acceso al servidor.

- **NEED-01:** cargar tokens de lectura por organización desde un link público de un solo uso, con instrucciones de dónde sacarlos (historia §2, BR-01, BR-02).
- **NEED-02:** guardarlos de forma segura y que V4 los use sin reinicio (BR-03..BR-06, BR-08, BR-09).
- **NEED-03:** no romper el acceso actual a `agileNestCorp` (BR-07).

## Requisitos

REQ-01..REQ-05 en `cp2-spec.md`; reglas BR-01..BR-09, AC-01..AC-13 y NFR-01..NFR-04 en la historia (§8, §11, §15).
