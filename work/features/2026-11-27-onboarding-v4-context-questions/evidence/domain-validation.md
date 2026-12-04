# Evidencia del dominio de preguntas

Datos exclusivamente sintéticos. Comandos ejecutados en el worktree de esta feature; no se leyó ni escribió el VPS. El resultado final corresponde a 19 pruebas nuevas de dominio y 30 regresiones existentes.

| Par | Fase | Comando | Resultado observado |
| --- | --- | --- | --- |
| T01/T02 | RED | `node --test test/v4-question-domain.test.js` | 11 comportamientos fallaron por ausencia del workflow/directorio, sin error de sintaxis. Ver domain-red.txt. |
| T01/T02 | GREEN | `node --test test/v4-question-domain.test.js test/v4-model.test.js` | 25/25 pasaron en la primera implementación. Ver domain-first-green.txt. |
| T02-evidence | RED | `node --test test/v4-question-domain.test.js` | Se aceptaba una referencia externa en una pregunta compartida: faltaba la excepción esperada. Ver domain-evidence-red.txt. |
| T02-adoption | RED | `node --test test/v4-question-domain.test.js` | El duplicado legado no activaba metadata y el directorio aceptaba retroceso de revisión. Ver domain-adoption-directory-red.txt. |
| T02-queue | RED | `node --test test/v4-question-domain.test.js` | Un editor no podía modificar un campo ajeno a una pregunta en cola de área sin persona. Ver domain-area-edit-red.txt. |
| T02-activation | RED | `node --test test/v4-question-domain.test.js` | La proyección no distinguía managed en la prueba de primera activación sobre una ficha aceptada. Ver domain-legacy-activation-red.txt. |
| T02-record | RED | `node --test test/v4-question-domain.test.js` | El ID legado válido constructor se interpretaba como registro gestionado por herencia de Object. Ver domain-record-id-red.txt. |
| T02-source | RED | `node --test test/v4-question-domain.test.js` | Quitar un comentario citado de una fuente posterior conservaba indebidamente confirmed. Ver domain-source-removal-red.txt. |
| T01/T02-final | GREEN | `node --test test/v4-question-domain.test.js test/v4-model.test.js test/v4-chat-contract.test.js test/v4-knowledge-catalog.test.js` | 49/49 PASS, cero fallos. Ver domain-green.txt. |

## Precisión del contrato durante la implementación

La expectativa inicial de deduplicación exigía no crear metadata para un duplicado legado. Se corrigió por instrucción expresa de coordinación, coherente con CP2: adoptar activa gestión, conserva identidad/respuesta/responsable y requiere confirmación; la inmutabilidad de metadata se aplica al duplicado ya gestionado. La prueba corregida falló antes de ajustar la implementación. No se cambió para acomodar el resultado del código.

Se precisó además que el primer borrador sobre una pregunta legada cambia el gate y por tanto la versión/hash funcional y la aceptación anterior. Los siguientes borradores son privados y no alteran versión/hash. CP2 y ADR-004 registran la precisión; la prueba recorre asignación, respuesta legada, revisiones de criterios, aceptación funcional y activación explícita.

## Cobertura y límites

Se verifican pertenencia separada de roles, elegibilidad previa de actor/destinatario, responsable único, borrador privado, confirmación humana, rechazo de bypass legado, conservación de respuestas/decisiones al deduplicar, fuentes locales, invalidación pertinente/A→B→A, orden por área y compatibilidad con las reglas funcionales existentes. La monotonicidad de directorio se comprueba durante la vida de la instancia; el archivo privado sigue siendo responsabilidad de operación.

La suite no acredita publicación, SSO corporativo, llamadas reales a Hermes ni recorrido de navegador. Sus evidencias corresponden a otros pares y al cierre de CP4.

## Revisión independiente: edición funcional de preguntas

Se reprodujo por HTTP sintético que una identidad no elegible recibía 403 en `/questions/:id/assign` pero podía editar o retirar la misma pregunta gestionada mediante `/functional`. La corrección autorizada se limita a cambios en la colección editable de preguntas cuando existe perfil: se exige acceso previo del actor antes de mutar. No amplía restricciones a otros campos funcionales ni cambia el modo sin perfil. La comparación ignora answeredBy/answeredAt y conserva la respuesta/confirmación cuando solo se guarda otro campo.

| Par | Fase | Comando | Resultado observado |
| --- | --- | --- | --- |
| T02-scope | RED | `node --test test/v4-question-scope-http.test.js` | 3/6 fallaron: edición, retirada y edición tras revocar acceso devolvían 200 en lugar de 403. Ver question-scope-red.txt. |
| T02-scope | GREEN | `node --test test/v4-question-scope-http.test.js test/v4-questions-http.test.js test/v4-question-domain.test.js test/v4-model.test.js` | 51/51 PASS. Incluye guardado de otros campos con metadata presente/omitida, cambios permitidos de editor elegible y compatibilidad sin perfil. Ver question-scope-green.txt. |
