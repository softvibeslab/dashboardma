# Implementation Plan (CP3)

**Status:** in-progress
**Feature:** onboarding-v4-guia-inicio
**Date:** 2026-12-02
**Spec:** `cp2-spec.md`

Historia LISTA (verify-story PASS). Rama `feat/v4-guia-inicio-20261202` desde `72ec3b1` (Mis áreas v4), en el worktree `.runtime/v4-guia-release`.

## Pares TDD

| ID | AC / REQ | Tarea | Hecha cuando |
|---|---|---|---|
| T01-test/impl | AC-02 / REQ-002 | `guide-rules.js`: prioridad y límites (puro, compartido) | unit RED → GREEN |
| T02-test/impl | AC-04 / REQ-001 | `GET /api/guide/state` | HTTP RED → GREEN |
| T03-test/impl | AC-06, AC-07, AC-10 / REQ-004 | Parser de entrada + `POST /api/guide/azure/lookup` (422, 400, 403, 503) | unit + HTTP RED → GREEN |
| T04-test/impl | AC-11 / REQ-007 | Límite de 10 búsquedas por minuto por actor | HTTP RED → GREEN |
| T05-test/impl | AC-09 / REQ-006 | Importación idempotente desde la guía (retoma la existente) | HTTP RED → GREEN |
| T06-test/impl | AC-01, 03, 05, 07, 08 | `public/onboarding-v4/guide.js`: panel, botón, asistente, «importar» | navegador RED → GREEN |
| T07 | AC-12 | UAT ESC-12 | Excepción TDD: validación manual con capturas |

## Repo paths

`src/onboarding-v4/guide.js` (backend), `src/onboarding-v4/server.js` (rutas),
`public/onboarding-v4/guide.js` y `guide-rules` compartido, `public/onboarding-v4/styles.css`,
`package.json` (`check:v4`), `test/v4-guide-*.test.js`.

## Contratos

| Contract | Producer | Consumer | Version | Status |
|---|---|---|---|---|
| `GET /api/guide/state` | V4 backend | V4 frontend | v1 | draft |
| `POST /api/guide/azure/lookup` | V4 backend | V4 frontend | v1 | draft |
| `/api/azure/search`, `/api/cases/import-azure` | V4 | V4 | vigente | agreed (sin cambios) |

## Despliegue y rollback

Solo la web V4, con la receta `mis-areas-deploy.py` adaptada (sin People ni Hermes si no
cambian). Rollback: volver a crear la imagen anterior. Es aditivo y sin migración de datos.
