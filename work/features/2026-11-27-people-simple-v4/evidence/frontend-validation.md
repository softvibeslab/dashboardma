# Validación de la vista Equipo

Diseño aprobado: `../design/approved-wireframe.png`. Se siguió la guía `skills-neutral/ui-from-design.md` del marco, conservando HTML/CSS/JavaScript y tokens del wireframe aprobado. Datos de navegador ficticios; ninguna sesión corporativa fabricada.

| Tarea | Fase | Comando | Resultado observado |
|---|---|---|---|
| T04 | RED | node --test test/people-simple-browser.test.js | La nueva ruta devuelve 404 en lugar de la pantalla aprobada; frontend-red.txt. |
| T04 | GREEN | npm run test:people | 26/26 PASS, incluida prueba real Chromium del recorrido completo; people-suite-green.txt. |
| T04-vinculo | RED | node --test test/people-simple-browser.test.js | El reintento de una persona sin vínculo podía verificar la proyección global; frontend-unlinked-red.txt contiene la aserción del control expuesto indebidamente. |
| T04-vinculo | GREEN | npm run test:people | Persona sin vínculo conserva mensaje específico y no ofrece reintento que pueda anunciar aplicación personal. |

Recorrido: búsqueda por nombre/correo y filtros, selección múltiple/principal, conservación de notas/responsabilidades, escritura concurrente sobre la misma persona con comparación de lo guardado y borrador, creación/archivado, edición desde vista completa conservando principal, fuente Azure/fecha, escaping XSS, lectura sin administración y comparación real con endpoint V4. Los controles exteriores vuelven a habilitarse al terminar una escritura/actualización. Guardado y verificación derivada se separan; la comprobación atrasada no sobreescribe una más reciente.

Capturas desktop 1440 y móvil 390 en screenshots/equipo-*.png; sin desbordamiento horizontal, dialog modal con Escape y devolución de foco. Los nombres mostrados en capturas son sintéticos. La prueba de XSS se ejecuta antes de sustituir el nombre de ataque por el nombre ilustrativo de la captura.

Revisión independiente encontró bloqueo residual de controles, conflicto sin comparación, foco destruido al rerenderizar y reintento sin vínculo. Se corrigieron. Los logs intermedios se conservan; una limpieza inicial de Chrome produjo ENOTEMPTY y se corrigió esperando su terminación, sin cambiar expectativas funcionales.

Límite: la prueba histórica `people-browser.test.js` recuperada desde ac4450d integra endpoints del V2 productivo que no pertenecen a esta rama local; no se declara reejecutada aquí. El nuevo recorrido prueba la pantalla completa para organización contra el mismo People real; no se modifica ni se reconstruye V2/V3.
