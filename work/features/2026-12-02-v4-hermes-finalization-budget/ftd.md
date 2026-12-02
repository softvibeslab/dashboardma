# FTD — Reservar la última llamada de Hermes para finalizar

**Status:** validated — publicación y reanudación real pendientes
**Carril:** FTD — corrección acotada del adaptador backend, sin cambio de contrato público, perfil, permisos ni límites.
**Fecha:** 2026-12-02
**Base:** `a7869eb`.
**Autorización:** conversación del usuario: «optimiza como se genera el contexto para que no exceda el limite», «valida todas las conexiones con hermes y llamadas desde el onboarding», «hazlo y publicalo»; continúa la validación autorizada. No se realiza otra inferencia real durante esta implementación.

## Intencion

Evitar que tres rondas de lectura consuman todas las solicitudes permitidas y obliguen al finalizador nativo a intentar una cuarta llamada, rechazada correctamente por `inference-budget`.

## Claridad

**Solicitud:** completar el flujo de Hermes dentro de los límites actuales, con evidencia y respuesta final verificables.

**Entendimiento:** las dos primeras solicitudes pueden usar las herramientas de lectura permitidas. La tercera solicitud debe producir la respuesta final con lo ya leído; no debe pedir nuevas herramientas. El adaptador debe expresar esa decisión tanto en la entrada Chat Completions del runtime como en la petición Responses que realmente envía al proveedor.

**Causa confirmada:** el diagnóstico real autorizado terminó con `ValueError: inference-budget` en el límite del broker después de tres solicitudes, sin escritura de caso/DB. Resumen sanitizado: `evidence/production-diagnosis.json`. La fixture nativa reproduce la misma línea y excepción antes de implementar.

- **Hecho cuando:** una fixture con el AIAgent fijado reproduce tres rondas de herramientas y el intento de cuarta antes del cambio; después conserva las dos primeras rondas, finaliza en la tercera sin nuevas herramientas y conserva las citas trazables, los esquemas existentes y la cobertura. Permanecen máximos de tres solicitudes, cuatro llamadas de herramienta, 40000 bytes serializados, 2000 tokens de salida y 60 segundos. No se modifica el caso, job, perfil, SOUL ni recursos de otros perfiles.

**Preguntas abiertas:** ninguna. La compatibilidad con el proveedor real se comprobará después bajo coordinación; una fixture determinista no prueba disponibilidad ni respuesta del proveedor real.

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
- [ ] Revisión independiente, suite completa y publicación/validación real a cargo del coordinador.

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

- **Tested:** RED → GREEN local y native AIAgent fijado; 13 pruebas acopladas aprobadas. Revisión independiente y suite completa pendientes del coordinador antes de publicación.
- **Readable:** comentarios explican la reserva de la tercera solicitud y el rechazo fuera de SDK; FTD documenta el intento intermedio y su corrección.
- **Unified:** dos adaptadores backend existentes; sin dependencias, modelos públicos ni perfil nuevos. Mantiene el contrato de dominio y NFR-01.
- **Secured:** conserva herramientas, validación de citas, presupuesto y aislamiento; nunca ejecuta la herramienta de una completion que viola `none`. Fixtures sintéticas en staging privado, sin credenciales copiadas, inferencias reales ni modificaciones de producción.
- **Trackable:** FTD previo al código, reproducción nativa de la causa real, evidencia sanitizada, historial del fallo intermedio y resultados verificables.

## Siguiente

Ejecutar primero las pruebas rojas, implementar únicamente la reserva de finalización, repetir las fixtures y regresiones, documentar resultados y entregar el parche al coordinador. No desplegar ni modificar casos/jobs durante esta tarea.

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
