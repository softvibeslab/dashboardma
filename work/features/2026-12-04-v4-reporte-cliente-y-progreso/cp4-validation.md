# Validación (CP4) — Reporte para el cliente, tablero y progreso del análisis

**Status:** técnico completo y en verde; pendiente TRUST 5, publicación y UAT ESC-09 con el PO.
**Rama:** `feat/v4-discovery-share-20261204` (base `8ffcffd`; se integra `ee0a71a` antes de publicar).

## Evidencia RED → GREEN

| Tarea | Fase | Comando | Salida observada |
|---|---|---|---|
| T01-T03 | RED | `node --test test/v4-discovery-page-browser.test.js test/v4-discovery-report.test.js test/v4-analysis-progress.test.js` | `evidence/t01-t03-red.txt`: `tests 15 / pass 8 / fail 7` por aserción: sin manifiesto `azure-3675`, sin módulo `analysis-progress.js`, sin ruta `/compartido/` (404), sin lista para compartir |
| T04 | RED | `node --test test/v4-discovery-page-browser.test.js` | `evidence/t04-red.txt`: `client_page_renders_five_tabs_without_people_or_hours` falla: la copia del cliente muestra 7 pestañas |
| T01-T04 | GREEN | los tres archivos de arriba | `evidence/t01-t04-green.txt`: `tests 18 / pass 18 / fail 0`. Manifiesto del tablero escrito antes de `index.html`; `DATA.board` y CSP `connect-src 'self'`; progreso con los estados none/disabled/paused/running/failed/enriched/done; link externo con copia congelada sin correos, personas, horas ni preguntas internas; vencido, revocado y alterado dan página genérica (410/404); 401 sin sesión, 403 fuera de la lista, 409 sin reporte; 429 tras 30 solicitudes por minuto; navegador real: copia del cliente con 5 pestañas y banda de vigencia, página interna con el tablero |
| T05 | RED | `node --test test/v4-analysis-panel-ui.test.js` (módulo `analysis-panel.js` con exportaciones vacías) | `evidence/t05-red.txt`: `tests 5 / fail 5` por aserción (sondeo ≠ 3000 ms, sin pasos, sin indicador, sin panel, `app.js` sin conectar) |
| T05 | GREEN | ídem | `evidence/t05-green.txt`: `tests 5 / pass 5`. Popup con pasos reales, documento en curso escapado, avance «n de N», «Abrir reporte» + «Copiar link» al publicar, «Reintentar el reporte» o «Ir al caso» según la falla, pausa por tope y apagado explicados; indicador «Análisis: n de N» en el encabezado; panel «Compartir con el cliente» con vigencia 1-90 (14 por defecto), link visible una sola vez, lista con estado, vencimiento, accesos y «Revocar» |

## Correcciones de expectativa (regla TDD 4)

- **Sin `@` en todo el HTML del cliente:** la expectativa estaba mal. La plantilla contiene
  `@media` y `@page` en su CSS. Se cambió a: ningún correo (regex de correo) en el HTML y ningún
  `@` en el `DATA` del cliente. Sigue probando lo que pide NFR-06.
- **`/compartido/../api/cases` esperaba 404 y daba 401:** `fetch` normaliza la ruta antes de
  enviarla, así que la prueba pegaba en `/api/cases` (correcto que dé 401). Se cambió a la forma
  codificada `%2e%2e%2fapi%2fcases`, que sí llega a la ruta pública y da 404.

## Hallazgos corregidos durante la implementación

- `#public` exponía `createdBy` y `revokedBy`, que en producción pueden ser ids con forma de
  correo (NFR-06). Se quitaron; la lista muestra `createdByName`.
- El manifiesto del tablero se escribe antes de `index.html` para que la página publicada nunca
  apunte a un tablero que aún no existe.
- Reabrir el popup tras «Reintentar» podía detener el sondeo por el evento `close` del diálogo
  anterior; cada apertura usa su propio testigo.

## Regresión

| Corrida | Resultado |
|---|---|
| Suite completa sobre la base `8ffcffd` (primera corrida) | **Colgada** en `test/v4-discovery-page-browser.test.js`: el `t.after` borraba el perfil antes de cerrar Chrome; bajo carga el `rm` fallaba con `ENOTEMPTY`, el hook de cierre no corría y el proceso quedaba vivo. Reproducido con 4-6 corridas en paralelo; patrón heredado de la prueba existente. Corregido: cerrar Chrome, esperar su salida y borrar con reintentos; 4/4 corridas paralelas limpias |
| `npm run check:v4` tras integrar `ee0a71a` (merge sin conflictos) | exit 0 (con `analysis-progress.js`, `discovery-shares.js` y `analysis-panel.js` agregados al gate) |
| `node --test test/v4*.test.js` tras integrar `ee0a71a` | `evidence/regression-full.txt`: **`tests 552 / pass 552 / fail 0`** |
