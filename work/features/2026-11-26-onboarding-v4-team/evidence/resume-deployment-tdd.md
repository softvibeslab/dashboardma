# Evidencia TDD — verificación pública de publicación V4

Fecha: 2026-11-26. Continuación CP4. Alcance: diagnóstico público de routing, configuración, assets y denegación de acceso anónimo. Fixtures sintéticos; no SSH, inferencia, importación ni mutaciones.

| Tarea | Fase | Comando | Resultado observado |
|---|---|---|---|
| Verificador público V4 | RED | `node --test test/v4-deployed-smoke.test.js` | 6 pruebas fallan en la aserción explícita de ausencia de verifyV4Deployment; sin error de sintaxis o compilación. Exit 1. |
| Verificador público V4 | GREEN | `node --test test/v4-deployed-smoke.test.js` | 6 pruebas pasan, 0 fallan. Configuración compatible, redirecciones OAuth, contenido/MIME inválidos, fallos de autenticación, límites de lectura, errores de red, rutas y redacción de secretos comprobados con fetch fixtures. Exit 0. |
| Identidad del rechazo privado | RED | `node --test test/v4-deployed-smoke.test.js` | 6 pasan y 1 falla: respuestas 401 JSON ajenas al contrato V4 producen ok:true, esperado false. Aserción funcional `true !== false`, exit 1. |
| Identidad del rechazo privado | GREEN | `node --test test/v4-deployed-smoke.test.js` | 7 pruebas pasan, 0 fallan. Los 401 de proxy ajeno o sin código authentication ya fallan; el contrato V4 compatible conserva su resultado positivo. Exit 0. |
| Servidor V4 real sintético | GREEN | `node --input-type=module` (comando efímero descrito abajo) | verifyV4Deployment contra createV4ServerFromEnv real por HTTP localhost: ok:true; 7/7 checks, cinco HTTP 200 y dos HTTP 401 con authentication. Sin mocks de fetch/HTTP. Exit 0. |

El verificador realiza siete GET anónimos con redirecciones manuales, timeout de 5 segundos y lectura de hasta 512 KiB por respuesta. Exige configuración JSON 200 con SSO/ruta exacta, HTML 200 con título V4, tres assets 200 de MIME compatible sin HTML de login y respuestas JSON 401 con `error.code === 'authentication'` en access/cases. Una redirección OAuth genérica o un 401 JSON de otro proxy no acreditan publicación. Los diagnósticos contienen únicamente nombres fijos, resultado, estado HTTP y mensajes controlados; nunca cuerpos remotos, cookies, Location ni mensajes originales de excepción. Los cuerpos de redirecciones y respuestas privadas inesperadamente 200 se cancelan sin leer.

Límite: pasar esta comprobación acredita las respuestas públicas observadas. No verifica una sesión humana, permisos corporativos, conectividad Azure/IA, versión de imagen ni un despliegue realizado. La consulta al destino publicado se registra por separado cuando se ejecute. La suite usa fetch fixtures; la validación adicional siguiente usa HTTP real local.

## Comprobación adicional contra el servidor real

Comando efímero Node ESM ejecutado: crear `mkdtemp` bajo `os.tmpdir()`, escribir un único mapping SSO sintético en un archivo privado de roles, llamar `createV4ServerFromEnv` con ese archivo, un directorio temporal exclusivo, modo `sso` y secreto sintético. Azure/IA no reciben configuración. El servidor escucha puerto efímero en `127.0.0.1`; se llama `verifyV4Deployment({origin})` con fetch nativo, sin cookies ni identidad. Se comprueban `report.ok === true`, siete checks y estados `[200,200,200,200,200,401,401]`. En finally se cierran conexiones/servidor y se elimina el directorio temporal.

Salida observada: `config.sso`, `routing.index`, `assets.app.js`, `assets.context.js` y `assets.styles.css` pasan HTTP 200; `private-auth.access` y `private-auth.cases` pasan HTTP 401 con código `authentication`. Proceso exit 0. No se escribió ningún expediente, se emitió sesión ni se accedió a integraciones o servidores externos.
