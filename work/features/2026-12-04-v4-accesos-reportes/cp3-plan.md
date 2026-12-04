# CP3 · Plan (TDD por pares)

| Par | Prueba (RED primero) | Implementación | AC |
|---|---|---|---|
| T01 | `test/v4-report-access.test.js`: ruta real con sesiones firmadas (DS-01..03): sin sesión 302; org sin V4 200; invitado 403 sin contenido; restringido: autorizada 200, org 403, coord 200, admin 200, por alias y por versión | `report-access.js` + ruta de reporte en `server.js` + opción `authorize` en `readPublished` | AC-01..05, AC-10 |
| T02 | `test/v4-report-access-api.test.js`: lista y detalle solo admin/coord, sin `@`; POST con historial; 409 por revisión vieja; 400 por id desconocido; links desde el panel (crear, listar activo, revocar) | rutas API + `canShare` | AC-06..09, AC-12 |
| T03 | `test/v4-report-access-browser.test.js`: página en Chrome (1440 y 390 px), restringir, crear link, revocar, enlace visible solo con permiso; reporte abierto por lector sin V4 sin excepciones | `report-access.html/js`, enlace en `index.html`/`app.js` | AC-06, AC-07, AC-09, AC-11 |
| T04 | Configuración: `runtime-config` lee `V4_ORG_*`; sin ellas fallo seguro (cubierto en T01) | `runtime-config.js`, `createV4ServerFromEnv` | BR-02 |
