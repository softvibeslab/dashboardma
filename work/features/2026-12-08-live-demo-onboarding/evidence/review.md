# Revisión del onboarding de demo en V4

**Fecha:** 2026-12-08
**Alcance:** controlador, integración en la aplicación, coordinación con guía/Hermes, navegación asíncrona, teclado y adaptación móvil.
**Base:** 4b4ade4 más el diff de esta feature; esta nota no identifica un commit de publicación.
**Estado:** revisión de código cerrada sin hallazgos materiales abiertos dentro del alcance inspeccionado. La ejecución focal final existente registra **2/2 pruebas aprobadas**. La suite completa final, el despliegue y la UAT corporativa se documentan por separado en el FTD.

## Método y límites

Se revisaron public/onboarding-v4/app.js, guide.js y styles.css, además de las pruebas de controlador e integración. Los problemas encontrados se reprodujeron con Chrome y datos sintéticos; las salidas RED se conservaron. La comprobación final de este informe consistió en leer el diff corregido y las salidas ya ejecutadas por el responsable de integración; no se inició otra corrida de pruebas durante ese cierre.

La validación focal final se encuentra en [integration-final-green.log](integration-final-green.log): controlador e integración real con el servidor V4, 2 pruebas, 2 aprobadas, 0 fallos. La prueba de controlador individual está en [ui-green.log](ui-green.log).

Estas pruebas no equivalen a una UAT con SSO corporativo ni a evidencia de publicación. La autenticación de la fixture ocurre antes de comenzar la observación de escrituras del recorrido. Los casos y reportes sintéticos se preparan en un almacén temporal.

## Hallazgos y reparación comprobada

| ID | Hallazgo reproducido | Reparación revisada | Evidencia |
|---|---|---|---|
| R01 | Un callback de navegación pendiente podía mover la pantalla después de cerrar y reabrir el recorrido sobre el mismo actor/caso. | El controlador entrega isCurrent() ligado a su intención. Los wrappers verifican ese guard después de las lecturas y antes de modificar la navegación. Cerrar/reabrir invalida el guard anterior. | [ui-intent-red.log](ui-intent-red.log), [integration-race-red.log](integration-race-red.log), [integration-final-green.log](integration-final-green.log) |
| R02 | Una respuesta del recorrido podía reemplazar una pestaña elegida manualmente mientras esperaba la lectura del caso. | La aplicación lleva un contador de intención de navegación; la pestaña manual y la navegación del ecosistema lo avanzan. El callback comprueba también la pestaña de origen, la petición activa y el contexto. | Regresión de navegación manual en test/v4-live-demo-browser.test.js; [integration-final-green.log](integration-final-green.log) |
| R03 | Cerrar el coach durante la consulta de un handoff podía permitir la apertura tardía de la guía. | openEnrichGuide recibe un guard de vigencia. La coordinación del handoff bloquea una entrada cancelada durante sus lecturas y limpia la guía sólo cuando el finally sigue siendo dueño de esa entrada. | Regresión de reporte retenido en test/v4-live-demo-browser.test.js; [integration-final-green.log](integration-final-green.log) |
| R04 | La entrada pendiente de handoff del caso A sobrevivía al paso por la bandeja hacia B. Bloqueaba el candidato automático de B y el finally de A podía descartarlo. | loadQueue libera liveDemoHandoffEntry y cierra el handoff antes de dejar el caso; openCase libera esa entrada en cada apertura, incluso al recargar el mismo caso. El finally antiguo ya no es dueño de la entrada vigente y no puede cerrar la guía de B. | [integration-scope-red.log](integration-scope-red.log); regresión A → bandeja → B publicado → liberar A; [integration-final-green.log](integration-final-green.log) |
| R05 | Escape cerraba la guía o Hermes, pero el coach no recuperaba su presentación minimizada porque el evento era detenido por la superficie existente. | La integración escucha Escape en captura y programa la actualización después del cierre. El coach recupera su estado sin enviar mensajes ni competir con el foco del panel abierto. | [integration-escape-red.log](integration-escape-red.log), [integration-final-green.log](integration-final-green.log) |
| R06 | El nuevo launcher desbordaba el encabezado móvil: 489 px en una pantalla de 390 px en la integración, y 459 px en la fixture del controlador. | El encabezado se distribuye en varias filas cuando el launcher está presente. Conserva sus botones y contenido; no se oculta el overflow para enmascarar el problema. Se comprueba tanto el coach compacto como expandido. | [integration-mobile-red.log](integration-mobile-red.log), [ui-mobile-red.log](ui-mobile-red.log), [integration-final-green.log](integration-final-green.log) |
| R07 | Un update() tardío de una instancia destruida podía retirar las clases de layout de una instancia nueva al cambiar la identidad. | syncScope() no modifica estado ni clases después de destroy(). Los callbacks tardíos quedan invalidados y el controlador nuevo conserva su presentación. | [ui-destroy-red.log](ui-destroy-red.log), [ui-green.log](ui-green.log), [integration-final-green.log](integration-final-green.log) |

## Invariantes revisadas

- El recorrido requiere inicio explícito y un caso con sesión. El parámetro liveDemo=1 se consume después de abrir; sin opt-in no aparece.
- El controlador no recibe cliente HTTP. Sus callbacks abren pantallas y paneles existentes; las pruebas observan cero escrituras de negocio o inferencia al recorrer.
- Las ocho escenas mantienen el estado y la versión recibidos del caso. «Visitado» se registra sólo por una pantalla confirmada; no expresa aceptación, incorporación ni una prueba ejecutada.
- Los borradores, los conflictos y los diálogos bloquean la navegación del recorrido sin descartarlos. La edición y las decisiones reales permanecen en los controles existentes.
- La guía del reporte conserva su verificación de vigencia y permisos. Hermes prepara una consulta y conserva el borrador; el recorrido no la envía.
- Las respuestas de un actor, caso o intención anterior no gobiernan la presentación actual. La limpieza de una entrada antigua no debe afectar a una guía nueva.
- Se preservan foco y cierre por teclado; el coach cede espacio a guía/chat, y las superficies cerradas permiten retomarlo.
- No se modifican rutas de backend, autenticación, CSP ni permisos. La UI se añade a los assets frontend ya existentes.

## Cierre de la revisión

La corrección R04 fue inspeccionada después del RED y la corrida focal final confirma la regresión. No quedan cambios de código solicitados por esta revisión. El responsable de integración debe usar la **suite completa posterior a estas reparaciones**, no la corrida previa, para cerrar el gate global; la publicación y su comprobación de sólo lectura mantienen evidencia propia.
