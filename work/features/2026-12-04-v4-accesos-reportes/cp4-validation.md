# CP4 · Validación

**Historia:** `work/stories/2026-12-04-v4-accesos-reportes.md` (LISTA, `verify-story` OK)

## Evidencia RED → GREEN

| Tarea | Fase | Comando | Resultado observado |
|---|---|---|---|
| T01 | RED | `node --test test/v4-report-access.test.js` | 0/3 con stub: org sin V4 recibe 403 (esperado 200); `update` lanza `pendiente`; editor V4 sin relación recibe 403 (regla D-10 anterior). `evidence/t01-red.txt` |
| T01 | GREEN | `node --test test/v4-report-access.test.js` | 3/3. `evidence/t01-green.txt` |
| T02 | RED | `node --test test/v4-report-access-api.test.js` | 0/3: rutas `/api/report-access*` responden 404. `evidence/t02-red.txt` |
| T02 | GREEN | `node --test test/v4-report-access-api.test.js` | 3/3 (tras corregir la expectativa de link revocado a 410, D-06). `evidence/t02-green.txt` |
| T03 | RED | `node --test test/v4-report-access-browser.test.js` | 0/1: `Browser wait: #reportAccessLink:not([hidden])` (no existe la entrada). `evidence/t03-red.txt` |
| T03 | GREEN | `V4_SCREENSHOT_DIR=… node --test test/v4-report-access-browser.test.js` | 1/1; capturas 1440 y 390 px en `evidence/screenshots/`. `evidence/t03-green.txt` |
| T04 | RED | `node --test test/v4-report-access-config.test.js` | 1/3: `orgAccess` indefinido; servidor desde entorno da 403 al lector de la organización. `evidence/t04-red.txt` |
| T04 | GREEN | `node --test test/v4-report-access-config.test.js` | 3/3. `evidence/t04-green.txt` |
| T05 (TRUST 5 hallazgo 1) | RED | `node --test test/v4-report-access-api.test.js test/v4-report-access.test.js` | Quien está en la lista para compartir pero fuera de la lista restringida creaba link: 201 (esperado 403). `evidence/t05-t06-red.txt` |
| T06 (TRUST 5 hallazgo 3) | RED | mismo comando | Modo desconocido `RESTRICTED` en disco abría a la organización: 200 (esperado 403). `evidence/t05-t06-red.txt` |
| T05-T06 | GREEN | mismo comando | 8/8. `evidence/t05-t06-green.txt` |
| T07 (D-08, decisión del PO) | RED | `node --test test/v4-report-access-browser.test.js` | `Browser wait: [data-active-links-warning]:not([hidden])` (no hay aviso de links activos al restringir). `evidence/t07-red.txt` |
| T07 | GREEN | mismo comando | 1/1: aviso «Hay 1 link activo», botón revoca y conserva la opción elegida; sin aviso sin links activos. `evidence/t07-green.txt` |

## Correcciones de expectativa

- D-07: prueba anterior «sin lista nadie comparte» ajustada por D-02 (coordinadores comparten).
- D-09: reformulación de la segunda afirmación de T05.

- D-06: ESC-06 esperaba 404 para un link revocado; ADR-013 vigente define 410. Se corrigió la prueba y la historia (revisión registrada); la implementación no cambió.

## Cobertura AC

| AC | Prueba |
|---|---|
| AC-01, AC-02, AC-03 | T01 prueba 1 |
| AC-04, AC-05, AC-10 | T01 prueba 2 |
| AC-06, AC-12 | T02 prueba 1, T03 |
| AC-07, AC-08 | T02 prueba 2, T03 |
| AC-09 | T02 prueba 3, T03 |
| AC-11 | T03 (lector de la organización abre el reporte con tablero; sin excepciones) |
| BR-02 fallo seguro | T01 prueba 3, T04 |

## Regresión

- Corrida 1: 662/663; la falla era la expectativa cambiada por D-02 (D-07). `evidence/regression-full-run1.txt`
- Corrida 2, tras T05-T06 y D-07: **665/665**, `npm run check:v4` exit 0. `evidence/regression-full.txt`
- Release (con T07 y merge de `feat/v4-azure-multiorg-20261204`): **V4 667/667**, People 30/30, `check:v4` y `check:people` exit 0. `evidence/regression-release.txt`

## TRUST 5

Corrida 1 (forked): NO PASA. Hallazgos y estado:

| # | Severidad | Hallazgo | Estado |
|---|---|---|---|
| 1 | Media | Quien estaba en la lista para compartir pero fuera de la lista restringida podía sacar el reporte por link externo | Corregido (T05 RED → GREEN) |
| 2 | Media | Restringir no revoca links externos ya activos | Decisión pendiente del PO (D-08) |
| 3 | Baja | Modo desconocido en disco abría a la organización | Corregido (T06 RED → GREEN) |
| 4 | Baja | `isOrg` usa el correo de la sesión (`preferred_username`) | Riesgo aceptado (Q-04, ADR-014) |
| 5 | Operación | `V4_ORG_*` no configuradas en despliegue | Se cargan en la configuración privada al desplegar; sin ellas, fallo seguro |
| 6 | Menores | N+1 lecturas en la lista; página sin CSP propia (igual que el resto); 403 vs 410 revela existencia de caso | Aceptados, sin cambio |

Tras las correcciones: suite 665/665. Readable, Unified y Trackable pasan; Secured pasa con D-08 abierto como decisión del PO.

## UAT (ESC-06)

Pendiente del PO en producción tras el despliegue.
