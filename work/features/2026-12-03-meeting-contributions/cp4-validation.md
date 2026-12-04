# CP4 · Evidencia observada

**Estado:** entrega técnica local validada (2026-12-04). Gobernanza de instalación y activación productiva pendientes.
**Aprobación:** D-04. Gate de historia `LISTA`, evidencia `story-gate-approved.txt`.

## Base E0

| Verificación | Comando | Resultado observado | Evidencia |
|---|---|---|---|
| Sintaxis base | `npm run check:v4` | exit 0 | `evidence/baseline-check.txt` |
| Regresión base | `npm run test:v4` | 536/536, cero omitidas | `evidence/baseline-tests.txt` |
| Producción existente, solo lectura | `node scripts/v4-deployed-smoke.mjs` | 7/7 | `evidence/public-smoke.json` |

La base es `aaa9605`. Estas filas no prueban las ampliaciones ni equivalen a UAT corporativa.

## TDD verificable

Las salidas completas viven en `evidence/`; se normalizó únicamente el formato de espacios finales,
tabulaciones de indentación y líneas vacías al cierre para cumplir el control de diferencias. Los tests son sintéticos; no se enviaron mensajes
ni se utilizaron transportes productivos. Las tablas por dominio detallan cada comportamiento.

| Par | Fase | Comando | Salida observada |
|---|---|---|---|
| AM1 | RED | `node --test test/v4-azure-connections.test.js` | Registro vacío, destino ausente y permisos sin aplicar; `azure-connections-red.txt` |
| AM1 | GREEN | mismo comando | 4/4; selección explícita, URL, tuple y revocación; `azure-connections-green.txt` |
| AM2 | RED | `node --test test/v4-azure-multiorg-http.test.js` | Ruta connections ausente; longitud esperada 2; `azure-http-red.txt` |
| AM2 | GREEN | `node --test test/v4-azure-multiorg-http.test.js test/v4-discovery-azure-http.test.js` | 14/14; importación/refresh y regresión legacy; `azure-http-green.txt` |
| AM3 | RED | `node --test test/v4-azure-intake.test.js` | Conector no reconoce proyecto registrado; `azure-intake-red.txt` |
| AM3 | GREEN | mismo comando, primer caso | 1/1 en `azure-intake-green.txt` |
| AM4 | RED | `node --test test/v4-azure-intake.test.js` | Adjunto de segunda organización devuelve404; `azure-attachment-red.txt` |
| AM4 | GREEN | `node --test test/v4-azure-intake.test.js test/v4-attachments.test.js` | 8/8, incluida revocación durante descarga; `azure-attachment-green.txt` |
| HTTP1 | RED | `node --test test/v4-meeting-routes.test.js` | Planeación devuelve404; `meeting-routes-red.txt` |
| HTTP1 | GREEN | mismo comando | Reportes sin Azure, versiones y HTML autenticado; `meeting-routes-green.txt` |
| EXT1 | RED | `node --test test/v4-guest-http.test.js` | Invitación devuelve404; `guest-http-red.txt` |
| EXT1 | GREEN | mismo comando | Cookie restringida, aislamiento y revocación; `guest-http-green.txt` |
| SEC1 | RED | `node --test test/v4-guest-http.test.js` | Vista interna incluía recibo privado del outbox; `outbox-projection-red.txt` |
| SEC1 | GREEN | mismo comando | Recibo privado ausente; estado reducido conservado; `outbox-projection-green.txt` |

Documentación/diseños no requieren pruebas de comportamiento; el código productivo anterior
sí cuenta con evidencia RED/GREEN, incluidas fallas de integración corregidas.

## Revisión independiente de integración

Se reprodujeron y corrigieron: deduplicación Azure con organización canónica, ACL en retomas y
conflictos legacy, destino explícito contradictorio, conservación de404 upstream, rechazo de
scope contradictorio en importSnapshot y compatibilidad de recibos anteriores al registro.
Se verificó además que un grant del conector no salta el catálogo de conocimiento.

| Par | Fase | Comando | Salida observada |
|---|---|---|---|
| REV-AZ | RED | `node --test test/v4-azure-intake.test.js test/v4-discovery-azure-http.test.js` | 6 fallos funcionales reproducidos; `integration-review-azure-extra-red.txt` |
| REV-AZ | GREEN | anteriores + `test/v4-azure-multiorg-http.test.js` | 22/22; `integration-review-azure-green.txt` |
| REV-ACL | RED | `node --test test/v4-azure-multiorg-http.test.js` | Consulta permitida pese a catálogo denegado; `azure-catalog-red.txt` |
| REV-ACL | GREEN | mismo y suites relacionadas | 36/36; `azure-catalog-green.txt` |
| REV-SELECT | RED | `node --test test/v4-azure-multiorg-http.test.js` | Selector exponía destino no legible; `azure-selector-catalog-red.txt` |
| REV-SELECT | GREEN | mismo comando | 1/1; `azure-selector-catalog-green.txt` |
| REV-REPLAY | RED | `node --test test/v4-discovery-azure-http.test.js` | Recibo legacy idéntico devolvía409; `azure-legacy-receipt-red.txt` |
| REV-REPLAY | GREEN | mismo + multiorg HTTP | 19/19; `azure-legacy-receipt-green.txt` |

La revisión de preguntas comprobó también borrador local versus propuesta, recuperación de409,
selector Por revisar, descarte por editor y colaboración manual sin Hermes. Su reproducción y
corrección están en `evidence/questions-tdd.md`.

Detalles completos por dominio: [contexto](evidence/context-tdd.md),
[preguntas/People](evidence/questions-tdd.md), [reportes/planeación](evidence/reports-planning-tdd.md).

## Integración y navegadores

Las primeras corridas completas detectaron regresiones reales y expectativas anteriores
incompatibles con CP2. Se conservaron en `integration-tests-first.txt` y
`integration-tests-second.txt`. Se corrigieron selección legacy, timing de modal, CSP sin
relajar restricciones, cookie local para reportes y ruta POST de planeación según contrato.
La prueba de autoenriquecimiento retoma ahora como su creador autorizado: su objetivo es
comprobar que no se repite la inferencia; el rechazo a otros actores se prueba por separado.
Las expectativas que exigían Azure para reportar o prohibían reformulación dirigida se
actualizaron porque el CP2 aprobado cambia precisamente esos comportamientos.

Capturas y métricas actuales se guardan en `evidence/`; las pruebas de navegador usan Chrome
real, perfiles temporales y viewports 1440/390 o 1280/390. Las capturas históricas sobrescritas
por suites antiguas se restauran a HEAD antes del cierre; no son cambios del producto.

## TRUST 5

- **Tested:** RED/GREEN por dominio; V4 632/632 y People 30/30, cero omitidas; Chrome real desktop/móvil y preservación de borradores.
- **Readable:** contratos, ADR y runbook en español; código/identificadores en inglés.
- **Unified:** CaseStore, catálogo, chat, extractor, People y UI existentes; sin dependencias npm nuevas.
- **Secured:** permisos de caso y destino, invitado aislado, tokens cifrados/hasheados, proyecciones reducidas; sin envíos ni permisos reales creados.
- **Trackable:** historia LISTA, cita D-04, CP2, ADR, pares de prueba y salidas enlazadas a la feature.

## Gates finales

| Gate | Resultado observado | Evidencia |
|---|---|---|
| `npm run check:v4` | PASS, exit0; incluye todos los módulos nuevos | `evidence/final-check-v4.txt` |
| `npm run test:v4` | PASS, 632/632, 0 fallos, 0 omitidas; 20,15 s | `evidence/final-tests-v4.txt` |
| `npm run check:people` | PASS, exit 0 | `evidence/final-check-people.txt` |
| `npm run test:people` | PASS, 30/30, 0 fallos, 0 omitidas | `evidence/final-tests-people.txt` |
| `verify-story.sh work/stories/2026-12-03-meeting-contributions.md` | LISTA, exit 0 | `evidence/final-story-gate.txt` |
| `verify-governance.sh . --feature work/features/2026-12-03-meeting-contributions --profile team-bootstrap/project-profile.local.yml --strict` | INCOMPLETO, exit 1: faltan harness/layer-packs en el producto; no informa fallos de contenido de la feature | `evidence/final-governance-gate.txt` |
| `git diff --check` | PASS | `evidence/final-diff-check.txt` |

Gobernanza de instalación: el harness no está instalado en dashboardma, carencia preexistente
comprobada también antes de desarrollar. No se modificó el paquete central ni se declaró
este gate en verde. La entrega local queda verificable; el cierre productivo requiere resolver
esa instalación, configurar integraciones y ejecutar UAT según `runtime-runbook.md`.

La última corrección fue una carrera de capacidades del chat: una respuesta antigua podía
pisar la comprobación reciente. La reproducción controla las promesas en ambos órdenes;
18 pruebas de chat pasaron y después la suite global 632/632. La prueba409 de coordinación
se volvió determinista en el POST, evitando depender de tiempos de polling. La salida fallida
previa se conserva en `evidence/integration-capability-race.txt`.

Inspección visual final: capturas móviles de contexto, planeación e invitado revisadas; sin
recortes horizontales. La revisión por dominio conserva métricas, capturas desktop/móvil y
consola en sus evidencias. Los seis screenshots históricos regenerados se copiaron a
`evidence/regression-screenshots/` y se restauraron en sus rutas anteriores.

**Veredicto:** código local probado y entregable; no equivale a despliegue ni UAT corporativa.
