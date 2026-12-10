# FTD: estimación front/back y chat del informe

**Fecha:** 2026-12-10
**Carril:** FTD
**Historia:** no. El solicitante pidió seguir en `feat/v4-enrich-orgs-pert-agent` con el plan de la reunión: secciones del reporte y el botón del agente.

## Claridad

**Solicitud:** El informe de descubrimiento debe separar horas de front y de back, mostrar factores, ruta crítica, capacidad, entrega al cliente, matriz de criticidad y validación de desarrollo. Un botón flotante abajo a la derecha abre un chat de ese informe.

**Entendimiento:** Las horas salen solo de O/M/P que vengan en el análisis. Si no vienen, la sección queda pendiente. No se inventa calendario ni el segundo Excel. El chat cita este informe y no llama a Hermes. La página estática `/dashboard/enrich/sfa/` no se regenera. La calculadora de planeación (`calculator.js`) no cambia: las dependencias de esa calculadora siguen siendo horas confirmadas, no un 5% automático.

**Hecho cuando:**

- Una historia con `aprobado` Sí suma front y back por separado con PERT `(O+4M+P)/6`, 10% de unitarias y 5% de dependencias, cada uno sobre su propio lado.
- Si el back no trae horas, el front conserva su 5%. Las unitarias de back no usan el PERT de front.
- Una historia con `aprobado` distinto de Sí no entra al total aprobado.
- Sin O/M/P, sin dependencias o sin criticidad, el informe lo dice y no rellena cifras.
- La capacidad no arma semanas.
- La copia del cliente no lleva esas horas ni el chat.
- El botón solo aparece en el informe interno y responde con el texto de este informe.

## Decisiones pendientes

- Estrella debe confirmar que el 10% y el 5% aplican por lado aunque el otro lado sea 0. Esta versión usa esa regla de la reunión y no copia el error de la plantilla Excel. Hasta su confirmación, las cifras son «Propuesto IA» y no son cotización.
- El segundo archivo de capacidad no está. El calendario queda vacío.
- El perfil enrichagent no se invoca desde el botón. El servidor de producción no tiene ese perfil.

## Evidencia

| Tarea | Estado | Comando | Salida |
|---|---|---|---|
| T01 | RED | `node --test test/v4-discovery-estimate.test.js` | `buildDiscoveryEstimate` es `undefined`, no una función. |
| T01 | GREEN | `node --test test/v4-discovery-estimate.test.js test/v4-discovery-report.test.js test/v4-discovery-render-safety.test.js test/v4-calculator.test.js` | 22/22 pass. Chrome: `test/v4-discovery-page-browser.test.js` 3/3, incluida la pestaña Estimación y el chat sin calendario. |
| T02 | RED | `node --test test/v4-discovery-estimate.test.js` | Preguntar por HU-01 respondía «Ese dato no está en este informe.» |
| T02 | GREEN | `node --test test/v4-discovery-estimate.test.js test/v4-discovery-page-browser.test.js` | 2/2 y Chrome 4/4. La pestaña lista front 9.20 h y back 2.30 h de HU-01. El chat cita esa historia. La copia del cliente no muestra 9.20. |
