**Aprobación v3:** «hazlo» — PO solicitante, conversación Codex 2026-11-27, después de presentar diseño y contrato. Las notas previas se conservan como línea base; implementación autorizada.

# CP1 — Contexto y diferencias verificadas

**Estado:** aprobado con el paquete v3.

El frontend lanza la generación, descarta el recibo `execution` y muestra un aviso; el polling usa la vista completa y puede detenerse ante conflictos. Los estados documentales son in-progress/completed/failed/obsolete/interrupted; no existe progreso porcentual ni traza de herramientas en tiempo real. El callback Hermes disponible solo informa running.

Las propuestas contienen necesidad/contexto, criterios, ambigüedades/preguntas y referencias, sin área. El diagnóstico tiene preguntas con área, pero es un resultado distinto y no se ejecuta antes de Resumir contexto. Mostrarlo como si fueran puntos de la propuesta sería incorrecto.

Preguntas ya proporciona área/persona, bandeja de área, permisos, respuestas, confirmación, idempotencia y deduplicación exacta. La incorporación documental antigua crea preguntas sin área y con autor responsable; no satisface el nuevo flujo. Reutilizar el núcleo de adopción de preguntas gestionadas y sus endpoints de asignación.

La nueva propuesta compartible debe capturar contexto caseOnly antes de inferir. Filtrar referencias después de una generación con fuentes de otros proyectos no demuestra que sus conclusiones sean compartibles.

Revisión independiente backend y frontend realizada en solo lectura; ambas confirman necesidad de contrato adicional. El popup debe coordinarse con conflicto, chat móvil y visor de archivos; no sustituir diálogos ni sobrescribir borradores.

La ampliación v2 incorpora originales propios, extracción, grafo y recuperación de evidencia antes de generar. V4 no tiene upload, extractor PDF/Office/OCR ni grafo operativo. El upload legacy y las fuentes Graphify curadas de V3 no constituyen una integración reutilizable con los contratos/ACL de V4. Los originales Azure ya visualizables siguen sin convertirse automáticamente en texto leído por IA.

La respuesta posterior «1,2 y tambien links o urls» cierra formatos/OCR e incorpora captura de enlaces versionada. El posterior «hazlo» aprobó el paquete v3 de flujo/diseño/contrato completo, incluyendo incorporación selectiva como preguntas. Criterios, escenarios y fixtures en la historia; wireframes/diagramas en design/. No se consultaron expedientes reales ni se invocó inferencia productiva durante esta investigación.
