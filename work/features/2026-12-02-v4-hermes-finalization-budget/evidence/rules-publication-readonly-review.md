# Verificación de la publicación de instrucciones de listas

**PASS: 13/13 comprobaciones de lectura a las 16:38:22 UTC del 2026-12-02**, antes de reanudar el job desde la interfaz.

La publicación `8c4de364fadd8f09b07eacfcc2750d9fa65808c5` cambió únicamente el broker y conservó el worker de la base nativa `3cd3a11`. La imagen Web sigue en `a7869eb` con el mismo image ID. Perfil, SOUL, modelo, runtime, extractor, servicios ajenos y configuración se conservaron.

El caso permanece byte por byte igual a antes del corte: 573825 bytes, revisión 42, versión funcional 6 y dos confirmaciones. Las etapas de necesidad y alcance continúan completadas; reglas conserva su primer intento fallido. Esta auditoría no reanudó ninguna etapa ni generó o incorporó una propuesta.

Los recibos acreditan 19 archivos del volumen preservados y SQLite con 64 filas, bytes y semántica iguales. El drenaje duró 109.293 segundos; terminó con dos muestras de reposo, cero jobs activos —incluida ecosystem— y Hermes idle. El gate POST fue verificado públicamente y retirado. La auditoría posterior confirmó Web, Hermes y extractor saludables.

La publicación y esta lectura no acreditan todavía el recorrido completo del caso, la incorporación, el diagnóstico posterior, respuestas nuevas confirmadas ni aceptación humana. Sus resultados se documentarán por separado. Se conservaron las evidencias de la primera publicación y del rechazo de reglas, sin sobrescribirlas.

Evidencia sanitizada: [baseline](rules-publication-readonly-baseline.json), [preflight](rules-publication-preflight.json), [publicación](rules-publication-deployment.json). Sin identificadores de caso/personas, contenido fuente, filas de SQLite, configuración ni secretos. Cero inferencias, escrituras de caso/job o reinicios por parte de esta auditoría.
