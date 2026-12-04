# CP3 — plan y Repo Paths

Historia aprobada y CP2 antes de cambios productivos. Evidencia en CP4.

| Par | test primero (RED) | implementación (GREEN) | Repo Paths |
|---|---|---|---|
| T01 | directorio, roles distintos, permisos y claim concurrente | validar catálogo y elegibilidad previa | src/onboarding-v4/team-directory.js, question-workflow.js, test/v4-question*.test.js |
| T02 | borrador, confirmar, legado, hashes y cambios relevantes | metadata separada y helpers puros, gate de managed questions | question-state.js, model.js, question-workflow.js |
| T03 | salida diagnóstica/citas/partial/presupuesto | diagnosis-contract/service, intent native diagnose, SOUL/skills | src/onboarding-v4/diagnosis-*.js, scripts/onboarding-v4-hermes-*.py, integrations/hermes/onboarding-v4 |
| T04 | HTTP/Origin/receipts/trabajos/interrupción/adopción | server/runtime-config, persistencia case y cola existente | server.js, runtime-config.js, tests HTTP |
| T05 | fuentes externas no leídas, historial question no mezcla, respuestas tardías | caseOnly prefilter, questionId en chat y flags copy | knowledge-catalog.js, chat-service.js, chat-contract.js |
| T06 | mockup, área primero, drafts entre pestañas, confirmar y consultar | UI modular question-workspace y chat contextual | public/onboarding-v4/question-workspace.js/css, app.js, chat.js, index.html |
| T07 | recorrido integrado diagnóstico→adoptar→asignar→confirmar→reanálisis | corregir unión de capas con mismo proveedor y dominios | test/v4-questions-browser*.test.js, scripts de smoke sintético |
| T08 | preflight/smoke/compatibilidad y fuentes reales distinguidas | deploy reversible, evidencia CP5 y docs operativas | deploy, docs/onboarding-v4, work/features |

Excepcion TDD: documentación, configuración y mockup se validan con revisión, preflight y publicación observable; no se fabrica RED. No nuevas dependencias externas ni cambios a V3.
