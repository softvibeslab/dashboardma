# CP3 · Plan de implementación

| Tarea | Qué | Prueba | Hecho cuando |
|---|---|---|---|
| T01-test | Manifiesto `azure-<id>`, `DATA.board`, CSP `connect-src`, acceso `_default` | `test/v4-discovery-report.test.js` (tablero) | Falla porque no existe el manifiesto |
| T01-impl | `discovery-report.js`, `discovery-data.js`, `assignment-boards.js`, `server.js` | idem | Pasa sin romper la suite |
| T02-test | `analysisProgress` para los 7 estados de DS-01 y ruta HTTP | `test/v4-analysis-progress.test.js` | Falla porque no existe el módulo |
| T02-impl | `analysis-progress.js` + ruta | idem | Pasa |
| T03-test | Links: crear, copia congelada, sin datos internos, encabezados, vencido/revocado/alterado, 403/401/409, 429, lista sin token | `test/v4-discovery-report.test.js` (links) | Falla porque la ruta no existe |
| T03-impl | `discovery-shares.js` + rutas + `clientDiscoveryData` | idem | Pasa |
| T04-test | Vista del cliente en navegador: 5 pestañas, sin Persona ni horas, sin excepciones; página interna con el tablero cargado | `test/v4-discovery-page-browser.test.js` | Falla en modo cliente |
| T04-impl | Modo cliente en la plantilla | idem | Pasa |
| T05-test | Popup al importar y panel de compartir en la UI | `test/v4-analysis-panel-ui.test.js` | Falla porque no existe el popup |
| T05-impl | `app.js` (popup, indicador, panel de compartir) | idem | Pasa |
| T06 | UAT ESC-09 con el PO en producción | manual | El PO confirma |
