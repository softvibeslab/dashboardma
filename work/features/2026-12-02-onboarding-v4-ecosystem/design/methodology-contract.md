# Diseño del paquete metodológico de Ecosistema 360

**Estado:** T01 implementado después del contrato CP2 aprobado y del gate de historia LISTA; integración y publicación pertenecen al cierre de la feature.
**Fecha:** 2026-12-02

## Fuente canónica

- Repositorio: `https://dev.azure.com/MobileappsAmerica/mobileApps/_git/px-onboarding-mob-gen`.
- Revisión verificada: `a0d4f9fdb50482527dd17140f8159e73330c2381`.
- Los recursos se obtendrán con `git show` de esa revisión exacta, sin cambiar el checkout del marco.
- Los expedientes de V4 permanecen en el producto. El paquete contiene metodología genérica, no datos de requerimientos.

## Recursos del paquete

Conservar byte por byte en `integrations/hermes/onboarding-v4/ecosystem/source/`:

- `AGENTS.md`.
- `core/feature-lifecycle.md`, `core/definition-of-ready-done.md`, `core/trust5-checklist.md`.
- `docs/story-readiness.md`, `docs/project-isolation.md`, `docs/agent-run-governance.md`, `docs/repository-knowledge-lifecycle.md`.
- `skills-neutral/enrich.md`.
- `templates/story-enrichment-template.md`, `templates/intake-template.md`, `templates/srs-template.md`, `templates/spec-template.md`, `templates/implementation-plan-template.md`, `templates/validation-report-template.md`, `templates/closure-template.md`.
- `rules-neutral/workflow-ready.md`, `rules-neutral/workflow-tdd.md`, `rules-neutral/workflow-lanes.md`.
- Verificadores y contratos: `install/verify-story.sh`, `install/e360_validation.py`, `install/validate-agent-run.py`, `install/repository-knowledge-health.py`, `schemas/agent-run.schema.json`, `schemas/agent-evaluation-registry.schema.json`, `schemas/repository-knowledge-manifest.schema.json`, `configs/agent-evaluations.json`.

Un manifiesto registra repositorio, revisión, tamaño y SHA-256 por recurso. Un archivo generado `src/onboarding-v4/ecosystem-pin.js` fija revisión y hash del manifiesto fuera del directorio del paquete. El cargador rechazará cambios de recurso, cambios de manifiesto, revisión distinta, rutas ajenas a la lista y enlaces simbólicos.

## API interna acordada

`src/onboarding-v4/ecosystem-methodology.js`:

- `metadata()` y alias `methodologyMetadata()`: `{schema, version, repository, revision, bundleHash, resourceHashes}`.
- `stageInstructions(stage)`: texto de metodología por etapa, máximo 3500 caracteres, con referencias a los recursos verificados. No incluye el repositorio completo ni convierte reglas metodológicas en evidencia del requerimiento.
- `storySectionDefinitions()`: 24 objetos `{id, number, title, stage, fields}`.
- `methodologyResource(path)`: texto canónico de una ruta permitida, para construir artefactos CP; nunca acepta archivos arbitrarios.
- `loadMethodology({directory})`: cargador validado que permite probar integridad sobre copias temporales.

El perfil nativo conserva sus herramientas y límites. V4 carga el paquete verificado y adjunta instrucciones pertinentes por etapa al request existente. La ejecución registra la revisión y hashes; no requiere modificar el worker, SOUL o AGENTS del perfil productivo.

## Etapas y 24 apartados

| Número | ID | Apartado | Etapa |
|---|---|---|---|
| 1 | summary | Resumen ejecutivo | functional-overview |
| 2 | story | Historia | functional-overview |
| 3 | inputs | Insumos recibidos | business-context |
| 4 | facts | Hechos y supuestos | business-context |
| 5 | scope | Alcance | scope |
| 6 | roles | Usuarios, roles y permisos | scope |
| 7 | flows | Flujos | scope |
| 8 | rules | Reglas de negocio | rules |
| 9 | design | Diseño | rules |
| 10 | data-contracts | Datos, contratos e integraciones | implementation-handoff |
| 11 | criteria | Criterios de aceptación | acceptance |
| 12 | scenarios | Escenarios de prueba | acceptance |
| 13 | test-data | Datos de prueba | acceptance |
| 14 | coverage | Mapa de cobertura | acceptance |
| 15 | non-functional | Requisitos no funcionales | quality-security |
| 16 | security | Seguridad, privacidad y casos borde | quality-security |
| 17 | open-questions | Puntos abiertos | questions |
| 18 | risks | Dependencias y riesgos | business-context |
| 19 | test-strategy | Estrategia de pruebas TDD | implementation-handoff |
| 20 | documentation | Documentación a producir | implementation-handoff |
| 21 | lane | Carril recomendado | business-context |
| 22 | approval | Aprobación del PO | recorded |
| 23 | revisions | Revisiones | recorded |
| 24 | estimate | Estimación para cotización | implementation-handoff |

`recorded` es proyección del servidor y no una etapa de generación. El modelo no genera aprobaciones ni revisiones ficticias. `inputs` puede describir límites y cobertura, pero el inventario procede del manifiesto del servidor. Los datos y cobertura de aceptación se derivan de criterios y escenarios. El carril queda como recomendación; una estimación no solicitada o sin evidencia suficiente permanece pendiente.

## Construcción y despliegue

Script propuesto: `scripts/build-v4-ecosystem-bundle.mjs --source <repositorio local>`, con `--check` para reproducibilidad sin escrituras. El resultado no depende de fecha, estado del checkout ni red; utiliza únicamente el commit fijado.

El `Dockerfile.onboarding-v4` necesita copiar el paquete. Su archivo `Dockerfile.onboarding-v4.dockerignore` usa una lista permitida (`**` inicial), por lo que también necesita excepciones acotadas al paquete y sus directorios padres. No se copian configuraciones privadas de Hermes.

## TDD previsto

1. RED: falta la metodología versionada y sus recursos canónicos.
2. GREEN: carga del paquete, 24 IDs únicos y ocho etapas con presupuesto de instrucciones.
3. Rechazar alteración de bytes, manifiesto cambiado, revisión incompatible, rutas externas y symlinks.
4. Comprobar que editar el manifiesto junto al recurso tampoco supera el pin compilado.
5. Comprobar que los datos devueltos no permiten mutar metadatos internos y que no se presupone aprobación/ejecución de pruebas.
6. Ejecutar reproducción `--check` contra la revisión canónica y verificar inclusión en la imagen web.

## Estado de esta sesión

La sesión del coordinador se recuperó y CP2/gate se completaron antes de desarrollar. T01 cuenta con seis pruebas RED → GREEN y reproducción exacta del bundle aprobada. No se modificaron el perfil nativo, worker ni servicios productivos. [Evidencia T01](../evidence/methodology-validation.md).
