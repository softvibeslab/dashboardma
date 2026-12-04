# CP4 · Validación

**Historia:** `work/stories/2026-12-04-v4-formulario-tokens-azure.md` (LISTA, `verify-story` OK)

## Evidencia RED → GREEN

| Tarea | Fase | Comando | Resultado observado |
|---|---|---|---|
| T01 | RED | `node --test test/v4-azure-token-links.test.js` | 0/3 con stub: rutas `/api/admin/azure-credentials*` y `/azure-token/*` responden 404 (esperado 403/200). `evidence/t01-red.txt` |
| T01 | GREEN | `node --test test/v4-azure-token-links.test.js test/v4-azure-token-save.test.js` | 3/3. `evidence/t01-t02-green.txt` |
| T02 | RED | `node --test test/v4-azure-token-save.test.js` | 0/4: no se puede crear el link (`url` indefinida). `evidence/t02-red.txt` |
| T02 | GREEN | mismo comando que T01 GREEN | 4/4 (tras D-03). `evidence/t01-t02-green.txt` |
| T03 | RED | `node --test test/v4-azure-token-boot.test.js` | 1/4: `nueva` recibe 403 (ver D-04); `secretsKey` indefinida; `createV4ServerFromEnv` sin formulario (`enabled:false`). `evidence/t03-red.txt` |
| T03 | GREEN | mismo comando | 4/4: reinicio sin llamadas a Azure, lectores recalculados, llave distinta → `unreadable`, llave mal formada rechazada. `evidence/t03-green.txt` |
| T04 | RED | `node --test test/v4-azure-token-browser.test.js` | 0/1: `Browser wait: #azure-admin:not([hidden]) [data-azure-org=mobilityappsinc]` (no existe la sección). `evidence/t04-red.txt` |
| T04 | GREEN | `V4_SCREENSHOT_DIR=… node --test test/v4-azure-token-browser.test.js` | 1/1: admin crea link, página pública con instrucciones, campos `password`, guarda uno válido y reporta uno rechazado, campos borrados, 1440 y 390 px sin desborde, sin excepciones. Capturas en `evidence/screenshots/`. `evidence/t04-green.txt` |
| T05 (TRUST 5 F1) | RED | `node --test --test-name-pattern=damaged test/v4-azure-token-boot.test.js` | `credentials.json` truncado y `links.json` inválido: `/api/cases` responde 500 (esperado 200). `evidence/t05-red.txt` |
| T05 | GREEN | `node --test test/v4-azure-token-*.test.js` | 13/13: V4 responde, `storage: unreadable`, crear links 503, conexión heredada intacta. `evidence/t05-green.txt` |
| T06 (TRUST 5 N1-N3) | RED | `node --test --test-name-pattern="failed write" test/v4-azure-token-boot.test.js` | Creación con escritura fallida dejaba un link fantasma en memoria: 1 link listado (esperado 0). `evidence/t06-red.txt` |
| T06 | GREEN | `node --test test/v4-azure-token-*.test.js` | 14/14: creación, revocación y guardado con escritura fallida dejan memoria = disco; `links.json` con entradas mal formadas → `storage: unreadable` sin 500. `evidence/t06-green.txt` |

## Regresión

- `node --test --test-concurrency=3 --test-reporter=tap test/v4*.test.js` → 679/679 antes de T05 (TRUST 5 también la corrió: 679/679, exit 0). Tras T05: 679/680; el único fallo fue `v4-delivery-template-browser` («Inspected target navigated or closed», Chrome en concurrencia) y pasó 2/2 aislado. Corrida final tras T06 (commit 562f4c6): **681/681, exit 0**.

## Correcciones de expectativa

- D-03: T02 leía `cases` en lugar de `items` en `/api/cases`.
- D-04: AC-12 se verifica con la lectura Azure de la identidad nueva; la visibilidad de un caso concreto sigue la regla existente.

## Cobertura AC

| AC | Prueba |
|---|---|
| AC-01, AC-02 | `v4-azure-token-links` (1), `v4-azure-token-browser` |
| AC-03, AC-04 | `v4-azure-token-links` (2), `v4-azure-token-browser` |
| AC-05, AC-10 | `v4-azure-token-save` (1) |
| AC-06, AC-07 | `v4-azure-token-save` (2) |
| AC-08 | `v4-azure-token-save` (1) |
| AC-09 | `v4-azure-token-save` (1, 2, 3), `v4-azure-token-browser` |
| AC-11, AC-12 | `v4-azure-token-boot` (1) |
| AC-13 | `v4-azure-token-links` (3), `v4-azure-token-boot` (2, 4) |
| BR-09 | `v4-azure-token-save` (3) |
| D-01 | `v4-azure-token-save` (3) |
| D-02 | `v4-azure-token-save` (2) |
