# Revisión independiente y replay de captura real

**Resultado:** PASS del arreglo de captura vacía y de sus límites de presupuesto. Cobertura parcial explícita; no es una aprobación ni una generación nueva.

## Replay observado

Se reconstruyeron las ocho capturas del pipeline sobre una copia privada del caso y sus cuatro fragmentos seleccionados. El catálogo original coincide exactamente con el catálogo vacío por defecto (revisión 0, misma huella); no se exportaron credenciales ni configuración de terceros. Se reutilizó actor/roles exclusivamente en memoria para la proyección, sin crear una sesión ni invocar acciones productivas.

| Verificación | Resultado observado |
|---|---|
| Ocho capturas dentro de 14000 bytes | PASS: 14000 bytes en cada etapa, tras la segunda pasada de expansión |
| Ocho payloads dentro de 34000 bytes | PASS: 16449–18043 bytes |
| Evidencia legible necesaria | PASS: título, necesidad, descripción Azure y un fragmento del archivo en las ocho etapas |
| `authorized_context` real del worker, ejecutado localmente sin inferencia | PASS: 2838–2845 bytes, cuatro fuentes, dentro del límite de 8000 |
| Procedencia y vigencia | PASS: manifiesto íntegro; 54 bindings conservados; `contextDependencyHash` idéntico al original; `revalidate()` pasa |
| Cambio de fuente omitida | PASS: modificación solo en copia de memoria; `revalidate()` rechaza con `proposal-stale` en las ocho capturas |
| Preservación | PASS: objeto de caso sin mutación; producción mantiene revisión 38 y versión funcional 6 |

La lectura final del archivo productivo coincide con el snapshot anterior al replay: **515617 bytes**, SHA-256 **5b6c933d1b44665e79eff47593605a6cec8a95e7576c183773ce05abffae3a83**. La comparación acredita este intervalo; no constituye un bloqueo transaccional de otros usuarios.

## Cobertura y límites reales

El arreglo transforma cero fuentes legibles en cuatro fuentes, pero no afirma lectura completa. El replay final con expansión contiene 611–633 bytes de texto por captura: título de 8 bytes, extracto de necesidad de 379–405 bytes, extracto Azure de 202–206 bytes y fragmento de archivo de 18 bytes. Declara `partial: true`, 66 fuentes omitidas y tres fragmentos omitidos. El fragmento de 18 bytes es el fragmento real completo recuperado; no se amplió ni se inventó contenido.

La primera versión del arreglo, previa a la expansión, entregaba 430–440 bytes legibles por captura y dejaba 177–204 bytes de presupuesto disponibles. Se conservan sus resultados con sufijo `before-expansion`. El replay final vuelve a comprobar presupuestos, tipos de fuente, hashes y revalidación; no reutiliza el PASS anterior como evidencia de la segunda pasada.

Esta validación prueba captura, transporte local de la herramienta y revalidación. No ejecuta Hermes, no acredita calidad de una propuesta futura y no confirma respuestas ni aprueba checkpoints. La siguiente ejecución debe mostrar y respetar la cobertura parcial.

La causa original se reprodujo con la misma huella de contexto del resultado conservado por el broker: la captura de 13679 bytes contenía cero fuentes; 9763 bytes correspondían a binding y 1607 a trazas de recuperación. El validador rechazó correctamente la ausencia de lecturas. La salida privada existente y el replay no consumieron un intento nuevo.

## Revisión de la receta de publicación

El diff contra `2026-12-02-onboarding-v4-descubrimiento-azure/deploy` cambia únicamente la base Web a `550891b2899d36019b11ff94e730377bf2dad4c7` y los prefijos de artefactos a `context-evidence-budget`; los cambios de su prueba corresponden a los nombres de recibo. No se encontraron bloqueantes nuevos en esa adaptación.

Se conservan gate POST con identidad propia, rechazo de gate ajeno, drenado de 105 segundos más dos muestras, snapshot con Web detenido, actualización de un único servicio con `--no-deps`, preservación de extractor/configuración/volumen/egress, y rollback sin restaurar datos automáticamente. El drenado temporal reduce la carrera de solicitudes HTTP anteriores, no demuestra ausencia absoluta de cualquier cliente previo; esa limitación ya está documentada en la receta.

Esta revisión no ejecutó prepare, cutover ni regresiones repetidas. Los 15 tests de receta fueron ejecutados por el integrador; esta evidencia acredita revisión del diff y del recorrido operacional, no una segunda ejecución de esos tests.

## Verificación posterior a publicación

Tras el cutover ejecutado por el integrador, la lectura independiente del 2026-12-02T15:55:13Z verificó la imagen exacta `a7869eb97304f82c08c32c61886e96d1221a5d82`, digest `sha256:310b15b1cbffc839e544bd2c6b12c529a8d3063d72fe4c342b7bfc200680f0b8`, estado healthy y ausencia del gate de mantenimiento. Hermes y extractor estaban disponibles; Hermes no tenía inferencias activas y conservaba el mismo perfil.

Antes de reanudar el trabajo desde la interfaz se verificó nuevamente el caso: 515617 bytes, misma huella anterior, revisión 38 y versión funcional 6. El trabajo fallido permanecía con un intento en su primera etapa. La revisión no reanudó ni modificó ese trabajo.

Los recibos sanitizados acreditan 19 archivos preservados, respaldo verificado, configuración/servicios/extractor conservados, drenado de 109.213 segundos con dos muestras sin trabajos y retiro del gate propio. No contienen valores de entorno, contenido de configuración, nombres de personas ni secretos. Esta evidencia de publicación está separada de la generación/incorporación posterior, que requiere su propio resultado.

## Artefactos sanitizados

- [Capturas de las ocho etapas](real-context-replay.json)
- [Salida de la herramienta sin contenido fuente](real-tool-context-replay.json)
- [Integridad del estado productivo](real-replay-integrity.json)
- [Capturas antes de expansión](real-context-replay-before-expansion.json)
- [Herramienta antes de expansión](real-tool-context-replay-before-expansion.json)
- [Preflight sanitizado](publication-preflight.json)
- [Recibo de publicación sanitizado](publication-deployment.json)
- [Baseline independiente antes de reanudar](publication-readonly-baseline.json)

Los snapshots, payloads y fragmentos completos permanecen en almacenamiento privado 0600 fuera de Git. Esta carpeta contiene únicamente conteos, categorías de campos/fuentes, estados y hashes; no contiene IDs del caso, clientes, personas, texto de fuentes, respuestas ni secretos.
