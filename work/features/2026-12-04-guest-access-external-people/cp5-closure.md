# Closure (CP5)

**Status:** draft — cierre técnico completo; **pendiente el visto bueno citable del PO** sobre el UAT ESC-11 y D-07 (ver gate)
**Feature:** `guest-access-external-people`
**Owner:** Product (Rogelio García, PO)
**Date:** 2026-12-04
**Validation:** `cp4-validation.md` (evidencia TDD, regresión, seguridad, TRUST 5) + `evidence/uat-esc11.md` (UAT 16/16 PASA)

> Salida de CP5. Cierra con memoria, aprendizaje y siguiente backlog.

## 1. Summary

Personas foráneas sin cuenta Azure ahora se dan de alta en Equipo, reciben áreas y un link
temporal con token; acceden en modo invitado al onboarding V4 viendo SOLO sus preguntas
asignadas y responden como borrador que el equipo interno confirma. Elimina el intercambio
informal (correo/chat) de preguntas con especialistas del cliente, con trazabilidad y
revocación inmediata.

## 2. Shared Memory

- Objetivo: incorporar a especialistas externos al flujo de preguntas de V4 sin crear
  identidades Azure ni ampliar la superficie SSO.
- Archivos / módulos tocados:
  - People: `src/people/store.js` (acciones `external.*`), `src/people/v4-directory.js`
    (proyección v2 + `guest-access.json`), `public/equipo/index.html`, `public/equipo/app.js`.
  - V4: `src/onboarding-v4/team-directory.js` (schema v2, `guest:` actors),
    `guest-access.js` (canje/sesión/auditoría, NUEVO), `guest-service.js` (vista filtrada y
    borrador, NUEVO), `server.js` (rutas `/api/guest/*` + rate-limit D-11),
    `question-workflow.js`, `question-service.js`, `public/onboarding-v4/guest.html|guest.js`
    (NUEVOS), `public/onboarding-v4/question-workspace.js`.
  - Tests: `test/people-v4-external-store.test.js`, `test/v4-guest-access.test.js`,
    `test/v4-guest-http.test.js`, `test/v4-guest-assign.test.js`,
    `test/v4-guest-browser.test.js` (13 pares TDD, 15 tests).
- Decisiones: ADR-001 (directorio v2 con actores `guest:{uuid}`), D-01..D-11 en
  `decision-log.md`.
- Pendientes: visto bueno citable del PO (UAT + D-07); publicación solo detrás de Traefik
  (residual RSK-006); nota operativa de buenas prácticas al compartir links (RSK-004).
- Evidencia: `cp4-validation.md` §1–§5, `evidence/uat-esc11.md`, `evidence/screenshots/`
  (15 capturas), `evidence/uat-run.mjs` (runner reproducible).
- Commit: `a99f94e` — "feat(people,v4): external people with guest link access to V4
  questions" (rama `feat/v4-azure-import-enriquecimiento-inicial`, 48 archivos; commit
  selectivo: la rama contiene trabajo de otras features que NO forma parte de este cierre).

## 3. Decisions Recorded

| Decision | Type | Link |
|---|---|---|
| Actores externos `guest:{uuid}` en directorio v2 compatible con v1 | ADR | `adr-001-external-actors-directory-v2.md` |
| Q-01..Q-07 (borrador, visibilidad, vigencia, multiuso, sin correos) | decision-log | `decision-log.md` 2026-12-03 |
| D-07 token en fragmento de URL; D-08 sesión stateless re-verificada; D-09 nombres de test; D-10 confirmación por flujo interno; D-11 bucket rate-limit por cliente | decision-log | `decision-log.md` 2026-12-04 |
| RSK-006 mitigado (opción a, NFR-003) con residual documentado | risk-register | `risk-register.md`, `threat-model.md` §6 |

## 4. Learnings

| What worked | What to improve | Action |
|---|---|---|
| TDD estricto detectó 2 defectos reales por regresión (fallback de `personName`, re-render de externas tras `busy`) antes del UAT | La suite v4 en paralelo tiene tests de navegador flaky bajo carga (preexistente) | Registrar un item de backlog para estabilizar los e2e en paralelo (aislar foco/polling) |
| Gate TRUST 5 aislado encontró un hallazgo de seguridad real (RSK-006) que el desarrollo no vio | El gate se cortó por límite de uso y hubo que terminarlo inline | Correr el gate con margen de cuota; la evidencia parcial del fork fue reutilizable |
| UAT automatizado con screenshots (runner CDP) dio evidencia visual reproducible sin datos reales | `Page.navigate` de CDP cuelga yendo de `about:blank` a URL con fragmento | Patrón documentado en `evidence/uat-esc11.md` (navegar directo, como el e2e T12) |

## 5. Metrics

| Metric | Target | Actual |
|---|---|---|
| Ciclo CP0→CP5 | — | 4 días (historia 2026-12-01 → cierre 2026-12-04) |
| Gate pass rate | 100 % gates con evidencia | CP1, CP2, CP3, CP4 con evidencia ejecutada; TRUST 5 aprobado (1 hallazgo, corregido con TDD) |
| Regresión | 0 fallos | `test:v4` serial 515/515; `test:people` 31/31 |
| UAT ESC-11 | Recorrido completo sin defectos | 16/16 pasos PASA, 0 excepciones JS |

## 6. Next Backlog

- [ ] Nota operativa para coordinadores: buenas prácticas al compartir links de invitado (RSK-004).
- [ ] Revisar el waiver RSK-005 (sesiones en memoria) antes de 2027-06-30 o si hay quejas de invitados.
- [ ] Estabilizar los tests e2e de navegador bajo `npm run test:v4` en paralelo (flaky preexistente).
- [ ] v2 potencial: envío de correo al invitado (Q-06 quedó fuera de v1 por decisión del PO).

## Gate CP5 (Closure)

- [x] Memoria compartida guardada (sección 2).
- [x] Decisiones versionadas enlazadas (sección 3).
- [x] Aprendizajes con acción (sección 4).
- [x] Backlog siguiente registrado (sección 6).
- [ ] **Visto bueno citable del PO sobre el UAT ESC-11 y D-07** — el UAT lo ejecutó el agente
  por delegación del PO; la regla de historia lista §4 exige aprobación explícita del PO
  (responder "sigue" o el silencio no constituye aprobación). Al recibirla, registrar la cita
  textual y el canal aquí y en `decision-log.md`, y pasar Status a `complete`.
