# Ecosistema 360 en Onboarding V4

Manual de usuario y administración. Versión de la interfaz: iniciativa `2026-12-02-onboarding-v4-ecosystem`.

## Para trabajar un requerimiento

Abre el expediente en Onboarding V4. Las cinco etapas conservan su función: **Contexto**, **Funcional**, **Preguntas**, **Revisión** y **Entrega**. Debajo de sus nombres aparece el porcentaje registrado por el servidor.

- El porcentaje cuenta requisitos cumplidos respecto a los aplicables. Una propuesta de Hermes todavía no incorporada no aumenta el avance.
- **Pendiente de evaluar** significa que aún no existe información suficiente para calcularlo; no equivale a 0% ni a 100%.
- **Qué falta completar** despliega los requisitos y sus responsables. **Ir al pendiente** o **Completar** lleva al campo, pregunta o registro correspondiente.
- **Ruta crítica · Cadena de bloqueo** muestra dependencias para alcanzar el siguiente hito. No es una estimación de duración.
- **Continuar con Hermes** abre el agente y prepara una consulta sobre el pendiente. Revísala y pulsa **Enviar**. Si ya escribiste un mensaje, el agente conserva ese borrador.

### 1. Preparar el contexto

Revisa **Qué recibimos de Azure** y, después, **Archivos del requerimiento**. Los archivos originales se siguen abriendo desde su lista compacta. Adjunta fuentes adicionales o registra enlaces con los controles existentes; revisa su lectura antes de agregarlos al contexto. El grafo permite consultar sus relaciones y evidencias.

En **Checkpoints → CP0**, registra qué fuentes revisaste y qué limitaciones aceptaste. Esta revisión se vincula a la selección vigente. Si cambian las fuentes relevantes, habrá que revisarla nuevamente. Registrar esta revisión no equivale a aprobar CP0.

### 2. Enriquecer la historia completa

Guarda los cambios de la ficha. Usa **Enriquecer historia completa** o selecciona **Enriquecer funcional → Generar propuesta** en la sección de ayuda. El acceso **Enriquecer funcional** del chat abre la misma confirmación y conserva tu mensaje escrito. **Completar sección** sigue creando una propuesta puntual del chat. **Resumir contexto** conserva su flujo propio.

Antes de iniciar puedes aceptar explícitamente un contexto parcial. Hermes trabaja por ocho etapas: necesidad, alcance, reglas, criterios y escenarios, contexto de negocio, calidad y seguridad, implementación y relevo, y preguntas. El seguimiento indica qué está trabajando y qué terminó. Puedes cerrar el diálogo y continuar consultando el expediente.

Si la conexión se interrumpe, **Consultar estado** recupera el trabajo registrado. La interfaz no vuelve a generar por su cuenta. Cuando no puede confirmar una escritura, ofrece **Recuperar esta solicitud**, que reutiliza su identificador. Si un trabajo quedó fallido o interrumpido y aún es reanudable, **Reanudar etapas pendientes** continúa desde lo que falta y conserva las etapas terminadas.

### 3. Revisar e incorporar el resultado

Al terminar, se abre **Propuesta para revisar**. Si hay otro diálogo o una comparación de borradores abierta, el resultado espera. También puedes abrirlo con **Ver último resultado**.

1. En **Cambios por sección**, compara el valor actual con el propuesto. Revisa el fundamento y las fuentes; las hipótesis y la información pendiente se identifican expresamente.
2. En **Preguntas por área**, revisa las preguntas y el área sugerida. Cada pregunta indica si se propone como bloqueante.
3. Selecciona solo lo que deseas incorporar. Las selecciones se conservan al cambiar entre estas vistas.
4. Pulsa **Incorporar seleccionados**. El sistema guarda esa selección y muestra un recibo de cambios; Hermes explica qué cambió en la ficha y qué detalles se incorporaron.
5. En **Preguntas**, asigna la persona responsable usando el área correspondiente. Las respuestas necesitan confirmación humana.

Una propuesta se incorpora una sola vez. Para incorporar otros elementos después, genera una nueva propuesta sobre la versión actual. Si cambió el contexto o el funcional, el resultado anterior no permite aplicar cambios. Una incorporación no aprueba la historia ni ejecuta pruebas.

En **Funcional → Detalle del ecosistema y trazabilidad** se consultan los documentos incorporados, su fundamento y sus fuentes. **Descargar propuesta** guarda el resultado de Hermes como Markdown.

Los detalles incorporados y vigentes también forman parte del contexto que puede consultar Hermes desde el chat y el diagnóstico del caso. Conservan su clasificación: **Sustentado en fuentes**, **Hipótesis pendiente de validar** o **Información pendiente**. Incorporar una hipótesis no la confirma. Si cambia una fuente o campo que sustentaba el detalle, ese detalle deja de usarse como contexto vigente hasta revisarlo. Las propuestas privadas que todavía no incorporaste no pasan al contexto compartido.

### 4. Completar los checkpoints

El botón **Checkpoints** está disponible en las etapas del expediente. Cada CP muestra su documento, requisitos, bloqueantes y estado vigente.

| Checkpoint | Trabajo humano requerido |
|---|---|
| CP0 | Revisar el contexto y registrar sus límites. |
| CP1 | Revisar el alcance y los requisitos del expediente. |
| CP2 | Revisar la especificación funcional y sus criterios y escenarios. |
| CP3 | Registrar repositorio, commit revisado, rutas, contratos, tareas, verificaciones y reversión. |
| CP4 | Registrar evidencia realmente ejecutada, diferenciando **Prueba**, **Seguridad** y **TRUST 5**. |
| CP5 | Registrar resumen de entrega, responsable o referencia del relevo y pendientes. |

Los formularios se muestran según el permiso del usuario. CP4 solicita título, referencia, resultado, fecha de ejecución y notas; se presenta como evidencia declarada por la persona. Hermes no ejecuta esa comprobación.

La persona autorizada e independiente puede **Aprobar** o **Devolver con observaciones** cuando se cumplen los requisitos. La decisión corresponde al documento y versión mostrados. Si cambia su base, puede requerir revisión. **Descargar expediente y CP** exporta los documentos vigentes.

### 5. Entregar al equipo

Completa la revisión y aceptación funcional con los controles existentes y prepara el paquete de entrega. El avance de **Entrega** distingue el relevo funcional del cierre de implementación: preparar una entrega funcional no declara automáticamente aprobados CP3, CP4 ni CP5.

## Para administración y soporte

### Permisos y operación

El enriquecimiento usa el perfil Hermes ya configurado para V4 y el catálogo autorizado del expediente. Los trabajos y propuestas se proyectan para el actor que los genera; los detalles incorporados pasan al expediente compartido. Editor/coordinador registra referencias técnicas y cierre según permisos. QA/revisor registra evidencia. El aprobador funcional independiente decide los CP bajo las verificaciones del servidor.

La metodología se distribuye como un bundle versionado en `integrations/hermes/onboarding-v4/ecosystem/`, validado contra `src/onboarding-v4/ecosystem-pin.js`. La revisión y los hashes quedan asociados a la ejecución. No modificar este contenido para cambiar reglas de un caso: una actualización metodológica requiere su propio contrato y validación.

La persistencia es aditiva: `ecosystem` conserva trabajos, detalles incorporados y recibos; `ecosystemCheckpoints` conserva revisión de contexto, referencias, evidencia, cierre y decisiones. Antes de publicar o revertir, respalda el almacenamiento de casos según el procedimiento operativo del producto. No borres estos registros para reiniciar un trabajo.

El límite operativo es de **20 trabajos por expediente** y **tres intentos por etapa**. Las etapas terminadas se conservan; llegar al límite requiere revisión operativa y no dispara una limpieza automática. Cada inferencia tiene una entrada de hasta **34 000 bytes**, con captura de contexto de hasta **14 000 bytes**, dentro del límite nativo existente. La selección puede producir extractos parciales: los identificadores, la versión, la huella, el fundamento y la cobertura indican qué evidencia quedó disponible. Esto no equivale a haber leído íntegramente todos los documentos.

Una pregunta confirmada que cita un detalle incorporado depende de su versión. Cambiar ese detalle puede exigir reconfirmar la respuesta. Los borradores del chat y las capturas de trabajos privados siguen fuera de las fuentes compartidas del caso.

### Diagnóstico de incidencias

| Situación | Acción |
|---|---|
| El indicador no confirma el resultado | Consulta el estado. Si la solicitud sigue incierta, usa su recuperación explícita; no abras ejecuciones duplicadas. |
| Trabajo interrumpido tras reiniciar el servicio | Consulta el resultado conservado y reanuda desde la etapa pendiente si el botón está habilitado. |
| Trabajo fallido | Revisa el mensaje de la etapa. Hay un máximo de tres intentos por etapa; no se reintenta de forma automática. |
| Propuesta obsoleta | Revisa los cambios del contexto y genera de nuevo sobre su versión actual. |
| No se puede incorporar | Comprueba permisos, autor de la propuesta, selección, vigencia y borradores sin guardar. |
| CP sin botón habilitado | Revisa bloqueantes, dependencias, evidencia, permisos e independencia del aprobador. |
| Porcentaje sin actualizar | Confirma que la ficha o evidencia fue guardada. Generar, seleccionar o escribir un borrador no cuenta como completado. |
| Hermes no disponible | Revisa las capacidades del perfil y la conexión del servicio. Conserva el expediente y las etapas guardadas. |

Los endpoints bajo `/api/cases/:id/ecosystem` permiten consultar la proyección, iniciar/reanudar trabajos, aplicar una selección y exportar artefactos. `/ecosystem/checkpoints` registra las acciones humanas. Las escrituras incluyen revisión esperada e identificador idempotente. No registrar tokens, cookies, enlaces con credenciales ni contenido real de clientes en evidencias de soporte.

La validación de esta interfaz incluye pruebas con datos sintéticos, teclado y pantalla de 390 px. El diseño y sus diagramas están en `work/features/2026-12-02-onboarding-v4-ecosystem/design/`; la evidencia ejecutada queda en la carpeta `evidence/` de esa iniciativa.
