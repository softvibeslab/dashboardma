# Implementation Plan (CP3)

**Status:** in-progress
**Feature:** `guest-access-external-people`
**Date:** 2026-12-04
**Spec:** `cp2-spec.md` (aprobada) · **ADR:** `adr-001-external-actors-directory-v2.md` (aceptada)
**Comandos del perfil:** `npm run test:v4`, `npm run test:people`, `npm run check:v4`, `npm run check:people`

## 1. Repo Paths

| Ruta | Rol en esta feature |
|---|---|
| `src/people/store.js` | Acciones nuevas `external.save`, `external.areas`, `external.invite`, `external.invite.revoke` en `PeopleStore.act` (REQ-001/002/003/004/008). Estado gana arreglo aditivo `externals`. |
| `src/people/v4-directory.js` | Proyección: memberships `guest:{uuid}` + sección `externalActors` (v2) y publicación atómica de `guest-access.json` (hashes de token, nunca el token). |
| `src/onboarding-v4/team-directory.js` | `validateTeamDirectory`/`teamDirectoryHash` aceptan `onboarding.v4.team-directory.v2`; en v1 se rechazan memberships `guest:` (ADR-001). |
| `src/onboarding-v4/guest-access.js` | NUEVO. Carga/valida `guest-access.json`, canje de token (hash SHA-256, comparación en tiempo constante), cookie de sesión firmada (HMAC con `sessionSecret`), re-verificación por request (revocación inmediata), auditoría JSONL. |
| `src/onboarding-v4/guest-service.js` | NUEVO. Vista filtrada del invitado (solo preguntas de su persona/áreas, contexto mínimo) y borrador de respuesta (`questionDetails[q].guestDraft`), sin handlers compartidos (NFR-003). |
| `src/onboarding-v4/server.js` | Rutas nuevas aisladas: `GET /guest` (asset), `POST /api/guest/session` (canje con rate-limit ≤10/min/IP), `GET /api/guest/view`, `POST /api/guest/questions/draft`. Opción `guestAccessFile`. |
| `src/onboarding-v4/question-workflow.js` | `assign` admite `ownerId` con prefijo `guest:` declarado en `externalActors`; `projectQuestionWorkspace` expone `guestDraft` (marcado Invitado) y externos asignables. |
| `src/onboarding-v4/question-service.js` | `team.eligibleActors` incluye externos del directorio v2 (etiquetados externos, sin correo). |
| `public/equipo/index.html`, `public/equipo/app.js` | UI de coordinación: alta/edición/desactivación de personas externas, asignación de áreas, generar/renovar/revocar link (token mostrado una sola vez). |
| `public/onboarding-v4/guest.html`, `public/onboarding-v4/guest.js` | NUEVO. Página de invitado: token en el fragmento (`#`) — nunca llega al servidor en URL —, canje por cookie, vista de sus preguntas, borrador, página única de acceso inválido. |
| `public/onboarding-v4/question-workspace.js` | Muestra "Respuesta del invitado (borrador)" al equipo interno. |
| `package.json` | `check:people`/`check:v4` incluyen los archivos nuevos. Globs de test ya cubren los nombres elegidos. |

## 2. Decisiones técnicas del plan (registradas también en decision-log.md)

- **D-07 · URL del link:** `{origin}/dashboard/onboarding-v4/guest#<token>` en lugar de `/dashboard/guest/<token>`. Razones: (a) el token viaja en el fragmento y nunca aparece en logs de acceso del servidor (refuerza NFR-001); (b) no requiere cambios de proxy/infra fuera del repo (la ruta vive dentro del basePath V4 ya publicado). El contrato funcional (un link que abre el modo invitado) no cambia.
- **D-08 · Sesión de invitado sin estado:** cookie firmada HMAC (patrón `src/auth.js`) con `{actorId, tokenHash, exp}`; cada request re-verifica contra `guest-access.json` vigente → revocación/renovación/desactivación cortan el acceso de inmediato (AC-08) y la sesión sobrevive reinicios (mitiga RSK-005).
- **D-09 · Nombres de archivos de test** adaptados a los globs reales del proyecto (`test/people-v4-external*.test.js` → `npm run test:people`; `test/v4-guest-*.test.js` → `npm run test:v4`). La cobertura por AC es la del plan de pruebas CP2; el mapeo AC→test se conserva.
- **D-10 · Confirmación interna:** el borrador del invitado se guarda en `guestDraft` visible para el equipo; la confirmación usa el flujo interno existente (assign a persona interna → confirm). Un invitado nunca confirma (no-goal CP0).

## 3. Pares de tareas (TDD RED → GREEN)

| Par | Test (archivo · caso) | Implementación | AC/REQ |
|---|---|---|---|
| T01 | `test/people-v4-external-store.test.js` · alta de externa con history y sin tocar archivos Azure | `external.save` en store | AC-01/REQ-001 |
| T02 | mismo archivo · correo duplicado (externos y directorio Azure) rechazado | validación de duplicados | AC-02/REQ-002 |
| T03 | mismo archivo · áreas de externa publicadas como `guest:{uuid}` + externalActors v2; memberships Azure intactas; v2 sin externos ≡ hash v1 | `external.areas` + proyección v2 | AC-03/AC-09/REQ-003 |
| T04 | mismo archivo · invite: token una vez, solo hash en reposo, 7 días, renovar revoca el anterior, revoke y desactivación retiran de `guest-access.json` | `external.invite`, `external.invite.revoke`, publicación guest-access | AC-04/AC-08/REQ-004/REQ-008 |
| T05 | `test/v4-guest-access.test.js` · validación directorio v2 (prefijo guest, rechazo en v1), hash v2≡v1 sin externos; canje válido/expirado/revocado/ausente; verifySession re-verifica | `team-directory.js` v2 + `guest-access.js` | ADR-001/REQ-005/006 |
| T06 | `test/v4-guest-http.test.js` · canje HTTP: cookie HttpOnly+SameSite+Path restringido+Max-Age≤vigencia; página única 404 sin causa; rate-limit 429 | rutas `/api/guest/session` en server | AC-06/AC-11/NFR-001..003 |
| T07 | mismo archivo · `GET /api/guest/view` solo preguntas propias/de sus áreas; sin correos internos en el payload | `guest-service.js` + ruta | AC-05/REQ-005/NFR-004 |
| T08 | mismo archivo · cookie de invitado en APIs internas → 401/403; recurso fuera de alcance → genérico + línea de auditoría | aislamiento + auditoría JSONL | AC-07/REQ-007/NFR-005 |
| T09 | mismo archivo · revocación/renovación/desactivación → siguiente request del invitado 401 | re-verificación por request | AC-08/REQ-008 |
| T10 | mismo archivo · draft del invitado: guardado atribuido, idempotente por clientRequestId, auditado; sin confirmación | draft en `guest-service.js` | AC-10/REQ-009 |
| T11 | `test/v4-guest-assign.test.js` · assign a `guest:{uuid}` válido por área; workspace interno expone `guestDraft` y externos asignables | `question-workflow.js`, `question-service.js` | AC-03/REQ-003 |
| T12 | `test/v4-guest-browser.test.js` (e2e Chrome) · coordinador da de alta externa + áreas + link en Equipo; invitado abre link, ve solo lo suyo, guarda borrador; link inválido → página única | UI equipo + guest.html/guest.js | ESC-05/06/11, AC-05 |

Excepción TDD prevista: estilos puramente visuales (CSS) de las vistas nuevas → `Excepcion TDD: ajuste puramente visual` con validación manual en CP4.

## 4. Orden de ejecución

1. T01→T04 (People store + proyección) — `npm run test:people`.
2. T05 (contratos v2 + guest-access) — `npm run test:v4`.
3. T06→T10 (superficie HTTP de invitado) — `npm run test:v4`.
4. T11 (workflow interno) — `npm run test:v4`.
5. T12 (UI + e2e navegador) — `npm run test:v4`.
6. `npm run check:people && npm run check:v4` + suites completas de regresión (`test:people`, `test:v4`).

## 5. Gate CP3 -> CP4

- [x] Plan con rutas de repo reales.
- [x] Pares Txx-test/Txx-impl definidos y trazados a AC/REQ.
- [ ] Evidencia RED→GREEN completa en `cp4-validation.md`.
- [ ] Regresión verde (`test:people`, `test:v4`, `check:*`).
