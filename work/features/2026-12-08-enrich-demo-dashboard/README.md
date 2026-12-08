# Dashboard de la demo enrich

[Abrir dashboard](../2026-12-08-enrich-agent-handoff/dashboard.html).

El HTML funciona por doble clic en un navegador y puede copiarse como un solo archivo: incluye las fuentes, capturas, diagramas y prototipo. Los enlaces al producto y a los archivos originales requieren sus destinos; la lectura y descarga integrada de la evidencia funciona offline.

## Uso

- **Resumen:** qué se publicó, métricas, cobertura y límites.
- **Recorrido:** cambiar el estado ilustrativo y seleccionar nodos o pasos.
- **Arquitectura:** explorar cómo se conectan las fuentes, el reporte, la guía y la decisión humana.
- **Guion de demo:** diez escenas para 9:30; modo presentación con flechas izquierda/derecha, notas y Escape para salir.
- **Evidencia:** buscar dentro de todos los documentos, filtrar, abrir la fuente completa o descargarla.
- **Materiales:** ampliar capturas, abrir el prototipo aislado o imprimir el dossier.

[Wireframe](design/wireframe.svg) · [Flujo del dashboard](design/flow.md) · [Validación](evidence/dashboard-qa.md) · [Auditoría de fuentes](evidence/source-audit.md).

## Regenerar

Desde la raíz del checkout:

```sh
python3 work/features/2026-12-08-enrich-demo-dashboard/build-dashboard.py
```

La plantilla es `dashboard-template.html`; el contenido curado, `dashboard-content.json`. El builder inventaría el expediente original, excluye metadata del sistema y el propio HTML de salida, embebe las fuentes y produce un inventario SHA-256.
