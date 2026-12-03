# Revisión independiente de Entrega con plantilla

Fecha: 2026-12-01. Revisor: agente `delivery_design`, distinto de los autores del renderer y de la integración. Solo se escribió este informe; no se modificó código productivo.

## Resultado

Sin hallazgos materiales abiertos en el código final revisado. Se identificó y corrigió una desviación visual: la impresión transformaba siempre el flujo en vertical; el CSS final conserva `display:flex` y flechas horizontales, conforme al formato base. Revisión final incluye Historia dentro de la tabla, nota de iniciativa condicional, fondo blanco de impresión y ajuste tipográfico/sangría móvil.

## Alcance y evidencia

- Comparación de `public/onboarding-v4/app.js`, `context.js` y `styles.css` contra `.runtime/v4-area-assignees-release/public/onboarding-v4/`.
- Lectura directa de la plantilla PDF, `test/v4-delivery-template.test.js`, `test/v4-delivery-template-browser.test.js` y contrato real de `src/onboarding-v4/model.js`.
- Ejecución independiente final: `node --test test/v4-delivery-template.test.js` → **10 pruebas aprobadas, 0 fallidas**.
- Inspección de capturas reales de navegador en escritorio/móvil, incluida `browser-delivery-document-mobile.png`, con Historia y criterios visibles dentro de sus tablas. No se usa el wireframe como prueba de implementación.
- Lectura del resultado final del agente QA en `browser-delivery-result.json`: vista 1440/390, PDF largo de **11 páginas**, cinco marcadores finales conservados, **0 mutaciones y 0 errores de navegador**. Este resultado es evidencia ejecutada por QA; no se atribuye como ejecución independiente del revisor.

## Comprobaciones

1. **Datos:** conserva los campos que mostraba la ficha anterior y añade escenarios completos, referencias de criterios y control documental. Solo lee el funcional guardado; no incorpora propuestas pendientes. Las listas son cadenas conforme a `normalizeFunctional`, por lo que el filtrado de valores no textuales no elimina datos válidos del contrato.
2. **Aceptación:** exige estado aceptado, última decisión coincidente con versión/hash/aprobador y ausencia de bloqueos funcionales/de revisión. Coincide con `accepted()` del modelo y es independiente de `canHandoff`. Una aceptación histórica queda identificada como no vigente.
3. **Firmas y versiones:** no convierte asignaciones en aceptación ni inventa firmas. Los autores y fechas de versiones proceden de eventos auditados ligados a la versión; no usa como autor/fecha de creación el evento posterior que archivó un snapshot.
4. **Formato:** presenta los tres bloques, tablas y campos de la plantilla; cliente/técnica/RACI no capturados permanecen explícitos. Iniciativa y referencia de proyecto no se presentan como nombres o épicas verificadas.
5. **Escape y vínculos:** todo contenido dinámico se escapa. Maquetas solo enlazan protocolos HTTP/HTTPS y usan `noopener noreferrer`; protocolos ejecutables quedan como texto. Los vínculos de Azure conservan la validación canónica existente.
6. **Contrato:** integración limitada al renderer frontend y CSS. Se mantienen handlers, exportación Markdown, permisos y paquete de entrega existentes, sin nuevos modelos, llamadas de escritura o endpoints.
7. **Impresión/móvil:** CSS acotado a la ficha; tablas ajustables, texto largo con quiebres, encabezados repetibles y saltos dentro de filas extensas. Controles, encabezado duplicado y paneles de entregas quedan fuera del PDF. La prueba de navegador verifica contenido completo por marcadores y ausencia de mutaciones.
8. **Ajustes finales de formato:** Historia usa cabecera y contenido `colspan="4"` en la tabla de identificación. La nota de iniciativa se muestra solo si existe texto registrado. La prueba adicional comprueba ambos comportamientos. `font-size/line-height: inherit`, eliminación de sangría de actores y fondo blanco se limitan al documento de entrega.
9. **Carrera en harness de áreas:** se comparó `test/v4-area-assignees-browser.test.js` contra el release anterior. El único cambio espera hasta recibir el nuevo POST de asignación antes de evaluar una notificación que podía seguir visible desde el guardado previo. Se conservan sin relajación las expectativas de exactamente un POST nuevo y payload `{areaId:'data', ownerId:''}`; también permanecen los checks de no autoguardado y botón habilitado. No se modificó código productivo de asignaciones.

## Observaciones no bloqueantes

- Cerrado: el mock inicial del navegador empleaba `displayName`; el agente QA lo corrigió a `name`, conforme a `caseView`, y también usa `audit.type` real.
- Cerrado: se añadió e inspeccionó una captura móvil de la ficha, además de la captura inicial de navegación/toolbar.
- Este informe no acredita publicación ni una sesión real de producción; esas comprobaciones corresponden al cierre de la feature.
