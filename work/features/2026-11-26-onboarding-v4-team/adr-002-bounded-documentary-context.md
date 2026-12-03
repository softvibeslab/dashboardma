# ADR-002 — contexto documental extenso dentro del límite existente

Fecha: 2026-11-27. Estado: implementado como corrección de REQ-008/REQ-010 del CP2 aprobado. Solicitud: «No genera la propuesta … ni para Resumir contexto ni para Enriquecer funcional». Evidencia y alcance: [incidente](generation-fix.md).

## Contexto y decisión

El expediente afectado produce una proyección de aproximadamente 142 KB. DocumentaryAI limita solicitudes a 48 KB; el worker además cuenta el JSON anidado y una reserva de 2048 bytes. Por ello, una solicitud que cabe en el adaptador puede todavía exceder el worker.

V4 prepara una copia determinista acotada con presupuesto conservador de 40 KB, contando ambas serializaciones. Mantiene el snapshot original, sus identificadores, su hash canónico y los índices de adjuntos. El hash documental describe la copia efectivamente enviada. Las fuentes pequeñas mantienen su proyección previa.

La guía humana y el resumen revisado no se recortan. Se reserva espacio para las citas de ese resumen, después para campos de raíz/hijos, comentarios y adjuntos. Las referencias sin contenido enviado se excluyen del contrato de salida. Una entrada cuyos derivados no dejan espacio devuelve `context-limit`. Preview y propuesta declaran extractos y omisiones; la confirmación existente avisa del contexto parcial.

## Consecuencias y alternativas

Se recupera la generación dentro del broker existente, sin alterar V3, el worker, límites compartidos, fuentes guardadas ni aceptación humana. La propuesta puede no cubrir información de las secciones omitidas y debe contrastarse con los originales. Se muestran esas limitaciones antes de generar y al revisar el resultado.

Elevar los límites compartidos habría cambiado el contrato operativo y afectado V3. Una generación por fragmentos requeriría varias inferencias, agregación y política de costes; queda fuera del arreglo solicitado. No se implementa silenciosamente.

## Evidencia ejecutada

Broker auténtico con runtime simulado, constructor Python auténtico sin red, ambos propósitos y resúmenes revisados, citas omitidas rechazadas, originales intactos. Chrome verifica preview, cancelación sin inferencia, propuestas visibles y conservación de la ficha. En VPS, el expediente original pasa en memoria con 32 218/32 217 bytes y cero llamadas al proveedor. [Evidencia](evidence/generation-context-tdd.md).
