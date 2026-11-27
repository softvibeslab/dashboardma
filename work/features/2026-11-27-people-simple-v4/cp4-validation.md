# CP4 — validación
Estado: pruebas locales completas y publicación verificada el 2026-11-27.
| Tarea | Fase | Comando | Salida observada |
|---|---|---|---|
| T01/T02 | RED | node --test test/people-simple-domain.test.js test/people-v4-projection.test.js test/people-v4-integration.test.js | 11 fallos de comportamiento antes de implementar; backend-red.txt |
| T01/T02 | GREEN | npm run test:people | 26/26 PASS incluyendo legado, dominio, proyección, integración y navegador; people-suite-green.txt |
| T02-recovery | RED | node --test test/people-v4-projection.test.js | Reinicio con lock residual devolvía 503; backend-orphan-lock-red.txt |
| T02-recovery | GREEN | node --test test/people.test.js test/people-simple-domain.test.js test/people-v4-projection.test.js test/people-v4-integration.test.js | 25/25 PASS, recupera proyección sin duplicar historia; backend-orphan-lock-green.txt |
| T03 | RED | node --test test/v4-team-directory-active.test.js test/v4-team-directory-status.test.js | 8 fallos iniciales por active/hash/ruta; v4-active-red.txt |
| T03 | GREEN | npm run test:v4 | 234/234 PASS, 225 previas y 9 nuevas; v4-regression.txt |
| T04 | RED | node --test test/people-simple-browser.test.js | Ruta Equipo 404; frontend-red.txt |
| T04 | GREEN | npm run test:people | Recorrido real Chromium PASS, escritorio/móvil; people-suite-green.txt |
| T04-vinculo | RED | node --test test/people-simple-browser.test.js | Botón reintento expuesto para persona sin vínculo; frontend-unlinked-red.txt |
| T04-vinculo | GREEN | npm run test:people | No anuncia aplicación personal desde verificación global; people-suite-green.txt |
Sintaxis People/V4 y git diff --check: PASS. Evidencia detallada en backend-validation.md, backend-orphan-lock-validation.md, v4-active-validation.md y frontend-validation.md dentro de evidence.
Excepcion TDD: recuperación íntegra fuente People publicada, diseño, configuración, despliegue y documentación se verifican por hashes, preflight, smoke y revisión, sin inventar RED.
TRUST 5: Tested con 260 pruebas y RED/GREEN; Readable con manual y mensajes en español; Unified con un escritor People y proyección V4; Secured con SSO/Origin/roles intactos y bindings explícitos; Trackable con historia aprobada, ADR005 y commits/recibo de publicación en CP5. Prueba humana de login Azure queda como UAT; no se usaron cookies productivas fabricadas.

Publicación: preflight aislado con UID 1000/GID 984 PASS; SSO, Azure y Hermes disponibles. Ambos contenedores healthy. Las 12 comprobaciones públicas de Equipo/Personas/estado/login y las 7 de V4 pasan; HTML/JS/CSS de las dos vistas coinciden byte a byte con el release. El productor y consumidor leen revisión 1 y la misma huella; el canónico contiene nueve áreas y once membresías. Roles, fuente, catálogo y los cuatro archivos de expedientes/chat se conservaron; V2/V3 mantienen contenedor, imagen e inicio. [Recibo](evidence/deployment.json), [smoke público](evidence/public-smoke.json) y [cierre](cp5-closure.md).
