# CP3 — Implementación del paquete v3 aprobado

**Aprobación:** «hazlo» — PO, conversación Codex2026-11-27. Historia LISTA; gate PASS antes del código en evidence/story-ready.txt.

## Pares TDD y responsabilidades

| Tarea | Test primero y comportamiento | Implementación | Responsable |
|---|---|---|---|
| T01-test / T01-impl | Upload/versión/URL/ACL/limites/replay y extracción/OCR real sintética | ContextFileService, fetch seguro, extractor y endpoints | Backend archivos |
| T02-test / T02-impl | Fuentes seleccionadas, recuperación final de documento, grafo trazable y dependencias | Catálogo, diagnóstico, grafo, hashes y adopción de puntos | Backend contexto |
| T03-test / T03-impl | Progreso/resultados, carga/URL, grafo/lista, selección y asignación sin pérdida de borradores | UI acorde a wireframes aprobados | Frontend |
| T04-test / T04-impl | HTTP integrado y navegador con extractor/control de concurrencia | Integración y correcciones | Agente raíz |
| T05 | Build/lint/suite, aislamiento y proveedor real sintético cuando disponible | TRUST5, documentación, publicación con respaldo y verificación | Agente raíz |

Cada par registra RED observado y GREEN, sin modificar expectativas para imitar código. No se cuentan errores de compilación como RED de producto.

## Repo Paths y fronteras de edición

- Backend archivos: `src/onboarding-v4/context-files.js`, `context-extractor.js`, `context-url.js`, `context-routes.js`, `scripts/v4-context-extractor.py`, tests de archivos/URL/extracción. El módulo de rutas devuelve handled y se monta por agente raíz.
- Backend contexto: `knowledge-catalog.js`, `profile-documentary.js`, `diagnosis-service.js`, `diagnosis-contract.js`, `question-state.js`, `question-workflow.js`, `question-service.js`; módulos `context-graph.js`, `proposal-review.js`, `context-state.js` y tests. No modificar server.js directamente; entregar wiring al raíz.
- Frontend: `public/onboarding-v4/{app,context,question-workspace}.js` y nuevos módulos/estilos de archivos/grafo/propuesta, tests UI/browser. No modificar server.js/package.json.
- Raíz: `server.js`, runtime config, package.json, Docker/Compose, scripts de operación, manuales y CP4/CP5; arbitra contratos entre capas.

## Contratos internos y arquitectura concreta

Las APIs/DTO públicos son CP2 y su anexo aprobados. `context-state.js` es fuente común de IDs/binding/selección; los archivos binarios permanecen fuera del JSON del caso. Catálogo obtiene fragmentos mediante lector interno autorizado de ContextFileService. Las mutaciones se serializan en el store existente; no mantener locks mientras se descarga/extrae/infiere.

Extractor aislado como sidecar con `network_mode:none`, volumen V4 de solo lectura y socket Unix privado compartido con V4; sin variables de credenciales. Worker Python estándar usa herramientas nativas PDF/OCR y lectores DOCX/XLSX acotados; dependencias/versiones se verifican y registran en ADR-009 antes de incorporarlas al build. Temporal y recursos limitados explícitamente. El cliente permite inyección de extractor sintético en tests, sin presentar esos tests como extracción real.

La generación documental v2 y puntos usan caseOnly; una sola identidad de pregunta tras adopción. La UI sigue executionId independiente de la fusión de borradores. Publicación prevista preserva V2/V3/People y añade únicamente el worker V4 requerido.

## Gates

Perfil del producto original: `team-bootstrap/project-profile.local.yml`; `npm run check:v4`, `npm run test:v4`, navegador/fixtures reales de extracción y aislamiento. Gobierno estricto desde el repo marco con perfil absoluto. Evidencia y riesgos materiales en CP4. No declarar completo lo que no se ejecutó.

### Aclaración de proyecciones

El endpoint de contexto devuelve la proyección más reciente en `currentGraphId`; el endpoint del grafo declara por separado `current`. La asignación genera proyección nueva sin mutar el grafo histórico ni atribuirle inferencia nueva. No se agrega inferencia externa por asignar.

## Corrección compacta posterior a publicación

Se retoma CP3 con el contrato de `compact-context-correction.md`: C01 backend selección explícita, C02 UI lista única y compacta, C03 integración HTTP. Gate de historia PASS en `evidence/compact/story-ready.txt`. Los cambios de expectativas que eliminan la incorporación automática responden al requisito corregido, no a adaptar pruebas para imitar implementación.
