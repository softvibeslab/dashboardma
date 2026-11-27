# Evidencia TDD — integraciones V4

Fecha: 2026-11-26. Alcance: adaptadores Azure/IA y adopción explícita de propuestas. Datos exclusivamente sintéticos; ningún proveedor pagado ni credencial operativa.

| Tarea | Fase | Comando | Resultado observado |
|---|---|---|---|
| T08 integración | RED | `node --test test/v4-integrations.test.js` | 9 pruebas fallan en la aserción explícita «V4 requires an explicit, non-mutating integration adapter»: createIntegrations todavía no existe. Sin errores de sintaxis ni compilación. Exit 1. |
| T08 integración | GREEN | `node --test test/v4-integrations.test.js` | Tras implementar adaptador y disponer del hash canónico del modelo V4, 9 pruebas pasan, 0 fallan. Exit 0. |
| T08 límite de búsqueda | RED | `node --test test/v4-integrations.test.js` | 9 pasan, 1 falla: «Missing expected rejection» al buscar una letra; el contrato requiere 2–120 caracteres salvo ID numérico. Exit 1. |
| T08 límite de búsqueda | GREEN | `node --check src/onboarding-v4/integrations.js && node --test test/v4-integrations.test.js test/v3-documentary-ai.test.js` | Sintaxis válida; 12 pruebas pasan, 0 fallan (10 V4 y 2 de regresión documental V3). Incluye persistencia de DTOs mediante el modelo real V4, autoría y nueva versión funcional. Exit 0. |
| T08 refresco Azure sin cambios | RED | `node --test test/v4-integrations.test.js` | 11 pasan y 1 falla: modificar únicamente las fechas de captura genera un ID/hash/retrievedAt nuevo, en vez de conservar íntegra la fuente existente. Aserción funcional de igualdad de evidencia, exit 1. |
| T08 refresco Azure sin cambios | GREEN | `node --test test/v4-integrations.test.js test/v4-http-integrations.test.js test/v3-documentary-ai.test.js` | 20 pruebas pasan, 0 fallan: 12 de adaptadores V4, 6 recorridos HTTP V4 y 2 de regresión documental V3. La fuente íntegra y la propuesta permanecen vigentes ante cambios exclusivos de fechas de captura. Exit 0. |

La prueba de propuestas cubre fuente canónica V4 y proyección documental heredada, adjuntos metadata-only, referencias inventadas, revisión esperada, selección de campos, otros expedientes, modificaciones de alcance, orientación/resumen obsoletos y preservación del estado humano.

Corrección de refresco: para decidir si existe un cambio real se compara exclusivamente con la última fuente Azure, excluyendo solo `snapshot.fetchedAt`, `root/children[].fetchedAt`, `item.comments.fetchedAt` e `item.attachments[].fetchedAt`, que el conector AzureIntake genera en cada lectura. Si coincide, se devuelve una copia íntegra de la evidencia anterior (raw, hash, referencias y fecha originales) y del borrador vigente. No se normaliza el hash persistido ni se eliminan campos del snapshot guardado. Revisiones, comentarios, estado/nombre/contenido de adjuntos y timestamps en campos de negocio siguen contando como cambios. La prueba recorre también el modelo real y comprueba que no cambian la versión funcional, la reconciliación ni la vigencia de una propuesta existente.

Límites: transporte y fuentes de pruebas son fixtures explícitos. No se realizó consulta real Azure, inferencia pagada, comprobación Entra ni despliegue. El adaptador reutiliza el contrato documental V3, sin afirmar conexión del agente nativo candidato.
