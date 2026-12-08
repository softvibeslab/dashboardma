# Auditoría de fuentes del dashboard

Fecha: 8 de diciembre de 2026. Se revisó el expediente original completo antes de empaquetarlo como material local.

## Inventario observado del corte original

- 43 artefactos originales: 15 Markdown, 20 logs, cuatro PNG, un HTML, un script Python y dos JSON.
- Se excluye `.DS_Store`: es metadata del sistema, no evidencia.
- Se incluye también la historia aprobada. Los documentos y diseños del propio dashboard se añaden por separado.
- Todos los contenidos de texto se conservan completos; las imágenes se incluyen en base64. Se calcula SHA-256 de los bytes originales para cada fuente.
- `ui-green.log` y `ui-proposal-selection-green.log` son idénticos. Se mantienen ambos nombres por trazabilidad y no se suman como dos ejecuciones distintas.

## Interpretación de los resultados

- Estado final: CP4, CP5, recibo de publicación y UAT productiva.
- Diagnóstico inicial, baseline, preparación, bloqueo SSH superado y revisión anterior al despliegue se identifican como históricos.
- Los nueve logs RED registran fallos esperados anteriores a la corrección, no incidentes vigentes.
- CP1 y CP2 son referencias de requisitos/contrato. Sus textos previos no sustituyen el estado final: el producto conserva cuatro pasos, y el despliegue está acreditado aunque una precondición antigua conserve una casilla anterior.
- Las dos capturas de `design/` pertenecen al prototipo previo; su leyenda «Revisión pendiente» es histórica. Las dos capturas de `evidence/screenshots/` corresponden al producto local con datos sintéticos.
- La UAT productiva fue de consulta sobre un reporte vigente existente: no se generó otro reporte, no se envió una consulta y no se observó el último intento adicional de reapertura. La integración local sí verificó generación y reapertura.

## Revisión independiente

Un segundo agente cotejó los 43 artefactos y sus cuatro imágenes. No detectó secretos inesperados mediante su revisión y búsqueda de patrones de credenciales. Las fuentes conservan metadata interna de trazabilidad (rutas, identificadores y hashes); el entregable es local.

El empaquetado escapa `<`, `>` y `&` del JSON antes de insertarlo en HTML, presenta fuentes como texto y reserva la ejecución del prototipo a un iframe aislado solicitado por el usuario. El script operativo se presenta para consulta; no se ejecuta desde el dashboard.

## Extensión para el onboarding sobre la sesión real

El generador añade el expediente `2026-12-08-live-demo-onboarding` por inventario automático: Markdown, logs, JSON, SVG, PNG y scripts Python, excluyendo archivos ocultos, cachés y bytecode. Sus rutas llevan el prefijo de esa feature, por lo que no colisionan con los nombres del expediente original ni sustituyen sus hashes.

El alcance de las afirmaciones permanece separado: 694/694, smoke 7/7, cinco hashes HTTP y SSO corresponden a la entrega enrich publicada. El nuevo recorrido tiene su propio FTD, pruebas y evidencia. Un preflight es una comprobación previa, no un recibo de publicación; los RED son antecedentes TDD. El recibo y la UAT del nuevo recorrido sólo se incorporarán cuando existan y no se deducen de los resultados anteriores.

Las cifras de artefactos de este documento describen el corte original. El recuento y los hashes del dossier ampliado se obtienen del nuevo `dashboard-inventory.json` al regenerar; su revisión visual final queda en el acta de QA correspondiente.

El runner operativo del onboarding nuevo también se incluye como Referencia/Operación, igual que el de la entrega enrich. Sus bytes originales se embeben como texto para consulta offline; no se ejecutó durante el empaquetado ni la QA del dashboard.
