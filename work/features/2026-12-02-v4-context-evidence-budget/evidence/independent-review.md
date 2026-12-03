# Revisión independiente del presupuesto de contexto

Fecha: 2026-12-02. Alcance: dos módulos backend y la prueba nueva. Revisión de solo lectura del código; el único archivo escrito por esta revisión es este informe. No se ejecutaron inferencias, operaciones de servidor ni la suite completa del implementador.

## Dictamen final

**PASS de revisión independiente.** El único hallazgo P2 quedó corregido y reproducido de forma dirigida. No se identificaron bloqueantes adicionales en los dos módulos revisados. Este dictamen no sustituye la suite completa, la publicación ni la validación real coordinadas por el agente principal.

## Versión inicial inspeccionada

Base Git: `550891b2899d36019b11ff94e730377bf2dad4c7`.

| Archivo | SHA-256 observado |
| --- | --- |
| `src/onboarding-v4/knowledge-catalog.js` | `1493611cd5e167fe7d38177f3635b49835823d3145a9485f48eae2d526474273` |
| `src/onboarding-v4/context-graph.js` | `88894e525f47df4f4ce2a267969b06be2a6b095b60c8dbb4745b1edd0e4c8cad` |
| `test/v4-context-evidence-budget.test.js` | `fbf7306eba773b91a684df34705af3baddce0397155ed3b56841c7f925536ca4` |

## Hallazgo P2 — recorte innecesario de un archivo pequeño

Estado: **resuelto en la revisión final descrita abajo**. La revisión inicial se detuvo antes de publicar y solicitó la corrección.

`knowledge-catalog.js:187` reparte una cuota entre todos los candidatos, incluidos los campos funcionales vacíos. El límite se conserva aunque, después de empaquetar, exista espacio suficiente para el fragmento íntegro. Esto convierte evidencia previamente completa en parcial y omite contenido sin necesidad de presupuesto.

Reproducción independiente: ejecutar `capture()` antes y después del parche en memoria sobre un caso sintético creado con los campos funcionales predeterminados, título corto y un único archivo listo con un fragmento de 2000 caracteres. Texto: `'Synthetic source evidence. '.repeat(100).slice(0,2000)`; localizador `{kind:'lines',label:'Lines 1-20',start:1,end:20}`. La selección contiene solo la versión del archivo; sus hashes y versión son coherentes. La comparación anterior importa el archivo de `git show HEAD:src/onboarding-v4/knowledge-catalog.js`, sin crear ni modificar archivos de código.

| Presupuesto | Antes: caracteres / cobertura del fragmento / bytes totales | Parche: caracteres / cobertura del fragmento / bytes totales | Cota superior al restaurar texto íntegro |
| --- | --- | --- | --- |
| 14000 | 2000 / complete / 11669 | 753 / partial / 12050 | 13297 bytes |
| 22000 | 2000 / complete / 13591 | 1286 / partial / 12585 | 13299 bytes |

Con presupuesto 22000, además, `context.coverage.partial` cambia de `false` a `true`. La cota superior añade los caracteres omitidos sin descontar la reducción posible de metadatos de cobertura; por tanto demuestra que el texto íntegro cabe.

Corrección acotada recomendada: después del empaquetado inicial, ampliar evidencia ya admitida usando el presupuesto final exacto, sin desplazar fuentes admitidas ni cambiar su prioridad. Añadir la reproducción como regresión; conservar las expectativas de cobertura del caso denso. El coordinador y el implementador fueron avisados antes de publicar.

## Aspectos compatibles observados

- El ajuste contabiliza cobertura, contadores y `binding.fragmentIds` al probar el tamaño final; las huellas usan marcadores del mismo tamaño que el hash final.
- El conteo de omisiones de la traza suma el recorte previo. La cobertura vuelve a calcularse contra los candidatos y el manifiesto capturado, conservando conteos completos y listas acotadas.
- El binding privado conserva identidad, versión y hash de cada fuente seleccionada. `contextDependencyHash()` y `revalidate()` permanecen intactos; cambiar una fuente omitida continúa invalidando la captura.
- El grafo restituye las claves nullable antes de calcular su digest, sobre una copia. Los grafos históricos no se reescriben y el contrato público mantiene los campos existentes.
- La reducción de la vista previa no cambia la búsqueda original ni el texto almacenado. La prioridad de la descripción Azure se limita a recuperación y no altera la selección persistida.
- Las pruebas nuevas cubren el caso denso, omisiones y compatibilidad del grafo; inicialmente no cubrían el archivo pequeño que cabe completo.

La desalineación de límites entre prompt y validadores queda fuera de este arreglo; no se propuso modificarla en este parche.

## Revisión final del arreglo P2

La segunda pasada recorre exclusivamente fuentes ya admitidas, en el orden de prioridad existente. Sustituye temporalmente su entrada y metadatos, mide `finalized()` y conserva únicamente ampliaciones que caben. Prueba primero el texto íntegro porque eliminar localizadores y listas de cobertura parcial puede hacer que ese extremo ocupe menos que un fragmento ligeramente menor. Si no cabe, busca una ampliación parcial y restaura la mejor entrada válida. No elimina fuentes admitidas, no altera IDs/hashes originales ni selección persistida.

Nueva reproducción independiente sobre la misma fixture sintética, sin repetir la suite completa:

| Presupuesto | Bytes finales | Texto del archivo | Cobertura de archivo/contexto | Revalidación / estado |
| --- | --- | --- | --- | --- |
| 14000 | 13227 | 2000 caracteres, íntegro | complete / partial=false | PASS / intacto |
| 22000 | 13227 | 2000 caracteres, íntegro | complete / partial=false | PASS / intacto |
| 13227, borde exacto del JSON final | 13227 | 2000 caracteres, íntegro | complete / partial=false | Captura dentro del límite |

Se revisó también la regresión añadida: exige texto y localizador íntegros, ausencia de omisiones parciales y revalidación para 14000/22000 bytes, además del borde exacto serializado. La evidencia del implementador `expansion-green.txt` registra 4/4 pruebas; fue leída, no ejecutada nuevamente por esta revisión.

Revisión final sobre la misma base Git, con estos hashes:

| Archivo | SHA-256 final revisado |
| --- | --- |
| `src/onboarding-v4/knowledge-catalog.js` | `80362ac7222b7730fd09a0dee006b34a468097a9222558490ddeab341d440289` |
| `src/onboarding-v4/context-graph.js` | `88894e525f47df4f4ce2a267969b06be2a6b095b60c8dbb4745b1edd0e4c8cad` |
| `test/v4-context-evidence-budget.test.js` | `e5b595d210ceea30b0ffbc9cb241988bb3cf06e05c3dc790217ee56a63be8d22` |
