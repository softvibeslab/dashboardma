# FTD — Reservar evidencia legible dentro del contexto de Hermes

**Status:** published — validación real del enriquecimiento en curso
**Carril:** FTD — corrección acotada de backend, sin cambiar API pública, permisos, fuentes seleccionadas ni límite del proveedor.
**Fecha:** 2026-12-02
**Base publicada:** `550891b2899d36019b11ff94e730377bf2dad4c7`
**Autorización:** usuario, conversación Codex: «optimiza como se genera el contexto para que no exceda el limite», «hazlo porfa» y «listo» para continuar la validación real. Esta corrección es necesaria para completar ese flujo autorizado.

## Intencion

Evitar capturas vacías por presión de metadatos, manteniendo el presupuesto y el vínculo verificable con todas las fuentes seleccionadas.

## Claridad

**Solicitud:** completar la generación de una propuesta con las fuentes Azure y adicionales del requerimiento, sin exceder el presupuesto y conservando trazabilidad.

**Entendimiento:** la captura de 14000 bytes puede reservar todo el espacio para metadatos de selección y una reserva fija de 2500 bytes. Una selección abundante terminó con cero fuentes legibles, aunque existían fuentes listas. Hermes devolvió correctamente que no tenía evidencia y la validación rechazó la etapa. Repetir la misma captura no resuelve el defecto.

- **Hecho cuando:** una selección sintética de 54 fuentes con documentos y archivo extraído conserva texto legible del requerimiento, fuente Azure y archivo dentro del presupuesto; las omisiones son explícitas; las huellas y revalidación de toda la selección siguen detectando cambios; el grafo conserva su contrato público, incluidas claves nullable; ninguna aprobación, respuesta confirmada ni selección cambia automáticamente.

**Preguntas abiertas:** ninguna para esta corrección. Clasificación del proyecto, aprobador y referencias de CI permanecen como decisiones de negocio independientes.

## Alcance y compatibilidad

- Compactar únicamente metadatos redundantes de captura privada; conservar IDs, versiones y hashes reales.
- Mantener `contextDependencyHash` y la política de revalidación de selección completa.
- Calcular ajuste contra metadatos finales acotados, contadores y fragmentos; sustituir la reserva fija que impide incluir evidencia.
- Si se omiten nulls en binding privado, materializarlos antes de crear y calcular la huella del grafo público. No reescribir grafos históricos.
- Mantener el presupuesto de captura de 14000 bytes del enriquecimiento y el máximo de 34000 bytes por petición. No cambiar perfil, SOUL, proveedor, permisos, selección ni autenticación.
- Sin interfaz nueva: se conserva el diseño y los estados de seguimiento/recuperación existentes.

### Implementación acotada

- `src/onboarding-v4/knowledge-catalog.js`: omite únicamente hashes nulos del binding privado; acota trazas a ocho IDs con conteo acumulado; calcula cada ajuste contra el JSON final, incluidas omisiones, fragmentos y huellas de tamaño fijo. Conserva las 54 identidades de selección en la reproducción sintética.
- La vista previa privada `functional.title/need` queda en 200 caracteres porque duplica las fuentes citables. La búsqueda sigue usando la necesidad original completa según su límite previo; contenido, hashes, locators y revalidación no se alteran. La descripción Azure precede a su título para reservar evidencia útil; se conserva la prioridad previa del requerimiento y el primer fragmento de cada documento.
- Cada fragmento comparte el espacio restante; las fuentes largas necesitan al menos 100 caracteres para incluirse, mientras las fuentes cortas conservan su texto íntegro. Las omisiones y recortes siguen explícitos. Esto no promete leer por completo fuentes cuyo contenido excede el presupuesto.
- Tras admitir fuentes, una segunda pasada aprovecha el espacio final para ampliar únicamente evidencia ya incluida, en el mismo orden de prioridad y sin desplazar otras fuentes. Prueba primero el texto completo porque elimina locator parcial y referencias de parcialidad; si no cabe, busca el mayor fragmento parcial que cabe según `finalized()`. Corrige el recorte innecesario observado por revisión en un archivo de 2000 caracteres.
- `src/onboarding-v4/context-graph.js`: materializa `originalHash` y `extractedHash` nullable en una copia antes de calcular la huella pública. No modifica el contexto privado ni los grafos históricos.
- Prueba sintética nueva: `test/v4-context-evidence-budget.test.js`. No contiene datos de producción.

## Tareas (prueba → implementación)

| Tarea | Hecho cuando |
|---|---|
| T01-test | Una prueba sintética con metadata abundante reproduce captura sin fuentes o insuficiente cobertura de fuentes prioritarias. |
| T01-impl | La misma prueba conserva evidencia de necesidad, Azure y archivo, sin superar presupuesto. |
| T02-test | Las pruebas exigen contrato nullable del grafo, integridad de fragmentos, omisiones exactas y revalidación ante cambio de fuente seleccionada. |
| T02-impl | Compatibilidad, límites y vigencia pasan sin debilitar el validador. |
| T04-test | Un archivo sintético único de 2000 caracteres debe conservarse completo a 14000 y 22000 bytes si cabe con los metadatos finales; reproducir el recorte innecesario señalado por revisión. |
| T04-impl | Segunda pasada amplía solo fuentes ya admitidas con ajuste exacto; no desplaza evidencia. Probar primero contenido completo, pues desaparecen metadatos de parcialidad. |
| T03 | Checks del proyecto, regresión proporcional de contexto/grafo/pipeline, TRUST 5 y verificación pública. Reanudar explícitamente el mismo trabajo real desde la primera etapa pendiente. |

## Checklist

- [x] T01-test y T02-test: fallo observado sobre código previo, antes de implementar.
- [x] T01-impl y T02-impl: las mismas expectativas pasan; necesidad, Azure y archivo legibles, selección y estado intactos, omisiones exactas, invalidación de fuente omitida y contrato del grafo.
- [x] Regresión pertinente y sintaxis ejecutadas.
- [x] T04-test → T04-impl: regresión de archivo pequeño reproducida y corregida; texto completo a 14000/22000 bytes y en el límite exacto de serialización.
- [x] Revisión independiente aprobada, incluido el cierre del P2 de archivo pequeño.
- [x] Suite completa final: 482/482; sintaxis y gobernanza estricta aprobadas.
- [ ] Publicación y verificación real final a cargo del agente coordinador.

## Evidencia

| Tarea | Fase | Comando | Resultado observado |
|---|---|---|---|
| T01/T02 | RED | `node --test test/v4-context-evidence-budget.test.js` | 2 fallos / 1 pasa: no hay necesidad legible y el grafo no materializa las claves nullable desde un binding compacto. Salida: `evidence/red.txt`. |
| T01/T02 | GREEN | `node --test test/v4-context-evidence-budget.test.js` | 3/3 pasan, con las mismas expectativas: necesidad, Azure y archivo de al menos 100 caracteres dentro de 14000 bytes; omisiones exactas, invalidación ante fuente omitida/selección y compatibilidad del grafo. Salida: `evidence/green.txt`. |
| T03 | GREEN | `node --test test/v4-context-evidence-budget.test.js test/v4-knowledge-catalog.test.js test/v4-context-files.test.js test/v4-context-graph.test.js test/v4-context-dependencies.test.js test/v4-ecosystem-service.test.js test/v4-ecosystem-knowledge.test.js` | 59/59 pasan. Salida: `evidence/regression.txt`. |
| T03 | GREEN | `node --test test/v4-context-budget.test.js test/v4-context-retrieval.test.js test/v4-provider-context-budget.test.js test/v4-shared-context.test.js test/v4-chat-runtime.test.js test/v4-chat-history-budget.test.js test/v4-context-contract.test.js` | 26/26 pasan, incluidos UTF-8, límites serializados, lectura real de fragmentos y consultas autorizadas. Salida: `evidence/budget-regression.txt`. |
| T03 | GREEN | `npm run check:v4` | Exit 0. Salida: `evidence/syntax.txt`. |
| T03 | GREEN | `bash /Users/rogergv/Documents/SoftvibesLab/px-onboarding-mob-gen/install/verify-governance.sh /Users/rogergv/Documents/SoftvibesLab/px-onboarding-mob-gen --feature /Users/rogergv/Documents/SoftvibesLab/dashboardma/.runtime/v4-context-evidence-fix/work/features/2026-12-02-v4-context-evidence-budget --strict` | Exit 0; iniciativa y adaptadores sincronizados. Se valida el FTD del producto usando el marco central porque el producto no tiene `.ecosystem360`; no se modifica el marco. Salida: `evidence/governance.txt`. |
| T03 | GREEN | `git diff --check` | Exit 0; sin errores de whitespace en el parche. |
| T04 | RED | `node --test --test-name-pattern='complete 2000-character file' test/v4-context-evidence-budget.test.js` | 1 fallo esperado: a 14000 bytes el archivo tiene 753 de 2000 caracteres aunque completo cabe. Salida: `evidence/expansion-red.txt`. |
| T04 | GREEN | `node --test test/v4-context-evidence-budget.test.js` | 4/4 pasan: mantiene fuentes prioritarias y archivo completo a 14000/22000 bytes, además del presupuesto exacto que solo admite la representación completa sin metadatos parciales. Salida: `evidence/expansion-green.txt`. |
| T03/T04 | GREEN | `node --test test/v4-context-evidence-budget.test.js test/v4-knowledge-catalog.test.js test/v4-context-files.test.js test/v4-context-graph.test.js test/v4-context-dependencies.test.js test/v4-ecosystem-service.test.js test/v4-ecosystem-knowledge.test.js test/v4-context-budget.test.js test/v4-context-retrieval.test.js test/v4-provider-context-budget.test.js test/v4-shared-context.test.js test/v4-chat-runtime.test.js test/v4-chat-history-budget.test.js test/v4-context-contract.test.js` | 86/86 pasan tras la expansión. Salida: `evidence/expansion-regression.txt`. |
| T03/T04 | GREEN | `npm run check:v4` y el mismo `verify-governance.sh ... --strict` documentado arriba | Ambos exit 0 tras la expansión. Salidas: `evidence/expansion-syntax.txt` y `evidence/expansion-governance.txt`. `git diff --check` también exit 0. |

La fixture inicial usaba IDs más largos y necesidad multibyte que producían un rechazo 413 previo al empaquetado. Antes de implementar se ajustaron solo datos sintéticos para reproducir el defecto observado de cero fuentes legibles; las expectativas no se redujeron. Un intento intermedio aún omitía evidencia Azure legible (`evidence/intermediate-red.txt`); se corrigió la prioridad y duplicación de vista previa antes del GREEN final.

## TRUST 5

- **Tested:** RED → GREEN para captura vacía y para regresión de archivo pequeño; 86 comprobaciones pertinentes aprobadas tras la expansión. La publicación y cierre requieren todavía la revisión independiente y verificación final del coordinador.
- **Readable:** comentarios explican por qué se compactan metadatos privados y se calculan los bytes finales; documentación funcional en español.
- **Unified:** cambios en dos módulos backend existentes. Sin dependencias, endpoints, esquema de almacenamiento, permisos ni modelos públicos nuevos.
- **Secured:** tests sintéticos; se conservan controles de ámbito, grants, hashes completos y revalidación de fuentes omitidas. Los grafos históricos no se reescriben.
- **Trackable:** FTD previo al código, comandos y resultados guardados en `evidence/`; revisión independiente y publicación documentadas por el coordinador antes del cierre.

## Siguiente

Validar el replay privado de las ocho capturas y `authorized_context`, revisar el parche, completar gates y publicar el servicio bajo coordinación. Después reanudar el trabajo real desde su etapa pendiente y registrar el resultado; no marcar cerrado antes de esa validación.

## Publicación y reversión

Publicar solo el servicio Web V4 sobre la base actual después de pruebas. Conservar extractor, perfil Hermes y datos. Verificar que no haya publicación concurrente ni trabajo activo antes del corte. Ante regresión, recuperar imagen anterior con datos preservados; no restaurar automáticamente snapshots sobre actividad humana.

## Decisiones pendientes fuera del cambio

- Alinear mejor los mensajes de mantenimiento y errores de contrato con su causa. No se implementa como ampliación no solicitada.
- Clasificación del proyecto, aprobación independiente y conexión CI del requerimiento: fuera del arreglo del presupuesto.

## Validación final previa a publicación

- Suite completa sobre el parche final: `node --test --test-concurrency=1 test/v4*.test.js`: **482/482 PASS**, cero fallos, omitidas o canceladas; 96.01 segundos. Evidencia: `evidence/regression-v4.txt`. La ejecución de 481 pruebas previa a la corrección P2 se conserva en `regression-before-fragment-expansion.txt`.
- `npm run check:v4`: exit 0 sobre el parche final (`evidence/check-v4.txt`).
- Revisión independiente: PASS; archivo completo a 14000, 22000 y borde exacto de 13227 bytes.
- Replay de fuentes reales sin inferencia ni escritura: ocho capturas y ocho consultas autorizadas PASS; capturas 14000 bytes, payloads 16449–18043, resultado de herramienta 2838–2845. Conserva 54 bindings, dependencia y revalidación. Texto legible 611–633 bytes; **continúa parcial**, con 66 candidatos y tres fragmentos omitidos. No equivale a lectura integral.
- Receta de despliegue web validada: 15/15 pruebas offline. Conserva el extractor existente, configuración, datos, otras versiones y política de red. Parte de la base publicada exacta y aborta si cambió.
- Los screenshots sintéticos modificados por la suite se restauraron únicamente en este worktree aislado porque el arreglo no cambia la interfaz.

## Publicación observada

Publicada la revisión `a7869eb97304f82c08c32c61886e96d1221a5d82` el 2026-12-02 a las 10:54 (America/Cancun), sobre `550891b2899d36019b11ff94e730377bf2dad4c7`. El helper reportó `published: true`, Web saludable, Hermes y extractor disponibles, mantenimiento retirado y cero errores de liberación.

Se verificaron los mismos hashes de los 19 archivos de datos durante el corte; configuración privada, extractor, otros servicios y política de red conservados. Snapshot verificado antes del cambio. El drenado observó 109.213 segundos y dos muestras consecutivas sin trabajos activos; sigue aplicando su límite documentado para solicitudes HTTP ya admitidas.

El smoke público posterior (`evidence/public-smoke.json`) pasó. La reanudación real se registra aparte; publicar este ajuste no equivale a completar ni aprobar el requerimiento.
