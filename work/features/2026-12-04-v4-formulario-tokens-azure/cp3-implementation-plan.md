# CP3 · Plan (TDD por pares)

| Par | Prueba (RED primero) | Implementación | AC |
|---|---|---|---|
| T01 | `test/v4-azure-token-links.test.js`: crear/listar/revocar (admin 201/200, editor 403), página y `info` con link vigente, 404 uniforme para revocado, vencido, inexistente; sin llave 503 | `azure-credentials.js` (links), rutas admin y públicas | AC-01..04, AC-13 |
| T02 | `test/v4-azure-token-save.test.js` (Azure simulado): guardar válido → conectada y visible en `/api/azure/connections` sin reiniciar; caso legacy sigue visible; link consumido; errores 401/403/403; 5 fallos bloquean; token ausente de respuestas y archivos | validación, cifrado, recarga en caliente | AC-05..10 |
| T03 | `test/v4-azure-token-boot.test.js`: reinicio sin llamadas a Azure mantiene conexión; identidad nueva lee Azure; llave distinta → `unreadable` sin caerse | reconstrucción al arrancar | AC-11, AC-12 |
| T04 | `test/v4-azure-token-browser.test.js`: `/admin` crea link; página pública guarda y muestra proyectos; 390 px sin desborde; sin excepciones | `admin-azure.js`, `azure-token.html/js` | AC-01, AC-03, AC-05 |
