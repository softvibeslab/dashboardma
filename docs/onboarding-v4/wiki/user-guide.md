# Guía de usuario — Entender y enriquecer con IA

Esta guía cubre el panel **Entender y enriquecer con IA** y la sección **Preguntas**. Ambas muestran las mismas preguntas del expediente. Para el recorrido completo y las tareas de coordinación y operación, consulta el [manual de usuario y administración](user-manual.md). El [índice](README.md) reúne el diagrama, diseño y referencias de validación.

## 1. Entrar y preparar el expediente

1. Ingresa a V4 con **Ingresar con mi cuenta**, mediante la identidad corporativa configurada.
2. Abre un requerimiento del equipo al que tengas acceso, importa uno de Azure si la integración está disponible o crea uno manual.
3. Completa la necesidad y el contexto que conozcas. Guarda tus cambios antes de solicitar análisis o generación.
4. Revisa las fuentes vinculadas: descripción, criterios, comentarios, hijos y adjuntos disponibles. El nombre de un archivo no demuestra que Hermes haya podido leer su contenido.

Si aparece **Token de revisión local**, estás en un entorno de pruebas con identidades sintéticas. Ese token no es una credencial de Azure. En producción debe usarse el ingreso corporativo; comunica al operador el entorno y la ruta si la pantalla no corresponde.

### Consultar los archivos adjuntos

**Publicado el 2026-11-27** en [V4](https://iamobilityappsinc.com/dashboard/onboarding-v4/). La lista compacta conserva el visor existente; su publicación se registra en [CP5 del visor](../../../work/features/2026-11-27-onboarding-v4-attachment-viewer/cp5-closure.md) y la presentación actual se describe en la [guía de contexto y propuestas](../context-files-and-proposal-review.md).

En **Contexto → Archivos del requerimiento → Adjuntos de Azure**, cada fila identifica el archivo y su requerimiento de origen. Pulsa **Abrir** para consultarlo. Los adjuntos de hijos conservan el identificador de su propio requerimiento. Si hay muchos archivos, desplázate dentro de la lista; los comentarios y campos de Azure permanecen separados.

- **Abrir** muestra un lector para TXT, Markdown, SQL, CSV y JSON, una imagen PNG/JPEG/WebP o un PDF. Los archivos de texto se muestran literalmente; SQL no se ejecuta y Markdown se conserva como texto.
- En el visor, **Descargar original** recupera el archivo original desde Azure. Excel, Word, PowerPoint y otros formatos sin vista previa se consultan mediante esta descarga.
- En el visor, **Abrir origen en Azure** abre el requerimiento raíz o hijo que contiene el adjunto. Allí puedes consultar los archivos disponibles con tu sesión de Azure.
- Cuando está disponible **Texto extraído del snapshot**, corresponde a la copia conservada. El original se consulta a demanda y puede haber dejado de estar disponible en Azure.

Cerrar el lector devuelve el foco a la fila del archivo y conserva los borradores del expediente. Si tu navegador no dispone de visor PDF, usa la opción de apertura o descarga que ofrece el lector.

La vista previa de texto admite hasta 1 MiB y 500.000 caracteres; imágenes, PDF y descargas admiten hasta 20 MiB. Si se supera el límite o el archivo no está disponible, la pantalla indica el problema y conserva el acceso al requerimiento. Un nombre mencionado en un comentario no se convierte automáticamente en un adjunto; puede referirse a un archivo eliminado.

**Ver o descargar no equivale a que Hermes haya leído el archivo.** Abrir el visor no cambia el texto extraído ni sus límites. Los adjuntos Azure conservan la lectura registrada por su importación; este visor no descarga automáticamente sus PDF, Office o imágenes para extraerlos con OCR.

### Añadir archivos o enlaces al contexto

Debajo de la lista Azure, **Añade fuentes al requerimiento** permite **Adjuntar archivos** o **Añadir enlace**. Las fuentes propias de V4 sí cuentan con extracción de texto de PDF, DOCX y XLSX y con OCR para imágenes y páginas PDF escaneadas, dentro de los límites informados. Puedes cargar una copia de un adjunto Azure como fuente propia si necesitas esta lectura.

- Al adjuntar un archivo comienza su extracción. Revisa estado y cobertura en **Detalles**; **Abrir** muestra originales compatibles de texto, imagen o PDF, mientras DOCX/XLSX requieren **Descargar original**. Abrir no muestra por sí mismo el texto del OCR. Solo pulsa **Agregar al contexto** cuando quieras incorporarlo al análisis; una fuente nueva no se selecciona automáticamente.
- Para una URL, completa **Nombre del enlace** y **URL**, pulsa **Registrar enlace** y después **Leer enlace**. Registrar no consulta la página. Cuando haya contenido utilizable, pulsa **Agregar al contexto**; si la lectura es parcial, revisa y acepta sus límites.
- **En contexto** confirma la selección. **Quitar del contexto** excluye la fuente sin borrar el original. Las selecciones anteriores se conservan; **Nueva versión** mantiene la elección previa del archivo.
- **Detalles** reúne descarga, versión y cobertura/OCR. **Formatos y límites** explica las restricciones. **Ver grafo** permite revisar las relaciones con la evidencia y **Analizar contexto** —o **Analizar con contexto parcial**— solicita el análisis de la selección.

La ficha guardada y las decisiones humanas permanecen como contexto obligatorio. Simplificar la lista o abrir un archivo no altera la selección de las fuentes Azure.

## 2. Analizar si falta contexto

En **Entender y enriquecer con IA**, pulsa **Analizar contexto**. Si ya existe un resultado, el control se llama **Analizar de nuevo**. La solicitud permanece visible mientras Hermes trabaja.

| Resultado | Qué indica | Siguiente paso |
| --- | --- | --- |
| Contexto suficiente | El análisis dispone de información para la siguiente tarea; no acepta el funcional | Revisar hallazgos y continuar el trabajo humano |
| Se puede enriquecer | Hay material para desarrollar mejor la ficha | Revisar las decisiones faltantes y generar una propuesta |
| Faltan decisiones del equipo | Hay preguntas bloqueantes pendientes de confirmación | Incorporar las preguntas pertinentes y asignarlas |
| Análisis parcial | Parte del contexto no pudo leerse o solo se usaron extractos | Revisar las fuentes indicadas y completar el contexto antes de confiar en una conclusión global |

Revisa **Qué está claro y qué falta**: contiene información con evidencia, faltantes y contradicciones. Una contradicción requiere una decisión humana; Hermes no elige silenciosamente cuál versión es correcta.

Los contadores de fuentes permiten identificar contenido parcial o sin procesar. No representan un porcentaje de calidad. Si una referencia aparece sin leer, aporta su contenido de forma autorizada o deja documentada la limitación; no asumas que adjuntar un PDF lo vuelve legible.

Un análisis anterior permanece como evidencia, pero no permite incorporar preguntas cuando ya cambió el contexto o su autorización. Solicita uno vigente.

## 3. Revisar e incorporar las preguntas propuestas

En **Diagnóstico**, revisa cada pregunta, su motivo, el área propuesta y si bloquea el avance. Selecciona solo las que correspondan y pulsa **Incorporar preguntas seleccionadas**. Se requiere permiso de edición y un diagnóstico vigente.

Hermes puede proponer una respuesta, siempre separada de la respuesta humana:

| Sugerencia | Cómo interpretarla |
| --- | --- |
| Con evidencia (`supported`) | Existe una referencia leída que apoya la propuesta; contrástala antes de confirmar |
| Hipótesis (`hypothesis`) | Es una posibilidad por validar, no una regla aprobada |
| Sin información (`unknown`) | No hay respuesta sugerida; el equipo debe definirla |

Incorporar preguntas no confirma respuestas. Una pregunta nueva queda sin persona responsable, en su área si Hermes pudo clasificarla.

Las preguntas repetidas con el mismo texto normalizado conservan su identificador. Si una repetida ya está gestionada, conserva sus datos y decisiones. Si es una pregunta anterior al flujo, la adopción explícita incorpora su seguimiento y mantiene su respuesta previa para que el responsable la confirme. Las preguntas parecidas, pero distintas, requieren revisión del equipo; no se fusionan automáticamente.

También puedes **Añadir pregunta** manualmente y **Guardar preguntas**. Guarda la pregunta antes de consultar a Hermes, asignarla o responderla.

## 4. Trabajar por área y responsable

La pantalla muestra primero tu área principal y ofrece filtros **Todas**, **Sin área**, **Asignadas a mí** y **Solo bloqueantes**. **Ver todas las bloqueantes** permite revisar pendientes de otras áreas; el contador global sigue visible aunque filtres tu área.

El área es una pertenencia de equipo configurada por identidad. No se deduce del nombre, correo ni rol técnico. Si aparece **Sin área asignada**, puedes trabajar según tus permisos y recibir una asignación individual; pide al coordinador que revise la pertenencia y el estado de aplicación desde Equipo. La interfaz no inventa esa pertenencia.

- Un coordinador puede seleccionar un área o una persona y **Guardar asignación**.
- Una asignación solo a un área crea una bandeja sin responsable individual.
- Si perteneces a esa área y ya tienes acceso al expediente, **Tomar pregunta** te convierte en responsable.
- Si otra persona la tomó primero, actualiza la ficha: no hay dos responsables simultáneos.
- La lista de personas elegibles respeta el acceso previo al expediente. Asignar una pregunta no concede acceso a proyectos.

El rol de coordinador permite distribuir el trabajo, pero no sustituye al responsable al confirmar una respuesta.

### Administrar áreas y miembros

La vista sencilla [Equipo](https://iamobilityappsinc.com/dashboard/equipo/) administra personas y áreas sobre los mismos datos de la [vista completa Personas](https://iamobilityappsinc.com/dashboard/people/). Está **publicada y conectada con V4 desde el 2026-11-27**; el [manual de Equipo](../../people/equipo.md) enlaza la evidencia de publicación. Para guardar necesitas una cuenta corporativa con rol `coordinator` en People.

1. Entra en **Equipo**, inicia sesión con Microsoft y busca por nombre o correo.
2. Pulsa **Editar áreas** en la persona. Marca una o varias áreas.
3. Con una sola área, la principal queda seleccionada automáticamente. Con varias, elige **Área principal** entre las marcadas.
4. Pulsa **Guardar áreas**. Se conservan notas, responsabilidades y otros datos de la vista completa.
5. Comprueba **Aplicado en V4** y recarga el requerimiento para ver su área actual. Si aparece pendiente, la decisión de People sigue guardada; usa el reintento disponible. Si falta el vínculo de la persona, operación debe verificar su identidad y autorización V4.

La pestaña **Áreas** permite crear, renombrar, archivar y restaurar. Archivar impide nuevas asignaciones y conserva miembros, preguntas previas e historial. El enlace **Vista completa** mantiene los formularios anteriores, incluido su selector de área principal.

Las personas y correos proceden de la copia Azure configurada. **Ver fecha de actualización** indica su antigüedad; **Recargar lista** no equivale a sincronizar Azure en vivo. Asignar áreas no crea una identidad ni concede permisos de acceso.

La conexión Personas → V4 ya está implementada mediante un directorio derivado versionado y vínculos exactos. La pantalla confirma aplicación comparando revisión y huella con V4; no basta con guardar un archivo. Con los montajes configurados, las ediciones ordinarias no requieren reiniciar V4 ni editar su directorio a mano. Los pasos, conflictos y estados se detallan en el [manual](../../people/equipo.md#entender-el-resultado-en-v4).

## 5. Preparar una respuesta y consultar a Hermes

Solo el responsable puede guardar su borrador y confirmar. Para preparar una respuesta:

1. Lee la pregunta y sus referencias.
2. Escribe **Tu respuesta** y su **Fundamento**, o pulsa **Usar como borrador** para partir de la sugerencia de Hermes.
3. Si hace falta, pulsa **Consultar a Hermes**. Se abre la conversación centrada en esa pregunta y en las fuentes compartidas de este expediente.
4. Pide aclaraciones, alternativas o evidencia. Cuando la respuesta del asistente lo permita, llévala al borrador de la pregunta y revísala.
5. Pulsa **Guardar borrador** para conservar una respuesta aún pendiente de decisión.

Copiar una sugerencia o una respuesta del chat coloca texto editable; no confirma ni guarda por sí solo la decisión. El borrador guardado se muestra únicamente a su responsable. La respuesta previamente confirmada continúa separada hasta que se confirme una nueva.

El chat de una pregunta no incorpora la conversación general privada ni evidencia de otros proyectos. **Volver al requerimiento** regresa al chat general. La conversación general respeta el proyecto actual, proyectos autorizados del mismo cliente y conocimiento aprobado para reutilización; no busca por defecto en todos los proyectos internos.

## 6. Confirmar y reconfirmar

Cuando hayas validado la respuesta y su fundamento, pulsa **Confirmar respuesta**. Ambos campos son obligatorios. La confirmación registra persona, fecha y contenido que respaldó la decisión. Una pregunta bloqueante gestionada queda resuelta solo con esta confirmación vigente.

La ficha se reanaliza después de la confirmación. Si el reanálisis falla, la respuesta confirmada permanece guardada; puedes solicitar otro análisis. Confirmar una pregunta no acepta el funcional completo ni autoriza una entrega técnica.

Si cambia la pregunta, su asignación o una fuente usada para responder, aparece **Requiere reconfirmación**. Revisa el cambio, adapta respuesta/fundamento y confirma de nuevo. La confirmación anterior se conserva como historial. Volver al contenido antiguo no revive automáticamente esa decisión.

Un cambio en un campo ajeno a la evidencia de una pregunta no invalida por sí solo su confirmación. La aceptación del funcional completo tiene su propio control de versión y puede requerir revisión aunque la pregunta siga confirmada.

## 7. Enriquecer sin perder las decisiones humanas

En **Entender y enriquecer con IA → Propuesta de enriquecimiento**, elige **Resumir contexto** o **Enriquecer funcional** en **Tipo de ayuda** y revisa **Ver contexto que se enviará**. Si escribes indicaciones para el análisis, pulsa **Guardar indicaciones** antes de generar; guarda también los cambios de la ficha.

Antes de enriquecer, el sistema obtiene un diagnóstico vigente si hace falta. Si ese diagnóstico falla, el enriquecimiento no se presenta como terminado. Tener preguntas pendientes permite identificar lo que falta; no autoriza a Hermes a inventar una decisión.

**Generar propuesta** solicita contenido para revisar después de tu confirmación. El popup muestra el estado registrado de Hermes; **Cerrar** permite continuar trabajando sin cancelar la ejecución. **Ver seguimiento** y **Consultar estado** permiten comprobar su avance. El resultado se abre una vez en la pestaña que inició la ejecución cuando estás en ese expediente; si hay otro diálogo o un conflicto abierto, se aplaza. **Ver resultado** permite reabrirlo.

Para incorporar puntos como preguntas:

1. En el popup, revisa **Resultado**, **Puntos por revisar** y **Fuentes y cobertura de esta ejecución**. Usa **Filtrar por área** si lo necesitas.
2. Marca los puntos que correspondan y pulsa **Incorporar puntos seleccionados (n)**. Se crean o reutilizan preguntas del expediente; no se confirman respuestas ni se acepta el funcional.
3. En **Preguntas incorporadas**, elige **Área responsable** y **Persona responsable**, según tus permisos. Pulsa **Guardar asignación** para una pregunta o **Guardar asignaciones pendientes** para las editadas. Una asignación solo al área deja la pregunta en su bandeja, sin persona responsable.
4. Pulsa **Ir a Preguntas** para continuar con las mismas preguntas. Si un guardado encuentra conflicto, las asignaciones pendientes se conservan para revisarlas.

Después de incorporar puntos, genera una propuesta nueva si necesitas añadir otros con el contexto actualizado. Los puntos ya incorporados siguen disponibles para asignar. Las propuestas antiguas sin puntos clasificados conservan sus acciones anteriores.

**Incorporar campos a la ficha** es una acción distinta: en la propuesta de la página, abre **Elegir qué incorporar a la ficha**, selecciona los elementos contrastados y pulsa **Incorporar selección**. La incorporación y la aplicación de una propuesta de chat provocan un nuevo diagnóstico; no vuelven a enriquecer ni aplican contenido en bucle.

Revisa las preguntas antes y después del enriquecimiento. Una mejor redacción no sustituye las respuestas pendientes, la revisión de criterios ni la aceptación funcional independiente.

## 8. Analizar antes de Azure (Descubrimiento)

Úsalo cuando el requerimiento llega como documentos y todavía no existe en Azure.

1. Crea el expediente con **＋ Nuevo requerimiento**. Aparece con la etiqueta
   **«Descubrimiento · sin Azure»**; el filtro **Sin Azure** de la bandeja los reúne.
2. Sube los documentos (PDF, DOCX, XLSX) en **Contexto** y enriquece como siempre.
3. Abre **Reporte ↗** para validar: estado, aprobación, preguntas bloqueantes, criterios,
   escenarios y fuentes. Con **⤓ PDF** eliges la audiencia (Ejecutivos, Comercial, Técnico o
   Completo) y guardas desde la impresión del navegador.
4. Envía a revisión. Quien aprueba escribe la **cita de aprobación** (obligatoria en
   Descubrimiento); queda registrada con su nombre y fecha.
5. Ya aceptado, aparece **Pasar a Azure**:
   - **Crear en Azure ↗** abre el formulario de Azure DevOps con título, necesidad y enlace al
     expediente. V4 no crea nada: tú guardas el ticket en Azure.
   - Escribe el **ID o el link** del ticket en **Vincular ID**, revisa la tarjeta y pulsa
     **Vincular a este expediente**. Es el mismo expediente: conserva historial, documentos y
     la aprobación. No se crea otro.
6. Desde ahí sigues el flujo normal; **Traer de Azure** con ese ID abre este mismo
   expediente.

Si el ticket ya está en otro requerimiento o es de otro proyecto, V4 lo indica y no cambia
nada.

## Estados de una pregunta

| Etiqueta | Significado |
| --- | --- |
| Pendiente de asignar | Aún no hay responsable individual |
| Pendiente de respuesta | Existe responsable y falta preparar o confirmar respuesta |
| Borrador de respuesta | Hay texto privado guardado por el responsable; no es una decisión |
| Confirmada | La respuesta humana corresponde a la pregunta y evidencia actuales |
| Requiere reconfirmación | Cambió una parte relevante de una respuesta antes confirmada |
| Respuesta previa · sin confirmar | Se conserva una respuesta del flujo anterior, sin inventar confirmación humana |

Las preguntas anteriores sin gestión nueva conservan las reglas de avance que ya tenían. La primera acción explícita —asignar, adoptar, guardar el primer borrador o confirmar— las incorpora al seguimiento nuevo. Esa activación cambia la versión funcional y deja pendiente una aceptación anterior. Guardar borradores posteriores no cambia la versión funcional.

## Resolver problemas habituales

| Situación | Qué hacer |
| --- | --- |
| No aparece mi área | Revisar pertenencia, principal y vínculo desde Equipo; tu rol no determina tu área |
| Cambié un área en Personas y V4 no la muestra | Revisar el estado de aplicación en Equipo y recargar el requerimiento; si falta vínculo o sigue pendiente tras reintentar, solicitar revisión operativa |
| No aparece una persona al asignar | Verificar su acceso previo al expediente y, si ya tiene área configurada, su pertenencia al área elegida |
| No puedo tomar una pregunta | Debe estar libre, pertenecer a tu área y ser de un expediente autorizado |
| No puedo confirmar | Debes ser el responsable y completar respuesta y fundamento |
| Guardar borrador no resuelve la bloqueante | La decisión se registra con **Confirmar respuesta** |
| El análisis quedó anterior | Guarda tus cambios y solicita **Analizar de nuevo** |
| Otro usuario guardó primero | Conserva tu borrador, carga la versión actual y revisa el conflicto antes de guardar |
| Hermes informa análisis parcial | Revisa las fuentes incompletas; no es prueba de que haya leído todos los adjuntos |
| Hermes no termina o muestra error | La ficha y las respuestas guardadas permanecen; espera a que el trabajo termine y solicita un intento nuevo si procede |
| Una tarea quedó interrumpida | No se repite automáticamente; revisa el estado y vuelve a solicitarla cuando el servicio esté disponible |
| La respuesta volvió a requerir confirmación | Revisa la fuente, pregunta o asignación que cambió y confirma otra vez |

Al reportar un problema incluye ruta, identificador del expediente, hora aproximada, acción y mensaje mostrado. No envíes tokens, cookies ni contenido privado de otro proyecto. El equipo de soporte puede consultar la [referencia técnica](technical-reference.md).
