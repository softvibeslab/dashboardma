# FTD: onboarding de demo sobre V4 real

**Status:** completed
**Lane:** FTD
**Author:** Codex
**Branch:** feat/v4-enrich-agent-handoff-20261208
**Date:** 2026-12-08
**Ticket:** solicitud directa del usuario

## Claridad

- **Solicitud:** «eso lo puedes convertir en un onboarding mostrando el demo en tiempo real».
- **Preferencia confirmada:** «Aplicación real con mi sesión», conversación Codex del 8 de diciembre.
- **Autorización:** petición de conversión del dashboard y continuación de la demo ya autorizada («sigue con todo no hay condicion»). La respuesta sobre la sesión aclara el destino; no se presenta como aprobación independiente de una spec no mostrada.
- **Entendimiento:** recorrido opcional de presentación dentro de la interfaz V4; las pantallas y los datos son los existentes de la sesión. El dashboard local abre el caso real con el recorrido y conserva el dossier de evidencias.
- **Hecho cuando:** ocho escenas permiten ver el caso real, navegar sin mutaciones, consultar guía/Hermes, conservar borradores, cerrar/retomar y funcionar en móvil. Publicación comprobada y UAT de consulta con la sesión existente.

| # | Pregunta | Respuesta | Estado |
|---|---|---|---|
| 1 | ¿Demo simulada o aplicación publicada? | Aplicación real con mi sesión. | Respondida |

## Intencion

Convertir el material de presentación en una guía que acompaña las pantallas reales de V4, con pasos breves, destino visible y control del presentador.

## Alcance

- Única capa productiva: frontend HTML/CSS/JavaScript. Se amplían los módulos y assets existentes `guide.js`, `app.js` y `styles.css`; no se añade ruta ni asset al servidor.
- Inicio explícito con **Demo guiada** en un expediente autorizado o parámetro de presentación `liveDemo=1` en la URL existente. Es estado de navegación del cliente, no un endpoint/API ni un cambio de autorización.
- Ocho escenas: Contexto, Reporte, Funcional, Preguntas, Revisión, Entrega, Guía del reporte y Hermes.
- Indicadores reales sólo desde la vista vigente del caso, sus permisos y pestaña. «Visitado» describe la pantalla consultada; nunca una aceptación ni un porcentaje operativo completado.
- Se navega con lecturas y controles existentes. No se generan reportes, guardan campos, incorporan propuestas, responden preguntas, asignan personas, aprueban versiones ni envían mensajes automáticamente.
- El coach cede espacio a paneles/diálogos, permite minimizar y salir, y no inicia sin sesión/caso. El cambio de actor o expediente termina el recorrido anterior.
- El dashboard documental local añade acceso principal al onboarding real y conserva evidencia íntegra. No publica sus archivos internos en assets accesibles sin sesión.
- Diseño previo: [wireframe](design/wireframe.svg) y [flujo](design/flow.md). Reutiliza los componentes y el diseño aprobados del onboarding previo.

## Escalamiento

- [x] Una sola capa productiva, frontend; sin cambios a server.js.
- [x] Sin nuevos contratos API, eventos entre servicios, esquema o migraciones.
- [x] Sin cambios de autenticación/autorización, CSP, exposición de datos ni permisos.
- [x] Sin dependencia ni servicio externo nuevo.
- [x] Decisiones de UI locales, sin ADR requerido.
- [x] Menos de dos días.

## Criterios y pares de tareas

| ID | Comportamiento verificable | Prueba prevista |
|---|---|---|
| AC-01 | Sin opt-in no aparece; con sesión/caso y acción explícita abre ocho escenas y distingue entorno local de sesión corporativa. | live_demo_is_explicit_and_scoped |
| AC-02 | Siguiente/anterior y Ver pantalla navegan al mismo caso; son visitadas únicamente las escenas efectivamente mostradas. No hay POST/PUT/PATCH/DELETE por recorrer. | live_demo_navigates_without_writes |
| AC-03 | Borrador, conflicto o diálogo impiden navegación sin perder contenido; callbacks tardíos de otro actor/caso se descartan. | live_demo_preserves_context_and_drafts |
| AC-04 | Guía y Hermes usan sus controles existentes, verifican vigencia/permisos y conservan el borrador. El coach minimiza al abrirlos y nunca envía. | live_demo_coordinates_guides_and_chat |
| AC-05 | Contexto y estado del caso se actualizan con render de V4; falta de acceso/datos se presenta con claridad, sin datos simulados. | live_demo_uses_current_case |
| AC-06 | Cerrar, minimizar, reabrir, Escape/foco y 390 px funcionan; la URL opt-in se consume una sola vez tras cargar sesión/caso. | live_demo_keyboard_mobile_and_entry |

## Checklist

- [x] T01-test: escribir pruebas del controlador y observar RED por comportamiento ausente.
- [x] T01-impl: implementar coach en guía/estilos existentes y observar GREEN.
- [x] T02-test: escribir integración navegador/servidor real con datos sintéticos y observar RED.
- [x] T02-impl: integrar en app.js y acceso desde dashboard; GREEN sin escrituras.
- [x] Gate: check:v4, suite V4, revisión independiente, gobierno estricto.
- [x] Release: commit revisado, preflight/backup/cutover web, smoke/hashes y UAT real de consulta.

## Evidencia

| Tarea | Fase | Comando | Resultado observado |
|---|---|---|---|
| T01 | RED | `node --test test/v4-live-demo-controller.test.js` | Coach ausente; [ui-red.log](evidence/ui-red.log). |
| T01 | GREEN | `node --test test/v4-live-demo-controller.test.js` | Controlador, móvil, destrucción y binding de intención pasan; [ui-green.log](evidence/ui-green.log). |
| T02 | RED | `node --test test/v4-live-demo-browser.test.js` | Entrada opt-in no abre coach; [integration-red.log](evidence/integration-red.log). |
| T02 | RED | `node --test test/v4-live-demo-browser.test.js` | Overflow a 390 px; [integration-mobile-red.log](evidence/integration-mobile-red.log). |
| T02 | RED | `node --test test/v4-live-demo-browser.test.js` | Respuesta vieja navegaba tras cerrar/reabrir; [integration-race-red.log](evidence/integration-race-red.log). |
| T02 | RED | `node --test test/v4-live-demo-browser.test.js` | Escape cerraba la guía sin devolver el coach; [integration-escape-red.log](evidence/integration-escape-red.log). |
| T02 | RED | `node --test test/v4-live-demo-browser.test.js` | Una consulta pendiente del caso A anulaba la guía automática de B; [integration-scope-red.log](evidence/integration-scope-red.log). |
| T02 | GREEN | `node --test --test-concurrency=1 test/v4-live-demo-browser.test.js test/v4-live-demo-controller.test.js` | 2/2 pasan: rutas reales, borradores, diálogos, cuatro carreras, guía/Hermes/Escape, cero escrituras; [integration-final-green.log](evidence/integration-final-green.log). |

Excepcion TDD: documentación, wireframe, acceso documental y receta operativa; el código productivo nuevo requiere evidencia RED/GREEN.

La regresión final posterior a las reparaciones pasó: **696/696**, 0 fallos, 0 omitidas; [full-v4-tests.log](evidence/full-v4-tests.log). `npm run check:v4` y gobierno estricto terminaron con exit 0. La primera verificación de gobierno detectó únicamente el encabezado Checklist ausente; se añadió y el gate se volvió a ejecutar. [Revisión independiente](evidence/review.md) sin hallazgos materiales abiertos. La suite anterior de 695/696 se conserva como antecedente RED en `full-v4-review-red.log`; no se usa como gate final.

## TRUST 5

- [x] Tested: RED/GREEN, regresión y UAT con alcance documentado.
- [x] Readable: textos breves y estado de recorrido separado del estado operativo.
- [x] Unified: mismos componentes, rutas, permisos y sesión.
- [x] Secured: sin cambios de CSP/SSO, sin escrituras automáticas y sin publicar el dossier interno.
- [x] Trackable: fuentes, decisiones, release y evidencia en esta feature.

## Publicación y UAT

Publicado `22b42c19deb111ef1da8acfea10edc5c04d12cd0` el 8 de diciembre a las 04:52, America/Cancun. [Recibo](evidence/deployment-result.json): smoke 7/7, tres assets HTTP iguales al commit, cinco servicios saludables, respaldo verificado de 54 archivos, datos/configuración y servicios vecinos preservados. El rechazo SSH inicial se recuperó antes de mutaciones remotas; no se cambiaron reglas de infraestructura.

[UAT corporativa](evidence/production-uat-readonly.md): ocho escenas recorridas con la sesión real, guía y Hermes, Escape, cierre y reapertura observados; sin acciones de negocio ni envíos. El navegador queda en la escena inicial. [Dashboard candidato](evidence/dashboard-live-qa.md): 475/475 escritorio y 16/16 móvil. El HTML final se regenera para incluir estos recibos y documentos.

## Siguiente

Entrega completada. Presentar con el enlace de inicio y la sesión corporativa existente; el dossier local conserva el respaldo. Los cambios ajenos de la raíz permanecen intactos.
