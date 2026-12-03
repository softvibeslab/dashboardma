# Validation (CP4)

**Status:** técnico completo y publicado (`b5ba23c`, 2026-12-03; ver `publication.md`). Pendiente: comprobación con sesión real (Q-04) y UAT ESC-14 (T05).
**Feature:** v4-asignacion-responsables
**Historia:** `work/stories/2026-12-03-asignacion-responsables-compartida.md` (LISTA, v4)
**Date:** 2026-12-03
**Base:** `a7869eb`; fusionada con producción `4a0e751` (tema Equipo, publicado por otra sesión el 2026-12-03 10:39 UTC) en `ad0c047` · rama `feat/v4-assignment-boards-20261203` (worktree `.runtime/v4-asignacion`)

## 1. Test Results

| Suite | Type | Result | Coverage / Notes |
|---|---|---|---|
| `test/v4-assignment-boards-http.test.js` | integración (HTTP) | pass 21/21 | T01–T03: REQ-001..REQ-004, NFR-01..NFR-03, NFR-05, NFR-06; T06: bordes del almacén; T08: ids tipo correo |
| `npm run test:v4` | suite completa | **pass 502/502** | `evidence/suite-v4-green-t06.txt` (antes de T06: 499/499, `evidence/suite-v4-green.txt`) |
| `npm run check:v4` | sintaxis | OK | incluye `assignment-boards.js` |
| `report-assignments.browser.test.mjs` | e2e (Chrome headless) | pass 2/2, tres corridas seguidas | T04: REQ-005, REQ-006, NFR-04; capturas `evidence/report-board-*.png` |
| T05 UAT ESC-14 | manual | pendiente | Excepción TDD: validación manual del PO con DS-05 tras publicar |

Comando del reporte (desde `work/features/2026-12-01-sfa-rutas-2026/dashboard/`):
`python3 -I build.py && V4_ROOT=<checkout de V4> node --test test/report-assignments.browser.test.mjs`.

### Evidencia TDD (RED -> GREEN)

| Tarea | Fase | Comando | Resultado observado |
|---|---|---|---|
| T01–T03 | RED | `node --test test/v4-assignment-boards-http.test.js` | `ℹ tests 17 · pass 0 · fail 17`: 404, la ruta no existe (`evidence/t01-t03-red.txt`). Dos pruebas pasaban en vacío; se reforzaron para exigir 200 primero |
| T01–T03 | GREEN | idem | `ℹ tests 17 · pass 17 · fail 0` (`evidence/t01-t03-green.txt`) |
| Suite V4 | GREEN | `npm run test:v4` | 499/499. La primera corrida tuvo 6 fallas de chat en navegador por carga; pasan solas en la base y en la rama, y la segunda corrida completa dio 499/499 |
| T04a (manifiesto) | RED | `node --test test/report-assignments.browser.test.mjs` | `build_generates_board_manifest`: `DATA.board` indefinido; prueba de navegador: `ENOENT assignment-board.sfa-rutas-2026.json` (`evidence/t04-red.txt`, primera corrida) |
| T04a (manifiesto) | GREEN | `python3 -I build.py` + idem | `✔ build_generates_board_manifest`: 156 ítems (16 preguntas, 140 filas del WBS), mapa de áreas BR-05, sin `@` |
| T04b (interfaz) | RED | idem | `Browser wait: ... !!document.querySelector('#p-tareas [data-board-status]')`: la interfaz no existe (`evidence/t04-red.txt`, segunda corrida) |
| T04b (interfaz) | GREEN (intentos) | idem | (a) El filtro «Responsable» solo tenía «todos» y «Sin responsable»: `replaceChildren` no aplana arreglos → **se corrigió la implementación**; también un `null` que se habría pintado como texto. (b) La prueba leía el KPI como `textContent` completo (`64 / 112`); se lee el número antes de « / ». La expectativa no cambió |
| T04b (interfaz) | GREEN | idem | `ℹ tests 2 · pass 2 · fail 0`, tres corridas seguidas (`evidence/t04-green.txt`) |
| T06 (bordes, TRUST 5) | RED | `node --test --test-name-pattern=... test/v4-assignment-boards-http.test.js` | `ℹ pass 0 · fail 3`: estado corrupto → 503 en vez de 500 `board-integrity`; área `constructor` → dueño leído del prototipo; reintento idéntico tras salir la persona de Equipo → 400 `person-not-in-directory` (`evidence/t06-red.txt`) |
| T06 (bordes, TRUST 5) | GREEN | `node --test test/v4-assignment-boards-http.test.js` | `ℹ tests 20 · pass 20 · fail 0` (`evidence/t06-green.txt`); suite V4 502/502; reporte 2/2 |
| T07 (D-03, selector «Persona» del WBS) | RED | `node --test test/report-assignments.browser.test.mjs` | `Error: Falta [data-wbs-person]` (`evidence/t07-red.txt`) |
| T07 (D-03) | GREEN | idem | `ℹ tests 2 · pass 2 · fail 0`, dos corridas (`evidence/t07-green.txt`); filtra Beto → 27 de 112 y «Sin asignar» → 48 de 112 |
| T08 (NFR-06 con ids reales) | RED | `node --test test/v4-assignment-boards-http.test.js` | `email_shaped_actor_ids_are_never_exposed`: la respuesta contiene `@` (`evidence/t08-red.txt`) |
| T08 | GREEN | idem | `ℹ tests 21 · pass 21 · fail 0` (`evidence/t08-green.txt`); suite V4 503: 501 + 2 de `v4-drafts-browser` que pasan solas 9/9 (FND-008); reporte 2/2 |

Lo que cubre la prueba de navegador: sin sesión «No disponible» + «Reintentar» con el resto del reporte
visible (AC-08); lector editor en solo lectura (AC-07); personas del área primero; asignar Backend
asigna sus 27 subtareas y actualiza los dos KPI (AC-05); otra sesión ve el cambio (AC-01); la pregunta
toma al líder, se cambia, se marca «cambiado» y vuelve con «Volver al líder» (AC-02, AC-03, AC-16);
filtro «Responsable» con «Sin responsable» (AC-04); 409 recarga el tablero y avisa sin pisar el cambio
ajeno (AC-10); API caída con reintento (AC-08); `<label>` y `aria-live` (NFR-04); sin excepciones JS.

## 2. Findings

| ID | Severity | Description | Status |
|---|---|---|---|
| FND-001 | med | Filtro «Responsable» sin personas (arreglo pasado a `replaceChildren`) | fixed (T04b) |
| FND-002 | low | El estado del tablero habría mostrado el texto «null» sin mensaje | fixed (T04b) |
| FND-004 | med | Estado corrupto respondía 503 `board-config-invalid` (culpa a la configuración) | fixed (T06): 500 `board-integrity`, con validación de forma del estado |
| FND-005 | low | Un código de área como `constructor` leía el prototipo de `areaOwners` | fixed (T06): lecturas solo de propiedades propias |
| FND-006 | low | Reintento idéntico respondía 400 si la persona ya no estaba en Equipo | fixed (T06): la persona se valida después del recibo (decision-log D-01) |
| FND-007 | med | ADR-011 duplicado con `2026-12-03-v4-azure-import-enriquecimiento-inicial` | fixed: renumerado a ADR-012, cita del PO intacta |
| FND-008 | low | Primera corrida de la suite en TRUST 5: 8 fallas en `v4-chat-browser` y `v4-drafts-browser` (archivos que este cambio no toca); pasan solas y en la segunda corrida | riesgo: inestabilidad por carga, ya vista en T01–T03; responsable: quien mantiene la suite V4 |
| FND-009 | high | En producción 6 de 11 ids de actor son correos (y los de Álvaro e Iván también lo serán): la vista del tablero los devolvía en `people[]`, `owner` y `lastChange`, contra NFR-06. Las pruebas usaban ids sintéticos | fixed (T08): los ids con `@` salen como referencia opaca `P-…` (HMAC con llave local del almacén) y se resuelven en el servidor; el almacén y la auditoría guardan el id real. Nota: `/api/access` de V4 ya entrega los correos de las identidades a usuarios con sesión; queda fuera de este alcance |
| FND-003 | low | El gate de la Fase 6 en el markdown sigue diciendo «persona asignada (sección 1)»; ahora la persona vive en V4 | abierto: decision-log D-04 |

## 3. Security Review

- [x] Sin secretos ni identidades en Git: el manifiesto no lleva personas; la lista de asignadores y los ids de actor van solo en configuración privada del servidor.
- [x] Permisos en el servidor: lista nominal de asignadores; el rol `editor` no basta (probado con `l1` y `lector`).
- [x] POST con Origin exacto y sesión existente; `no-store`.
- [x] La API no devuelve correos (NFR-06); el reporte solo muestra nombres.
- [x] Escritura atómica, serializada por tablero, con auditoría `before/after` y recibos.
- [x] Manifiesto, acceso y directorio de solo lectura para la API (AC-15).

## 4. TRUST 5

Primera corrida, 2026-12-03 (`/trust5`, revisión aislada): **NO PASA**, solo por Trackable.

| Gate | Resultado |
|---|---|
| `run-quality-gates.sh` | build OK, lint OK, test 491/499 en la primera corrida (FND-008); segunda corrida 499/499 |
| reporte (`report-assignments.browser.test.mjs`) | 2/2 |
| `git diff --check` | OK |
| `verify-story` | LISTA |
| `verify-governance --feature --strict` | INCOMPLETO: falta `cp5-closure` |
| secret-scan | no declarado en el perfil; grep manual limpio (sin secretos ni correos) |

- [x] Tested
- [x] Readable
- [x] Unified (observación: el patrón de revisión y recibos se reimplementa fuera de `store`, justificado en ADR-012)
- [x] Secured
- [ ] Trackable: ADR duplicado (corregido, FND-007), sin commit, sin `cp5-closure`

Correcciones después de la corrida: FND-004..FND-007 con T06 (RED → GREEN). Pendiente para pasar:
commit con referencia a la historia, `cp5-closure.md` tras despliegue y UAT, y `verify-governance --strict` en verde.

## 5. Waivers

Ninguno.

## 6. Advance Decision

Pendiente de TRUST 5, despliegue (con confirmación del PO) y UAT ESC-14.
