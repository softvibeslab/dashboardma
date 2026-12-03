# Evidencia UI V4 — 2026-11-26

Implementación posterior a aprobación del paquete v1. Datos e identidades sintéticos; proveedor IA simulado; servidor V4 y navegador Chrome reales. No se consultaron credenciales, Azure ni proveedor IA productivos.

## Alcance ejecutado

- `public/onboarding-v4/index.html`, `app.js`, `styles.css`.
- `test/v4-ui.test.js`: rendering, permisos y contratos de solicitudes.
- `test/v4-browser.test.js`: navegación real contra `createV4Server`, persistencia temporal propia, identidad local etiquetada y adaptadores fixture.

## RED → GREEN observado

| Tarea | Estado | Comando | Salida observada |
|---|---|---|---|
| T-UI-01 | RED | `node --test test/v4-ui.test.js` | Antes de crear UI: 0 pass, 6 fail. Aserciones funcionales: rendering vacío no muestra requerimientos/estado vacío/preguntas; faltan payload de revisión y comparación. No falló por sintaxis ni importación ausente: el test usa funciones vacías cuando la UI todavía no existe. |
| T-UI-01 | GREEN | `node --test test/v4-ui.test.js` | Después de implementar UI: 6 pass, 0 fail. Bandeja escapada, estado vacío sin fixtures, respuestas de asignado sin editor, acciones por permisos del servidor, revisión esperada y comparación de campos. |
| T-UI-02 | RED | `node --test test/v4-ui.test.js` | 7 pass, 1 fail: la solicitud de inferencia no tenía su payload separado con `executionId` y sin `clientRequestId`. |
| T-UI-02 | GREEN | `node --test test/v4-ui.test.js test/v4-browser.test.js` | Payload específico implementado. Generación explícita y adopción selectiva verificadas posteriormente en Chrome con adaptador sintético. |
| T-UI-03 | RED | `node --test test/v4-ui.test.js` | 8 pass, 1 fail: un comentario sobre un criterio intacto aparecía como “Versión anterior” después de un cambio funcional ajeno al criterio. |
| T-UI-03 | GREEN | `node --test test/v4-ui.test.js test/v4-browser.test.js` | Vigencia del comentario de criterio usa su versión y hash; comentario de sección usa versión/hash funcional. No se cambió la expectativa. |
| T-UI-04 | RED | `node --test test/v4-ui.test.js` | 9 pass, 1 fail: editor sin coordinación veía el selector de responsable de pregunta habilitado. |
| T-UI-04 | GREEN | `node --test test/v4-ui.test.js test/v4-browser.test.js` | Selector sigue `canAssign`; pregunta nueva de editor usa su identidad. 11 pass, 0 fail en la corrida final. |

## Corrida final

Comandos:

```text
node --check public/onboarding-v4/app.js
node --test test/v4-ui.test.js test/v4-browser.test.js
git diff --check -- public/onboarding-v4 test/v4-ui.test.js test/v4-browser.test.js
```

Salida final de pruebas:

```text
tests 11
pass 11
fail 0
cancelled 0
skipped 0
duration_ms 5407.339333
```

Sintaxis y `git diff --check`: exit 0. La primera versión del runner de navegador detectó un problema de espera en el propio test: tras recargar al cambiar identidad observaba todavía el DOM anterior. Se corrigió la espera para exigir el nombre de la nueva identidad; no se relajaron las expectativas del recorrido.

## Recorrido real de navegador

1. Login local con token sintético y aviso explícito de revisión local.
2. Bandeja vacía; creación manual de expediente; edición de necesidad, alcance, proceso, reglas y dependencias.
3. Criterio verificable y escenario planificado; guardado y asignación de revisor independiente.
4. Pregunta bloqueante; cambio a QA sintético sin edición global; respuesta propia y fundamento.
5. Solicitud de revisión por editor; comentario contextual, revisión de criterio y aceptación por revisor independiente.
6. Preparación de entrega; documento funcional con estado aceptado.
7. Creación de segundo expediente; ambos permanecen separados en bandeja.
8. Edición concurrente: el segundo guardado recibe conflicto; la UI conserva el borrador humano y permite compararlo con el contenido vigente.
9. Recorrido de teclado y comprobación `document.documentElement.scrollWidth <= innerWidth` a 1440 y 390 px.
10. Importación explícita de Azure fixture; adjunto PDF visible como contenido no leído.
11. Preview IA sin inferencia. Generación explícita incrementa el contador del proveedor simulado de 0 a 1; la ficha permanece intacta. Incorporar únicamente el campo seleccionado modifica la ficha y mantiene estado de borrador.
12. Ninguna excepción JavaScript durante el recorrido.

Las verificaciones de identidad se realizaron mediante las sesiones locales del servidor; no prueban SSO corporativo real. La inferencia es fixture: no constituye ejecución de un proveedor real. No se enviaron comunicaciones ni se generó código desde el flujo de aplicación.

## Evidencia visual

Inspección visual de la entrega en escritorio y de la bandeja móvil: sin superposición de acciones ni desborde horizontal. La captura de entrega móvil corresponde al documento de la misma funcionalidad sintética.

- [Entrega en escritorio](screenshots/v4-delivery-desktop.png)
- [Entrega móvil](screenshots/v4-delivery-mobile.png)
- [Bandeja móvil](screenshots/v4-queue-mobile.png)

Directorio temporal de la última corrida: `/var/folders/st/6m6rs6vd4dx8mv_52r4c1d8w0000gn/T/v4-team-browser-itv3rR`. Las capturas relevantes se copiaron a esta carpeta de evidencia para no depender del temporal.
