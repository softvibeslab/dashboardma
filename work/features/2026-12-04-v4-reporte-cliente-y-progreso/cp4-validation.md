# Validación (CP4) — Reporte para el cliente, tablero y progreso del análisis

**Status:** técnico completo; TRUST 5 con hallazgos corregidos y regresión en verde; pendiente publicación y UAT ESC-09 con el PO.
**Rama:** `feat/v4-discovery-share-20261204` (base `8ffcffd`; se integra `ee0a71a` antes de publicar).

## Evidencia RED → GREEN

| Tarea | Fase | Comando | Salida observada |
|---|---|---|---|
| T01-T03 | RED | `node --test test/v4-discovery-page-browser.test.js test/v4-discovery-report.test.js test/v4-analysis-progress.test.js` | `evidence/t01-t03-red.txt`: `tests 15 / pass 8 / fail 7` por aserción: sin manifiesto `azure-3675`, sin módulo `analysis-progress.js`, sin ruta `/compartido/` (404), sin lista para compartir |
| T04 | RED | `node --test test/v4-discovery-page-browser.test.js` | `evidence/t04-red.txt`: `client_page_renders_five_tabs_without_people_or_hours` falla: la copia del cliente muestra 7 pestañas |
| T01-T04 | GREEN | los tres archivos de arriba | `evidence/t01-t04-green.txt`: `tests 18 / pass 18 / fail 0`. Manifiesto del tablero escrito antes de `index.html`; `DATA.board` y CSP `connect-src 'self'`; progreso con los estados none/disabled/paused/running/failed/enriched/done; link externo con copia congelada sin correos, personas, horas ni preguntas internas; vencido, revocado y alterado dan página genérica (410/404); 401 sin sesión, 403 fuera de la lista, 409 sin reporte; 429 tras 30 solicitudes por minuto; navegador real: copia del cliente con 5 pestañas y banda de vigencia, página interna con el tablero |
| T05 | RED | `node --test test/v4-analysis-panel-ui.test.js` (módulo `analysis-panel.js` con exportaciones vacías) | `evidence/t05-red.txt`: `tests 5 / fail 5` por aserción (sondeo ≠ 3000 ms, sin pasos, sin indicador, sin panel, `app.js` sin conectar) |
| T05 | GREEN | ídem | `evidence/t05-green.txt`: `tests 5 / pass 5`. Popup con pasos reales, documento en curso escapado, avance «n de N», «Abrir reporte» + «Copiar link» al publicar, «Reintentar el reporte» o «Ir al caso» según la falla, pausa por tope y apagado explicados; indicador «Análisis: n de N» en el encabezado; panel «Compartir con el cliente» con vigencia 1-90 (14 por defecto), link visible una sola vez, lista con estado, vencimiento, accesos y «Revocar» |
| T07 (TRUST 5 FND-1..3) | RED | `node --test test/v4-discovery-render-safety.test.js` | `evidence/t07-red.txt`: `fail 2/2` por aserción: un título con `$'` y `</script><img onerror>` agrega scripts e HTML a la página; la copia del cliente conserva correos del texto libre |
| T07 | GREEN | ídem + `v4-discovery-report` + `v4-discovery-page-browser` | `evidence/t07-green.txt`: `18/18`. Reemplazo en una pasada con función (sin patrones `$` ni re-escaneo de marcadores); payload con `<`, U+2028 y U+2029 escapados (DATA legible en una línea, el link se puede crear); doble render (link) intacto; correos → «[correo omitido]» solo en la copia del cliente |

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

## TRUST 5 (primera corrida: NO PASA → corregido)

- **FND-1 (alto, confirmado en Chrome):** `String.replace` con texto interpretaba `$'`, `$&`… y
  permitía inyectar HTML/script por título, ticket o salida de Hermes; venía de `8ffcffd` y el
  link del cliente y `connect-src` lo agravaban. Corregido en T07.
- **FND-2 (medio):** U+2028/U+2029 impedían leer el DATA y crear el link (409 permanente).
  Corregido en T07.
- **FND-3 (medio):** NFR-03 incumplido por correos en texto libre. Corregido en T07 (D-07).
- **Bajos corregidos:** doble envío del formulario de compartir (botón deshabilitado durante la
  solicitud); copia HTML huérfana si falla el guardado del registro (se borra).
- **Bajos registrados sin implementar:** D-08. Límite por IP: verificado en el servidor, el proxy Traefik v3.6 no declara `forwardedHeaders` (
  ni `trustedIPs`), así que descarta el `X-Forwarded-For` del cliente, así que el último valor es la IP real.
- **Gobernanza (`verify-governance --strict`):** el repo del producto no trae `core/` ni
  `templates/` del marco (igual que la feature hermana 2026-12-03). `Excepcion gobernanza:` no hay
  `cp1-srs` porque el expediente de historia cumple ese papel (Excepción Ready en `cp0-intake.md`);
  el plan se llama `cp3-plan.md` como en las features V4 previas; los AC/NFR viven en la historia
  y `cp2-spec.md` los cita por id.

## Regresión

| Corrida | Resultado |
|---|---|
| Suite completa sobre la base `8ffcffd` (primera corrida) | **Colgada** en `test/v4-discovery-page-browser.test.js`: el `t.after` borraba el perfil antes de cerrar Chrome; bajo carga el `rm` fallaba con `ENOTEMPTY`, el hook de cierre no corría y el proceso quedaba vivo. Reproducido con 4-6 corridas en paralelo; patrón heredado de la prueba existente. Corregido: cerrar Chrome, esperar su salida y borrar con reintentos; 4/4 corridas paralelas limpias |
| `npm run check:v4` tras integrar `ee0a71a` (merge sin conflictos) | exit 0 (con `analysis-progress.js`, `discovery-shares.js` y `analysis-panel.js` agregados al gate) |
| `node --test test/v4*.test.js` tras integrar `ee0a71a` | `tests 552 / pass 552 / fail 0` |
| `npm run check:v4` + `node --test test/v4*.test.js` tras arreglos TRUST 5 (T07) | `evidence/regression-full.txt`: exit 0 y **`tests 554 / pass 554 / fail 0`** |

## Integración con aportes de reuniones (rama `test/v4-integracion-reuniones-20261204`)

| Paso | Resultado |
|---|---|
| Merge `feat/v4-meeting-contributions-20261203` sobre la base de producción (`5e8eb02`) | 4 conflictos resueltos: publicación por versiones de reuniones + render, tablero y link de producción |
| Regresión tras el merge | `check:v4` y `check:people` exit 0; `node --test --test-concurrency=3 test/v4*.test.js` **650/650**; `test:people` **30/30**. Con concurrencia total, pruebas de navegador fallan por tiempo bajo carga y pasan aisladas |
| UAT local del PO (puerto 4195, datos sintéticos) | «esta bien subelo» |
| TRUST 5 de la integración | **NO PASA** en la primera corrida: FND-I1 panel del cliente nunca se cargaba (el `render()` de reuniones no llamaba al cargador); FND-I2 reporte legacy no se podía compartir (404); FND-I3 tablero compartido entre organizaciones con el mismo work item |
| T08 RED | `evidence/t08-red.txt`: `fail 3/3` por aserción (panel ausente en navegador, «No hay una versión publicada disponible», tableros iguales entre organizaciones) |
| T08 GREEN | `evidence/t08-green.txt`: `30/30` (panel visible, link creado, sin ciclo de peticiones; legacy compartible; tableros distintos por caso/organización) |
| Regresión final de la integración | `evidence/regression-integration.txt`: `check:v4`/`check:people` exit 0; V4 **653/653**; People **30/30** |
