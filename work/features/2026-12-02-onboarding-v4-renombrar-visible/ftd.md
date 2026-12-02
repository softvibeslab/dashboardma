# FTD: nombre renombrado visible en fuentes y grafo

**Status:** done — publicado 2026-12-02 (`7ec1dfa`)
**Lane:** FTD
**Author:** RogerDevAndroid
**Branch:** `fix/v4-renombrar-visible-20261202` (desde `release/v4-editar-eliminar-20261202`)
**Date:** 2026-12-02
**Ticket:** D-02 de `work/features/2026-12-02-onboarding-v4-editar-eliminar/cp4-validation.md`
**Historia (opcional):** `work/stories/2026-12-02-onboarding-v4-editar-eliminar.md` (LISTA; AC-02)

## Claridad

- **Solicitud:** el PO eligió «Corregirlo ahora» para D-02 (hallazgo de TRUST 5): al renombrar un archivo o enlace, solo la lista de archivos muestra el nombre nuevo; la lista de fuentes del contexto y el grafo siguen con el nombre anterior.
- **Entendimiento:** los registros de fuentes exponen el nombre visible (`displayName`) y lo usan la proyección `/context` (`sources[].name`) y las etiquetas de los grafos nuevos. El nombre original se mantiene en el catálogo que se envía a Hermes, porque su manifiesto entra en un hash que invalida diagnósticos (`diagnosis-service.js:39`) y renombrar no debe cambiar ninguna huella (AC-02, NFR-03). Así se acordó en la pregunta al PO («el catálogo de Hermes conserva su huella»).
- **Hecho cuando:** tras renombrar, `/context` devuelve `sources[].name` con el nombre nuevo, un grafo creado después muestra el nombre nuevo, y `contentHash`, `contextDependencyHash` y el hash del manifiesto del catálogo no cambian.

| # | Pregunta | Respuesta | Estado |
|---|---|---|---|
| 1 | ¿Hermes debe ver el nombre nuevo? | No en esta entrega: cambiaría el hash del manifiesto y marcaría diagnósticos como desactualizados. Opción aceptada por el PO al elegir «Corregirlo ahora (el catálogo de Hermes conserva su huella)». | Respondida |
| 2 | ¿Grafos ya generados? | Conservan la etiqueta con la que se crearon (son evidencia histórica); los nuevos usan el nombre visible. | Respondida |

## Intencion

Que el nombre que la persona eligió al renombrar se vea en todo V4 donde se listan fuentes, sin alterar versiones, huellas ni diagnósticos.

## Alcance

- Incluye: `contextSourceRecords` agrega `displayName`; la proyección de `/context` y las etiquetas de nodos de fuente del grafo lo usan.
- No incluye: catálogo/manifiesto para Hermes; grafos y propuestas ya guardados; cambios de interfaz (la interfaz ya lee `sources[].name`).
- Capa: web V4 (servidor `src/onboarding-v4`).

## Escalamiento

- [x] Una sola capa.
- [x] Sin cambio de contrato: `sources[].name` conserva tipo y forma; solo muestra el nombre visible.
- [x] Sin cambio de esquema ni migraciones (`displayName` ya existe en la entidad).
- [x] Sin auth, autorización, datos sensibles ni superficie externa nueva.
- [x] Sin dependencias nuevas.
- [x] Sin decisión que amerite ADR.
- [x] Menos de 2 días.

## Checklist (tests primero)

- [x] T01-test: tras renombrar, `/context` `sources[].name` muestra el nombre nuevo y `contentHash`/`contextDependencyHash`/manifiesto del catálogo no cambian; un grafo nuevo etiqueta la fuente con el nombre nuevo — hecho cuando `node --test test/v4-rename-visible.test.js` FALLA por el nombre viejo.
- [x] T01-impl: `displayName` en `contextSourceRecords`, usado en la proyección y en `context-graph.js` — hecho cuando la misma prueba PASA y la suite V4 sigue verde.

## Evidencia

| Tarea | Fase | Comando | Resultado observado |
|---|---|---|---|
| T01 | RED | `node --test test/v4-rename-visible.test.js` | ✖ 2/2: `visible name exposed` (actual `undefined`, expected `'requisitos-v2.txt'`) y la proyección devuelve `'requisitos.txt'` |
| T01 | GREEN | `node --test test/v4-rename-visible.test.js` | ✔ 2/2 (nombre visible en registros, grafo nuevo y `/context`; `contentHash`, `contextDependencyHash` y hash del manifiesto del catálogo sin cambio) |
| Suite | GREEN | `npm run check:v4`; `node --test --test-concurrency=1 test/v4*.test.js` | exit 0 · **389/389** (`evidence/suite-v4-sequential.txt`) |

Excepcion TDD: N/A

## TRUST 5 (alcance FTD)

- [x] Tested: evidencia RED -> GREEN arriba y suite completa en verde.
- [x] Readable: nombres claros, sin codigo muerto.
- [x] Unified: sigue los patrones de la capa.
- [x] Secured: sin secretos ni datos reales; inputs validados si aplica.
- [x] Trackable: commit con referencia a este documento o al ticket.

## Siguiente

## Publicación

- Pedido del PO: «hazlo» (respuesta a «dime publica», 2026-12-02).
- Producción había avanzado a `be518e2` (ecosystem enrichment, otra sesión, conserva editar/eliminar). El FTD se fusionó sobre esa base (`707f0ed`, sin conflictos); receta en `7ec1dfa` (`deploy/web-deploy.py`, derivada de la del ecosistema con compuerta de mantenimiento; 15/15 pruebas offline).
- Rama fusionada: `check:v4` exit 0 · People 27/27 · V4 464/464.
- Artefacto SHA-256 `68ea526b2e8c07edfe03ab361c52c28634b2021db8604a40ba7b9f67191ab15d` verificado en el servidor; PREPARE-OK sin cambios en producción; CUTOVER-OK con respaldo `backups/renombrar-visible-20261202T132422.175772Z`, datos y demás servicios preservados, extractor `ee15c66` intacto (`evidence/deployment.json`).
- Verificación: smoke público 7/7 (`evidence/smoke-public.json`); el contenedor contiene los tres cambios de D-02 y `ecosystem-methodology.js`; `app.js` público mantiene el menú «⋯».
- Reversión: la receta recrea la imagen `be518e2` con su política de egress.

Verificado también: ningún hash usa el registro completo de fuentes (`diagnosisInputHash` usa `contextDependencyHash`; el catálogo elige campos sin `displayName`). Los grafos ya guardados conservan su etiqueta original.
