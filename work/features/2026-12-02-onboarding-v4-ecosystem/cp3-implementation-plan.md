# CP3 Implementation Plan

**Status:** implemented · mismo alcance autorizado en conversación.

## Repo Paths

| Capa | Archivos | Tareas |
|---|---|---|
| Metodología | integrations/hermes/onboarding-v4/ecosystem/, src/onboarding-v4/ecosystem-methodology.js | T01-test/impl bundle canónico y hashes |
| Backend | ecosystem-contract.js, ecosystem-service.js, ecosystem-routes.js | T02-test/impl generación durable, selección y preguntas |
| Backend | stage-progress.js, checkpoint-domain.js, server.js | T03-test/impl porcentajes, CP, decisiones y evidencias |
| Frontend | ecosystem-ui.js/css, app.js, index.html | T04-test/impl pantallas, estado y acciones |
| QA/operación | test/v4-ecosystem*.test.js, feature/evidence, deploy | T05 regresión, proveedor real, gobierno y publicación |

Pruebas antes de implementación, datos sintéticos. Cada agente trabaja archivos asignados; root integra y revisa. Revisión independiente de resultados. Base inicial f0809c2; reconciliada con publicación concurrente a7bd6d0 y documentación b04794b, conservando editar/eliminar. Reversión: imagen previa conservando datos y política de red; almacenamiento aditivo compatible con lectura anterior.
