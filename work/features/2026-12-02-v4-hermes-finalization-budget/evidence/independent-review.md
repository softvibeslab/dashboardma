# Revisión independiente — finalización dentro del presupuesto Hermes

Fecha: 2026-12-02. Base revisada: `a7869eb97304f82c08c32c61886e96d1221a5d82`.

Alcance: lectura del parche del worker y broker, pruebas nuevas y contratos existentes. Sin cambios de código, inferencias propias, llamadas al proveedor ni modificaciones de expedientes, jobs o servicios. Este informe es el único archivo escrito por esta revisión.

**Dictamen final: PASS.** Sin bloqueantes pendientes de código o contrato en la revisión final identificada por los hashes de abajo. Se leyó la evidencia nativa final; no se repitieron suites ni inferencias del implementador.

## Contrato y alcance

- `work/features/2026-11-27-onboarding-v4-knowledge-vault/cp2-spec.md:168–170` fija máximos de tres solicitudes al proveedor, cuatro herramientas, 40000 bytes por solicitud, 2000 tokens de salida y 60 segundos.
- `chat-domain-contract.md:35–51`, en la misma feature, permite únicamente las herramientas de lectura declaradas y exige salida final estructurada. No obliga a usar herramientas en todas las rondas.
- `work/features/2026-12-02-onboarding-v4-ecosystem/cp2-spec.md:59`, NFR-01, exige conservar los presupuestos existentes.

Reservar la tercera solicitud para finalizar mediante `tool_choice: 'none'` restaura el cumplimiento de ese contrato. No crea API, permisos, herramientas ni esquemas de salida nuevos. Puede mantenerse como corrección backend acotada bajo el FTD existente; no encontré una prohibición contractual del enfoque.

## Revisión del parche

- El contador pertenece al transporte del worker. La elección de la tercera solicitud se agrega antes de `ProviderContextBudget.prepare()`, de modo que participa en el tamaño realmente validado.
- `build_provider_request()` transmite `none` al formato Responses antes de comprobar el tamaño final. Se conserva el catálogo completo `TOOLS`; no depende solo de una instrucción textual.
- Las primeras dos solicitudes conservan su comportamiento. El historial y las trazas de lectura anteriores permanecen disponibles para sustentar la respuesta final.
- El broker sigue imponiendo el máximo de tres solicitudes. El perfil, SOUL, runtime fijado, permisos, aislamiento y valores de límites no se modifican.
- Si una respuesta de la ronda final contiene herramientas, el broker la rechaza con el código existente `invalid-output` antes de escribir la completion en el stdin del worker. El SDK/runtime no recibe esa respuesta; no ejecuta sus herramientas ni puede reintentar a causa de esa excepción del transporte. No se fabrica una respuesta válida.
- El control definitivo permanece en el broker: un posible evento IPC adicional no equivale a una cuarta llamada efectiva al proveedor. No se amplía el presupuesto para acomodar finalizadores o reintentos internos.

## Pruebas revisadas

Las pruebas locales comprueban traducción efectiva a Responses, presencia del catálogo de herramientas, preservación de lecturas anteriores y límite serializado. La fixture nativa recorre el AIAgent fijado con dos rondas de lectura y finalización en la tercera para `ask`, `propose`, `documentary` y `diagnose`; incluye un proveedor simulado que desobedece la ronda final. No llama a un proveedor real.

Resultado intermedio revisado: el primer guard estaba dentro del transporte; el runtime interceptó su excepción y la fixture negativa llegó a timeout. Ese intento no se aceptó como GREEN. El implementador documentó el supuesto incorrecto sobre la excepción y movió el guard al broker antes de entregar la respuesta. La implementación final exige rechazo anticipado con `invalid-output`.

Evidencia final leída:

| Evidencia | Resultado comprobado en el archivo |
| --- | --- |
| `native-green.txt` | 5/5 PASS con el runtime fijado: cuatro modalidades finalizan en tres inferencias simuladas y el proveedor simulado que desobedece `none` falla de forma anticipada; cero llamadas al proveedor real y cero escrituras productivas. Máximo body 23980 bytes / wire 23800 bytes. |
| `native-regression.json`, fixture de modalidades previas | `ask`, `propose`, `documentary` y `diagnose` siguen completando en dos inferencias simuladas; aislamiento y trazas conservados. |
| `native-regression.json`, fixture de presupuesto | Cuatro llamadas de herramienta en uno o dos lotes terminan en dos o tres inferencias simuladas. Máximo body 40000 bytes / wire 39883 bytes; no se eleva el límite. |

La fixture negativa también exige exactamente tres solicitudes medidas, ausencia de resultado aceptado y duración inferior a 30 segundos. El guard antes de escribir al worker impide estructuralmente que su completion prohibida llegue al dispatcher. Las salidas y los hashes fueron revisados; las suites no fueron ejecutadas nuevamente por este revisor.

## Identidad exacta del parche revisado

| Archivo | SHA-256 |
| --- | --- |
| `scripts/onboarding-v4-hermes-worker.py` | `de0b1b61fd57ae3f375ce4b49c15be8d208d63f52bba9640bc694a41a1a1da25` |
| `scripts/onboarding-v4-hermes-broker.py` | `25134baee37ccc6351f97399e8c3fca909f59b6edf6950d0d842bab1ce5fd784` |
| `test-support/v4_finalization_budget_test.py` | `c3b49068f9bfd71755e165bd70aaab925e2efc1bf1198fa7975bfa129f1fcf9d` |
| `test-support/v4_finalization_native_smoke.py` | `505baefcc57a567da0a3a0002a6627cd7e56629841fcb8c363dfcf69f7a4c947` |
| `test/v4-hermes-finalization-budget.test.js` | `bc42f10c5d3b323afaa801aed1648b46d0c1fcf7da010f1de4a8c3c6e82ccdba` |

La compatibilidad con el proveedor real y el resultado del trabajo pendiente deben comprobarse después bajo coordinación. Esta revisión no declara ese trabajo completado.
