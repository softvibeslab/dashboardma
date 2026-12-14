# Revisión del MVP de preparación de tarea

**Fecha:** 2026-12-08  
**Alcance revisado:** servicio backend, rutas HTTP e integración `app.js` contra CP2.  
**Estado:** backend validado; integración revisada por lectura. Revisión del controlador UI y validación integral en navegador pendientes al crear este registro.

La revisión de backend fue realizada por root sobre la implementación del agente backend. La revisión de `app.js` fue realizada por el agente backend sobre la integración de root. No se realizaron escrituras productivas ni se usaron datos reales.

## Contrato y comportamiento comprobados

- `GET /participation` y `POST /participation` devuelven el mismo DTO. La revisión es propia del roster. El frontend vuelve a leer el caso cuando necesita su revisión operativa actualizada.
- Guardar participación usa el caso más reciente dentro de `CaseStore.serial`, conserva los cambios del worker y no altera `functionalVersion`, `functionalHash`, `contextDependencyHash`, permisos ni directorio global. Un worker real retenido publicó correctamente después del guardado.
- `GET /discovery-onboarding` devuelve preguntas del HTML de la versión seleccionada. `readPublished` verifica el hash y limita el archivo; `readPublishedData` usa JSON, sin ejecutar el contenido. Una versión sin hash, con DATA inválido o fuera de límites se rechaza de manera explícita.
- Los IDs de preguntas y `snapshotHash` se ligan al reporte inmutable. El mapeo a áreas usa `TEAM_AREAS` y requiere un área activa existente. Un cambio de directorio no cambia la identidad del snapshot.
- `POST /discovery-onboarding/adopt` exige editor y acceso vigente; sólo admite el primer lote de hasta 40 selecciones de una versión vigente. La mutación reutiliza `applyQuestionAction`, deduplica por texto, conserva respuestas y responsables existentes, y guarda mapping compartido más recibo durable. La repetición exacta no escribe; un payload diferente o un segundo lote devuelve 409.
- La adopción no programa inferencia. Si todas las preguntas ya son administradas, aumenta sólo la revisión operativa y guarda el recibo, manteniendo versión y hash funcionales.
- Los endpoints revalidan actor configurado, roles, acceso del catálogo y Azure. El roster no concede acceso; sus personas elegibles excluyen externos y usuarios sin acceso vigente. Las respuestas no incluyen correos.
- Las lecturas no modifican el caso ni el HTML publicado. Las solicitudes concurrentes tienen un único ganador cuando usan la misma revisión.

## Hallazgos y resolución

| ID | Hallazgo | Resolución | Verificación |
|---|---|---|---|
| REV-01 | Un código desconocido como `constructor` podía resolver una propiedad heredada de la tabla JavaScript, en lugar de conservar su etiqueta literal. | Lookup mediante `Object.hasOwn` en las tablas y en la clasificación de la pregunta. Sin área inventada. | RED específico en `backend-area-red.log`; GREEN incluido en las 11 pruebas nuevas. |
| REV-02 | La importación llamaba a abrir el MVP dentro de `run` mientras `state.busy` seguía activo. La apertura se bloqueaba con un aviso incorrecto. | Root conserva una intención de apertura antes de `openCase`; `run.finally` actualiza la guía cuando termina la operación. | Revisión de código de `import-ticket`, `run.finally` y `updateDiscoveryOnboarding`. El E2E de integración es el gate dinámico pendiente. |
| REV-03 | Una intención pendiente de `guideReport` podía sobrevivir al abandono del caso e intentar consultar su reporte dentro de otro caso. | Root liga la intención a `discoveryEntryCaseId`, la elimina al volver a la cola o cambiar de caso y verifica actor/caso después de abrir. | Revisión de `clearDiscoveryEntry`, `openCase`, `loadQueue` y `openDiscoveryOnboarding`. Las respuestas tardías quedan además sujetas al ámbito del controlador UI; falta su gate dinámico. |
| REV-04 | Al terminar la publicación se detiene el watcher, por lo que una apertura diferida por borrador/chat/diálogo necesita conservar su intención. | El contrato del controlador retiene `consider` pendiente y reintenta en `update`. El agente UI confirmó este comportamiento y tiene prueba de borrador bloqueante → apertura al desbloquear. | No se declara PASS dinámico aquí mientras el módulo UI aún no esté disponible. Se revisará su implementación y el resultado del test. |

## Evidencia ejecutada

| Comando | Resultado observado | Evidencia |
|---|---|---|
| `node --test test/v4-discovery-onboarding-service.test.js` antes de implementar rutas | 6 fallos esperados por HTTP 404; sin fallo de importación o sintaxis. | [backend-red.log](backend-red.log) |
| `node --test --test-name-pattern='unknown area codes' test/v4-discovery-onboarding-service.test.js` antes de corregir REV-01 | Exit 1 por el lookup de propiedades heredadas. | [backend-area-red.log](backend-area-red.log) |
| `node --test test/v4-discovery-onboarding-service.test.js test/v4-discovery-onboarding-http.test.js` | 11/11 PASS; exit 0. | [backend-green.log](backend-green.log) |
| `node --test test/v4-report-versions.test.js test/v4-enrich-handoff-report.test.js test/v4-question-domain.test.js test/v4-proposal-review.test.js` | 34/34 PASS; exit 0. | [backend-regression.log](backend-regression.log) |
| `node --check src/onboarding-v4/discovery-onboarding.js` | Sin errores de sintaxis. | Salida de herramienta en la sesión de implementación. |
| `node --check src/onboarding-v4/server.js` | Sin errores de sintaxis. | Salida de herramienta en la sesión de implementación. |
| `git diff --check` | Sin errores de whitespace en los cambios presentes al cerrar backend. | Salida de herramienta en la sesión de implementación. |

Estos resultados no sustituyen la suite V4 completa, los gates de gobierno, la revisión UI ni la validación integral del release. Los logs están en disco; el integrador debe incluirlos explícitamente si las reglas de ignore omiten `*.log`.

## Dashboard de evidencia

Se creó [dashboard.html](../dashboard.html) con navegación por los tres pasos, diagrama SVG, filtro y búsqueda de registros, capturas sintéticas y enlaces a los artefactos. CSS, JavaScript y capturas están incrustados; no usa dependencias remotas ni hace llamadas a la aplicación. Los documentos y logs se abren mediante enlaces relativos.

Generador: `node work/features/2026-12-08-discovery-mvp/build-evidence-dashboard.mjs`. Lee los resúmenes reales de los logs. Un nombre de archivo `green` no basta para declarar éxito. Publicación y UAT permanecen pendientes hasta que el integrador registre su resultado observado y un archivo existente en `evidence/dashboard-status.json`; el formato está documentado dentro del generador.

Validación manual ejecutada con Chrome DevTools en contexto aislado, sobre el archivo local: los tres pasos cambian su contenido; el filtro Pendientes muestra sólo publicación/UAT; búsqueda por texto funciona; cero scripts externos. A 390 px se observó `innerWidth = scrollWidth = 390`; a 1440 px, ambos valores fueron 1440. Se inspeccionaron capturas visuales de ambas composiciones. La escritura de screenshot por el conector fue rechazada por su raíz de trabajo, por lo que no se declara un archivo de captura adicional; la inspección se realizó con la imagen devuelta por la herramienta.

## Primera revisión del controlador UI

Lectura de `public/onboarding-v4/discovery-onboarding.js`: textos e identificadores escapados, validación del enlace externo contra origen/ruta y rechazo de credenciales, acciones protegidas por permisos proyectados y backend, `epoch`/actor/caso/secuencia de reporte para callbacks tardíos, mapas de borradores conservados ante errores. Las aportaciones externas se llevan a borrador con `replaceDraftHash`; no se confirman automáticamente.

El log inicial `ui-green.log` registra 1/1 PASS. Los siguientes hallazgos adicionales están en corrección por el agente UI y requieren revalidación antes del cierre:

- El retorno por un borrador que aparece durante los GET de apertura debe conservar la intención pendiente.
- El resumen de preguntas necesita una acción de actualización universal para recibir respuestas externas posteriores; `update` sólo renderiza la vista actual, y el watcher del reporte no vuelve a leer preguntas.
- Root señaló carga de CSS, apertura parcial si el snapshot falla, enlace al reporte, relectura de revisión propia en 409 de participación y conservación de identidad de solicitudes ante respuestas de escritura inciertas. Se revisará la solución final y sus pruebas; este registro no las declara resueltas todavía.
