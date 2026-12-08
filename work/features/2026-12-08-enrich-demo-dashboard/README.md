# Dashboard de la demo enrich

[Abrir dashboard](../2026-12-08-enrich-agent-handoff/dashboard.html).

El HTML funciona por doble clic en un navegador y puede copiarse como un solo archivo: incluye las fuentes, capturas, diagramas y prototipo. Los enlaces al producto y a los archivos originales requieren sus destinos; la lectura y descarga integrada de la evidencia funciona offline.

## Uso

- **Resumen:** entrada explícita «Iniciar onboarding en vivo», ocho pantallas del caso real y separación entre la entrega enrich publicada y el nuevo recorrido publicado y comprobado con SSO. El enlace abre otra pestaña; puede requerir la sesión corporativa.
- **Recorrido:** cambiar el estado ilustrativo y seleccionar nodos o pasos.
- **Arquitectura:** explorar cómo se conectan las fuentes, el reporte, la guía y la decisión humana.
- **Guion de demo:** guion original del enrich, diez escenas para 9:30; modo presentación con flechas izquierda/derecha, notas y Escape para salir. Es distinto del onboarding de ocho pantallas dentro de V4.
- **Evidencia:** buscar dentro de todos los documentos, filtrar, abrir la fuente completa o descargarla.
- **Materiales:** ampliar capturas, abrir el prototipo aislado o imprimir el dossier.

[Wireframe](design/wireframe.svg) · [Flujo del dashboard](design/flow.md) · [Validación](evidence/dashboard-qa.md) · [Auditoría de fuentes](evidence/source-audit.md).

## Regenerar

Desde la raíz del checkout:

```sh
python3 work/features/2026-12-08-enrich-demo-dashboard/build-dashboard.py
```

La plantilla es `dashboard-template.html`; el contenido curado, `dashboard-content.json`. El builder inventaría el expediente original y añade todos los `.md`, `.log`, `.json`, `.svg`, `.png` y `.py` de [live-demo-onboarding](../2026-12-08-live-demo-onboarding/ftd.md). Excluye metadata del sistema, cachés, bytecode y el propio HTML de salida; embebe las fuentes y produce un inventario SHA-256.

El preflight se identifica como preparación, los RED como antecedentes TDD y el recibo de publicación como fuente independiente. Los resultados 694/694, smoke 7/7, cinco hashes HTTP y la UAT SSO pertenecen a la entrega enrich `9cabea0`; no se atribuyen al nuevo recorrido. La nueva entrega registra 696/696, smoke 7/7, tres hashes coincidentes y su propia UAT corporativa en el expediente live-demo-onboarding.

El HTML final se regenera después de incorporar gates y recibos. La validación anterior de 51 fuentes sigue disponible como antecedente; no acredita por sí sola esta ampliación. El dossier privado permanece offline: su botón sólo navega a V4 al pulsarlo y no publica las fuentes ni consulta la red automáticamente.

El runner operativo del nuevo expediente se conserva como fuente de consulta offline, con categoría Operación y estado Referencia. El dashboard lo presenta como texto y nunca lo ejecuta.
