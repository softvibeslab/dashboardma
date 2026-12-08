# Del enrich al siguiente paso

**Fecha:** 8 de diciembre de 2026.
**Estado:** publicado en producción el 8 de diciembre de 2026, commit `9cabea0a84ef16e38f9adb9aa5a6f8ef3d916ea5`. UAT de consulta aprobada con sesión corporativa real, dentro del alcance documentado. [Publicación](../evidence/deployment-result.json) · [UAT productiva de consulta](../evidence/production-uat-readonly.md).

**Respaldo offline:** [demo.html](demo.html), prototipo autocontenido con datos simulados `DEMO-01`.
**Presentación:** [guion del 9 de diciembre, 8–10 minutos](../demo-script.md).

`demo.html` conserva su función de wireframe y respaldo offline. Sus conversaciones, cifras, asignaciones e incorporaciones son simuladas; no conecta con V4 ni ejecuta IA. Mantener visible **Prototipo · datos simulados** al presentarlo. La implementación publicada se muestra en V4. Como respaldo están las capturas del producto local con datos sintéticos: [escritorio](../evidence/screenshots/handoff-desktop.png) y [móvil](../evidence/screenshots/handoff-mobile.png). La publicación se acredita en el recibo de despliegue; las capturas no sustituyen la UAT con sesión real.

## Comportamiento implementado

| Momento | Comportamiento real |
|---|---|
| Finaliza generación automática o manual | Se comprueba publicación, vigencia y correspondencia de actor/caso. El progreso terminado por sí solo no basta. |
| Hay edición, chat o diálogo abierto | Se pospone la apertura para conservar el trabajo. El diálogo propio de progreso terminado puede dar paso a la guía. |
| Primera apertura | Con propuesta disponible: **Ya preparé una propuesta.** Sin propuesta: **Tu reporte está listo.** Ofrece **Empezar revisión**, acceso al reporte y **Ahora no**. |
| Resumen y fuentes | **Revisar fuentes** abre el contexto. Con propuesta disponible y permiso de edición aparece **Ver propuesta e incorporar selección**, que abre la revisión existente. Sin propuesta, como puede ocurrir tras una generación manual, aparece **Revisar ficha funcional**. |
| Preguntas y criterios | Se muestran pendientes del expediente y se abren sus pantallas. El contenido del informe no se convierte automáticamente en preguntas o criterios guardados. |
| Confirmación humana | **Asignar responsables** requiere coordinación; **Ir a revisión** abre sus controles; consultar entrega solo se ofrece cuando está habilitada. Navegar no asigna ni aprueba. |
| Ayuda contextual | **Guíame con Hermes** prepara texto en el chat existente. No envía; con borrador previo, lo conserva y muestra la sugerencia aparte. |
| Posponer y retomar | **Ahora no** evita la reapertura automática de la misma versión en esa sesión. **Guía del reporte** permite reabrir y revalidar. |
| Versión anterior, error o permiso insuficiente | Explicación y reconsulta, sin bienvenida de éxito vigente. Leer el reporte no concede acceso operativo al caso. |
| Reporte interno nuevo | **Continuar con guía** enlaza al caso y versión exactos. Copias externas excluyen esa metadata y tarjeta. Los archivos históricos no se reescriben. |

Incorporar sigue siendo una decisión explícita dentro de la revisión de propuestas. Si cambia el contenido o contexto del expediente, el reporte puede dejar de estar vigente: la guía permite consultar la versión vigente, sin regenerarla automáticamente.

El [histórico 3567](https://iamobilityappsinc.com/dashboard/enrich/3567/#resumen) permanece inalterado. Para retomar su caso, abrir el expediente autorizado en [Onboarding V4](https://iamobilityappsinc.com/dashboard/onboarding-v4/) y pulsar **Guía del reporte**. La tarjeta nueva solo se espera en versiones internas emitidas por la implementación nueva. El despliegue no generó ni regeneró casos productivos.

## Cómo usar el respaldo offline

1. Abrir [demo.html](demo.html) como archivo local. Anunciar: «Este es el prototipo de respaldo con datos simulados».
2. Elegir **Generando · todavía sin guía** y después **Simular publicación del reporte** para explicar la transición.
3. Pulsar **Empezar revisión** y recorrer fuentes, preguntas, criterios y confirmación humana.
4. Si se demuestra **Incorporar selección · simulado**, explicar que en el producto esta selección ocurre en la revisión de una propuesta existente. El control del prototipo solo modifica su estado local.
5. Preparar una sugerencia y mostrar **Mensaje preparado · no enviado**. El prototipo usa texto predefinido; no contiene el chat conectado del producto.
6. Cerrar con **Ahora no** y reabrir con **Abrir guía**. En el producto, el acceso persistente se llama **Guía del reporte**.
7. Usar el selector para explicar fallo, contexto cambiado, ausencia de pendientes propios y solo lectura. **Restablecer demo** reinicia únicamente la simulación.

## Diferencias que conviene explicar

- Los números del prototipo —dos preguntas y tres criterios, entre otros— son ilustrativos. El producto consulta el estado del expediente.
- **Simular publicación**, **Simular reintento** y **Preparar asignación** son controles del prototipo. En V4 las acciones tienen sus pantallas, roles y verificaciones.
- El prototipo incluye una propuesta seleccionable para contar la historia. El producto ofrece incorporación solo cuando hay propuestas del ecosistema o del caso y permiso de edición; un reporte manual sin propuesta conduce a la ficha.
- La ausencia de pendientes propios no equivale a aceptación del funcional ni a cierre del trabajo del equipo.
- Las capturas corresponden al producto ejecutado localmente. El flujo ya está publicado en `iamobilityappsinc.com`; la [UAT productiva de consulta](../evidence/production-uat-readonly.md) acredita el alcance probado con sesión real.

## Recorrido del producto

```mermaid
flowchart TD
  A[Generación automática o manual] --> B[Comprobar publicación y vigencia]
  B -->|Vigente y acceso al caso| C[Bienvenida de la guía]
  B -->|Anterior, error o sin acceso| D[Explicación y reconsulta]
  C --> E[Revisar fuentes]
  E --> F{Hay propuesta y permiso de edición}
  F -->|Sí| G[Abrir revisión e incorporar selección explícita]
  F -->|No| H[Revisar ficha funcional]
  G --> I[Consultar pendientes operativos vigentes]
  H --> I
  I --> J[Preguntas, criterios y escenarios]
  J --> K[Responsables y revisión humana con sus permisos]
  C --> L[Ahora no]
  L --> M[Guía del reporte: revalidar y retomar]
  J --> N[Guíame con Hermes: preparar texto sin enviar]
```

## Evidencia y alcance

Las pruebas de la feature cubren controlador, publicación automática/manual, navegación por caso y versión, borradores, permisos, históricos, copia externa y renderizado en Chrome. Consultar [CP4](../cp4-validation.md) para el resultado vigente de los gates.

El [recibo de publicación](../evidence/deployment-result.json) confirma 7/7 comprobaciones públicas, cinco hashes de archivos HTTP coincidentes con el commit revisado y cinco servicios saludables. El respaldo de 54 archivos fue verificado y los datos permanecieron intactos.

La [UAT productiva de consulta](../evidence/production-uat-readonly.md), realizada en Chrome con SSO real, comprobó apertura automática de la guía sobre un reporte existente, bienvenida **Tu reporte está listo.**, los cuatro pasos y pendientes reales, y **Revisar ficha funcional** al no existir propuesta. **Guíame con Hermes** prellenó la consulta sin enviarla; Escape cerró el chat y devolvió el foco. No hubo escrituras de negocio ni generación o regeneración.

Cerrar y reabrir la guía está validado en las pruebas locales. El último intento de ese ciclo en producción quedó interrumpido por un cambio de pestaña del usuario; no se le atribuye un resultado aprobado en producción. La UAT de consulta tampoco acredita incorporación, asignación, aprobación ni envío de mensajes productivos.

**Excepcion TDD:** `demo.html` es un prototipo visual sin código productivo. Su JavaScript embebido pasó `node --check` en la preparación inicial. La implementación productiva tiene evidencia RED/GREEN propia en [evidence](../evidence/).

Los artefactos permanecen en la feature, usan datos sintéticos y distinguen propuesta, incorporación y aprobación humana. Estas notas no añaden integraciones ni promesas de envío de mensajes.
