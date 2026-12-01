# FTD: Visibilidad del chat Hermes

**Status:** done
**Lane:** FTD
**Author:** Codex
**Branch:** fix/v4-chat-visibility-20261201
**Date:** 2026-12-01
**Ticket:** Solicitud en conversación Codex
**Historia (opcional):** N/A

## Claridad

- **Solicitud:** «corrige el chat ya que no se ve», con captura del panel Hermes abierto desde una pregunta.
- **Ampliación autorizada:** Indicador flotante de estados Hermes, explicación al actualizar la ficha y validación de las llamadas existentes.
- **Entendimiento:** Corregir el recorte y la distribución del panel existente para que las respuestas y los controles puedan verse y usarse, incluso con preguntas/identificadores largos y ventanas bajas.
- **Hecho cuando:** Panel dentro del viewport; cerrar, escribir y enviar visibles y operables; conversación con espacio legible y desplazamiento para leer todo; texto largo sin empujar controles fuera del panel; escritorio/móvil comprobados; conserva conversaciones y borradores; indicador por requerimiento basado en estados reales, explicación de incorporaciones confirmadas y apertura del agente al terminar.

| # | Pregunta | Respuesta | Estado |
|---|---|---|---|
| 1 | Ninguna: la solicitud es clara | Reparar presentación del chat existente sin cambiar contratos o inferencias. | Respondida |

## Intencion

Permitir leer la respuesta de Hermes y continuar la conversación sin que el contexto de una pregunta consuma el espacio de los mensajes o recorte los controles.

## Alcance

- Incluye: indicador flotante de tareas Hermes, estados basados en respuestas existentes, resumen de cambios guardados y apertura del panel; comprobación de conexiones y llamadas con datos sintéticos; maquetación responsive y distribución del contenido del panel Hermes, prueba de regresión en navegador, evidencia sintética y publicación del arreglo.
- No incluye: cambios de API, modelos, permisos, respuestas del proveedor ni contenido del requerimiento.
- Capa: frontend HTML/CSS/JavaScript.
- La captura del usuario se utiliza únicamente como referencia visual y no se copia al repositorio.
- [Wireframe de corrección](design/wireframe.html) · [Flujo existente](design/flow.svg).

## Escalamiento

- [x] Una sola capa.
- [x] Sin cambio de contrato (API/OpenAPI, eventos, payloads).
- [x] Sin cambio de esquema ni migraciones.
- [x] Sin auth, autorizacion, datos sensibles ni superficie externa nueva.
- [x] Sin dependencias nuevas.
- [x] Sin decision que amerite ADR.
- [x] Menos de 2 dias.

## Ampliación solicitada

Usuario: «valida todas las conexiones con hermes y llamadas desde el onboarding ... un boton flotante o algo como snackbar ... cuando actualice la interfaz que muestre que agrego y abra el agente explicando lo que hizo».

Se mantiene FTD frontend porque las rutas actuales ya devuelven jobs, estados, propuestas y vistas actualizadas. El indicador distingue trabajando, resultado por revisar, cambios guardados, fallo y estado sin confirmar. El panel muestra un registro factual de la operación; no inventa una respuesta del modelo ni dispara otra inferencia para explicarla. Estado por requerimiento/identidad, sin reabrir resultados históricos al entrar. Respeta diálogos y borradores activos. La comprobación real del proveedor utiliza almacén temporal y datos simulados, sin modificar casos de producción.

[Flujo de actividad](design/activity-flow.svg).

## Checklist (tests primero)

- [x] T01-test: reproducir pérdida del área de mensajes o recorte con pregunta/ID largos y ventanas bajas; prueba RED con métricas geométricas.
- [x] T01-impl: corregir distribución, límites y desplazamiento; mismo recorrido GREEN con mensajes completos y controles accesibles.
- [x] T02-test: estados y cambios observados, completado sin adopción, errores de red, aislamiento por caso/identidad y apertura del panel después de actualizar; evidencia RED.
- [x] T02-impl: indicador y explicación basados en resultados reales, sin nuevas inferencias automáticas.
- [x] T03: verificar conexiones y recorridos Hermes existentes mediante pruebas sintéticas, locales y con proveedor real.
- [x] Gates: sintaxis, regresión V4, revisión documentada y TRUST 5. La revisión independiente de implementación no concluyó; ver informe.
- [x] Publicación aislada y comprobación de recursos públicos contra commit.

## Evidencia

| Tarea | Fase | Comando | Resultado observado |
|---|---|---|---|
| T01 | RED | `node --test test/v4-chat-layout-browser.test.js` | Pregunta de 923px dentro de 452px; conversación de 28–36px y controles recortados en ventanas bajas. [Métricas](evidence/chat-red-layout.json). |
| T01 | GREEN | `node --test test/v4-chat-layout-browser.test.js` | Cinco viewports sin recorte; conversación desplazable, respuesta y controles visibles, borrador preservado. [Métricas](evidence/chat-green-layout.json). |
| T02 | RED | `node --test test/v4-hermes-activity.test.js` | Indicador/estados ausentes: cuatro comportamientos fallan. [Salida](evidence/activity-red.log). |
| T02 | RED | `node --test test/v4-chat-layout-browser.test.js` | El botón flotante no informa de la tarea en curso. [Salida](evidence/activity-browser-red.log). |
| T02 | GREEN | `node --test test/v4-hermes-activity.test.js` | Ocho pruebas aprobadas: estados, guardado confirmado, aislamiento, recuperación, deduplicación y resultados tardíos. [Salida](evidence/activity-green.log). |
| T02 | GREEN | `node --test test/v4-chat-layout-browser.test.js test/v4-questions-browser.test.js test/v4-generation-browser.test.js` | Indicador, apertura diferida, resumen de adopción real desde la UI, generación sin guardar y borradores conservados. [Salida](evidence/activity-integration-green.log). |
| T02b | RED | `node --test test/v4-chat-layout-browser.test.js` | Chat completado abría el registro de estado en vez de la respuesta. [Salida](evidence/chat-reply-red.log). |
| T02b | GREEN | `node --test test/v4-chat-layout-browser.test.js` | Abre en la respuesta real; incorporaciones abren el registro de cambios. [Salida](evidence/activity-browser-green.log). |
| T03 | GREEN | HTTP local aislado de V4 → perfil Hermes real | Propuesta y adopción idempotente, resumen, enriquecimiento, diagnóstico, chat de pregunta, confirmación/reanálisis y análisis/grafo aprobados. Cero escrituras en casos productivos. [Matriz](connections.md). |

| Gates | GREEN | `npm run check:v4` | Sintaxis aprobada. [Salida](evidence/release-check-v4.txt). |
| Gates | GREEN | `node --test --test-concurrency=1 test/v4*.test.js` | Misma suite V4, 355/355 aprobadas, sin omitidas. Ejecución secuencial de navegadores. [Salida](evidence/release-suite-v4.txt). |
| Gobierno | GREEN | `verify-governance.sh ... --feature ... --strict` | Gobierno estricto aprobado. [Salida](evidence/governance-prepublish.txt). |

Excepcion TDD: documentos y wireframe, validados visualmente; comportamiento del panel con RED→GREEN verificable.

## TRUST 5 (alcance FTD)

- [x] Tested: reproducción, escritorio/móvil y suite aprobada.
- [x] Readable: layout y seguimiento de actividad en el componente existente.
- [x] Unified: conserva controles y patrones de Hermes.
- [x] Secured: evidencia sintética, sin nuevas inferencias automáticas ni datos reales.
- [x] Trackable: evidencia y release registrados en esta feature.

## Siguiente

Completado y publicado. [Acta de publicación](publication.md): 355 pruebas, seis comprobaciones HTTP y conexiones posteriores disponibles.


## Revisión

[Informe de revisión](evidence/review.md) y [conexiones verificadas](connections.md). Los resultados de proveedor se probaron con almacén temporal y luego se eliminó ese almacén. Los errores de red no se presentan como éxito o fallo confirmado. No se altera el contrato de las llamadas.

La prueba del flujo de propuesta se adaptó explícitamente a la nueva apertura solicitada: tras incorporar y cerrar la revisión, se comprueba el resumen de Hermes, se cierra el chat y se vuelve a abrir el resultado desde el historial. Se conservan las aserciones de no repetir generación ni perder borradores.

## Sincronización de pruebas

La ejecución paralela de `npm run test:v4` registró una desconexión transitoria de la pestaña CDP de Entrega; su repetición aislada pasó (11 páginas impresas). Un segundo pase paralelo alcanzó un control de criterios antes de finalizar la carga de la ficha. Se conservan ambas salidas y se ejecutó la suite completa con `--test-concurrency=1`: **355/355 PASS**, con las mismas expectativas y sin cambios de producto para acomodar las pruebas.

## Cierre productivo

Publicación y respaldo verificados. Los tres recursos públicos coinciden con el commit del release; Hermes y extractor disponibles después del despliegue. [Evidencia de publicación](publication.md).
