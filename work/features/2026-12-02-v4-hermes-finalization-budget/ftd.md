# FTD — Reservar la última llamada de Hermes para finalizar

**Status:** complete — adaptador publicado; generación, incorporación selectiva y diagnóstico real verificados
**Carril:** FTD — corrección acotada del adaptador backend, sin cambio de contrato público, perfil, permisos ni límites.
**Fecha:** 2026-12-02
**Base:** `a7869eb`.
**Autorización:** conversación del usuario: «optimiza como se genera el contexto para que no exceda el limite», «valida todas las conexiones con hermes y llamadas desde el onboarding», «hazlo y publicalo»; continúa la validación autorizada. Las comprobaciones reales controladas fueron autorizadas por el coordinador y se registran separadas de las fixtures; no consumieron intentos del job ni modificaron el caso.

## Intencion

Evitar que tres rondas de lectura consuman todas las solicitudes permitidas y obliguen al finalizador nativo a intentar una cuarta llamada, rechazada correctamente por `inference-budget`.

## Claridad

**Solicitud:** completar el flujo de Hermes dentro de los límites actuales, con evidencia y respuesta final verificables.

**Entendimiento:** las dos primeras solicitudes pueden usar las herramientas de lectura permitidas. La tercera solicitud debe producir la respuesta final con lo ya leído; no debe pedir nuevas herramientas. El adaptador debe expresar esa decisión tanto en la entrada Chat Completions del runtime como en la petición Responses que realmente envía al proveedor.

**Causa confirmada:** el diagnóstico real autorizado terminó con `ValueError: inference-budget` en el límite del broker después de tres solicitudes, sin escritura de caso/DB. Resumen sanitizado: `evidence/production-diagnosis.json`. La fixture nativa reproduce la misma línea y excepción antes de implementar.

- **Hecho cuando:** una fixture con el AIAgent fijado reproduce tres rondas de herramientas y el intento de cuarta antes del cambio; después conserva las dos primeras rondas, finaliza en la tercera sin nuevas herramientas y conserva las citas trazables, los esquemas existentes y la cobertura. Permanecen máximos de tres solicitudes, cuatro llamadas de herramienta, 40000 bytes serializados, 2000 tokens de salida y 60 segundos. Las pruebas aisladas y el corte preservan caso/job, perfil, SOUL y recursos ajenos; las acciones E2E autorizadas de generación/incorporación se registran por separado.

**Preguntas abiertas:** ninguna para este ajuste. Las comprobaciones del proveedor real y el recorrido de generación/incorporación/diagnóstico están documentados más abajo; una fixture determinista por sí sola no los acredita. Las decisiones humanas pendientes del requerimiento se conservan como pendientes.

## Alcance

- `scripts/onboarding-v4-hermes-worker.py`: reservar en el transporte la tercera solicitud mediante `tool_choice: 'none'` antes de medir/preparar el contexto; trasladar la elección al wire Responses sin retirar el catálogo `TOOLS` ni historial, lecturas o trazas autorizadas.
- `scripts/onboarding-v4-hermes-broker.py`: mantiene el máximo de tres solicitudes y la validación del payload real. Rechaza con `invalid-output` una completion que solicite herramientas pese a `tool_choice: none`, antes de entregarla al worker y fuera del ciclo de reintentos del SDK. No eleva límites ni agrega reintentos.
- Pruebas Python/Node locales para traducción y presupuesto, y fixture nativa aislada Linux con el commit de Hermes ya fijado. Datos sintéticos, cero llamadas al proveedor real.
- Ante un resultado inválido, incompleto o una herramienta solicitada en la ronda final, conservar fallo; nunca inventar una respuesta ni ejecutar una cuarta solicitud al proveedor.

Hallazgo de la fixture negativa: lanzar `ValueError` dentro del transporte es interceptado por el runtime nativo y termina en `timeout` al llegar a 60 segundos. Las cuatro variantes positivas ya finalizan en tres solicitudes. Se traslada el rechazo de herramientas de la ronda final al mediador antes de entregar la completion al runtime, usando el código existente `invalid-output`. La expectativa inicial de `native-worker-failed` era un supuesto sobre propagación de excepciones; se corrige explícitamente y se añade un límite de 30 segundos a la fixture determinista para demostrar rechazo anticipado. No se acepta el timeout como éxito ni se reduce ninguna expectativa de las cuatro variantes positivas.

### Contratos y decisión

- [CP2 de knowledge-vault](../2026-11-27-onboarding-v4-knowledge-vault/cp2-spec.md), límites existentes de tres solicitudes, cuatro herramientas, 40 KB y 60 segundos.
- [Contrato de dominio](../2026-11-27-onboarding-v4-knowledge-vault/chat-domain-contract.md), sección 2: herramientas exclusivamente de lectura, no son obligatorias en cada ronda; evidencia de lecturas reales.
- [CP2 Ecosistema, NFR-01](../2026-12-02-onboarding-v4-ecosystem/cp2-spec.md): no subir límites globales.
- [Referencia oficial Responses](https://developers.openai.com/api/reference/resources/responses/methods/create): `tool_choice: 'none'` solicita un mensaje sin herramientas. La traducción se prueba sobre el wire efectivo; la compatibilidad del backend concreto no se presume solo a partir de la documentación.

Esta corrección implementa el contrato existente dentro del adaptador. No cambia esquema público, auth, capacidades de lectura, modelo, perfil, SOUL, versión del runtime, aislamiento ni datos.

## Checklist

| Tarea | Prueba → implementación |
|---|---|
| T01-test | RED: el builder no transmite `tool_choice: none`; fixture nativa intenta una cuarta llamada tras tres rondas de herramientas. |
| T01-impl | GREEN: las dos primeras solicitudes admiten lectura; tercera fuerza finalización en ambos formatos y se contabiliza dentro de 40 KB. |
| T02-test | Verificar salida estructurada para ask/propose/documentary/diagnose, citas de lecturas previas y rechazo de proveedor que desobedece el límite. |
| T02-impl | Mantener esquemas/validación de citas y límites duros; no fabricar salida. |
| T03 | Regresión acoplada, sintaxis, gobernanza estricta, revisión independiente y handoff para publicación. |

- [x] T01-test/impl: RED local y nativo reproducidos; GREEN con tercera llamada final.
- [x] T02-test/impl: cuatro modalidades y rechazo de herramienta final validados en AIAgent fijado, sin proveedor real.
- [x] Regresión local acoplada y sintaxis.
- [x] Revisión independiente, suite completa inicial y publicación/validación real a cargo del coordinador; T05 incluye regresiones pertinentes y comprobación real separada.
- [x] Recorrido E2E observado: ocho etapas, revisión e incorporación selectiva, diagnóstico vigente y preservación de respuestas. Evidencia real separada de fixtures y recibos de publicación.

## Evidencia

| Tarea | Fase | Comando | Resultado observado |
|---|---|---|---|
| T01 | RED | `python3 test-support/v4_finalization_budget_test.py` | 2 fallos / 1 pasa: `None != 'none'` en wire Responses. Salida: `evidence/local-red.txt`. |
| T01 | RED | `python3 test-support/v4_finalization_native_smoke.py` en staging Linux aislado | AIAgent fijado intenta cuarta solicitud; `ValueError: inference-budget` en broker línea 289. Cero llamadas al proveedor real y cero escrituras de producción. Salida: `evidence/native-red.txt`. |
| T01 | GREEN | `python3 test-support/v4_finalization_budget_test.py` | 3/3 pasan; wire conserva herramientas/lecturas y transmite `none` dentro del presupuesto. Salida: `evidence/local-green.txt`. |
| T01/T02 | GREEN | `python3 test-support/v4_finalization_native_smoke.py` en staging Linux aislado | 5/5 pasan: ask/propose/documentary/diagnose finalizan en tres solicitudes con dos lecturas válidas; proveedor simulado que ignora `none` se rechaza con `invalid-output` antes de 30 segundos. Primeras dos rondas sin `none`, última con `none` en ambos formatos. Máximos 23980 bytes body / 23800 wire. Cero proveedor real / cero producción. Salida: `evidence/native-green.txt`. |
| T03 | GREEN | `node --test test/v4-hermes-finalization-budget.test.js test/v4-chat-runtime.test.js test/v4-provider-context-budget.test.js test/v4-question-chat-runtime.test.js test/v4-diagnosis-runtime.test.js test/v4-hermes-profile.test.js test/v4-chat-my-areas.test.js` | 13/13 pasan sobre el parche final. Salida: `evidence/local-regression.txt`. |
| T03 | GREEN | `ast.parse` sobre los dos scripts y dos fixtures Python; `node --check test/v4-hermes-finalization-budget.test.js`; `git diff --check` | Sin errores de sintaxis ni whitespace. |
| T03 | GREEN | `python3 test-support/v4_native_runtime_smoke.py` y `python3 test-support/v4_context_budget_native_smoke.py` en staging Linux aislado | Cuatro modalidades anteriores siguen finalizando en dos solicitudes; escenarios de cuatro herramientas en uno/dos lotes pasan con dos/tres solicitudes. Wire máximo 39883 bytes; body máximo 40000. Perfil/aislamiento conservados, cero proveedor real. Salida: `evidence/native-regression.json`. |
| T03 | GREEN | `bash /Users/rogergv/Documents/SoftvibesLab/px-onboarding-mob-gen/install/verify-governance.sh /Users/rogergv/Documents/SoftvibesLab/px-onboarding-mob-gen --feature /Users/rogergv/Documents/SoftvibesLab/dashboardma/.runtime/v4-context-evidence-fix/work/features/2026-12-02-v4-hermes-finalization-budget --strict` | Exit 0; FTD y adaptadores sincronizados. Marco central usado para verificar la feature del producto, sin modificar el marco. Salida: `evidence/governance.txt`. |

La ejecución intermedia conservó las cuatro modalidades positivas, pero el negativo terminó en timeout por la excepción del transporte atrapada por el SDK. Se conserva en `evidence/native-intermediate-retry.txt`; la implementación final y el GREEN no aceptan ese timeout.

## TRUST 5

- **Tested:** RED → GREEN local y native AIAgent fijado; 13 pruebas acopladas y 483 de regresión completa inicial aprobadas. T05: 21 pruebas pertinentes; T06: 24, más comprobaciones reales separadas; receta 19/19. Revisiones independientes aprobadas. Recorrido real de generación/incorporación/diagnóstico y auditoría final 14/14 documentados, con aceptación humana pendiente.
- **Readable:** comentarios explican la reserva de la tercera solicitud y el rechazo fuera de SDK; FTD documenta el intento intermedio y su corrección.
- **Unified:** dos adaptadores backend existentes; sin dependencias, modelos públicos ni perfil nuevos. Mantiene el contrato de dominio y NFR-01.
- **Secured:** conserva herramientas, validación de citas, presupuesto y aislamiento; nunca ejecuta la herramienta de una completion que viola `none`. Fixtures sintéticas en staging privado, sin credenciales copiadas, inferencias reales ni modificaciones de producción.
- **Trackable:** FTD previo al código, reproducción nativa de la causa real, evidencia sanitizada, historial del fallo intermedio y resultados verificables.

## Siguiente

Entrega operativa de este ajuste completada. Los siguientes pasos del requerimiento son completar fuentes y alcance, disponer de una persona elegible en el área de la pregunta pendiente, responderla y configurar un aprobador independiente. La implementación/CI del producto y su aceptación requieren evidencia propia; no se deducen de la publicación del adaptador.

## Regresión completa del coordinador

`node --test --test-concurrency=1 test/v4*.test.js`: **483/483 PASS**, cero fallos, omitidas o canceladas; 98.46 segundos, sobre los dos scripts finales. Evidencia: `evidence/regression-v4.txt`. `npm run check:v4`: exit 0 (`evidence/check-v4.txt`). Screenshots sintéticos generados por la suite restaurados únicamente en el worktree aislado; no hay cambio visual. La revisión independiente del código y las fixtures quedó aprobada. La validación del proveedor real y la publicación se documentan aparte.

## Preparación operativa

T04 — Publicación del adaptador nativo manteniendo la imagen Web `a7869eb97304f82c08c32c61886e96d1221a5d82`: receta en `deploy/hermes-finalization-deploy.py`, instrucciones en `deploy/README.md`.

| Tarea | Fase | Comando | Resultado observado |
|---|---|---|---|
| T04 | RED | `python3 deploy/test-deploy.py` desde esta feature | Cuatro fallos iniciales: faltaban ownership del mantenimiento, drenado Ecosistema, rechazo de cambios Web y comparación semántica de SQLite. `evidence/deploy-red.txt`. |
| T04 | GREEN | `python3 deploy/test-deploy.py` desde esta feature | 16/16 pruebas offline pasan, incluida secuencia de parada/backup, copia parcial, rollback y fallo al finalizar recibo tras reapertura. `evidence/deploy-green.txt`. |

La receta cierra temporalmente POST con un gate propio, espera 105 segundos y dos muestras sin trabajos activos, detiene Web y Hermes antes de respaldar SQLite, publica solo los dos scripts revisados y conserva imágenes, perfil, SOUL, runtime, datos, red y otros servicios. La reversión nunca restaura automáticamente datos o base del broker. Un fallo de preservación mantiene admisión cerrada para revisión. La pausa temporal no es prueba absoluta de finalización de cualquier cliente HTTP previamente admitido.

Una validación real aislada posterior a las fixtures, autorizada por el coordinador dentro del alcance del usuario, comprueba el proveedor concreto sin pasar por `Broker.execute` ni consumir un intento del trabajo. Su resultado y hashes de integridad se registran aparte; no se declara PASS por adelantado.

## Validación aislada con proveedor real

Una sola ejecución con los scripts revisados, el entorno del daemon y el perfil real: **PASS**, tres solicitudes en 21.11 segundos. Rondas `auto`, `auto`, `none`; dos lecturas y ninguna herramienta solicitada en el cierre. Máximo 31144 bytes de cuerpo y 30964 bytes en el wire del proveedor. Aislamiento verificado y perfil/SOUL conservados.

El validador real `validateStageResult` aprobó la primera etapa: una operación de título, tres citas, cuatro fuentes leídas, dos parciales. La cobertura continúa parcial. No se modificó el caso ni SQLite y no se consumió un intento del trabajo: sus hashes son idénticos antes/después. Evidencia sanitizada en `evidence/real-controlled-validation.json`; los textos y resultados completos permanecen privados fuera de Git. Esto valida la primera etapa y el adaptador; las ocho etapas del trabajo se comprobarán tras publicar.

## Preflight operativo observado

La primera preparación abortó antes de mantenimiento por un bytecode generado del helper de egress en la carpeta fuente de la versión anterior. No había cambios de código ajenos: solo los dos scripts previstos. Se verificó que el bytecode equivalía exactamente a compilar la fuente revisada y que esa fuente era idéntica entre versiones; se trasladó únicamente ese cache a respaldo privado reversible. No se tocaron servicios ni fuentes.

Se ejecutan `prepare` y `cutover` con `python3 -B` para evitar regenerar caches dentro de la fuente archivada. La segunda preparación de `3cd3a11af02f0f7d07e175d19e5d75de45e7c7cd` pasó y conservó Web `a7869eb97304f82c08c32c61886e96d1221a5d82`; la comparación estricta de fuentes permanece activa. Recibo: `evidence/generated-cache-preflight.json`.

## Publicación observada

Adaptador nativo publicado desde `3cd3a11af02f0f7d07e175d19e5d75de45e7c7cd` el 2026-12-02 a las 11:20 America/Cancun. Se reemplazaron únicamente los dos scripts revisados; Web conserva imagen `a7869eb97304f82c08c32c61886e96d1221a5d82`. Perfil, SOUL, runtime/modelo, extractor y otros servicios conservados.

La receta confirmó 19 archivos de datos y 61 filas de SQLite preservados tanto en bytes como en semántica. Drenado 109.141 segundos, dos muestras sin trabajos activos; gate retirado. Auditoría posterior: 13/13 PASS, caso idéntico con dos respuestas confirmadas. El smoke público posterior pasó. Evidencia en `publication-*.json/md` y `public-smoke.json`.

La reanudación del mismo trabajo completó sus primeras dos etapas y rechazó la salida de reglas por destinos repetidos. La causa y el ajuste T05 se documentan abajo; no se incorporó esa respuesta inválida. El cierre funcional del requerimiento sigue sujeto a revisión humana y evidencia.

## T05 — Precisar agrupamiento de operaciones de listas

**Alcance autorizado y entendido antes del código:** la etapa `rules` fue rechazada porque Hermes emitió tres `append` de un elemento para `businessRules`. El contrato vigente permite una sola operación por campo escalar/lista simple y rechaza destinos repetidos; `OUTPUT_INSTRUCTIONS` no expresaba esa restricción. La reproducción exacta está en `evidence/postpublication-rules-stage-replay.json`.

Se modifica únicamente el texto de `OUTPUT_INSTRUCTIONS` en el broker, con dos frases: una operación por campo escalar/lista simple, agrupando todos los elementos propuestos en un único `value` array y sin mezclar `set`/`append`; para `criteria/scenarios/questions`, múltiples `append` de filas y múltiples `set` sobre distintos `targetId` existentes siguen permitidos. No se cambia ni debilita el validador, no se normalizan respuestas ni se aplica contenido; tampoco se modifican perfil/SOUL, límites o permisos.

**Hecho cuando:** una fixture sintética del validador acepta el array agrupado, rechaza varios destinos iguales y mezcla `set`/`append`, conserva múltiples altas y actualizaciones de filas distintas; las pruebas acopladas y la fixture nativa de las cuatro modalidades pasan con el texto revisado. La prueba simulada acredita integración y presupuesto, no demuestra que el proveedor real seguirá la instrucción. Una comprobación real requiere la coordinación posterior a esas pruebas y se registra separada de la validación simulada.

Excepcion TDD: ajuste acotado de configuración de prompt, sin cambio de algoritmo ni contrato. El RED observado es el fallo real reproducido contra el validador, documentado en `postpublication-rules-stage-replay.json`; no se fabrica una prueba de coincidencia de strings como sustituto. Se valida el comportamiento del contrato y el transporte nativo existente.

| Tarea | Fase | Comando | Resultado observado |
|---|---|---|---|
| T05 | RED observado | Replay de la respuesta real de `rules` mediante `validateStageResult` | Tres `append` sobre `businessRules` incumplen el destino único; `invalid-output`. `evidence/postpublication-rules-stage-replay.json`. |
| T05 | GREEN contrato | `node work/features/2026-12-02-v4-hermes-finalization-budget/evidence/batching-contract-check.mjs` | 13 comprobaciones: array agrupado válido, duplicados/mezcla rechazados, múltiples altas y sets de filas distintas admitidos para los tres tipos. Estado intacto, sin inferencias. `evidence/batching-contract-check.json`. |
| T05 | GREEN regresión | `node --test test/v4-chat-contract.test.js test/v4-hermes-finalization-budget.test.js test/v4-chat-runtime.test.js test/v4-provider-context-budget.test.js test/v4-question-chat-runtime.test.js test/v4-diagnosis-runtime.test.js test/v4-hermes-profile.test.js test/v4-chat-my-areas.test.js` | 21/21 PASS. `evidence/t05-local-regression.txt`. |
| T05 | GREEN nativo | `python3 test-support/v4_finalization_native_smoke.py` y `python3 test-support/v4_context_budget_native_smoke.py` en staging Linux privado | 7 casos PASS: cuatro modalidades, rechazo de herramientas en cierre y dos casos de cuatro lecturas. Máximo body 39998 / wire 39881 bytes. Cero proveedor real en estas fixtures. `evidence/t05-native-regression.json`. |
| T05 | GREEN gobierno | Mismo `verify-governance.sh ... --strict` registrado arriba; `ast.parse` del broker; `node --check` de fixture; `git diff --check` | Todos exit 0. `evidence/t05-governance.txt`. |

La revisión independiente aprobó el texto y las pruebas (`evidence/operation-grouping-independent-review.md`). El coordinador autorizó después una única reproducción real de `rules` con el payload exacto del fallo y los scripts revisados, sin `Broker.execute`, sin alterar el caso/SQLite ni consumir otro intento del job.

Esa reproducción fue **PASS**: tres solicitudes en 31.75 segundos, `auto/auto/none`, máximo 32968 bytes body / 32788 wire. `validateStageResult` con el estado/contexto originales aprobó dos operaciones: un `append` de cuatro elementos en `businessRules` y un `append` de un elemento en `wireframes`; tres citas válidas y cuatro fuentes leídas, dos parciales. Los hashes del caso y SQLite permanecieron idénticos; se conservaron dos etapas completadas y el contador de un intento de reglas. No se aplicó la respuesta ni se publicó desde esta prueba. Evidencia sanitizada: `evidence/t05-real-controlled-validation.json`; resultado completo y validado en artefactos privados `0600` fuera de Git. No hubo otra inferencia ni reintento automático.

## Segunda publicación observada — instrucciones de listas

El coordinador publicó `8c4de364fadd8f09b07eacfcc2750d9fa65808c5` el 2026-12-02 a las **16:38:08 UTC / 11:38:08 America/Cancun**. Solo cambió el broker; el worker permanece en la versión nativa `3cd3a11`. Web conserva `a7869eb` y el mismo image ID. Se mantuvieron perfil/SOUL, modelo, commit nativo, extractor, configuración, egress y servicios ajenos.

La receta separa ahora `OLD_NATIVE_REVISION=3cd3a11…` de `OLD_WEB_REVISION=a7869eb…`: compara los scripts instalados contra la base nativa, conserva los Compose/env de la base Web y exige `nativeBaseRevision` en el recibo antes de detener servicios.

| Tarea | Fase | Comando | Resultado observado |
|---|---|---|---|
| T04 — bases separadas | RED | `python3 -B deploy/test-deploy.py` desde esta feature | La fixture con base nativa distinta del Web rechaza los scripts actuales al compararlos con la copia antigua del Web. Sin error de sintaxis. `evidence/deploy-native-base-red.txt`. |
| T04 — bases separadas | GREEN | `python3 -B deploy/test-deploy.py` desde esta feature | 19/19: las 16 anteriores y bases distintas, broker-only con worker preservado y rechazo de recibo con otra base nativa. `evidence/deploy-native-base-green.txt`. Segunda revisión independiente PASS. |
| T05 — publicación | PASS | `prepare` y `cutover` de la receta revisada con `python3 -B` | 19 archivos de datos preservados; SQLite de 64 filas con bytes y semántica idénticos. Drenaje de 109.293 segundos, dos muestras sin jobs activos; gate verificado y retirado. Solo un script sustituido. |
| T05 — auditoría posterior | PASS | Lectura de estado, hashes y recibos a las 16:38:22 UTC | 13/13 comprobaciones: caso idéntico de 573825 bytes, revisión 42 / versión funcional 6, dos confirmaciones previas y dos etapas completadas preservadas; Web/Hermes/extractor saludables y gate ausente. Cero inferencias o escrituras por la auditoría. |

Recibos y revisión: [baseline posterior](evidence/rules-publication-readonly-baseline.json), [preflight](evidence/rules-publication-preflight.json), [publicación](evidence/rules-publication-deployment.json) y [revisión de lectura](evidence/rules-publication-readonly-review.md). Conservan solo estados, conteos y hashes; los originales completos permanecen privados. Las evidencias de `3cd3a11` no se sobrescribieron.

**Límite de esta entrega:** el corte y las 13 comprobaciones prueban publicación y preservación, no el E2E completo. Tras renovar la sesión Microsoft existente, el coordinador reanudó el mismo job desde la interfaz. Su conclusión, incorporación y diagnóstico posterior todavía requieren evidencia; no se declara CP5 funcional ni aceptación humana a partir de estos recibos.

## T06 — Distinguir hipótesis en el diagnóstico

**Alcance autorizado y entendido antes del código:** después de incorporar la selección, el diagnóstico de la reserva revisión 45 / versión funcional 7 fue rechazado por `invalid-output`. Un hallazgo `known` cita dos fuentes `derived-proposal` cuyo `basis` es `hypothesis`. Aunque el texto describa su carácter provisional o incorporación, esas citas están prohibidas para `known` por el contrato vigente. La captura y las fuentes conservaron sus metadatos; el validador rechazó correctamente la salida. Evidencia saneada del replay exacto: `evidence/t06-diagnosis-replay.json`.

Se modifica únicamente el texto de instrucciones del intent `diagnose` en el broker: `known` y respuestas sugeridas `supported` no pueden citar fuentes con `basis` igual a `hypothesis` o `pending`, tampoco al describir sus metadatos. La necesidad de confirmar se expresa como `gap` o como respuesta sugerida explícitamente hipotética. Se conserva el uso válido de fuentes en contradicciones y preguntas; no se excluyen todas las fuentes `derived-proposal`. No se reclasifican fuentes ni se normaliza la salida. Validador, API, auth, límites, modelo, perfil y SOUL permanecen sin cambios.

**Hecho cuando:** se conserva el rechazo del caso real y una fixture sintética verifica que `known`/`supported` rechazan ambas bases inciertas mientras `gap`, contradicciones y sugerencias hipotéticas válidas pasan. Las regresiones proporcionadas y el runtime nativo siguen dentro de presupuesto. Se prepara una sola validación real con el mismo payload, sin ejecutarla hasta indicación del coordinador; nunca usa `Broker.execute`, escribe el caso/SQLite ni consume un intento del job.

Excepcion TDD: configuración acotada de prompt, sin modificación de algoritmo o contrato. El RED corresponde al diagnóstico real reproducido y preservado en `t06-diagnosis-replay.json`; las pruebas comprueban comportamiento del validador y transporte, no coincidencia de strings ni obediencia simulada del proveedor.

| Tarea | Fase | Comando | Resultado observado |
|---|---|---|---|
| T06 | RED observado | Replay exacto mediante el servicio/validador de diagnóstico, sin inferencia nueva | Un hallazgo `known` cita dos fuentes de base `hypothesis`; falla `refs(..., confirmed:true)` con `invalid-output`. `evidence/t06-diagnosis-replay.json`. |
| T06 | GREEN contrato | `node work/features/2026-12-02-v4-hermes-finalization-budget/evidence/diagnosis-basis-contract-check.mjs` | 12 comprobaciones del validador vigente: rechaza ambas bases inciertas en `known`/`supported`, admite `gap`, hipótesis y contradicciones válidas, y conserva evidencia derivada `supported`. Contexto intacto y cero inferencias. `evidence/t06-basis-contract-check.json`. |
| T06 | GREEN regresión | `node --test test/v4-diagnosis.test.js test/v4-diagnosis-runtime.test.js test/v4-ecosystem-knowledge.test.js test/v4-chat-runtime.test.js test/v4-provider-context-budget.test.js test/v4-hermes-finalization-budget.test.js` | 24/24 PASS. `evidence/t06-local-regression.txt`. |
| T06 | GREEN receta | `python3 -B deploy/test-deploy.py` desde esta feature, ejecutado por el coordinador de la receta | 19/19 PASS. `evidence/t06-deploy-green.txt`. Esta evidencia offline no acredita un despliegue. |
| T06 | PASS revisión | Revisión independiente del replay, instrucciones y delta de receta | Sin bloqueantes; contrato y presupuestos conservados. `evidence/t06-independent-review.md`. |

La única reproducción real T06 corresponde al coordinador, con el payload exacto de 18918 bytes y los scripts verificados. El wrapper utiliza `run_native`, nunca `Broker.execute`; verifica Hermes libre, preserva el entorno en memoria, perfil y aislamiento, y compara hashes de caso/SQLite. La validación posterior reconstruye `createDiagnosisService.generate` con un proveedor stub, exige igualdad byte a byte del payload y revalida el catálogo. No se normaliza el resultado. Una comprobación incidental inicial del helper esperaba `contextHash` en el resultado directo; ese campo lo añade `Broker.execute`, por lo que se corrigió el helper privado para contrastar el manifest reconstruido con el request exacto. El servicio de diagnóstico ya había validado la salida antes de esa aserción; no se generó otra inferencia.

La reproducción real controlada del coordinador fue **PASS**: dos solicitudes en 13.61 segundos, máximo 28699 bytes body / 28561 wire y una llamada `authorized_context`. El servicio y validador de diagnóstico aprobaron tres hallazgos: uno `known` con fuente `case-field` y dos `gap`; no generó preguntas nuevas. Se leyeron seis fuentes, cinco parcialmente, por lo que el estado conserva `partial`. El payload coincide byte a byte con el original, el contexto revalida y los hashes del caso/SQLite permanecen iguales. Perfil, aislamiento y límites preservados; no hubo `Broker.execute`, escrituras de aplicación ni otra inferencia. Evidencia saneada: `evidence/t06-real-controlled-validation.json`. El resultado completo permanece privado fuera de Git. Este control no equivale a publicar el cambio ni persistir un diagnóstico nuevo en V4.

| Tarea | Fase | Comando | Resultado observado |
|---|---|---|---|
| T06 | GREEN gobierno | `bash /Users/rogergv/Documents/SoftvibesLab/px-onboarding-mob-gen/install/verify-governance.sh /Users/rogergv/Documents/SoftvibesLab/px-onboarding-mob-gen --feature /Users/rogergv/Documents/SoftvibesLab/dashboardma/.runtime/v4-context-evidence-fix/work/features/2026-12-02-v4-hermes-finalization-budget --strict`; `ast.parse` del broker; `node --check` de fixture; `git diff --check` | Exit 0 en los cuatro controles. `evidence/t06-governance.txt`. |

**TRUST 5 T06 proporcional:** pruebas de contrato y regresión ejecutadas; configuración de prompt legible y aislada al intent; caso/SQLite conservados por hashes; cobertura parcial y límites reportados explícitamente; revisión independiente del contrato y receta sin bloqueantes. La publicación y el diagnóstico persistido posterior los registra el coordinador con evidencia propia.

## Tercera publicación y cierre del recorrido real

El coordinador publicó **`c0ad2fe6ef8423747a838a7259f0c14fc8267d1d`** a las **16:58:14 UTC / 11:58:14 America/Cancun** del 2026-12-02. Solo cambió el broker desde la base nativa `8c4de364`; worker, Web `a7869eb` y su image ID, perfil/SOUL, modelo, runtime, extractor, red y otros servicios se conservaron. El gate se retiró a las 16:58:15 UTC.

El corte preservó 19 archivos y SQLite de 71 filas, tanto en bytes como en semántica, tras 109.314 segundos de drenaje. La lectura posterior a las 16:58:27 UTC pasó **13/13** controles y confirmó el caso idéntico de 835477 bytes, revisión 47 / versión funcional 7, antes del último diagnóstico. Evidencia: [publicación](evidence/diagnosis-publication-deployment.json), [preflight](evidence/diagnosis-publication-preflight.json), [baseline](evidence/diagnosis-publication-readonly-baseline.json) y [revisión](evidence/diagnosis-publication-readonly-review.md).

Desde la sesión corporativa real, el coordinador observó el mismo trabajo con **8/8 etapas completas** y popup final automático. La revisión incorporó selectivamente **0 campos, 5 apartados y 1 pregunta**; no incorporó toda la propuesta. El chat se abrió y explicó los cambios con badge Terminado. El último diagnóstico solicitado por la interfaz terminó y quedó vigente, con cobertura **parcial**, seis fuentes leídas, cinco parciales y ninguna fuente admitida sin leer/procesar; no añadió preguntas nuevas.

La auditoría final del caso real pasó **14/14** controles en revisión **49** / versión funcional **7**, sin inferir ni escribir: las dos respuestas anteriores y sus confirmaciones siguen idénticas y vigentes; se preservaron Azure, archivos, enlaces, selección y decisiones previas. Los 942344 bytes del caso permanecieron iguales antes/después de la auditoría. La estructura exportada contiene 24 apartados; esto no significa que todo su contenido esté completo.

El coordinador verificó mediante CUA la ruta crítica hacia Lectura y límites, el botón Continuar con Hermes con conexión verificada y el chat visible completo tras cerrar la guía. El mensaje preparado no se envió. Estas siete observaciones manuales están atribuidas al coordinador; no son fixtures.

| Etapa | Avance final | Pendiente conservado |
|---|---:|---|
| Contexto | 50 % | Cobertura/fuentes y revisión del contexto. |
| Funcional | 25 % | Alcance, recorrido, reglas, criterios/escenarios y detalles faltantes. |
| Preguntas | 66 % | Una pregunta del área Product Manager / Product Owner sin persona; cero personas elegibles en esa área. |
| Revisión | 20 % | Aprobador independiente y revisión funcional. |
| Entrega | 0 % | Aceptación y relevo. |

**Cierre acotado:** se completa este FTD de funcionamiento de Hermes y su recorrido real. El requerimiento sigue en borrador; no se confirmó una respuesta nueva, no se inventó una asignación, no se aprobó el funcional y no se declaró CP5 del producto. El catálogo sigue sin proyecto mapeado; repositorio/CI y evidencia de implementación requieren su propia conexión y validación.

Evidencia final: [dashboard QA](evidence/live-run/qa-dashboard.html), [auditoría real](evidence/live-run/final-audit.json), [observaciones CUA](evidence/live-run/manual-ui-observations.json) y [guía de evidencia](evidence/live-run/README.md). Se preservan los informes históricos de SSO pendiente, claramente separados de esta validación posterior.
