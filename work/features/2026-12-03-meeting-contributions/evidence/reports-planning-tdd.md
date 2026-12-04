# Reportes y planeación · evidencia ejecutada

Fecha de ejecución: 2026-12-04. Carril Contrato; aprobación CP2 e historia LISTA registradas en `story-gate-approved.txt`. Datos de prueba sintéticos; servidores solo en `127.0.0.1`, Chrome con perfil temporal independiente, sin Azure ni otros servicios reales. No se despliega ni publica externamente.

## Alcance verificado

- R1: reporte interno sin Azure, versiones inmutables por expediente, historial y selección de versión; intento fallido no reemplaza el último publicado. Autorización por expediente, actor original y conexión; alias numérico fijado al caso/tupla original, compatible con los reportes anteriores. Resumen y cuerpo se construyen desde una única instantánea admitida. Un expediente eliminado deja de servir archivos.
- P1/P2: estructura WBS, áreas/personas elegibles, revisión humana ligada a hashes, horas de hojas sin duplicar agrupadores, fechas manuales, validación de ciclos/referencias, idempotencia y revisión optimista. Cambiar horas invalida las fechas de esa tarea. Los borradores de formularios se conservan al actualizar otros formularios o al recibir el callback del contenedor.
- DEV: PERT exacto `(O+4M+P)/6`, unitarias 10%, redondeo HALF_UP a dos decimales solo al mostrar, sumas de valores exactos, faltantes distintos de cero y ajuste explícito de dependencias. No aplica el 5% no demostrado ni convierte horas a días. Las filas con tareas separadas de unitarias requieren resolver el doble conteo.
- A1: borrador de entrega local de una versión aceptada, con hash de vista previa, destino y tareas congelados. Lectura histórica, idempotencia y detección de obsolescencia; `canPublish:false`, sin llamadas de escritura Azure.

## RED → GREEN

Las salidas enlazadas son las observadas; no se sustituyen fallos de expectativa por una declaración de cumplimiento.

| Tarea | Estado | Comando | Resultado observado / evidencia |
|---|---|---|---|
| R1/P1/P2/DEV | RED | `node --test test/v4-calculator.test.js test/v4-planning.test.js test/v4-report-versions.test.js` | 16 fallos: faltaban capacidades de cálculo/planeación/lectura de versiones; el reporte rechazaba casos sin Azure. [Salida](reports-planning-red.txt). |
| R1/P1/P2/DEV | GREEN | Mismo grupo de pruebas, incorporado al conjunto final | Cálculo exacto, gates de planeación, permisos y versiones pasan. [Salida inicial](reports-planning-green.txt), [salida final](reports-planning-focused-green.txt). |
| UI planeación | RED | `node --test test/v4-planning-browser.test.js` | Aserción de existencia de la UI funcional antes de implementarla. [Salida](reports-planning-ui-red.txt). |
| UI historial | RED | `node --test test/v4-report-history-ui.test.js` | Faltaba `renderReportVersionHistory`. [Salida](reports-history-ui-red.txt). |
| UI planeación/historial | GREEN | Pruebas anteriores incluidas en conjunto final | Flujo WBS→revisión→horas→subtotal; historial escapa contenido y rechaza URLs no admitidas. [Salida](reports-planning-focused-green.txt). |
| Borradores | RED | `node --test test/v4-planning-browser.test.js` | `typeof isDirty` era `undefined`; no existía el contrato de conservación requerido por el contenedor. [Salida](planning-draft-red.txt). |
| Borradores | GREEN | Mismo comando | `isDirty()` expuesto; `refresh()` difiere si hay cambios locales; guardar horas conserva título WBS pendiente. [Salida](planning-draft-green.txt); reconfirmado en app integrada. |
| Conexión revocada | RED | `node --test test/v4-planning.test.js` | `Missing expected rejection` al consultar una planeación con conexión revocada. [Salida](planning-azure-acl-red.txt). |
| Conexión revocada | GREEN | Mismo comando | 7/7; lecturas y acciones llaman la autorización Azure inyectada. [Salida](planning-azure-acl-green.txt). |
| Ruta de UI integrada | RED | `node --test test/v4-meeting-planning-browser.test.js` | UI enviaba el POST `/planning` aprobado; la integración servidor exponía erróneamente `/planning/actions`: «Acción no disponible». [Salida](planning-route-red.txt). |
| Guardado en curso | RED | Mismo comando | Una segunda acción inmediata se ignoraba mientras terminaba el callback anterior. [Salida](planning-busy-red.txt). |
| Sesión de reporte | RED | Mismo comando | Abrir versión desde la sesión local devolvía 401: la cookie original solo cubría onboarding. [Salida](report-cookie-red.txt). |
| App integrada | GREEN | `V4_MEETING_EVIDENCE_DIR=work/features/2026-12-03-meeting-contributions/evidence/screenshots node --test test/v4-meeting-planning-browser.test.js` | 1/1: servidor corregido al POST `/planning` aprobado; controles deshabilitados durante guardado con `aria-busy`; cookie adicional de sesión limitada a `/dashboard/enrich` por el servidor. Dos publicaciones sin Azure, selección histórica y logout→401 verificados. [Salida](reports-planning-app-browser.txt). |
| Regresión focalizada | GREEN | `node --test test/v4-calculator.test.js test/v4-report-versions.test.js test/v4-planning.test.js test/v4-report-history-ui.test.js test/v4-planning-browser.test.js test/v4-discovery-report.test.js test/v4-meeting-routes.test.js` | 28/28, sin fallos ni omitidos. [Salida](reports-planning-focused-green.txt). |

La prueba A1 positiva utiliza aceptación funcional real del modelo, criterios revisados y paquete vigente; confirma que una modificación posterior no cambia el borrador histórico. El caso de rechazo comprueba que no se puede crear entrega antes de la aceptación.

## Ajuste explícito de expectativas heredadas

`test/v4-discovery-report.test.js` se actualizó conforme a CP2: un caso sin Azure ahora produce reporte (antes esperaba 409), y un archivo numérico huérfano no se entrega sin poder resolver y autorizar su expediente (antes bastaba sesión global). La identidad QA de la prueba obtiene una asignación explícita al caso para consultar el reporte; continúa sin permiso para generarlo. Estos cambios de expectativa corresponden a los requisitos aprobados; no ocultan regresiones.

## Integración de módulos

- `DiscoveryReportService`: `list(caseId,actor)`, `get(caseId,reportId,actor)`, `generate(caseId,actor,input)`, `readPublished({caseId,reportId,azureId},actor)` y `drain()`. Autorización y lectura de archivos en el servicio; el servidor monta URLs canónicas y alias numéricos.
- `PlanningService`: `view`, `act`, `createAzureDraft`, `azureDraft`; constructor recibe `store`, `catalog`, `users`, `teamDirectory`, `authorizeAzure`.
- `mountPlanning(host,{caseId,request,onChanged,onError})` devuelve `{refresh,isDirty,destroy}`. `refresh()` devuelve `{deferred:true}` si hay cambios locales. El transporte recibe `/api/cases/...`, método y body JSON como objeto. Mutaciones: POST `/planning`; entrega: `/delivery/azure-drafts`. El contenedor conserva el nodo montado en rerenders del mismo caso/pestaña y consulta `isDirty()` al navegar.
- `mountReportVersions(host,{caseId,request,canEdit,onChanged,onError})` devuelve `{refresh,destroy}`; conserva selección de versión y consulta el estado de publicaciones en curso.

## Validación visual y aislamiento

Excepción TDD: las reglas de espaciado/ajuste responsive en `artifact-html.js` y `planning.css` son visuales; se verifican con medición y captura de navegador real, además de las interacciones automatizadas.

| Pantalla | CSS viewport / ancho de documento | Evidencia |
|---|---|---|
| Planeación escritorio | 1440 / 1440 px | [PNG](screenshots/planning-app-desktop.png) |
| Planeación móvil | 390 / 390 px | [PNG](screenshots/planning-app-mobile.png) |
| Versiones escritorio | 1440 / 1440 px | [PNG](screenshots/reports-app-desktop.png) |
| Versiones móvil | 390 / 390 px | [PNG](screenshots/reports-app-mobile.png) |

Las cuatro capturas se inspeccionaron visualmente. El panel de tareas se adapta a una columna en móvil; las tablas mantienen scroll local. El [JSON de mediciones](screenshots/reports-planning-browser.json) registra `overflow:[]`, `exceptions:[]`, `consoleErrors:[]`, `externalRequests:[]` y las diez interacciones ejecutadas, usando `createV4Server` y `app.js` reales.

## Límites conservados

Cronograma automático pendiente de reglas/fuente verificadas, según `contracts/calculators.md`. Publicación remota A2 requiere mapa de tipos/campos/permisos por destino y sigue deshabilitada. Este conjunto verifica integración local y permisos con identidades sintéticas; no acredita una conexión real Azure/SSO ni despliegue productivo. Los gates globales TRUST 5/gobernanza de la feature corresponden al cierre del integrador.
