---
title: "Onboarding V4"
subtitle: "Manual de usuario y administración"
lang: es
date: "1 de diciembre de 2026 · Edición 1.0"
description: "Del contexto del requerimiento a una entrega funcional revisada."
---

## 01. Empieza aquí {#empieza}

Este manual explica cómo preparar un requerimiento, trabajar con Hermes, resolver preguntas por área y entregar una versión funcional aceptada. La segunda parte cubre la administración de Equipo, accesos y operación.

**Accesos:** [Abrir Onboarding V4](https://iamobilityappsinc.com/dashboard/onboarding-v4/) · [Administrar Equipo](https://iamobilityappsinc.com/dashboard/equipo/).

**Alcance de esta edición.** Documentación del comportamiento implementado y de la entrega registrada al 27 de noviembre de 2026. No constituye una nueva verificación de producción. Las capturas proceden de pruebas con datos simulados; los nombres, cantidades y decisiones son ejemplos.

### El recorrido

![Flujo: preparar Contexto, completar Funcional, resolver Preguntas, realizar Revisión independiente y preparar Entrega. Hermes ayuda con análisis y propuestas; el equipo guarda, confirma y acepta.](assets/user-manual-flow.svg)

| Etapa | Qué haces | Qué debe quedar claro |
|---|---|---|
| **Contexto** | Revisar Azure, abrir archivos y seleccionar fuentes propias | Qué evidencia está disponible y qué pudo leerse |
| **Funcional** | Describir necesidad, alcance, reglas y criterios | Qué se espera construir y cómo comprobarlo |
| **Preguntas** | Asignar, responder y confirmar decisiones | Quién resuelve cada pendiente y con qué fundamento |
| **Revisión** | Revisar criterios y aceptar la versión | Que las decisiones tienen revisión independiente |
| **Entrega** | Preparar el paquete del acuerdo funcional | Qué versión fue aceptada y entregada |

Cambiar de pestaña no guarda cambios ni aprueba una etapa. **Historial** conserva las acciones del expediente.

### Qué sección leer según tu trabajo

- **Preparas requerimientos:** secciones 02–07.
- **Respondes preguntas o revisas:** secciones 07–10.
- **Coordinas áreas y responsables:** secciones 07, 08, 11 y 12.
- **Administras el servicio:** secciones 12–15 y los manuales operativos enlazados.

## 02. Entrar y abrir un requerimiento {#entrada}

### Iniciar sesión

1. Abre **Onboarding V4** y pulsa **Ingresar con mi cuenta**.
2. Completa el acceso corporativo de Microsoft.
3. En **Mi trabajo**, localiza los expedientes relacionados contigo. Cambia a **Equipo** para consultar la bandeja del equipo.
4. Usa la búsqueda por título, ID o iniciativa y los filtros de etapa o responsable disponibles. Abre la funcionalidad que vas a trabajar.

**Mi trabajo** es un filtro; no crea un espacio privado. Los controles disponibles dependen de los permisos de tu identidad y del expediente. Si aparece **Token de revisión local**, estás en un entorno de pruebas, no en el acceso corporativo.

### Importar desde Azure

Con permiso de edición y la integración disponible:

1. Pulsa **Importar de Azure**.
2. Completa **ID o título del ticket** y pulsa **Buscar en Azure**.
3. Revisa el resultado y pulsa **Importar este requerimiento**.
4. En **Contexto**, contrasta la descripción, criterios, hijos, comentarios y adjuntos recibidos.

La información importada es una copia de lectura. Editar el funcional de V4 no escribe esos cambios de vuelta en Azure. La búsqueda respeta el ámbito autorizado para la integración.

### Crear uno manual

1. Pulsa **＋ Nuevo requerimiento**.
2. Escribe el **Título de la funcionalidad** y pulsa **Crear requerimiento**.
3. Completa la necesidad y el alcance en **Funcional**. Guarda antes de analizar o generar propuestas.

### Identificar responsabilidades

El panel **En este expediente** muestra responsable funcional, aceptación funcional y siguiente acción. Un coordinador usa **Asignar responsables** para distribuir estas responsabilidades. La persona aprobadora debe cumplir las reglas de independencia explicadas en la sección 08.

**Ejemplo simulado:** «Consultar disponibilidad de un producto». Describe quién consulta, qué resultado espera y qué queda fuera del alcance. Conserva las decisiones aún desconocidas como preguntas.

## 03. Abrir los adjuntos de Azure {#adjuntos-azure}

En **Contexto → Archivos del requerimiento → Adjuntos de Azure** encontrarás una lista sencilla. Desplázate dentro de ella si hay muchos archivos y pulsa **Abrir** en la fila correspondiente.

![Lista compacta de adjuntos Azure y fuentes propias debajo; captura de la aplicación con datos simulados.](assets/screens/02-contexto-fuentes.png)

### Qué puedes consultar

- El visor muestra texto, imágenes compatibles y PDF. Los textos se presentan literalmente: abrir SQL no lo ejecuta.
- **Descargar original** permite abrir otros formatos con la aplicación adecuada.
- **Abrir origen en Azure** lleva al requerimiento de origen, incluido el hijo cuando corresponda.
- Si aparece **Texto extraído**, corresponde al contenido conservado en la copia. El original se recupera a demanda y puede haber cambiado o dejado de estar disponible.

**Abrir un archivo no significa que Hermes lo haya leído.** Revisa la cobertura y los límites de extracción. Los binarios de Azure no se descargan automáticamente para OCR; si necesitas analizarlos mediante el flujo de fuentes propias, adjunta una copia explícitamente.

La descripción y los comentarios se consultan en **Qué recibimos de Azure** y **Recursos y límites de lectura**. Un nombre mencionado en un comentario no se convierte automáticamente en un archivo adjunto.

## 04. Añadir archivos y enlaces al contexto {#fuentes-propias}

Debajo de los adjuntos está **Añade fuentes al requerimiento**. Las nuevas fuentes propias se guardan primero; tú eliges después cuáles incluir en el contexto de Hermes.

### Adjuntar un archivo

1. Pulsa **Adjuntar archivos** y selecciona los documentos.
2. Espera la extracción, que comienza al guardar cada archivo. Las imágenes y los PDF escaneados compatibles pueden pasar por OCR.
3. Comprueba **Listo para contexto** o **Lectura parcial** y revisa la cobertura en **Detalles**. Usa **Abrir** para texto, imagen o PDF; para DOCX/XLSX, usa **Descargar original**. Abrir el original no muestra por sí mismo el texto del OCR.
4. Pulsa **Agregar al contexto**. Si la lectura es parcial, revisa y confirma el alcance disponible.
5. Comprueba la etiqueta **En contexto** antes de analizar o generar.

### Registrar y leer un enlace

1. Pulsa **Añadir enlace** y completa **Nombre del enlace** y **URL**.
2. Pulsa **Registrar enlace**. Este paso guarda la referencia y **no consulta la red**.
3. Pulsa **Leer enlace** para solicitar la lectura.
4. Revisa el resultado y pulsa **Agregar al contexto** cuando exista contenido utilizable.

Se admiten URLs públicas HTTP/HTTPS. El lector no utiliza tu sesión de navegador, no inicia sesión en sitios y no ejecuta JavaScript. Si una página exige autenticación o depende de contenido dinámico, la lectura puede no recuperar la evidencia necesaria.

| Control o estado | Qué significa |
|---|---|
| **En contexto** | La fuente propia fue seleccionada para el contexto |
| **Quitar del contexto** | Deja de incluirla; conserva el original guardado |
| **Detalles** | Muestra cobertura, OCR, descarga y acciones disponibles |
| **Nueva versión** | Conserva el historial al sustituir un archivo |
| **Actualizar lectura** | Obtiene una nueva lectura del enlace |
| **Reintentar extracción** | Solicita otro intento cuando corresponda |

Una nueva versión conserva la selección previa de la fuente: si estaba incluida, sigue seleccionada; si estaba excluida, sigue excluida. Revisa de nuevo su contenido. Si cambias de requerimiento durante una carga múltiple, se detiene el envío de los archivos pendientes.

**Formatos principales:** TXT, Markdown, SQL, CSV y JSON UTF-8; PDF, DOCX, XLSX; PNG, JPEG y WebP. El OCR admite español e inglés. Consulta los límites de esta edición en la sección 14.

## 05. Analizar el contexto y consultar el grafo {#analisis}

### Solicitar un análisis

1. Guarda tus cambios y revisa qué fuentes están seleccionadas.
2. Pulsa **Analizar contexto**. Si hay cobertura limitada, revisa el aviso de **Analizar con contexto parcial**.
3. Espera el resultado y lee los hallazgos, fuentes consultadas y pendientes.
4. Si cambió el contenido, usa **Analizar de nuevo** donde se ofrezca para obtener un diagnóstico vigente.

| Resultado | Acción recomendada |
|---|---|
| **Contexto suficiente** | Revisar los hallazgos y continuar la validación humana |
| **Se puede enriquecer** | Generar una propuesta y contrastar sus aportaciones |
| **Faltan decisiones** | Revisar las preguntas y asignar responsables |
| **Análisis parcial** | Revisar lo no leído y completar o aceptar explícitamente los límites |

La suficiencia del contexto no acepta el funcional. La cantidad de fuentes disponibles tampoco demuestra que todas hayan sido leídas: consulta los datos de cobertura de la ejecución.

### Incorporar preguntas del diagnóstico

En **Diagnóstico**, revisa el motivo, área propuesta, referencias y carácter bloqueante de cada pregunta. Selecciona las pertinentes y pulsa **Incorporar preguntas seleccionadas**. Requiere permiso de edición y un diagnóstico vigente. Las preguntas incorporadas todavía necesitan asignación y respuesta humana.

### Leer el mapa de evidencia

1. En **Archivos del requerimiento**, pulsa **Ver grafo**.
2. Alterna **Grafo** y **Lista accesible**. Usa el filtro **Área** y **Ver más nodos** si corresponde.
3. Selecciona un nodo para consultar su evidencia y localizador; **Ver fuente y fragmentos** amplía una fuente.
4. Si aparece **Grafo anterior**, vuelve a analizar el contexto.

El mapa relaciona fuentes, hallazgos y preguntas. Las líneas discontinuas representan propuestas o citas IA; no equivalen a una decisión humana. Usa las referencias para regresar a la fuente y comprobar el contenido.

## 06. Generar y revisar una propuesta de Hermes {#propuestas}

**Actualización del 2 de diciembre de 2026:** el flujo de ocho etapas, seguimiento, revisión e incorporación selectiva está documentado en [Ecosistema 360 — usuario y administración](../ecosystem.md#2-enriquecer-la-historia-completa). Consulta esa guía para el enriquecimiento completo; esta edición conserva el recorrido anterior como referencia.

En **Entender y enriquecer con IA → Propuesta de enriquecimiento**, prepara una solicitud explícita.

1. Si necesitas orientar el resultado, completa **Indicaciones para el análisis** y pulsa **Guardar indicaciones**.
2. En **Tipo de ayuda**, elige **Resumir contexto** o **Enriquecer funcional**.
3. Abre **Ver contexto que se enviará** y comprueba fuentes, fragmentos y límites.
4. Pulsa **Generar propuesta** y confirma la solicitud mostrada.
5. Sigue el estado en la ventana **Hermes está trabajando**. Puedes **Cerrar** sin cancelar la ejecución y volver con **Ver seguimiento**.
6. Al terminar, revisa el resultado en la ventana. **Ver resultado** permite abrirlo nuevamente. Si estabas trabajando en otro diálogo o requerimiento, vuelve al expediente de origen para consultarlo.

Para **Incluir el resumen revisado al enriquecer**, primero contrasta el último resumen contra su fuente y registra su revisión. Solo esa versión vigente puede incorporarse como contexto revisado. Un cambio relevante puede invalidarla.

### Del resultado a una tarea por área

1. En **Puntos por revisar**, usa **Filtrar por área** y contrasta cada punto con sus referencias.
2. Selecciona los puntos pertinentes y pulsa **Incorporar puntos seleccionados (n)**.
3. Se crean o reutilizan preguntas del expediente. Las coincidencias gestionadas conservan sus decisiones.
4. Con permiso de coordinación, elige **Área responsable** y **Persona responsable**, y pulsa **Guardar asignación**. **Guardar asignaciones pendientes** guarda cada asignación por separado.
5. Pulsa **Ir a Preguntas** para continuar el seguimiento.

Incorporar puntos cambia el funcional y puede dejar anterior la propuesta. Los puntos ya incorporados siguen disponibles para asignación; genera otra propuesta vigente para incorporar puntos adicionales cuando la pantalla lo requiera.

### Incorporar cambios a la ficha

**Elegir qué incorporar a la ficha → Incorporar selección** guarda los campos funcionales seleccionados. Es una acción distinta de crear preguntas desde los puntos. Revisa el contenido antes de guardarlo: generar o leer la propuesta no modifica por sí solo la ficha, no confirma respuestas y no acepta el funcional.

Si se pierde la conexión, consulta el estado de la misma ejecución antes de volver a generar. Un resultado anterior o una tarea interrumpida necesita revisión y, cuando corresponda, un nuevo intento explícito.

## 07. Asignar, responder y confirmar preguntas {#preguntas}

### Distribuir el trabajo

En **Preguntas** o **Preguntas del equipo**, consulta tu área principal y los filtros **Todas**, **Sin área**, **Asignadas a mí** y **Solo bloqueantes**. **Ver todas las bloqueantes** muestra pendientes fuera del filtro actual.

- El coordinador elige área/persona y pulsa **Guardar asignación**.
- Una pregunta asignada solo a un área queda sin responsable individual. Si perteneces a esa área y tienes acceso al expediente, **Tomar pregunta** te asigna la responsabilidad.
- Si otra persona la tomó primero, actualiza la vista. Las personas ofrecidas deben ser elegibles para el expediente; asignar no concede acceso.

### Preparar la respuesta

1. Lee la pregunta, sus fuentes y la sugerencia, si existe.
2. Escribe **Tu respuesta** y **Fundamento**. **Usar como borrador** copia una sugerencia editable.
3. Si necesitas ayuda, pulsa **Consultar a Hermes**. **Llevar a mi borrador** copia su respuesta sin guardarla ni confirmarla.
4. Pulsa **Guardar borrador** para conservar trabajo pendiente. El borrador guardado es privado de su responsable.
5. Cuando hayas validado ambos campos, pulsa **Confirmar respuesta**.

Solo la persona responsable guarda y confirma su respuesta; el rol de coordinación no permite confirmar por otra persona. La sugerencia puede tener evidencia, ser una hipótesis o carecer de información. Verifica la fuente antes de decidir.

| Estado | Qué falta |
|---|---|
| **Pendiente de asignar** | Definir responsable individual |
| **Pendiente de respuesta** | Preparar y confirmar respuesta y fundamento |
| **Borrador de respuesta** | Validar el texto y confirmarlo |
| **Confirmada** | Decisión humana vigente; continuar con la revisión del funcional |
| **Requiere reconfirmación** | Revisar un cambio relevante y confirmar nuevamente |
| **Respuesta previa · sin confirmar** | Revisar la respuesta conservada del flujo anterior |

Si cambia la pregunta, su asignación o evidencia relevante, puede requerirse reconfirmación. El historial se conserva; volver al texto antiguo no reactiva una confirmación invalidada. Si falla el reanálisis posterior, la respuesta humana ya confirmada permanece guardada.

## 08. Completar, revisar y aceptar el funcional {#revision}

Para seguir el porcentaje de cada etapa, sus bloqueantes y la ruta crítica, consulta [el control de progreso](../ecosystem.md#para-trabajar-un-requerimiento). El registro y la aprobación humana de CP0–CP5 se explican en [Completar los checkpoints](../ecosystem.md#4-completar-los-checkpoints). Generar o incorporar una propuesta no aprueba el requerimiento.

### Preparar una ficha revisable

En **Funcional**, completa título, necesidad, alcance incluido y excluido, actores y proceso. Añade al menos un criterio con condición verificable y resultado esperado. En reglas, precondiciones, dependencias y referencias de diseño, aporta contenido o declara **No aplica a esta funcionalidad** con motivo. Relaciona los escenarios planificados con sus criterios y guarda la ficha.

Para preguntas manuales, usa **Añadir pregunta** y **Guardar preguntas**; guárdalas antes de asignarlas, responderlas o consultar a Hermes. Resuelve las bloqueantes y revisa los avisos **Para avanzar**.

### Revisar criterios y aceptar la versión

1. Guarda los borradores. El coordinador abre **Asignar responsables**, elige **Responsable funcional**, **Aceptación funcional** y **Revisión de cada criterio**, y pulsa **Guardar responsables**.
2. El editor entra en **Revisión** y pulsa **Solicitar revisión** cuando la ficha esté lista y los bloqueos indicados estén resueltos.
3. Cada revisor asignado contrasta su criterio y escenarios, y pulsa **Aceptar criterio** o **Devolver**. La devolución requiere motivo.
4. Corrige las observaciones y solicita la revisión de los criterios afectados.
5. Con todos los criterios aceptados y vigentes, el aprobador pulsa **Aceptar versión funcional** y confirma el diálogo. Puede **Devolver con observaciones** indicando el motivo.

El revisor de un criterio necesita rol **reviewer** o **qa**, estar asignado y ser independiente del responsable funcional y del autor de ese criterio. La aceptación global requiere **reviewer**, asignación como aprobador e independencia del responsable y del autor funcional.

**Tres decisiones diferentes:** confirmar una respuesta resuelve una pregunta; revisar un criterio valida esa condición; aceptar el funcional aprueba una versión completa. Ninguna se sustituye por una respuesta de Hermes.

Los cambios materiales generan una versión funcional nueva e invalidan las decisiones afectadas. Comprueba siempre la versión y los bloqueos actuales. Recuperar un texto anterior no recupera automáticamente aprobaciones antiguas.

### Preparar la entrega

En **Entrega**, **Descargar ficha** obtiene Markdown y **Imprimir** abre la impresión. Con rol editor o coordinator y aceptación vigente, pulsa **Preparar entrega técnica**. En **Entregas preparadas**, **Descargar paquete** obtiene un JSON con el funcional y sus decisiones. Cada paquete indica **Versión actual** o **Versión histórica**.

La entrega conserva el acuerdo de esa versión. Los escenarios son pruebas planificadas, no ejecutadas; preparar el paquete no inicia desarrollo ni despliega software.

## 09. Consultar a Hermes y conservar borradores {#chat}

### Conversación general

1. Pulsa **Preguntar a Hermes** dentro del expediente.
2. Escribe tu consulta o utiliza los atajos disponibles: **¿Qué falta?**, **Resumir contexto**, **Completar sección**, **Enriquecer funcional** o **Ver conexiones**.
3. Si existe un borrador, decide si utilizas **Incluir mis cambios sin guardar**.
4. Pulsa **Enviar** y revisa la respuesta y sus referencias.
5. Si hay una propuesta aplicable, selecciona los cambios y usa **Aplicar selección** para guardarlos mediante las reglas de V4.

La conversación es privada por persona y expediente. El chat general respeta el proyecto del requerimiento, otros proyectos autorizados del mismo cliente y conocimiento aprobado para reutilización. No consulta automáticamente todos los proyectos internos.

### Conversación de una pregunta

**Consultar a Hermes** centra la consulta en esa pregunta y en las fuentes del expediente. No incorpora el historial privado del chat general ni evidencia de otros proyectos. **Volver al requerimiento** devuelve al chat general.

**Llevar a mi borrador** solo prepara texto editable. El responsable todavía debe revisar, guardar o confirmar la respuesta según corresponda.

### Recuperar una operación

Ante una conexión interrumpida utiliza, cuando se ofrezca, **Recuperar conversación**, **Recuperar envío** o **Recuperar aplicación**. Consulta el resultado antes de repetir una acción cuyo guardado sea incierto. **Cancelar tarea** y **Nueva conversación** se muestran según el estado; una conversación nueva no elimina decisiones funcionales ya guardadas.

### Resolver un conflicto de edición

Si otra persona guardó primero, compara su versión con tu borrador. **Aplicar combinación al borrador** reúne cambios en campos diferentes; si ambos editaron el mismo campo, elige cuál conservar. Revisa y guarda la combinación.

Las respuestas, comentarios y otros formularios pendientes se conservan al navegar entre secciones. El guardado de un formulario no guarda automáticamente los demás. **Descartar este borrador** solicita confirmación y recupera el contenido guardado de ese formulario.

## 10. Resolver problemas durante el uso {#problemas-usuario}

| Situación | Qué hacer |
|---|---|
| No aparece el cambio visual reciente | Recarga la página. Si persiste, informa la ruta y la pantalla observada |
| No puedo abrir un adjunto Azure | Revisa el mensaje, intenta el original o el origen en Azure; puede haber sido retirado o exceder el límite |
| El archivo está cargado, pero no se usa | Comprueba lectura y **Agregar al contexto**. Debe mostrar **En contexto** |
| Registré una URL y no se leyó | Pulsa **Leer enlace**; registrar no consulta la red |
| La lectura fue parcial | Abre **Detalles**, revisa cobertura y decide si continuar con ese alcance o aportar otra fuente |
| Hermes no está disponible | Conserva el trabajo humano, consulta el estado y comunica el mensaje al operador |
| Propuesta, diagnóstico o grafo anterior | Guarda cambios y solicita un análisis o propuesta vigente antes de incorporar |
| No aparece una persona al asignar | Coordinación verifica vínculo V4, área y acceso previo al expediente |
| No puedo confirmar una respuesta | Comprueba que eres responsable y que respuesta y fundamento están completos |
| No puedo aceptar el funcional | Revisa los bloqueos, decisiones de criterios, rol, asignación e independencia |
| Conflicto al guardar | Compara versiones, conserva el borrador y guarda la combinación revisada |
| Se perdió la respuesta del servidor | Consulta o recupera el estado antes de repetir el envío |

### Pedir soporte con información útil

Comparte la ruta, ID del expediente, hora aproximada, acción, mensaje exacto y si el problema se repite. Añade una captura solo con la información autorizada para ese canal. No incluyas tokens, cookies, claves ni contenido de otro proyecto.

### Antes de dar por terminada tu parte

- El contenido que preparaste quedó guardado.
- Las fuentes seleccionadas y sus límites están revisados.
- Cada pendiente tiene área o responsable según corresponda.
- Las respuestas que decidiste están confirmadas; un borrador no basta.
- El siguiente responsable conoce el expediente. Esta edición no envía notificaciones automáticas a las personas asignadas.

## 11. Administración: personas y áreas {#admin-equipo}

En [Equipo](https://iamobilityappsinc.com/dashboard/equipo/), inicia sesión con Microsoft. Para guardar necesitas rol **coordinator en People**. Los permisos de administración de People y V4 se configuran por separado.

1. Busca una persona por nombre o correo y pulsa **Editar áreas**.
2. Marca una o varias áreas. Si hay una, se elige como principal; si hay varias, selecciona **Área principal** entre las marcadas.
3. Pulsa **Guardar áreas** y revisa el mensaje de aplicación.
4. Cuando indique **Aplicado en V4**, recarga el requerimiento en V4.

![Edición de áreas y área principal en Equipo; personas y correos de ejemplo simulados.](assets/screens/05-equipo-areas.png)

### Mantener el catálogo

- **Crear:** pestaña **Áreas → + Nueva área → Guardar área**.
- **Renombrar:** menú **··· → Renombrar**. Conserva identidad, miembros e historial.
- **Archivar:** menú **··· → Archivar** y confirma el efecto mostrado. Impide nuevas asignaciones y conserva referencias anteriores.
- **Restaurar:** **Mostrar → Áreas archivadas → ··· → Restaurar**.

Los nombres y correos proceden de la copia Azure. **Ver fecha de actualización** muestra su antigüedad; **Recargar lista** no sincroniza Azure en vivo. Asignar áreas organiza el trabajo, pero no crea una cuenta, concede acceso ni asigna preguntas automáticamente.

## 12. Administración: permisos y aplicación en V4 {#admin-permisos}

### Responsabilidades y condiciones

| Acción | Quién puede realizarla |
|---|---|
| Crear, editar e incorporar propuestas/preguntas | Identidad con rol editor y acceso vigente al expediente; la propuesta o diagnóstico debe ser utilizable |
| Asignar responsables y preguntas | Coordinator autorizado; destinatarios elegibles |
| Tomar una pregunta libre de un área | Integrante explícito de esa área con acceso previo |
| Guardar/confirmar respuesta gestionada | Su responsable exacto; no se exige por sí solo rol qa |
| Revisar un criterio | Reviewer o qa asignado, independiente del responsable funcional y autor del criterio |
| Solicitar revisión | Editor con ficha completa y requisitos de avance resueltos |
| Aceptar el funcional | Reviewer asignado como aprobador, independiente del responsable y autor funcional |
| Preparar entrega técnica | Editor o coordinator con aceptación funcional vigente |
| Cambiar áreas en Equipo | Coordinator de People |

Los roles pueden combinarse, pero no eliminan las restricciones de independencia. Pertenecer al área QA no concede el rol qa; un área y un permiso son configuraciones distintas.

### Interpretar los mensajes de Equipo

| Mensaje | Acción administrativa |
|---|---|
| **Aplicado en V4** | Recargar el requerimiento; se comprobó coincidencia de revisión y contenido |
| **Guardado; pendiente de verificar en V4** | Usar **Reintentar conexión con V4** si aparece y comprobar el consumidor |
| **Áreas guardadas; pendiente de aplicar en V4** | El guardado persiste; revisar publicación, sin volver a crear las membresías |
| **Áreas guardadas; falta vincular esta persona con V4** | Operación debe verificar la identidad y el vínculo autorizado |
| **Conexión con V4 pendiente de configurar** | Completar la integración del entorno; las áreas siguen guardadas en People |

Si otra persona guardó primero, utiliza **Actualizar versión y conservar mi selección**, revisa las diferencias y vuelve a guardar. Un cambio archivado durante tu edición puede dejar de estar disponible.

### Altas y cambios de acceso

Operación vincula la identidad corporativa por **tenant ID + object ID exactos**; el nombre o correo no sustituyen esa verificación. Debe comprobar roles y autorización de proyecto/caso. El archivo de identidades y roles se carga al arrancar: sus cambios requieren reinicio o recreación controlada de V4.

Las áreas ordinarias se administran en People. V4 relee el directorio derivado sin reiniciar por cada edición. No edites ese archivo a mano. Una persona sin vínculo sigue en People, pero no obtiene automáticamente acceso a V4.

## 13. Operación: comprobar y mantener el servicio {#admin-operacion}

Esta sección orienta al operador con acceso autorizado al entorno. Las recetas completas están en [Despliegue](../deploy.md), [Operación de Hermes](../hermes-chat-operations.md), [Contexto y propuestas](../context-files-and-proposal-review.md) y [Operación de Equipo](../../people/equipo.md#operación-y-despliegue).

### Qué comprobar según el síntoma

| Componente | Comprobación |
|---|---|
| Acceso Microsoft | Identidad autorizada, coincidencia exacta y roles; sesión y proxy del entorno |
| Equipo → V4 | Guardado canónico, vínculos, publicación y coincidencia de revisión/huella |
| Lectura de áreas | Directorio padre completo montado en V4 como solo lectura, con ruta y permisos correctos |
| Archivos propios | Estado de extracción, límites, disponibilidad del extractor y almacenamiento |
| Enlaces | Estado de captura, URL pública accesible y servicio de salida configurado; reaplicar y comprobar su control tras recrear contenedores, cambiar redes o reiniciar host/firewall |
| Hermes | Perfil, socket, catálogo autorizado, estado de trabajos y mensaje de error |
| Entrega bloqueada | Versión aceptada, decisiones vigentes y permisos; no confundir con caída del servicio |

### Verificaciones disponibles

Desde la raíz de `dashboardma`, en un checkout y entorno apropiados, están disponibles estos controles de código, pruebas y comprobación pública:

```sh
npm run check:v4
npm run test:v4
npm run check:people
npm run test:people
npm run smoke:v4
```

Las pruebas usan fixtures y requieren Chrome para los recorridos de navegador. El smoke es anónimo: no importa tickets ni ejecuta inferencias. Valida por separado el ingreso corporativo y sus permisos. Usa el preflight de Hermes con la configuración privada del servidor y su manual operativo; las pruebas con proveedor real tienen costo y no son un healthcheck periódico.

### Actualizar o recuperar

Antes de actualizar: drena trabajos activos, respalda configuración y datos privados, registra revisión/imagen y valida la configuración. Mantén un único escritor por almacenamiento de V4 y People; no arranques otra instancia contra el volumen productivo para comprobar configuración.

Después: verifica salud, rutas, assets, acceso y preservación de datos. Si debes revertir, conserva escrituras posteriores y compatibilidad con confirmaciones y versiones. No restaures un respaldo antiguo sobre decisiones nuevas. Sigue la receta vigente de la entrega y registra el resultado.

## 14. Operación: límites y diagnóstico {#admin-limites}

### Límites de las fuentes propias

| Recurso | Límite de esta edición |
|---|---|
| Archivo individual | 20 MiB |
| Fuentes por requerimiento | 20, sumando archivos y enlaces |
| Versiones por requerimiento | 60 |
| Originales por requerimiento | 200 MiB |
| Extracción por fuente | Hasta 500.000 caracteres / 2 MiB de texto y 800 fragmentos |
| PDF / OCR | Hasta 200 páginas de PDF; OCR de hasta 50 páginas |

Los límites de extracción y de contexto enviado a Hermes son diferentes. Un documento extraído completo puede quedar representado por una selección de fragmentos en una ejecución. Consulta **Ver contexto que se enviará** y la cobertura del resultado. El visor Azure tiene límites propios; los formatos sin vista previa pueden descargarse.

### Estados que orientan el diagnóstico

| Error o condición | Interpretación y siguiente paso |
|---|---|
| `stale-revision` | Hubo otra escritura; comparar y reconciliar el borrador |
| `diagnosis-stale` | Cambió contenido, directorio o ámbito; solicitar diagnóstico vigente |
| `team-directory-invalid` | Revisar archivo, esquema y revisión del directorio; no inventar membresías |
| `forbidden` | Revisar identidad, acceso, rol, asignación y pertenencia según la operación |
| `question-assigned` | Otra persona tomó la pregunta; consultar responsable actual |
| `question-workflow-required` | Usar el flujo gestionado de preguntas, no una ruta anterior |
| `timeout`, `context-limit`, `analysis-failed` | Revisar servicio, presupuesto y fuentes; conservar decisiones humanas guardadas |
| Trabajo interrumpido | Revisar resultado/estado antes de un nuevo intento explícito |

El catálogo de conocimiento autoriza fuentes y ámbitos; registrar una entrada no implementa un lector externo. Esta edición no ofrece indexación global, bóveda binaria automática ni notificaciones de asignación. La extracción/OCR de fuentes propias y el mapa local de evidencia sí forman parte de V4.

## 15. Listas de cierre y referencias {#referencias}

### Para coordinación y revisión

- Responsable funcional, aprobador y revisores asignados con independencia válida.
- Necesidad, alcance, criterios y escenarios revisables.
- Preguntas bloqueantes resueltas conforme al flujo que les corresponde.
- Criterios revisados y aceptación registrada sobre la versión vigente.
- Entrega preparada desde esa versión y compartida por el canal acordado.

### Para administración

- Las personas necesarias tienen identidad, roles y acceso autorizados.
- Áreas/principal guardadas y aplicación en V4 comprobada.
- Extracción, lectura de URLs y Hermes disponibles para las operaciones habilitadas.
- Copia de respaldo, revisión de la entrega y procedimiento de recuperación identificados.
- Incidencias registradas con evidencia útil y sin credenciales.

### Glosario breve

| Término | Significado |
|---|---|
| Expediente | El requerimiento y su funcional, fuentes, preguntas e historial |
| Fuente | Archivo, enlace o contenido vinculado que aporta evidencia |
| Snapshot | Copia conservada del contenido en un momento determinado |
| Contexto | Información seleccionada y disponible para una tarea de Hermes |
| Propuesta | Contenido generado pendiente de revisión e incorporación humana |
| Confirmación | Decisión del responsable sobre una respuesta y su fundamento |
| Aceptación funcional | Aprobación independiente de una versión completa |

### Documentación de mantenimiento

- [Índice de la wiki](README.md) y [guía de V4](../README.md).
- [Contexto, extracción, grafo y propuestas](../context-files-and-proposal-review.md).
- [Guía detallada de preguntas](user-guide.md) y [referencia técnica](technical-reference.md).
- [Personas y áreas](../../people/equipo.md).
- [Despliegue](../deploy.md), [Hermes](../hermes-chat-operations.md) y [salida de red para URLs](../context-egress.md).

Estas referencias relativas se consultan dentro de la carpeta documental del proyecto. El manual principal, sus diagramas y capturas se incluyen en el HTML y PDF. Las acciones del producto descritas aquí se contrastaron con sus interfaces, reglas de dominio y documentación de entrega; los detalles de validación del manual están en su [registro de trabajo](../../../work/features/2026-12-01-onboarding-v4-user-manual/ftd.md).
