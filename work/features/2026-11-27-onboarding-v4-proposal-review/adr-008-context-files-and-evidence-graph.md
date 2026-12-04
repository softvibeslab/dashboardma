**Aprobación v3:** «hazlo» — PO solicitante, conversación Codex 2026-11-27, después de presentar diseño y contrato. Las notas previas se conservan como línea base; implementación autorizada.

# ADR-008 — Archivos propios y grafo de evidencia del expediente

**Estado:** accepted por aprobación del paquete v3 mediante «hazlo».
**Fecha:** 2026-11-27

## Contexto

El usuario solicita agregar documentos antes de generar, analizarlos y conectarlos con el contexto en un grafo que aporte al enriquecimiento. V4 tiene visor Azure, catálogo y diagnóstico; no tiene ingreso de archivos propios, extractor binario ni grafo operativo.

## Decisión propuesta

Guardar originales/capturas inmutables y manifiestos versionados bajo el almacenamiento privado de V4. Extraer PDF/DOCX/XLSX/texto y aplicar OCR a imágenes/PDF escaneados mediante un worker aislado del servidor HTTP y sin red ni credenciales de Hermes. Un capturador separado recupera URLs con destinos/redirecciones validados y sin credenciales V4/Azure; el extractor no obtiene acceso libre a red. Elegir y verificar dependencias, versiones y recursos en CP3 antes del primer código. OCR y URLs están incluidos por respuesta explícita del PO en Q-02.

Reutilizar el diagnóstico para obtener hallazgos/preguntas citados. Construir un grafo de procedencia a partir de fuentes, fragmentos, citas, áreas propuestas y recibos de adopción/asignación. El grafo y la búsqueda textual guían la recuperación de fragmentos originales para la generación; no se tratan como evidencia independiente. No se añade un producto Graphify, base vectorial o servicio externo como requisito implícito.

Cada ejecución congela selección, versiones, permisos, fragmentos y versión del algoritmo de recuperación. Los cambios relevantes actualizan dependencias y obsolescencia, sin perder preguntas ni decisiones previas. El contrato detallado y los límites propuestos están en `context-files-graph-contract.md`.

## Alternativas y consecuencias

- Reutilizar upload legacy: sus entidades y autorización no corresponden a V4; requiere otro contrato, no un cambio de URL.
- Guardar solo texto: perdería original, posibilidad de contraste y trazabilidad de la extracción.
- Grafo solo visual: no cumple la solicitud de enriquecer mediante el contexto conectado.
- Instalar un servicio externo de grafo/extracción por defecto: agrega decisiones y transmisión de datos que el usuario no pidió; se evaluará solo si el alcance acordado lo requiere.

La solución requiere almacenamiento, procesamiento y pruebas nuevos. El tamaño del temporal actual debe revisarse para los límites propuestos. Archivos/capturas quedan disponibles para personas con acceso al expediente; no se publican globalmente ni modifican Azure. La aprobación del diseño completo sigue pendiente; no se ha implementado esta decisión.
