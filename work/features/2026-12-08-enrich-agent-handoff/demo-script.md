# Demo: del enrich al siguiente paso con el agente

**Dashboard de presentación:** [abrir recorrido, diagramas y toda la evidencia](dashboard.html).

**Fecha:** 9 de diciembre de 2026, America/Cancun.
**Duración:** 8–10 minutos; recorrido principal de 9:30.
**Estado:** publicado en producción el 8 de diciembre de 2026, commit `9cabea0a84ef16e38f9adb9aa5a6f8ef3d916ea5`. Comprobaciones técnicas correctas y UAT de consulta aprobada con sesión corporativa real, dentro del alcance documentado. [Publicación](evidence/deployment-result.json) · [UAT productiva de consulta](evidence/production-uat-readonly.md).

## Mensaje de apertura

«El reporte organiza una propuesta. Ahora, cuando termina de publicarse, el agente nos lleva al mismo expediente y nos ayuda a revisar las fuentes, atender los pendientes y preparar la decisión humana.»

## Preparación

1. Abrir [Onboarding V4 publicado](https://iamobilityappsinc.com/dashboard/onboarding-v4/) y comprobar la sesión y el acceso al expediente antes de compartir pantalla. La apertura automática y el recorrido de consulta ya se validaron con SSO real. Si se usa el entorno local de respaldo, decirlo al comenzar.
2. Preparar un expediente sintético con reporte vigente y una propuesta disponible del ecosistema o del caso para mostrar incorporación. La guía no crea esa propuesta.
3. Preparar un segundo expediente sintético con publicación manual desde **Reporte → Generar nueva versión**. Ambos caminos llegan a la misma guía, aunque no exista una propuesta incorporable.
4. Abrir el [reporte histórico 3567](https://iamobilityappsinc.com/dashboard/enrich/3567/#resumen). Su HTML y hash permanecen inalterados: no esperar la nueva tarjeta en ese archivo. Para continuar, abrir su expediente autorizado en V4 y usar **Guía del reporte**; V4 comprobará vigencia y permisos.
5. Tener a mano las capturas del producto ejecutado localmente con datos sintéticos: [escritorio](evidence/screenshots/handoff-desktop.png) y [móvil](evidence/screenshots/handoff-mobile.png). Son respaldo de la demo; la publicación productiva se acredita en el recibo de despliegue y la UAT se documenta por separado.
6. Abrir [el respaldo offline](design/demo.html), con la etiqueta **Prototipo · datos simulados** visible. Sus controles de simulación no pertenecen al producto.

Usar el dominio `iamobilityappsinc.com`. Ensayar con datos sintéticos y conservar el reporte 3567 como referencia de lectura. El despliegue no generó ni regeneró casos productivos. Dejar los resultados preparados: la duración real de Hermes puede exceder el tiempo de la presentación.

## Recorrido principal — 9:30

| Tiempo | Pantalla y acción | Qué decir o comprobar |
|---|---|---|
| 0:00–0:45 | Contexto del expediente sintético en V4 | «Aquí están la fuente, los documentos y el estado del requerimiento. Todo sigue en este expediente.» La versión está publicada; indicar si esta parte se muestra en producción o en el entorno local de respaldo. |
| 0:45–1:45 | Progreso de una generación automática preparada; finalización y bienvenida | «La guía espera al reporte publicado y vigente.» Con propuesta disponible muestra **Ya preparé una propuesta.**; sin propuesta, **Tu reporte está listo.** Con otro diálogo o edición pendiente, espera. Si es una ejecución previa, decirlo. |
| 1:45–2:30 | **Abrir reporte ↗**, Resumen y **Continuar con guía** en una versión interna nueva | «El informe conserva la propuesta y enlaza a su caso y a esta versión.» La tarjeta solo aparece en reportes internos nuevos; la copia externa no la incluye. El enlace vuelve a V4 y comprueba el acceso. |
| 2:30–3:45 | **Empezar revisión → Resumen y fuentes** | Usar **Revisar fuentes**. Con propuesta y permiso de edición, **Ver propuesta e incorporar selección** abre la revisión existente. Mostrar selección y confirmación; cualquier incorporación se realiza explícitamente en el expediente sintético. Sin propuesta, mostrar **Revisar ficha funcional**. |
| 3:45–4:45 | **Guía del reporte → Preguntas bloqueantes → Revisar preguntas** | «Estos pendientes salen del expediente. Las preguntas del informe no se convierten automáticamente en preguntas operativas.» Mostrar responsable y fundamento donde existan. Si incorporar o responder vuelve obsoleto el reporte, respetar la advertencia de vigencia. |
| 4:45–5:45 | **Criterios y escenarios → Revisar criterios y escenarios** | «Comprobamos comportamiento, escenario y resultado esperado antes de solicitar una decisión.» El botón abre la ficha; recorrer la guía no acepta criterios ni completa escenarios. |
| 5:45–6:45 | **Confirmación humana** | **Asignar responsables** solo aparece con permiso de coordinación y abre el formulario existente. **Ir a revisión** lleva a sus controles. **Consultar entrega habilitada** solo aparece si el backend la permite; no ejecuta la entrega. |
| 6:45–7:30 | **Guíame con Hermes** | «Preparamos una consulta sobre este pendiente.» Mostrar el texto en el chat y dejar **Enviar** sin pulsar. Si ya hay borrador, permanece y la sugerencia se muestra aparte. Abrir esta ayuda no ejecuta una inferencia. |
| 7:30–8:15 | Cerrar chat; abrir la guía, **Ahora no** y **Guía del reporte** | «Puedo retomarla sin perder mi trabajo.» La misma versión no reaparece automáticamente durante la sesión; el botón permite abrirla explícitamente. Los cambios sin guardar se conservan y deben resolverse antes de abrir. |
| 8:15–9:00 | Segundo caso: **Reporte → Generar nueva versión**, o resultado manual preparado | «También funciona cuando genero el reporte manualmente.» Una publicación sin propuesta incorporable conduce a **Revisar ficha funcional**. No prometer incorporación si no existe una propuesta. |
| 9:00–9:30 | Captura móvil y estado del expediente | Mostrar [el recorrido a 390 px](evidence/screenshots/handoff-mobile.png). «El siguiente paso está visible; la selección, las respuestas y la aprobación siguen siendo decisiones del equipo.» |

Para ocho minutos, mostrar el resultado manual ya preparado y omitir el formulario de responsables. Reservar el minuto adicional para una pregunta o para comprobar la navegación del reporte nuevo a V4.

## Puntos que deben quedar claros

- Automático y manual comprueban publicación, vigencia, actor y caso. No se reimporta el requerimiento.
- Los pendientes y permisos proceden de la vista operativa. Los conteos del informe siguen siendo propuestas.
- La incorporación requiere una propuesta existente y una selección explícita. Un reporte manual puede contener recomendaciones sin tener una propuesta aplicable al expediente.
- Incorporar, responder, asignar, solicitar revisión y aceptar conservan sus pantallas y verificaciones. La guía navega y prepara ayuda; no ejecuta esas decisiones.
- Leer el reporte no concede acceso operativo al caso. El histórico 3567 no se modifica para añadir la nueva tarjeta.

## Alcance de la validación productiva

En Chrome con SSO real se comprobó la apertura automática sobre un reporte existente y vigente, la bienvenida **Tu reporte está listo.**, los cuatro pasos con pendientes reales y **Revisar ficha funcional** cuando no hay propuesta. **Guíame con Hermes** preparó la consulta y dejó **Enviar** disponible sin pulsarlo; Escape cerró el chat y devolvió el foco. No se realizaron escrituras de negocio, generación ni regeneración.

El ciclo completo de cerrar y reabrir la guía pasó las pruebas locales. Su último ensayo productivo se interrumpió por un cambio de pestaña del usuario: no se declara aprobado en producción. [Detalle y límites de UAT](evidence/production-uat-readonly.md).

## Plan B

| Situación | Respuesta del presentador |
|---|---|
| SSO solicita acceso o se interrumpe la sesión | Recuperar la sesión antes de continuar con el expediente. Mientras tanto, usar producto local, capturas o prototipo, identificándolos como respaldo. La validación de consulta previa no sustituye los permisos de la sesión actual. |
| Generación lenta o fallida | Mostrar el estado real y pasar al reporte preparado, aclarando que es una ejecución previa. No presentar un intento fallido como publicación. |
| Reporte obsoleto o vigencia sin confirmar | Mostrar **Esta versión requiere revisión → Consultar versión vigente**. La reconsulta no genera un reporte. Si no existe una versión vigente, continuar desde el expediente o con el caso sintético preparado. |
| Sesión vencida, rol sin acceso al caso o acción no habilitada | Explicar el límite visible. El reporte no concede acceso. Para mostrar la operación, usar el caso sintético con el rol preparado; si no está disponible, pasar a captura o prototipo rotulado. |
| No aparece incorporación | Comprobar propuestas del ecosistema/caso y permiso de edición. En el caso manual sin propuesta, **Revisar ficha funcional** es el comportamiento previsto. |
| Borrador o diálogo abierto | Conservarlo. Cerrar el diálogo o guardar/descartar conscientemente la edición antes de reabrir **Guía del reporte**. |
| Hermes no disponible | Mostrar únicamente la consulta preparada, sin enviar. No atribuir respuestas simuladas al servicio. Usar [el prototipo offline](design/demo.html) para explicar el recorrido sin red. |
| Sin pendientes propios | Mostrar el estado del equipo sin atribuir tareas al usuario. No equivale a aprobación global ni entrega terminada. |

## Material de apoyo

- [Publicación confirmada: 7/7 comprobaciones públicas, cinco hashes HTTP coincidentes, cinco servicios saludables y respaldo verificado de 54 archivos](evidence/deployment-result.json). Los datos permanecen intactos; no se regeneró el reporte 3567.
- [UAT productiva de consulta: apertura automática, cuatro pasos y Hermes sin envío](evidence/production-uat-readonly.md)
- [Notas del prototipo y diferencias con el producto](design/README.md)
- [Wireframe y respaldo offline](design/demo.html)
- [Captura de producto: escritorio](evidence/screenshots/handoff-desktop.png)
- [Captura de producto: móvil](evidence/screenshots/handoff-mobile.png)
- [Historia aprobada](../../stories/2026-12-08-enrich-agent-handoff.md)
- [Contrato aprobado](cp2-spec.md)
- [Validación y límites de entrega](cp4-validation.md)
