# Revisión independiente de metodología, progreso y checkpoints

Fecha: 2026-12-02. Alcance: T01/T03, contrato CP2 aprobado. Revisión de código y pruebas ejecutadas sobre datos sintéticos en el worktree de entrega. No se modificó estado productivo ni el perfil/worker nativo de Hermes.

## Resultado observado

37/37 pruebas aprobadas en `node --test test/v4-ecosystem-methodology.test.js test/v4-ecosystem-progress.test.js test/v4-ecosystem-checkpoints.test.js test/v4-ecosystem-progress-http.test.js`. [Salida completa](progress-checkpoints-independent-green.txt).

El paquete contiene 27 recursos de `a0d4f9fdb50482527dd17140f8159e73330c2381` con hashes por recurso y pin compilado. El constructor reproduce los mismos bytes y manifiesto. Las ocho instrucciones por etapa usan fragmentos verificables; el repositorio completo no se envía al modelo. [Evidencia T01](methodology-validation.md).

## Hallazgos reproducidos y corregidos

- Preguntas confirmadas ocultaban diagnósticos obsoletos y nuevas propuestas bloqueantes. Ahora ambas condiciones siguen visibles en el avance.
- Una aceptación heredada podía mostrar avance de revisión/entrega completo con nuevos requisitos funcionales faltantes. Esas dependencias permanecen pendientes y aparecen en la cadena de bloqueo.
- La entrega consultaba `functionalVersion` dentro de handoffs que guardan `functionalRevision`; se reconoce el paquete real y se invalida ante cambios funcionales.
- CP0/CP1 podían cambiar su documento visible sin cambiar su huella. El hash incluye el cuerpo completo y la decisión previa deja de aplicarse al nuevo artefacto.
- CP4 aceptaba evidencia hasta un minuto en el futuro y URLs con usuario/contraseña. Ahora rechaza fechas futuras y credenciales, incluidos parámetros de autenticación conocidos; conserva parámetros ordinarios de identificación de resultados.
- El cálculo de avance no comprobaba la metodología ni las dependencias funcionales de un detalle incorporado. Ahora exige contexto, bundle y hashes de campos vigentes, igual que la proyección compartida del expediente.
- El exportador convertía un No aplica justificado en Pendiente. Conserva la declaración y su fundamento.

Los registros RED están en [progreso](progress-independent-red.txt), [checkpoints](checkpoints-independent-red.txt), [procedencia](provenance-independent-red.txt) y [exportación/evidencias](export-evidence-independent-red.txt). Se corrigió una expectativa del test de recibos cruzados para respetar el error HTTP409 ya existente del modelo (`idempotency-conflict`); no se cambió ese contrato para adaptar la implementación a la prueba.

## Casos de borde y límites comprobados

- Porcentaje redondeado hacia abajo, No aplica fuera del denominador, preguntas no evaluadas con `percent=null` y acción informativa para analizar.
- Contexto manual sin Azure; lectura parcial aceptada solo tras revisión razonada; cambios A→B→A invalidan revisiones y confirmaciones anteriores.
- Respuesta escrita no equivale a respuesta confirmada. Observaciones abiertas no se resuelven por generar contenido.
- Cada enlace de la cadena crítica corresponde a una dependencia declarada; preguntas independientes no reciben un orden inventado.
- Ciclo completo CP0→CP5 con artefacto exacto y seis decisiones humanas. CP4 necesita las tres clases de evidencia y no permite que su aprobador sea quien las registró. La UI recibe `canApprove=false` en ese caso.
- Recibos idempotentes y colisiones de identificador rechazadas entre acciones de checkpoints y del modelo existente.
- Exportación de los 24 apartados y CP0–CP5; cobertura criterio→escenario, datos de prueba y huecos explícitos. No se declara ejecución de escenarios planificados.

## Revisión integrada y pendientes ajenos al alcance

Se revisaron rutas y proyecciones: el servidor usa acceso del catálogo y actor autenticado; las propuestas privadas permanecen filtradas por actor; el contenido Markdown se muestra escapado en la interfaz. Los botones de aprobación usan la capacidad calculada por servidor. Se reportó al responsable de UI que el modal de detalles debía mostrar `current=false` como necesidad de actualización, además de conservar su base sustentada/hipótesis.

La verificación del proveedor real, regresión completa, navegador, gobierno y despliegue corresponde al cierre integrado. Este informe no afirma que se haya publicado ni que Hermes haya ejecutado pruebas del producto enriquecido.
