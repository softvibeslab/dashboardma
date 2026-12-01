# Validación de Entrega en navegador e impresión

Fecha: 2026-12-01. Datos exclusivamente sintéticos. Se ejecuta la aplicación V4 real contra respuestas locales del contrato existente; no se consulta ni modifica un requerimiento de producción.

## T02 RED → GREEN

- RED: `node --test test/v4-delivery-template-browser.test.js`. Falla porque la vista anterior no contiene «I. Especificación funcional». Evidencia: `browser-red.log`.
- GREEN: `V4_DELIVERY_EVIDENCE=work/features/2026-12-01-onboarding-v4-delivery-template/evidence node --test test/v4-delivery-template-browser.test.js`. Resultado: **1/1 aprobada**, 11 páginas de PDF, ninguna excepción de navegador ni mutación HTTP. Evidencia: `browser-green.log`, `browser-delivery-result.json`.

La prueba conserva las expectativas originales. Se corrigió una espera del propio harness: el primer `Page.reload` podía devolver el botón del documento anterior; ahora espera el nuevo contexto de página. `browser-intermediate-reload.log` conserva ese resultado. Después se detectó un defecto real de impresión: el enlace «Saltar al contenido» aparecía encima de líneas de Historia. La implementación oculta el enlace al imprimir Entrega. Evidencia de reproducción: `browser-intermediate-print-ui.log`, `print-first-intermediate.png`.

## Cobertura observada

- Los tres bloques de la plantilla y el contenido guardado aparecen en Entrega.
- Un lector ve la aceptación vigente sin recibir la acción de preparar entrega técnica. Esta acción continúa dependiendo de su permiso explícito.
- La descarga conserva el endpoint Markdown y su etiqueta informa `.md`. El botón de PDF llama a la impresión del navegador.
- Escritorio de 1440 px y móvil de 390 px: documento y tablas sin desbordamiento horizontal, incluso con valores largos sin espacios.
- El PDF largo conserva **240 segmentos únicos**, repartidos en Historia y un criterio, más los marcadores finales de Historia, criterio, escenario, respuesta y fuente. Ninguna página está vacía; no se imprimen barras, navegación, controles, título duplicado ni entregas previas.
- Se revisaron visualmente las páginas 1, 2, 9, 10 y 11, además de la ficha en móvil. Historia y criterios continúan entre páginas; control documental, pendientes técnicos y anexos son legibles.
- La prueba no transforma una decisión funcional en firma ni ejecución de escenarios.

## Artefactos

- `browser-delivery-desktop.png`, `browser-delivery-mobile.png`: vista y acciones en ambos tamaños.
- `browser-delivery-document-mobile.png`: documento desplazado a la tabla de Historia en móvil.
- `print-delivery-long.pdf` y `print-delivery-long.txt`: PDF completo y extracción de texto para comprobar integridad.
- `print-page-1.png`, `print-page-2.png`, `print-page-9.png`, `print-page-10.png`, `print-page-11.png`: páginas inspeccionadas del PDF final.

Chrome y `pdftotext` son herramientas instaladas en el entorno de verificación. La prueba busca Chrome en las mismas ubicaciones que las pruebas V4 existentes y admite `V4_BROWSER_PATH`/`CHROME_BIN`. No se añadieron dependencias de aplicación.
