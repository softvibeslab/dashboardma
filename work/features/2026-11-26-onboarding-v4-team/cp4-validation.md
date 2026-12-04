# CP4 — validación de V4

**Status:** validated-v4; repository-regression-environment-blocked
**Feature:** onboarding-v4-team
**Date:** 2026-11-26
**Contrato:** [CP2 aprobado](cp2-spec.md)

## Resultado de la entrega inicial (histórico)

`npm run test:v4`: **54 pruebas, 54 pasan, 0 fallan, 0 omitidas**, exit 0; 5327.381292 ms. Incluye Chrome real, servidor HTTP V4, persistencia y adaptadores con transporte sintético. [Salida completa](evidence/v4-final.txt).

`npm run check:v4` y `git diff --check`: exit 0. Regresión de los módulos reutilizados, `node --test test/v3-documentary-ai.test.js test/v3-azure-links.test.js`: 5/5, exit 0. Historia aprobada «si», canal conversación de proyecto del 2026-11-26: `verify-story.sh` devuelve LISTA.

`verify-governance.sh` con perfil local, carpeta de feature y `--strict`: exit 0; metodología/plantillas completas y adaptadores sincronizados (16 agentes, 13 skills, 6 reglas, 7 bloques). [Log](evidence/governance-final.txt). Se ejecutó contra el marco del workspace sin instalarlo ni modificarlo. El gate comprueba estructura/evidencia, no convierte la regresión general fallida en éxito. Enlaces locales de documentación y exclusión Git de identidad/datos/perfil local: comprobados.

La aprobación se registró antes del primer cambio de código. No se ejecutó inferencia pagada, acceso Azure real ni SSO corporativo real. La prueba SSO usa cookies firmadas sintéticas y cruce exacto de identidad. El piloto local se identifica explícitamente como revisión sintética.

## TDD observado

| Par | Estado | Comando | Salida observada |
|---|---|---|---|
| T01/T02 | RED | `node --test test/v4-model.test.js test/v4-store.test.js` | 12 pruebas, 0 pasan, 12 fallan por aserciones de contrato ausente, exit 1. |
| T01/T02 | GREEN | `node --test test/v4-model.test.js test/v4-store.test.js` | 17/17 pasan tras correcciones de versiones, autoría, historial e idempotencia; exit 0. |
| T03/T05 | RED | `node --test test/v4-http.test.js` | 6/6 fallan por aserción explícita de servidor V4 ausente; exit 1. [Log](evidence/http-red.txt). |
| T03/T05 | RED | `node --test test/v4-http.test.js` | Escenario de exportación falla por ausencia de escenarios; luego escenario de ID codificado falla 404 contra 200 esperado. [Exportación](evidence/http-export-red.txt), [rutas](evidence/http-path-red.txt). |
| T03/T05 | GREEN | `node --test test/v4-http.test.js` | 8/8 pasan; exportación íntegra, versiones explícitas e idempotencia ligada al destino. [Log](evidence/http-green.txt). |
| T04 | RED | `node --test test/v4-integrations.test.js` | 9 aserciones fallan antes del adaptador; posterior test de timestamps de captura reproduce nueva fuente incorrecta, 11/12 pasan, exit 1. |
| T04 | GREEN | `node --test test/v4-integrations.test.js test/v4-http-integrations.test.js test/v3-documentary-ai.test.js` | 20/20 pasan, exit 0; fuentes intactas cuando solo cambia metadata de captura. |
| T06/T07/T08 | RED | `node --test test/v4-ui.test.js` | 6/6 fallan antes de implementar renderers; tests adicionales detectan contrato de generación, vigencia de comentarios y selector de responsables. |
| T06/T07/T08 | GREEN | `node --test test/v4-ui.test.js test/v4-browser.test.js` | 11/11 pasan, sin omisiones, incluyendo recorrido real y conflicto con borrador conservado. |
| T09 | RED | `node --test test/v4-http-integrations.test.js` | 4/6 pasan; reuse de clientRequestId/executionId cruzados recibe 200/202 cuando se esperaba 409. |
| T09 | GREEN | `node --test test/v4-http-integrations.test.js test/v4-integrations.test.js` | 16/16 pasan en esa corrida; ambas colisiones devuelven 409. |
| T10 | GREEN | `npm run test:v4` | 54/54 pasan, 0 skipped. Chrome a 1440 y 390 px, sin desborde ni excepciones JS. |

Detalle y trazabilidad: [dominio](evidence/domain-tdd.md), [integraciones](evidence/integrations-tdd.md), [HTTP Azure/IA](evidence/http-integrations-tdd.md), [UI y navegador](evidence/ui-tdd.md).

Ajuste explícito de pruebas: la primera prueba HTTP propia omitió criterionVersion/functionalVersion, aunque CP2 y el modelo las exigen. Se corrigió el DTO de la prueba y el allowlist del servidor para cumplir el contrato aprobado, sin reducir controles. El test de importación duplicada usa la revisión global retornada tras guardar el recibo de enlace; la versión funcional debe permanecer intacta.

Excepcion TDD: documentación, scripts de arranque/configuración local y cambios puramente visuales se verificaron mediante sintaxis, ejecución del setup, respuesta HTTP del servidor local y revisión visual. Esta excepción no sustituye los pares de comportamiento productivo anteriores.

## Cobertura de criterios

| Criterio | Evidencia |
|---|---|
| AC-01 | HTTP SSO firmado, identidad no asignada, origen, cookie aislada, exportación privada; store rechaza traversal/symlink. |
| AC-02 | Creación independiente, persistencia, filtros Mi trabajo/Equipo y recorrido de dos expedientes en Chrome. |
| AC-03 | Importación y refresco preservan originales y ficha humana; reintento conserva vínculo; PDF sin extracción visible como no leído. |
| AC-04 | Completitud y asignaciones; QA responde solo pregunta propia sin editor; bloqueos impiden envío/aceptación. |
| AC-05 | Comentarios por sección/criterio, respuesta y resolución con autor/versiones; no alteran aceptación. |
| AC-06 | Revisor independiente por criterio y aprobador funcional asignado; aceptación previa a trabajo técnico. |
| AC-07 | A→B→A no revive decisiones; concurrencia rechaza segunda escritura; navegador conserva borrador y comparación. |
| AC-08 | Preview sin inferencia, IA no configurada visible, generación explícita, salida tardía obsoleta, adopción selectiva, replay acotado. |
| AC-09 | Markdown/JSON con estado, versión, hash, criterios/escenarios; paquete aceptado inmutable tras editar. |
| AC-10 | Recorrido Chrome de creación a entrega, teclado y tamaños 1440/390; capturas y 0 excepciones JS. |

## Regresión general y límite de cierre

Se ejecutó `npm test` una vez: **289 pruebas, 265 pasan, 10 fallan, 14 omitidas**, exit 1. [Salida](evidence/regression-all.txt). Tres procesos heredados de navegador quedaron abiertos tras `spawn chromium ENOENT`; se terminaron únicamente esos procesos tras 3 minutos para permitir al runner reportar los errores ya observados.

Los fallos están en pruebas V2/V3 preexistentes: rutas `/root/.hermes/cache/scratch`, binario `chromium` no instalado bajo ese nombre, worker de aislamiento Linux, broker con EPIPE y runtime `/usr/local/lib/hermes-agent` ausente. Los archivos productivos V2/V3 y sus pruebas no se modificaron. Las 14 omisiones corresponden a runners heredados que buscan Chromium; V4 localiza Chrome macOS y no omitió ninguna prueba.

No se presenta la suite general como verde ni TRUST 5 global como cerrado. Para cierre global, esas pruebas necesitan su entorno Linux/Hermes/Chromium declarado. La implementación y validación local del alcance V4 están entregadas; no se habilitó despliegue.

## TRUST 5

- **Tested:** V4 54/54 y adaptadores reutilizados 5/5, con RED→GREEN. Suite general bloqueada por entorno, detallada arriba.
- **Readable:** guía de uso en español, identificadores en inglés y separación de modelo, store, servidor e integración. Inspección visual de escritorio/móvil ejecutada.
- **Unified:** contrato CP2 y ADR respetados; sin dependencias nuevas ni cambios en V2/V3. Scripts del marco consumidos desde el workspace.
- **Secured:** permisos del servidor, decisiones por sujeto vigente, origen exacto, inputs acotados, fuentes escapadas, rutas permitidas, identidades de prueba y credenciales locales fuera de Git.
- **Trackable:** historia, aprobación, CP2, ADR, pares CP3 y evidencia enlazados. Rama feature/onboarding-v4-team; sin commit/push ni release solicitado.

## Evidencia visual

[Entrega escritorio](evidence/screenshots/v4-delivery-desktop.png) · [Entrega móvil](evidence/screenshots/v4-delivery-mobile.png) · [Equipo móvil](evidence/screenshots/v4-queue-mobile.png).

## Continuación: onboarding y conexiones heredadas de V3

Solicitud y alcance trazados en [plan de herencia](v3-inheritance-plan.md). La instrucción posterior del usuario autoriza conectar a la V3 publicada y adaptar su onboarding; el estado de la V4 inicial anterior se conserva como evidencia histórica.

| Par | Estado | Comando | Salida observada |
|---|---|---|---|
| H01 | RED | `node --test test/v4-runtime-config.test.js` | 7/7 fallan por contrato de resolver ausente; aserciones, no sintaxis. |
| H01 | GREEN | `node --test test/v4-runtime-config.test.js` | 7/7 pasan; herencia explícita, precedencia incluso vacía, allowlist y datos/modo local aislados. |
| H03 | RED | `node --test test/v4-runtime-http.test.js` | 2/2 fallan por factory de runtime ausente. [Log](evidence/inheritance-http-red.txt). |
| H03 | RED | `node --test test/v4-runtime-http.test.js` | Preflight devuelve exit0 con roles rechazados por el servidor; esperaba exit1. [Log](evidence/inheritance-preflight-red.txt). |
| H03 | GREEN | `node --test test/v4-runtime-http.test.js test/v4-runtime-config.test.js test/v4-broker-readiness.test.js` | 14/14 pasan, exit0; SSO firmado sintético heredado, centinela V3 intacto, preflight coherente y secreto no expuesto. [Log](evidence/inheritance-http-green.txt). |

[Detalle runtime, modelo del broker e IDs](evidence/inheritance-runtime-tdd.md). El único cambio en código compartido V2 es la opción `expectedModel` del transporte; las llamadas V2/V3 existentes conservan su valor predeterminado. Se ejecutó regresión específica del transporte/readiness/propósito, 8/8, antes de integrar.

Excepcion TDD: Dockerfile y tres manifiestos son configuración; se validaron las tres combinaciones Compose, construcción de imagen y smoke sintético aislado. Detalle, etiqueta exacta y límites en [receta de despliegue](../../../docs/onboarding-v4/deploy.md). No se publicaron servicios ni se probó SSO/Azure/IA operativos.

### Resultado final de la adaptación

`npm run test:v4`: **78/78**, 0 fallos, 0 omitidas, 5633.374958 ms; [salida](evidence/v4-inheritance-final.txt). `npm run check:v4`, sintaxis del transporte compartido, `git diff --check` y `verify-governance --strict` con perfil/feature: exit 0. La regresión dirigida de runtime, adaptadores y broker V2/V3 pasó 32/32; no se repitió la suite general cuyo bloqueo de entorno está documentado arriba.

[RED→GREEN UI](evidence/inheritance-ui-tdd.md): contexto por defecto, contenido seguro/legible, navegación sin mutaciones, guía sin guardado/inferencia implícitos, resumen revisado exacto y propuestas obsoletas. Chrome real a 1440/390, sin desborde ni excepciones JS. Inspección visual ejecutada sobre [contexto escritorio](evidence/screenshots/v4-inherited-context-desktop.png) y [móvil](evidence/screenshots/v4-inherited-context-mobile.png).

Imagen final local `dashboardma-onboarding-v4:local-inheritance-7a91bfd63dfefdd5`, digest `sha256:cb91fde4794322edbdde45c72b466637f60cc73a84ee744ec52249b123ccb3b5`, usuario node. [Build](evidence/inheritance-build.txt). Etiqueta calculada sobre las fuentes incluidas, no un commit limpio ni despliegue. Smoke final efímero `--network none`, raíz RO, sin puertos host y configuración sintética: PASS uid1000, assets 4/4 HTTP200, anónimo401, identidad SSO heredada firmada, escritura V4 201, centinela V3 intacto, 0 llamadas productivas. Contenedor eliminado al terminar; imagen local conservada.

Destino confirmado por el usuario: V3 publicada en iamobilityappsinc.com. Su `/dashboard/onboarding-v3/api/config` respondió 200 con modo SSO; no se accedió a expedientes privados. El acceso SSH al host no autentica con la configuración disponible; se pidió alias/usuario/ruta autorizada y sigue pendiente. No se afirma conexión remota, migración, nueva concesión de roles ni publicación V4.

## Retoma del desarrollo — 2026-11-26

Base antes de corregir: `npm run test:v4`, **78/78**, 0 fallos/omitidas, exit 0 ([log](evidence/resume-baseline.txt)); `npm run check:v4` y `verify-story` con historia LISTA: exit 0. Dos revisiones independientes reprodujeron pérdida de otros formularios al guardar, edición posterior al POST descartada y conflicto 409 sin recuperación guardable. Las pruebas previas no cubrían esos escenarios; su resultado verde no acredita su funcionamiento.

R04 añade `npm run smoke:v4`, verificando siete GET públicos sin sesión ni redirecciones. [RED→GREEN y servidor SSO sintético real](evidence/resume-deployment-tdd.md): 7/7 pruebas del diagnóstico y 7/7 comprobaciones HTTP reales en localhost. El contrato privado exige 401 JSON con código `authentication`.

Resultado público en iamobilityappsinc.com: **exit 1**, configuración/HTML/API redirigen con 302 y los tres assets dan 404 ([salida sin datos privados](evidence/resume-public-smoke.json)). Esto no cumple el contrato de publicación V4. No se siguió OAuth ni se inició sesión, importó datos o ejecutó inferencia. La comprobación de V3 continúa respondiendo 200 en su configuración SSO. El alias/usuario/ruta de clave autorizada para acceder al VPS siguen pendientes.

### Resultado final de la retoma

[R01–R03, RED→GREEN y revisión independiente](evidence/resume-drafts-tdd.md) documentan la conservación de formularios, texto posterior al envío, combinación de versiones y recuperación después de seguir editando un conflicto. La elección de campos respeta respuestas y asignaciones ajenas. Se añadió descarte individual confirmado y anclaje explícito de comentarios cuyo destino cambió; no hay nuevas rutas, permisos, esquemas ni dependencias.

`npm run test:v4`: **98/98**, 0 fallos, 0 omitidas, 6754.143583 ms, exit 0 ([salida final](evidence/resume-final-tests.txt)). `npm run check:v4` y `git diff --check`: exit 0. Los dos recorridos Chrome pasan; el recorrido completo anterior conserva creación, revisión, entrega e IA simulada. Se corrigió el tamaño de radios después del [RED visual reproducible](evidence/resume-conflict-layout-red.txt). Inspección final de [escritorio](evidence/screenshots/v4-resume-conflict-desktop.png) y [móvil](evidence/screenshots/v4-resume-conflict-mobile.png): etiquetas legibles, sin desborde, selección explícita y acciones visibles.

El proceso local existente sirve los assets actuales en `http://127.0.0.1:4194/dashboard/onboarding-v4/`; configuración verificada `local-review`. No fue necesario reiniciar el servidor: el cambio productivo de esta retoma está en los archivos de interfaz que sirve desde disco.

Imagen local actual: `dashboardma-onboarding-v4:local-resume-d5591ea517451c8c`, digest `sha256:5183fef090d54927241eb4b7038d6c58cd3d9059f32dc7ffa3d76320526dbcd7`. [Build](evidence/resume-build.txt) y [huella de fuentes](evidence/resume-image.json); no corresponde a un commit limpio ni publicación. [Smoke de contenedor](evidence/resume-container-smoke.json): exit 0, uid1000, raíz RO, assets actualizados 4/4, anónimo 401, identidad SSO heredada sintética y escritura 201, centinela V3 intacto. Contenedor efímero sin red externa ni puertos host, eliminado al terminar.

TRUST 5 del cambio: Tested con 98/98 y pruebas de defectos; Readable con guía y revisión visual; Unified dentro del CP2; Secured con permisos y anclajes conservados, sin credenciales productivas; Trackable con CP3, evidencias y revisión independiente. No se repitió la suite global heredada: su bloqueo de entorno sigue documentado y no se presenta como resuelto. El reintento SSH dirigido al host correcto devolvió `Permission denied`; no hubo cambios remotos. La aceptación UAT y conexión corporativa real permanecen pendientes.

Gate final `verify-governance --strict` con feature/perfil del producto y marco del workspace: **exit 0**, adaptadores sincronizados y metodología completa ([salida](evidence/resume-governance.txt)). No se modificó el paquete central.

## Publicación autorizada en VPS

Dominio confirmado por el usuario mediante «si hazlo»: https://iamobilityappsinc.com/dashboard/onboarding-v4/. [Registro operativo](publication.md) y [recibo](evidence/publication-final.json).

Excepcion TDD: publicación/configuración, sin cambios en código productivo; las fuentes transferidas coinciden byte a byte con las verificadas por 98/98 pruebas. Imagen amd64 construida en el host y etiquetada con la revisión `50dc06db160ea710b4a817c7f1084d805a75b9a8`. Estado healthy; datos y servicio V4 propios; V3 permanece healthy/HTTP200.

Evidencia ejecutada: [smoke interno 7/7](evidence/publication-internal-smoke.json), [smoke público 7/7](evidence/publication-public-smoke.json), [preflight del contenedor publicado](evidence/publication-live-connections.json), [Chrome en 1440/390 con navegación a Microsoft](evidence/publication-browser.json). Sin token local en la UI publicada, sin desborde ni excepciones JS. Las capturas finales de login fueron inspeccionadas. Se conserva la consulta inicial durante health starting como evidencia de arranque, sin confundirla con el resultado final.

Revisión pública independiente: SSO/configuración/assets, API privada anónima, callback Microsoft, continuidad V3 y exclusión de `/onboarding-v40` correctos. La prueba no incluyó una sesión corporativa autenticada, lectura Azure ni inferencia operativa. Los permisos heredados siguen siendo cinco editor/coordinator, sin reviewer/qa; su designación requiere decisión humana.

`verify-governance --strict` posterior a la publicación: exit 0 ([salida](evidence/publication-governance.txt)); `git diff --check`: exit 0. TRUST 5 del incremento de publicación tiene evidencia ejecutada de configuración, aislamiento, conexiones y navegador; se conserva el límite histórico del cierre global y de UAT.

## Corrección de generación — 2026-11-27

[Incidente, RED→GREEN y TRUST 5](generation-fix.md): contexto de unos 142 KB rechazado por el límite de 48 KB antes del modelo. V4 prepara una copia acotada y declara extractos/omisiones; conserva originales, guía y resumen revisado, valida citas solo sobre lo enviado y explica errores conocidos. [ADR-002](adr-002-bounded-documentary-context.md).

V4 **108/108** pruebas, sintaxis y gobierno estricto: exit 0. Chrome real verifica resumen y enriquecimiento, cancelación sin inferencia y ninguna incorporación automática. El expediente productivo se prueba en memoria/solo lectura: solicitudes de 32 218/32 217 bytes, transporte simulado y propuesta validada en ambos propósitos, original idéntico. Publicada revisión `9e323677ebbf00df60f31252fc84c395a69d8b9c` con respaldo, healthy, V3 y broker sin reiniciar. Smoke público desde VPS 7/7; Chrome público confirma ingreso Microsoft. No se ejecutó inferencia real durante la verificación. Evidencia y timeouts iniciales de conectividad preservados en el registro del incidente.
