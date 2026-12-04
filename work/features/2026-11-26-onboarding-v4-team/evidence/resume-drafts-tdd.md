# Recuperación y conservación de borradores V4

Fecha: 2026-11-26. Continuación R01–R04 de CP3, dentro de CP2 REQ-010 y AC-07/AC-10. Pruebas con identidades y datos sintéticos; sin VPS, Azure corporativo ni inferencia externa.

## Defectos reproducidos

1. Guardar una respuesta recargaba el expediente y borraba otras respuestas/comentarios pendientes. Añadir una pregunta también recreaba el DOM y perdía esos formularios.
2. La ficha seguía editable durante un POST. Texto escrito después del envío desaparecía al recibir la respuesta y se mostraba «Cambios guardados».
3. Después de un 409, «Seguir editando» conservaba la revisión vieja sin un mecanismo para combinar y reintentar. Al introducir la primera combinación se detectó otro defecto: reabrir un conflicto reutilizaba una combinación calculada antes de la edición local posterior.
4. La primera presentación de elecciones de conflicto heredaba `width:100%` en radios, dejando las etiquetas sin espacio legible.

## Evidencia RED → GREEN

| Par | Estado | Comando | Salida observada |
|---|---|---|---|
| R01–R03 | RED | `node --test test/v4-drafts.test.js test/v4-drafts-browser.test.js` | 10 tests, 0 pass, 10 fail; 1454.1 ms. Cuatro aserciones de merge ausente y cinco escenarios Chrome fallidos, más su contenedor: respuesta Q2 vacía, B posterior reemplazado por A, recuperación 409 ausente, comentario pendiente vacío. |
| R01–R03 | GREEN inicial | mismo comando | 10 tests, 10 pass, 0 fail; 7017.3 ms. |
| R03-reopen / descarte individual | RED | mismo comando tras agregar escenarios | 11 tests, 8 pass, 3 fail; 7133.6 ms. Dos fallos de comportamiento más contenedor: acción individual ausente y B posterior al conflicto sustituido por A al aplicar la combinación. |
| R03-reopen / descarte individual | GREEN | `node --test test/v4-drafts.test.js test/v4-drafts-browser.test.js test/v4-ui.test.js test/v4-ui-inheritance.test.js` | 29 tests, 29 pass, 0 fail; 1772.5 ms. |
| R03-permisos | GREEN de regresión ampliada | `node --test test/v4-drafts.test.js test/v4-drafts-browser.test.js` | 13 tests, 13 pass, 0 fail; 7341.1 ms. Incluye respuestas QA y reasignación de revisor contra servidor real de fixtures. |
| R04-layout | RED | `node --test test/v4-browser.test.js` | Aserción `Conflict choices leave room for readable labels at width 1440`: false !== true. Evidencia del coordinador en `resume-conflict-layout-red.txt`; capturas confirmaron etiquetas letra por línea. |
| R01–R04 + regresión completa UI | GREEN final | `node --test test/v4-drafts.test.js test/v4-drafts-browser.test.js test/v4-ui.test.js test/v4-ui-inheritance.test.js test/v4-browser.test.js` | 32 tests, 32 pass, 0 fail; 6551.5 ms. Dos recorridos Chrome reales, sin excepciones JS, incluido modal desktop/móvil y ancho de radios. |

Se corrigieron dos problemas iniciales del nuevo harness (navegar únicamente mediante hash no recargaba la aplicación; un selector evaluado tenía escapes incorrectos) antes de contabilizar el RED de comportamiento. También se restauró el fetch instrumentado antes de las aserciones para evitar que un fallo de la carrera contaminara el escenario siguiente. No se cambiaron las expectativas de los defectos para hacerlos pasar.

## Resultado comprobado

- Los formularios pendientes se conservan por expediente y destino. Guardar uno confirma únicamente el contenido enviado; las demás respuestas, comentarios y guía siguen pendientes. Navegar entre secciones conserva los borradores.
- Cada formulario pendiente ofrece descarte individual confirmado. Cancelar mantiene el texto; confirmar recupera solo ese formulario desde el estado guardado, sin mutación ni descarte de otros formularios.
- Guardar funcional combina el snapshot enviado, la edición posterior y la respuesta exacta del servidor. No usa un GET posterior que pueda introducir otra carrera. Si se escribió después del envío, el texto permanece pendiente y el mensaje lo declara.
- Un 409 compara baseline, local y remoto por campos funcionales y por declaración. Arrays completos son unidades de decisión. Cambios no solapados se conservan; cada solapamiento exige una elección explícita. Aplicar la combinación prepara el borrador y la revisión comparada; guardar es un paso separado, todavía protegido por `expectedRevision`.
- Reabrir el conflicto recalcula desde el borrador local actual y el baseline conservado; no reutiliza una combinación antigua. Se rechaza una combinación que dejaría escenarios sin su criterio.
- Se omite únicamente metadata controlada por el servidor al preparar el DTO (`authorId`, `criterionVersion`, `answeredBy`, `answeredAt`). Se mantienen los datos humanos de la versión remota. Elegir una copia que reemplazaría respuestas ajenas o asignaciones sin permiso queda bloqueado con explicación; elegir equipo y reaplicar el texto guarda correctamente, preservando respuesta QA/revisor actual.
- Un comentario pendiente conserva su sujeto original. Si el sujeto cambió, publicar se bloquea; la UI muestra el destino actual y exige reanclaje humano explícito. El texto no se publica automáticamente ni se pierde. Un criterio cuyo hash no cambió conserva su anclaje aunque cambie otra sección funcional.
- El flujo anterior de equipo sigue pasando: expedientes, preguntas, revisión independiente, aceptación, entrega, importación, IA explícita, navegación, conflictos y teclado. El modal de conflictos conserva etiquetas legibles a 1440/390 px.

## Decisión sobre la expectativa anterior de navegación

El test navegador previo esperaba descartar una guía pendiente al cambiar de sección con confirmación. Esa expectativa era incompatible con conservar borradores durante navegación según REQ-010. El coordinador actualizó ese fragmento para comprobar conservación, cancelación de descarte individual y descarte confirmado sin cambios de revisión; mantuvo después la prueba de incorporación IA.

## Revisión independiente y alcance

`dashboard_gap_review` reprodujo el defecto del conflicto reabierto y confirmó la corrección ejecutando los helpers y el modelo real en memoria. También verificó protección de respuestas/asignaciones ajenas, anclajes de sección/criterio y conservación de texto posterior al envío. No reportó otro bloqueo en el alcance revisado.

Archivos productivos: `public/onboarding-v4/app.js` y ajuste acotado de radios/fieldset en `styles.css`. Pruebas mantenidas: `test/v4-drafts.test.js`, `test/v4-drafts-browser.test.js`; adaptación de regresión previa a cargo del coordinador. No se añadieron APIs, esquema, permisos, módulos estáticos ni dependencias.

Los borradores son locales a la sesión de la página y siguen advirtiendo al abandonarla; no se introduce persistencia de borradores tras cerrar/reiniciar el navegador. Esto no cambia la persistencia de expedientes y decisiones guardados.
