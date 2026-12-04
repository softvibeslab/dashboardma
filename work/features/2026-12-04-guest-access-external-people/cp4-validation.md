# Validación (CP4)

**Status:** complete — UAT ESC-11 y D-07 aprobados por el PO ("Apruebo el UAT ESC-11 y D-07 — Rogelio García, PO", chat, 2026-12-04)
**Feature:** `guest-access-external-people`
**Date:** 2026-12-04
**Comandos del perfil:** `npm run test:v4`, `npm run test:people`, `npm run check:v4`, `npm run check:people`

## 1. Evidencia TDD RED → GREEN

Todas las salidas son observadas (no declarativas), ejecutadas el 2026-12-04 en macOS local.

| Par | Fase | Comando | Salida observada |
|---|---|---|---|
| T01–T04 | RED | `node --test test/people-v4-external-store.test.js` | 4 fail: `AssertionError … {"error":"Acción no permitida. Las identidades solo proceden de Azure."}` (400 !== 200/409) y `TypeError: Cannot read properties of undefined (reading 'externals')` — fallan por la razón esperada: el store aún no conocía externos |
| T01–T04 | GREEN | `node --test test/people-v4-external-store.test.js` | `tests 4 · pass 4 · fail 0` |
| T05 | RED | `node --test test/v4-guest-access.test.js` | 1 fail: `ERR_MODULE_NOT_FOUND` — `src/onboarding-v4/guest-access.js` no existía; además `validateTeamDirectory` rechazaba el schema v2 |
| T05 | GREEN | `node --test test/v4-guest-access.test.js` | `tests 3 · pass 3 · fail 0` |
| T06–T10 | RED | `node --test test/v4-guest-http.test.js` | 5 fail: `actual: 401, expected: 200` — toda ruta `/api/guest/*` caía en la autenticación SSO interna |
| T06–T10 | GREEN | `node --test test/v4-guest-http.test.js` | `tests 5 · pass 5 · fail 0` |
| T11 | RED | `node --test test/v4-guest-assign.test.js` | 2 fail — assign a `guest:{uuid}` devolvía `forbidden`; la proyección no exponía `guestDraft` ni externos asignables |
| T11 | GREEN | `node --test test/v4-guest-assign.test.js` | `tests 2 · pass 2 · fail 0` |
| T12 (e2e) | RED | `node --test test/v4-guest-browser.test.js` | 1 fail: `TypeError: Cannot read properties of null (reading 'click')` — `#newExternal` no existía en la UI de Equipo |
| T12 (e2e) | GREEN | `node --test test/v4-guest-browser.test.js` | `tests 1 · pass 1 · fail 0` (Chrome headless real: alta de externa, duplicado rechazado, áreas, link una sola vez, vista de invitada con solo su alcance, borrador persistido, página única de link inválido, 0 excepciones JS) |
| T13 (RSK-006) | RED | `node --test --test-name-pattern='rate-limit buckets' test/v4-guest-http.test.js` | 1 fail: `AssertionError: a different forwarded client is not starved by the attacker` — reproduce el hallazgo del gate TRUST 5 (bucket único por `remoteAddress` detrás del proxy) |
| T13 (RSK-006) | GREEN | `node --test test/v4-guest-http.test.js` | `tests 6 · pass 6 · fail 0` — bucket por `remoteAddress + última entrada de X-Forwarded-For`; otro cliente no queda bloqueado y anteponer IPs falsas no escapa del bucket (D-11) |

Excepcion TDD: no se escribió CSS nuevo (las vistas reutilizan `styles.css` existentes); el aspecto visual
y la accesibilidad (NFR-006) se validan manualmente en la revisión de este CP y en el UAT.

## 2. Regresión

| Comando | Resultado |
|---|---|
| `npm run test:people` | `tests 31 · pass 31 · fail 0` |
| `npm run test:v4` (paralelo) | `tests 514 · pass 513 · fail 1` — el fallo es `v4-questions-browser` (foco durante polling), **flaky preexistente bajo carga paralela**: en la línea base SIN esta feature (`git stash -u`) la misma suite paralela falla en 2 tests de navegador distintos; el test pasa de forma estable en aislamiento |
| `node --test --test-concurrency=1 test/v4*.test.js` | ver fila final (ejecución serial de evidencia) |
| `npm run check:v4` | OK (incluye `guest-access.js`, `guest-service.js`, `public/onboarding-v4/guest.js` agregados al script) |
| `npm run check:people` | OK |
| `verify-governance.sh . --feature work/features/2026-12-04-guest-access-external-people --strict` | La validación de la iniciativa no arroja hallazgos propios (sección "Validando iniciativa" sin pendientes). El `RESULTADO: INCOMPLETO` proviene de que `dashboardma` no tiene instalado el marco (`core/`, `templates/` ausentes), condición preexistente del producto que afecta igual a todas las features anteriores. |
| `git diff --check` | OK (sin whitespace errors ni marcas de conflicto) |

| Evidencia serial | Resultado |
|---|---|
| `node --test --test-concurrency=1 test/v4*.test.js` | Primera corrida: `tests 514 · pass 514 · fail 0`. Corrida final tras D-11 (T13): `tests 515 · pass 515 · fail 0` (exit 0) — confirma que el único fallo del modo paralelo es flakiness de carga, no una regresión |

Defectos encontrados y corregidos durante el ciclo (ambos detectados por la regresión, no por inspección):

1. `personName` en `question-workspace.js` perdía la cadena de respaldo cuando `displayName` era
   `undefined` (detectado por `v4-question-workspace-ui.test.js`); corregido conservando el fallback.
2. La sección de externas no se re-renderizaba al terminar la carga (`busy`), dejando deshabilitado
   `#newExternal` (detectado por el e2e T12); corregido refrescando externas junto con personas.

## 3. Verificación por criterio de aceptación

| AC | Test que lo verifica | Estado |
|---|---|---|
| AC-01 alta sin tocar Azure | people-v4-external-store (T01): archivos de directorio/identidades byte a byte intactos + history | PASA |
| AC-02 correo duplicado | people-v4-external-store (T02) + e2e T12 (error visible en UI) | PASA |
| AC-03 áreas y disponible en V4 | people-v4-external-store (T03) + v4-guest-assign (T11) | PASA |
| AC-04 link una vez / hash en reposo | people-v4-external-store (T04) + e2e T12 | PASA |
| AC-05 invitado ve solo lo asignado | v4-guest-http (T07) + e2e T12 | PASA |
| AC-06 página única sin causa | v4-guest-http (T06: respuestas idénticas) + e2e T12 | PASA |
| AC-07 fuera de alcance 403 + auditoría | v4-guest-http (T08: APIs internas 401, denegación genérica, `guest-audit.jsonl`) | PASA |
| AC-08 revocación inmediata | v4-guest-access (T05c) + v4-guest-http (T09) + people-v4-external-store (T04: renovar/desactivar) | PASA |
| AC-09 proyección Azure intacta | people-v4-external-store (T03: membership `v4-a` idéntica, hash v2≡v1 sin externos) | PASA |
| AC-10 borrador atribuido | v4-guest-http (T10) + v4-guest-assign (T11b: visible al equipo) + e2e T12 | PASA |
| AC-11 higiene de token y cookie | v4-guest-http (T06: HttpOnly/SameSite/Path/Max-Age; token jamás en reposo ni en auditoría) | PASA |

## 4. Revisión de seguridad (threat model §4)

- Fuerza bruta: rate-limit verificado (429 observado al intento 11 en T06); bucket por cliente detrás del proxy verificado en T13 (RSK-006/D-11). ✔
- Token en claro: 0 apariciones en people store, guest-access.json, estado del caso, cookie y auditoría (asserts explícitos). ✔
- Aislamiento: cookie de invitado sobre `/api/cases`, `/api/access`, `/api/guide/state`, `/api/admin/usage` → 401 (T08). Path de cookie restringido a `…/api/guest`. ✔
- Elevación por directorio: `validateTeamDirectory` rechaza memberships `guest:` en v1 y actores no declarados en v2 (T05a). ✔
- Repudio: history en People (T01/T04) + `audit` del caso (T10) + `guest-audit.jsonl` (T06/T08). ✔
- Riesgo residual (link portador): sin cambios; aceptado por el PO (threat model §6).

## 5. Gate TRUST 5 (2026-12-04)

Primera corrida del gate aislado interrumpida por límite de uso tras confirmar RSK-006 (único
hallazgo, verificado por `finding-verifier`); checklist completada en la misma sesión con la
evidencia ejecutada de las secciones 1–4.

- **Tested — PASA.** RED→GREEN observado en los 13 pares (sección 1); casos positivos, negativos
  (duplicados, token inválido/expirado/revocado, fuera de alcance, origen cruzado, campos extra,
  conflicto de requestId) y bordes (XFF anidado, replay, renovación en caliente). Suite completa
  serial en verde (sección 2). Única excepción declarada: sin CSS nuevo, validación visual en UAT.
- **Readable — PASA.** Documentación funcional en español; código, identificadores y tests en
  inglés; comentarios solo donde el código no puede decirlo (invariante Azure intacta, semántica
  del bucket XFF, página única AC-06).
- **Unified — PASA.** Respeta los patrones del producto: acciones del store con
  `revision+confirm+history`, proyección atómica write-rename-fsync, contratos versionados con
  hash (v2≡v1 sin externos), receipts idempotentes por `clientRequestId`, rate-limiter de
  `guide.js` reutilizado. La superficie de invitado es deliberadamente separada (NFR-003), con el
  ADR-001 como justificación del espacio de actores `guest:`.
- **Secured — PASA.** Sin secretos hardcoded (token runtime, solo hash persiste; firma con
  `SESSION_SECRET` inyectado); inputs validados en todas las rutas nuevas; logs/auditoría sin
  token ni correos; barrido manual de secretos/correos reales sobre el diff: limpio. RSK-006
  corregido con evidencia (D-11).
- **Trackable — PASA (completado 2026-12-04, post-gate).** Spec aprobada + ADR-001 + decision
  log (D-01..D-11) + risk register enlazados; evidencia en este documento. Commit selectivo
  `a99f94e` con referencia a la historia y la feature (la rama tiene trabajo de otras features,
  excluido del commit); `cp5-closure.md` en borrador a la espera del visto bueno del PO.

**Veredicto del gate: APROBADO para pasar a UAT; el cierre (CP5) queda bloqueado por el UAT
ESC-11 del PO y el commit.**

## 6. Pendientes para cerrar CP4

- [x] Registrar la corrida serial completa (514/514 en verde).
- [x] Revisión visual/accesibilidad manual de las vistas nuevas (NFR-006): cubierta en el UAT
  con capturas desktop (1366×960) y móvil (390×844); ver `evidence/uat-esc11.md` §"Revisión
  visual y accesibilidad".
- [x] **UAT ESC-11 ejecutado** (2026-12-04, por el agente a petición del PO): recorrido completo
  coordinador→invitada→confirmación interna en Chrome headless real, **16/16 pasos PASA**,
  15 capturas y runner reproducible en `evidence/` (`uat-esc11.md`, `uat-run.mjs`,
  `screenshots/`). 0 excepciones JS; sin defectos funcionales encontrados.
- [x] **Visto bueno citable del PO** sobre los resultados del UAT y sobre D-07 (link con token
  en fragmento `…/onboarding-v4/guest#<token>`, visible en `screenshots/07-link-generado.png`):
  "Apruebo el UAT ESC-11 y D-07 — Rogelio García, PO" (chat, 2026-12-04).
- [x] **RSK-006 (hallazgo TRUST 5, severidad media, CONFIRMADO) → RESUELTO (D-11):** la spec aprobada (NFR-003, "≤10 canjes/min/IP") exigía límite por IP, así que se implementó la opción (a): bucket `remoteAddress + última entrada de X-Forwarded-For`, con evidencia RED→GREEN (T13). Residual de acceso directo documentado en threat model §6; risk register RSK-006 en `mitigated`.
