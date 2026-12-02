# Revisión independiente — T05, agrupamiento de operaciones

Fecha: 2026-12-02. Base nativa: `3cd3a11af02f0f7d07e175d19e5d75de45e7c7cd`. Alcance: lectura de las dos frases añadidas a `OUTPUT_INSTRUCTIONS`, contrato de dominio, validador existente y replay sanitizado del fallo. No se ejecutaron inferencias ni se modificaron código, casos, jobs o servicios.

**Dictamen de código y redacción: PASS, sin bloqueantes observados.** Es una aclaración del contrato vigente; no se debilita ni modifica su validación. Este dictamen no acredita que el proveedor real vaya a obedecer la instrucción ni que la etapa productiva haya completado.

## Causa y compatibilidad

El replay `postpublication-rules-stage-replay.json` informa contexto/payload coincidentes y revalidación correcta, broker completado con tres solicitudes y rechazo posterior por tres `append` independientes sobre `businessRules`. El error corresponde a `chat-contract.js:144`, que rechaza varias operaciones sobre el mismo destino. El replay no ejecutó inferencias ni escrituras y conservó las dos etapas ya completadas.

La redacción nueva concuerda con el validador:

- Para escalares y listas simples, el destino es `field:*`: se admite como máximo una operación sobre cada campo. Agrupar todos los elementos propuestos en un solo `value` array para una lista y no mezclar `set`/`append` sobre ese mismo campo evita precisamente el rechazo observado.
- Para `criteria`, `scenarios` y `questions`, cada `append` crea una fila y tiene un destino independiente. La segunda frase permite expresamente varios append; no obliga a agrupar objetos de filas en un array, lo que sería incompatible con el contrato.
- Los `set` de filas usan `field:targetId`. La frase exige IDs existentes distintos dentro de cada campo; permite editar varias filas y no prohíbe combinar esas ediciones con altas de filas nuevas.
- Las claves locales y referencias de dependencia escenario→criterio conservan el formato previo. No se cambia la reserva de IDs del servidor ni la restricción que impide usar `targetId` en un append.

La documentación de dominio ya distingue listas de textos de operaciones de una fila en `chat-domain-contract.md:59–71`. El cambio expresa la unicidad que ya impone el validador; no agrega tipos ni destinos nuevos.

## Alcance comprobado

El diff productivo añade solo dos frases a `OUTPUT_INSTRUCTIONS`. El comportamiento `ask` conserva `operations: []`; `documentary` y `diagnose` construyen instrucciones independientes y no usan estas frases. Worker, validador, perfil/SOUL, runtime/modelo, presupuestos, herramientas y esquemas no cambian respecto de la base nativa.

El FTD T05 y su `Excepcion TDD` se leyeron con el texto estable: reconoce el RED real y la naturaleza de configuración del prompt, sin presentar una coincidencia de strings como prueba de comportamiento del modelo.

## Evidencia final leída

No se repitieron las pruebas del implementador. Se leyó su evidencia estable con el mismo hash del broker:

- `batching-contract-check.json`: **13 comprobaciones PASS**. Acepta la lista agrupada; rechaza varios append, mezcla set/append y escalar repetido. Para cada una de las tres colecciones estructuradas acepta múltiples altas y ediciones de filas distintas, y rechaza la fila existente repetida. Informa objeto del caso intacto, cero inferencias y cero escrituras.
- `t05-local-regression.txt`: **21/21 PASS**, incluyendo contrato, dependencias de escenarios, preservación de responsables/respuestas, áreas, cliente de perfil, diagnosis, finalización y presupuesto.
- `t05-native-regression.json`: **7 casos PASS** con el runtime fijado y proveedor simulado: cuatro modalidades finalizan en tres rondas, respuesta final que insiste en herramientas se rechaza, y cuatro herramientas en uno/dos lotes se mantienen dentro del presupuesto. Máximos observados de 39998 bytes de body y 39881 bytes de wire; cero llamadas al proveedor real y cero escrituras productivas.

Estos resultados sustentan la compatibilidad del texto con el contrato y el transporte. La comprobación real posterior es responsabilidad del coordinador y se documenta aparte; no se deduce de estas fixtures.

| Archivo revisado | SHA-256 |
| --- | --- |
| `scripts/onboarding-v4-hermes-broker.py` | `e7c20565e08520f5bcdde30a28812f95386927dea6ae332b2e09690725ad3ec6` |
| `scripts/onboarding-v4-hermes-worker.py`, sin cambios | `de0b1b61fd57ae3f375ce4b49c15be8d208d63f52bba9640bc694a41a1a1da25` |
| `src/onboarding-v4/chat-contract.js`, sin cambios | `79dc4f76abc9b7859760e7cbbcf4174968be75f28e5d77cc2b12e6cb8371d148` |
