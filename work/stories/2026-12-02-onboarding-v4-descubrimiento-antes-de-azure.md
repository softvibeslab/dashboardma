# Historia Enriquecida: Descubrimiento antes de Azure en Onboarding V4

**Readiness:** LISTA
**ID:** HU-V4-DESCUBRIMIENTO-AZURE
**Solicitante:** responsable del producto
**Product Owner (aprueba):** responsable del producto
**Enriquecido por:** Agente IA (Claude) — harness Ecosistema 360
**Fecha:** 2026-12-02
**Version:** v2

> Expediente unico de la historia: todo lo necesario para decidir **que** se va a construir
> antes de escribir codigo. Enriquecer **no autoriza implementacion**. El desarrollo solo
> inicia cuando `Readiness: LISTA` y el verificador lo confirma:
> `install/verify-story.sh work/stories/2026-12-02-onboarding-v4-descubrimiento-antes-de-azure.md` (o `.ps1`). Guia y banco de preguntas:
> `docs/story-readiness.md`.
>
> Valores controlados (el verificador los lee; escribelos tal cual):
> - Readiness: `BORRADOR` | `EN REVISION` | `LISTA` | `BLOQUEADA`
> - Origen: `Proporcionado` | `Propuesto IA` | `Propuesto Hermes`
> - Estado PO: `Pendiente` | `Aceptado` | `Ajustar` | `Rechazado` | `Descartado`
> - Validado PO (datos): `Pendiente` | `Si` | `Ajustar` | `No`
> - Tipo de punto abierto: `Pregunta` | `Supuesto` | `Diferida`
> - Estado de punto abierto: `Abierta` | `Respondida` | `Validado` | `Descartada` | `Diferida`
>
> Privacy by default: sin datos reales, secretos ni nombres de clientes. Los datos de prueba
> son simulados.

## 1. Resumen Ejecutivo

- **Que se va a hacer:** soportar en V4 los requerimientos que primero se **analizan y
  validan** y solo después se dan de alta en Azure. El expediente nace en V4 sin ticket
  («Descubrimiento»), se enriquece con sus documentos, se valida con una vista de reporte y
  un PDF por audiencia, se aprueba dentro de V4 y, ya aprobado, se **pasa a Azure**. V4 arma
  el formulario de Azure precargado, la persona lo guarda, pega el ID y V4 vincula ese
  **mismo** expediente al ticket. Desde ahí sigue el flujo normal de enriquecimiento.
- **Por que ahora:** el caso SFA Rutas 2026 (requerimiento de un cliente recibido como dos
  documentos) se analizó fuera de V4. Hizo falta un dashboard y un PDF hechos a mano, y un
  enlace manual a Azure. V4 solo modela bien los requerimientos que ya existen en Azure.
- **Costo de no hacerlo:** el análisis previo se hace fuera de V4 y se pierde su trazabilidad.
  Además, si el ticket se importa después, nace un **segundo** expediente sin el trabajo
  previo, porque «Traer de Azure» crea un caso nuevo cuando el ticket no está vinculado.
- **Alternativa mas barata considerada:** crear primero el ticket en Azure y luego importarlo.
  No basta: el solicitante quiere que el ticket exista solo después de validar y aprobar el
  análisis. Otra alternativa sería crear un expediente manual y otro importado, pero duplica
  trabajo y pierde el historial.

## 2. Historia

Como **responsable de un requerimiento que llega por fuera de Azure** (documentos de un
cliente, notas comerciales), quiero **analizarlo, validarlo y aprobarlo en V4 antes de darlo
de alta en Azure, y después vincular el ticket a ese mismo expediente**, para **que el equipo
trabaje sobre un análisis aprobado y trazable, sin duplicados y sin rehacer el
enriquecimiento**.

- **Problema actual:** V4 permite crear un expediente manual y subirle documentos, pero no
  lo identifica como «en descubrimiento». Tampoco ofrece una vista para validar ni un camino
  para pasarlo a Azure conservando el expediente.
- **Metrica de exito:** el piloto SFA Rutas 2026 recorre todo el flujo en V4: crear, subir,
  enriquecer, reporte, PDF, aprobar, crear en Azure, vincular y seguir. Termina con
  **un solo** expediente con historial continuo y sin pasos fuera de V4, salvo guardar el
  ticket en Azure.

## 3. Insumos Recibidos

| Insumo | Existe | Ubicacion / referencia | Accion |
|---|---|---|---|
| Descripcion del requerimiento | Si | Conversación con el agente (2026-12-02): pasos 1–5 de la propuesta y elección de la opción A | usar |
| Diseno (mockup, prototipo, wireframe) | Parcial | Dashboard y PDF del piloto: `work/features/2026-12-01-sfa-rutas-2026/dashboard/` | usar como referencia; proponer wireframe textual (sección 9) |
| Criterios de aceptacion | No | — | proponer (Propuesto IA) |
| Escenarios de prueba | No | — | proponer (Propuesto IA) |
| Datos de prueba | No | — | simular (Simulado IA) |
| Reglas de negocio | Parcial | Comportamiento actual de V4 (sección 4) | consolidar como BR-xx |
| Contratos o integraciones | Si | Lectura Azure existente (`/api/cases/import-azure`, `/azure-refresh`); formulario de creación de Azure DevOps por URL | usar; sin escritura en Azure |

### Fuentes De Contexto

**Modo de contexto:** workspace (Hermes deshabilitado en el perfil local)

| Fuente | Tipo | Consultada | Referencia | Aporte |
|---|---|---|---|---|
| `dashboardma` | repo workspace | Si | rama `feature/onboarding-v4-team`, commit `1480139` + árbol de trabajo (V4 sin commitear) | Modelo del caso (`src/onboarding-v4/model.js`), rutas (`server.js`), contexto (`context-*.js`), interfaz (`public/onboarding-v4/app.js`) |
| Servidor de producción (lectura) | servicio | Parcial | Contenedor `dashboardma-onboarding-v4`, 2026-12-02 | Política de importación Azure `project` con `agileNestCorp` (solo el modo; sin valores secretos) |
| Piloto SFA Rutas 2026 | documento | Si | `work/stories/2026-12-01-sfa-rutas-2026.md` y su dashboard | Caso real del flujo y formato del reporte/PDF |
| Hermes | base de conocimiento | No | `knowledge.hermes: disabled` | No consultada |

## 4. Hechos Y Supuestos

| Tipo | Enunciado | Fuente / base | Riesgo si es falso |
|---|---|---|---|
| Hecho | «＋ Nuevo requerimiento» crea un expediente solo con título (`POST /api/cases`), sin ticket Azure, en estado `draft` | `server.js` (ruta `/api/cases` POST), `model.js` `createCase` | - |
| Hecho | El vínculo con Azure no es un campo del caso: es una fuente `kind: azure` en `sourceSnapshots` con `root.id`, proyecto y organización | `model.js` acción `source-import` | - |
| Hecho | «Traer de Azure» (`/api/cases/import-azure`) busca si algún expediente ya tiene ese ticket como fuente; si lo encuentra, lo devuelve («Ya lo tienes») y si no, crea un expediente nuevo | `server.js` líneas de `import-azure` | - |
| Hecho | Agregar una fuente Azure a un caso con contenido (`source-import` no inicial) crea una **nueva versión funcional** y marca `sourceReconciliationRequired` | `model.js` rama `else` de `source-import` | - |
| Hecho | La aceptación funcional (`functional-decision: accept`) está atada a la versión y hash del funcional; una nueva versión deja la aceptación sin vigencia | `model.js` `currentDecision`, `accepted` | - |
| Hecho | Decide el aprobador funcional asignado (rol `reviewer`), que no puede ser el responsable ni el autor; la decisión `return` exige motivo y `accept` lo admite opcional | `model.js` `canDecide`, `functional-decision` | - |
| Hecho | El contexto acepta PDF, DOCX, XLSX, imágenes y URLs; el análisis y el enriquecimiento de Ecosistema no exigen ticket Azure | `context-extractor.js`, `context-routes.js`, `ecosystem-routes.js` | - |
| Hecho | «Actualizar fuente de Azure» (`/azure-refresh`) solo funciona si el caso ya tiene fuente Azure | `server.js` `/azure-refresh` | - |
| Hecho | La lectura Azure en producción usa la política `project` con el proyecto `agileNestCorp`; la conexión es de solo lectura | Inspección del contenedor (2026-12-02); `docs/onboarding-v4/deploy.md` | - |
| Hecho | Ya existe exportación del funcional en markdown y JSON (`/functional-export`), sin vista visual ni PDF | `server.js` | - |
| Hecho | Azure DevOps abre el formulario de un work item nuevo con campos precargados por URL (`/_workitems/create/{Tipo}?[System.Title]=…`); no crea nada hasta que la persona guarda | Enlace usado en el piloto SFA | - |
| Supuesto | La «aprobación del PO» que pidió el solicitante es la aceptación funcional existente, agregando una cita obligatoria | Ya registra quién y cuándo, con reglas de independencia | Medio: si se quiere una aprobación más ligera, cambian AC-06 y BR-08 (Q-02) |
| Supuesto | Vincular un ticket creado desde el propio expediente no debe invalidar la aprobación | El ticket nace con el contenido aprobado | Alto: sin esto, cada vinculación obliga a reconciliar y reaprobar (Q-01) |
| Supuesto | El PDF se genera con la impresión del navegador (hoja de estilos de impresión), sin agregar Chrome ni librerías al contenedor | La imagen V4 es Node Alpine sin navegador | Medio: si se exige PDF generado en servidor, se agrega una dependencia (Q-04) |
| Supuesto | El reporte y el PDF solo se ven dentro de V4 con SSO y los permisos de lectura actuales; no hay enlace público | Regla de privacidad; el dashboard del piloto también quedó tras SSO | Bajo |

## 5. Alcance

**Incluye:**

- **Marca «Descubrimiento»:** un expediente sin fuente Azure se identifica en «Mi trabajo»,
  «Equipo» y en su detalle como «Descubrimiento · sin Azure», con un filtro para verlos.
- **Enriquecimiento sin Azure:** se confirma, como regresión, que subir PDF/DOCX/XLSX/URL,
  analizar y enriquecer con Ecosistema funciona en estos expedientes (ya existe).
- **Vista «Reporte» del expediente:** resumen, preguntas bloqueantes, criterios y escenarios
  con su estado, fuentes y estado de aprobación, calculados del expediente.
- **PDF por audiencia:** Ejecutivos, Comercial, Técnico o Completo, desde la vista Reporte.
- **Aprobación con cita:** se usa la aceptación funcional existente y, en expedientes en
  Descubrimiento, la cita es obligatoria. Queda visible en el reporte.
- **«Pasar a Azure»** (solo con el expediente aceptado y sin Azure):
  - (1) «Crear en Azure» abre el formulario precargado de Azure DevOps en `agileNestCorp`;
  - (2) «Vincular ID» recibe el ID o el link, lee el ticket y lo vincula al mismo expediente.
- **Continuidad:** después de vincular, la guía «Mi siguiente paso» sigue el flujo normal y
  «Traer de Azure» con ese ID abre el mismo expediente.
- **Piloto:** SFA Rutas 2026 como prueba de usuario de punta a punta.

**No incluye:**

- Crear el ticket por API o escribir cualquier cosa en Azure (opción B). Requiere un token
  con escritura, un ADR y revisión de seguridad; queda como iniciativa futura.
- Comentarios o enlaces de vuelta en Azure hacia V4 (Q-07, diferida).
- Compartir el reporte fuera del SSO o con enlace público.
- Cambios al enriquecimiento de Ecosistema (historia `2026-12-02-onboarding-v4-ecosystem.md`)
  o al manejo de archivos (historia `2026-12-02-onboarding-v4-editar-eliminar.md`).
- Cotización o cifras comerciales generadas por IA dentro del PDF.
- Un estado «descartado en descubrimiento»; para eso se usa el borrado ya aprobado (Q-08).

## 6. Usuarios, Roles Y Permisos

| Rol | Que puede hacer | Que no puede hacer |
|---|---|---|
| Editor (responsable funcional) | Crear el expediente, subir documentos, enriquecer, abrir el reporte y el PDF, enviar a revisión, «Crear en Azure», «Vincular ID» | Aprobar su propio expediente; vincular antes de la aceptación |
| Aprobador funcional (rol reviewer asignado) | Aceptar con cita o devolver con motivo; abrir el reporte y el PDF | Aprobar si es el responsable o el autor (regla actual) |
| Coordinador | Lo que hoy puede (asignaciones); abrir el reporte | Saltarse la aprobación para vincular |
| Persona con acceso V4 sin rol editor | Ver el expediente, el reporte y el PDF según los permisos actuales | Crear en Azure, vincular, editar |
| Sin sesión | Nada: redirección al login | Ver el reporte o el PDF |

## 7. Flujos

**Flujo principal:**

1. El editor crea «＋ Nuevo requerimiento». El expediente aparece como «Descubrimiento · sin
   Azure».
2. Sube los documentos al contexto (PDF, DOCX) y ejecuta el análisis y el enriquecimiento
   (funcionalidad existente).
3. Abre **Reporte**, revisa y descarga el **PDF** para la audiencia que necesite
   (Ejecutivos, Comercial o Técnico) y lo comparte con quien tenga acceso a V4.
4. Envía el funcional a revisión. El aprobador lo **acepta con una cita**.
5. Aparece el panel **«Pasar a Azure»**. El editor pulsa **«Crear en Azure»** y se abre el
   formulario precargado de Azure DevOps en una pestaña nueva. La persona revisa, guarda y
   copia el ID.
6. En V4 escribe el ID o pega el link en **«Vincular ID»**. V4 muestra «Título · #ID ·
   proyecto» y pide confirmación.
7. Al confirmar, el mismo expediente queda vinculado: pierde la marca Descubrimiento, la
   auditoría registra quién, cuándo y el ID, y la guía sugiere el siguiente paso de
   enriquecimiento.

**Flujos alternos y de error:**

- FA-01: el expediente no está aceptado. El panel «Pasar a Azure» no aparece y la API de
  vincular responde 409 «Primero se aprueba el análisis».
- FA-02: el ID ya está vinculado a otro expediente. Se rechaza con «Ese ticket ya está en «‹título›»:
  abrir» y el expediente actual no cambia.
- FA-03: el ID es de otro proyecto o no existe. Se rechaza con un mensaje claro y nada cambia.
- FA-04: la lectura de Azure no está disponible. Se responde 503 con «No se puede leer Azure
  ahora; intenta más tarde» y nada cambia.
- FA-05: alguien usa «Traer de Azure» con un ID ya vinculado a un expediente que vino de
  Descubrimiento. La guía dice «Ya lo tienes: abrir» (comportamiento existente).
- FA-06: la misma solicitud de vincular se repite (doble clic o reintento de red). Se
  devuelve el mismo resultado sin duplicar la fuente ni la auditoría.
- FA-07: el expediente se devuelve en revisión. «Pasar a Azure» desaparece hasta una nueva
  aceptación.

## 8. Reglas De Negocio

| ID | Regla | Fuente | Ejemplo |
|---|---|---|---|
| BR-01 | Un expediente está «en Descubrimiento» si no tiene ninguna fuente Azure; es un estado derivado, no un campo editable | Hecho: el vínculo Azure es una fuente | CASE-A sin fuente → Descubrimiento; CASE-B con #777 → no |
| BR-02 | «Pasar a Azure» (crear y vincular) solo está disponible si el expediente está aceptado y vigente y no tiene fuente Azure | Propuesta (opción A) | CASE-C en revisión → sin panel |
| BR-03 | «Crear en Azure» solo abre un formulario precargado; V4 no crea ni modifica nada en Azure | Opción A elegida por el solicitante | Al pulsarlo no hay llamada de escritura |
| BR-04 | Solo se vinculan tickets del proyecto configurado (`agileNestCorp`) que la conexión de lectura pueda leer | Hecho: política `project` | #4040 de otro proyecto → rechazo |
| BR-05 | Un ticket se vincula a un solo expediente; si ya está en otro, se rechaza y se ofrece abrir el existente | Regla actual de «Traer de Azure» | #777 ya está en CASE-B |
| BR-06 | Vincular conserva el mismo expediente (id, historial, fuentes, preguntas, decisiones) y deja auditoría con quién, cuándo e ID | Pedido: «vincula ese mismo expediente… conservando historial» | CASE-A conserva su id y sus 2 documentos |
| BR-07 | Vincular es idempotente por solicitud (`clientRequestId`) | Patrón existente de V4 | Reintento → mismo resultado |
| BR-08 | En un expediente en Descubrimiento, aceptar exige una cita de aprobación (texto); devolver sigue exigiendo motivo | Pedido: «quién, cuándo, cita» (Q-02) | Aceptar sin cita → rechazo |
| BR-09 | El reporte y el PDF solo muestran datos del expediente; lo que falta se indica como «Sin información» y no se generan cifras | Regla «no inventar datos» | Sin criterios → «Sin información» |
| BR-10 | Solo un editor crea el enlace y vincula; solo el aprobador asignado decide (regla actual) | Roles existentes | Persona sin rol editor → 403 |

## 9. Diseno

**Estado del diseno:** Aprobado
**Fuente del diseno:** wireframe propuesto en este documento. El reporte y el PDF del
piloto SFA (`work/features/2026-12-01-sfa-rutas-2026/dashboard/`) sirven de referencia
visual y de contenido.

| Pantalla / componente | Existe en el diseno | Estados cubiertos (carga, vacio, error, exito) | Observaciones |
|---|---|---|---|
| Etiqueta y filtro «Descubrimiento · sin Azure» en listas y detalle | No | vacío (sin expedientes), éxito | Wireframe W-1 |
| Vista Reporte del expediente | Parcial (piloto) | carga, vacío por sección, éxito | Wireframe W-2 |
| PDF por audiencia | Parcial (piloto) | éxito; error de impresión del navegador | Wireframe W-3 |
| Aceptación con cita | No (diálogo actual sin cita) | error de validación, éxito | Wireframe W-4 |
| Panel «Pasar a Azure» y diálogo «Vincular ID» | No | carga (leyendo Azure), error (FA-02/03/04), éxito | Wireframe W-5 |

**W-1 Listas y detalle.** En «Mi trabajo» y «Equipo», cada fila de un expediente sin fuente
Azure muestra la etiqueta «Descubrimiento · sin Azure» junto al título. En la fila de
filtros se agrega el chip «Sin Azure». En el detalle, la misma etiqueta aparece junto al
estado.

**W-2 Reporte.** Nueva pestaña **Reporte** en el expediente. Contenido:
- Encabezado con título, estado del flujo, versión funcional y aprobación (quién, cuándo y
  cita, o «Pendiente»).
- Indicadores: preguntas bloqueantes abiertas, criterios aceptados de N, escenarios de N y
  fuentes.
- Secciones «Necesidad», «Preguntas bloqueantes», «Criterios y escenarios», «Fuentes» y
  «Artefactos de Ecosistema» (si existen).
- Botón **«⤓ PDF»** con selector de audiencia.
- Una sección sin datos muestra «Sin información».

**W-3 PDF.** Usa la impresión del navegador con hoja de estilos de impresión (Q-04).
- **Ejecutivos:** resumen, estado, decisiones bloqueantes y aprobación.
- **Comercial:** alcance (necesidad y listas funcionales), preguntas para el cliente y
  supuestos.
- **Técnico:** criterios, escenarios, fuentes y artefactos de Ecosistema.
- **Completo:** las tres audiencias.
- Pie de página con título del expediente, versión funcional y fecha de generación.

**W-4 Aceptación.** En expedientes en Descubrimiento, el diálogo de «Aceptar» agrega el
campo obligatorio **«Cita de aprobación»**, con ayuda: «Escribe la decisión tal como la
diste, p. ej. "apruebo el análisis para pasarlo a Azure"». Sin texto, el botón muestra
«Escribe la cita de aprobación».

**W-5 Pasar a Azure.** Panel visible solo si BR-02 se cumple. Tiene dos pasos numerados:
1. **«Crear en Azure»** con selector de tipo (Q-03; por defecto Epic). Abre una pestaña
   nueva con el formulario de `MobileappsAmerica/agileNestCorp` precargado con título,
   descripción (necesidad, resumen y enlace al expediente V4) y etiqueta «Descubrimiento
   V4». El texto de ayuda dice «Guarda el ticket en Azure y copia su ID».
2. **«Vincular ID»** con un campo «ID o link del ticket».
   - Al escribirlo muestra la tarjeta «Título · #ID · proyecto», o el error de FA-02/03/04.
   - El botón **«Vincular a este expediente»** pide confirmación: «Este expediente quedará
     vinculado al ticket #ID. No se crea otro expediente».
   - Al terminar: «Listo. Siguiente paso: …» (texto de la guía).

## 10. Datos, Contratos E Integraciones

| Elemento | Tipo | Cambio esperado | Responsable |
|---|---|---|---|
| Vista del caso (`GET /api/cases`, `GET /api/cases/:id`) | cambio | Exponer `discovery: true/false` derivado (BR-01) para listas, filtro y detalle | Backend V4 |
| `POST /api/cases/:id/azure-link` (nombre propuesto) | nuevo | Entrada `{clientRequestId, workItemId}`. Valida aceptación vigente (BR-02), proyecto (BR-04), unicidad (BR-05) e idempotencia (BR-07). Agrega la fuente Azure al mismo caso y registra la auditoría `source.link-discovery`. Errores 403, 409 (no aceptado o ya vinculado), 400 (ID inválido u otro proyecto) y 503 (Azure no disponible) | Backend V4 |
| Acción `source-import` / versión funcional | cambio | Según Q-01: vincular desde Descubrimiento no crea nueva versión funcional ni exige reconciliación | Backend V4 (requiere ADR) |
| `functional-decision: accept` | cambio | Cita obligatoria si el caso está en Descubrimiento (BR-08); se guarda en la decisión | Backend V4 |
| `GET /api/cases/:id/report` (nombre propuesto) | nuevo | Datos agregados del reporte (solo lectura, mismos permisos que el detalle) | Backend V4 |
| Enlace de creación de Azure DevOps | lectura (URL) | Se arma en el cliente o el servidor con título, descripción y etiqueta; sin llamadas de escritura | Frontend V4 |
| Lectura de work item Azure | lectura (existente) | Se reutiliza el lector de `import-azure` / `azure-refresh` | Backend V4 |
| Interfaz V4 (`public/onboarding-v4/`) | cambio | Etiqueta y filtro, pestaña Reporte, PDF con estilos de impresión, cita en aceptación, panel «Pasar a Azure» | Frontend V4 |

## 11. Criterios De Aceptacion

| ID | Origen | Criterio (Dado / Cuando / Entonces) | Tipo | Estado PO | Comentario PO |
|---|---|---|---|---|---|
| AC-01 | Propuesto IA | Dado un expediente creado con «＋ Nuevo requerimiento» y sin fuente Azure, cuando aparece en «Mi trabajo» o «Equipo», entonces muestra la etiqueta «Descubrimiento · sin Azure» y el filtro «Sin Azure» lo incluye; un expediente con ticket no la muestra ni aparece en ese filtro | positivo | Aceptado | Aprobado con lo recomendado (2026-12-02) |
| AC-02 | Propuesto IA | Dado un expediente en Descubrimiento con un PDF y un DOCX en el contexto, cuando el editor ejecuta el análisis y el enriquecimiento de Ecosistema, entonces se completan igual que en un expediente importado de Azure, sin error por falta de ticket | regresion | Aceptado | Aprobado con lo recomendado (2026-12-02) |
| AC-03 | Propuesto IA | Dado un expediente con necesidad, preguntas y criterios, cuando se abre la pestaña Reporte, entonces muestra estado, aprobación, preguntas bloqueantes abiertas, criterios y escenarios con su estado y fuentes, con los mismos valores del expediente; una sección sin datos muestra «Sin información» | positivo | Aceptado | Aprobado con lo recomendado (2026-12-02) |
| AC-04 | Propuesto IA | Dado el Reporte abierto, cuando se elige «PDF» con la audiencia Ejecutivos, Comercial, Técnico o Completo, entonces el documento impreso contiene solo las secciones de esa audiencia y un pie con título, versión funcional y fecha | positivo | Aceptado | Aprobado con lo recomendado (2026-12-02) |
| AC-05 | Propuesto IA | Dado una persona sin sesión, cuando abre la URL del Reporte o pide su API, entonces es redirigida al login (o recibe 401 en la API) y no ve contenido | negativo | Aceptado | Aprobado con lo recomendado (2026-12-02) |
| AC-06 | Propuesto IA | Dado un expediente en Descubrimiento en revisión, cuando el aprobador acepta sin cita, entonces se rechaza con «Escribe la cita de aprobación»; y cuando acepta con cita, entonces quedan registrados aprobador, fecha y texto, visibles en el Reporte | negativo | Aceptado | Aprobado con lo recomendado (2026-12-02) |
| AC-07 | Propuesto IA | Dado un expediente en Descubrimiento no aceptado (borrador, en revisión o devuelto), entonces no se muestra «Pasar a Azure» y la API de vincular responde 409 sin cambiar el expediente | negativo | Aceptado | Aprobado con lo recomendado (2026-12-02) |
| AC-08 | Propuesto IA | Dado un expediente aceptado y sin Azure, cuando el editor pulsa «Crear en Azure», entonces se abre en una pestaña nueva el formulario de Azure DevOps de `MobileappsAmerica/agileNestCorp` del tipo elegido, con título igual al del expediente y una descripción que incluye la necesidad y el enlace al expediente V4; V4 no hace ninguna llamada de escritura a Azure | positivo | Aceptado | Aprobado con lo recomendado (2026-12-02) |
| AC-09 | Propuesto IA | Dado un ticket del proyecto `agileNestCorp` sin vincular, cuando el editor escribe su ID (o pega su link) en «Vincular ID» y confirma, entonces el mismo expediente (mismo id, historial y fuentes previas) queda vinculado, deja de estar en Descubrimiento y la auditoría registra actor, fecha e ID | positivo | Aceptado | Aprobado con lo recomendado (2026-12-02) |
| AC-10 | Propuesto IA | Dado un ticket ya vinculado al expediente B, cuando se intenta vincular al expediente A, entonces se rechaza con un mensaje que nombra B y ofrece abrirlo, y A no cambia | negativo | Aceptado | Aprobado con lo recomendado (2026-12-02) |
| AC-11 | Propuesto IA | Dado un ID de otro proyecto o inexistente, cuando se intenta vincular, entonces se rechaza con un mensaje claro y el expediente no cambia; y dado que Azure no está disponible, entonces responde «No se puede leer Azure ahora» sin cambios | negativo | Aceptado | Aprobado con lo recomendado (2026-12-02) |
| AC-12 | Propuesto IA | Dado un expediente vinculado desde Descubrimiento al ticket N, cuando alguien usa «Traer de Azure» con N, entonces la guía responde «Ya lo tienes: abrir», abre ese mismo expediente y no crea otro | regresion | Aceptado | Aprobado con lo recomendado (2026-12-02) |
| AC-13 | Propuesto IA | Dado una solicitud de vincular ya procesada, cuando se repite con el mismo `clientRequestId`, entonces devuelve el mismo resultado sin duplicar la fuente ni la auditoría; y con el mismo id pero otro ticket, responde 409 | borde | Aceptado | Aprobado con lo recomendado (2026-12-02) |
| AC-14 | Propuesto IA | Dado un expediente aceptado y luego vinculado, entonces su aceptación sigue vigente (no se crea versión funcional nueva ni reconciliación) y «Actualizar fuente de Azure» queda disponible — sujeto a Q-01 | borde | Aceptado | Aprobado con lo recomendado (2026-12-02) |
| AC-15 | Propuesto IA | Dado un expediente recién vinculado, cuando se abre «Mi siguiente paso», entonces la guía sugiere el siguiente paso normal de enriquecimiento y no vuelve a ofrecer «Pasar a Azure» | positivo | Aceptado | Aprobado con lo recomendado (2026-12-02) |
| AC-16 | Propuesto IA | Dado una persona sin rol editor, entonces no ve «Crear en Azure» ni «Vincular ID» y la API de vincular responde 403 | negativo | Aceptado | Aprobado con lo recomendado (2026-12-02) |

## 12. Escenarios De Prueba (Funcionales Y De Usuario)

| ID | AC cubiertos | Tipo | Precondicion | Pasos | Resultado esperado | Datos | Nivel de prueba | Origen | Estado PO |
|---|---|---|---|---|---|---|---|---|---|
| ESC-01 | AC-01 | positivo | CASE-A sin Azure y CASE-B con #777 | 1. Abrir «Mi trabajo» 2. Activar filtro «Sin Azure» | CASE-A con etiqueta y en el filtro; CASE-B sin etiqueta y fuera del filtro | DS-01, DS-02 | integration | Propuesto IA | Aceptado |
| ESC-02 | AC-02 | regresion | CASE-A con requisitos.pdf e info-comercial.docx | 1. Analizar contexto 2. Ejecutar enriquecimiento Ecosistema | Ambos terminan sin error de ticket; fragmentos de pdf-page y docx-paragraph presentes | DS-02, DS-04 | integration | Propuesto IA | Aceptado |
| ESC-03 | AC-03 | positivo | CASE-A con 3 preguntas (2 bloqueantes abiertas), 4 criterios (1 aceptado) | 1. Abrir pestaña Reporte | Indicadores: 2 bloqueantes, 1 de 4 criterios; sección sin artefactos dice «Sin información» | DS-02 | e2e | Propuesto IA | Aceptado |
| ESC-04 | AC-04 | positivo | Reporte de CASE-A abierto | 1. PDF → Ejecutivos 2. PDF → Técnico | Ejecutivos sin tabla de criterios; Técnico con criterios y fuentes; pie con título, «Funcional v3» y fecha | DS-02 | e2e | Propuesto IA | Aceptado |
| ESC-05 | AC-05 | negativo | Sin sesión | 1. GET de la URL del Reporte 2. GET de la API del reporte | 1: redirección al login; 2: 401 JSON; sin datos del expediente | DS-01 | integration | Propuesto IA | Aceptado |
| ESC-06 | AC-06 | negativo | CASE-C en revisión; aprobador beto.revisor | 1. Aceptar sin cita 2. Aceptar con «apruebo el análisis para pasarlo a Azure» | 1: rechazo con «Escribe la cita de aprobación»; 2: aceptado, con aprobador, fecha y cita visibles en el Reporte | DS-01, DS-02 | integration | Propuesto IA | Aceptado |
| ESC-07 | AC-07 | negativo | CASE-C en revisión (no aceptado) | 1. Abrir detalle 2. POST vincular #12345 | Sin panel «Pasar a Azure»; API 409; CASE-C sin cambios | DS-02, DS-03 | integration | Propuesto IA | Aceptado |
| ESC-08 | AC-08 | positivo | CASE-A aceptado, sin Azure | 1. «Crear en Azure» con tipo Epic | Se abre la URL de DS-05; ninguna llamada de escritura a Azure registrada | DS-02, DS-05 | e2e | Propuesto IA | Aceptado |
| ESC-09 | AC-09 | positivo | CASE-A aceptado; #12345 existe sin vincular | 1. Escribir 12345 2. Ver tarjeta 3. Confirmar | Tarjeta «Portal de autoservicio · #12345 · agileNestCorp»; CASE-A mismo id con fuente Azure #12345; sin etiqueta Descubrimiento; auditoría `source.link-discovery` con ana.editor | DS-01, DS-02, DS-03 | integration | Propuesto IA | Aceptado |
| ESC-10 | AC-10 | negativo | #777 vinculado a CASE-B | 1. En CASE-A vincular 777 | 409 con «Ese ticket ya está en «Integración de pagos»: abrir»; CASE-A sin cambios | DS-02, DS-03 | integration | Propuesto IA | Aceptado |
| ESC-11 | AC-11 | negativo | #4040 de otro proyecto; #999999 inexistente; Azure apagado | 1. Vincular 4040 2. Vincular 999999 3. Apagar lectura Azure y vincular 12345 | 1 y 2: 400 con mensaje claro; 3: 503 «No se puede leer Azure ahora»; CASE-A sin cambios en los tres | DS-03 | integration | Propuesto IA | Aceptado |
| ESC-12 | AC-12 | regresion | CASE-A vinculado a #12345 | 1. «Traer de Azure» con 12345 | «Ya lo tienes: abrir» → CASE-A; total de expedientes sin cambio | DS-02, DS-03 | integration | Propuesto IA | Aceptado |
| ESC-13 | AC-13 | borde | Vinculación de CASE-A procesada con req-001 | 1. Repetir req-001 con 12345 2. Repetir req-001 con 777 | 1: mismo resultado, 1 sola fuente y 1 auditoría; 2: 409 | DS-02, DS-03 | integration | Propuesto IA | Aceptado |
| ESC-14 | AC-14 | borde | CASE-A aceptado en Funcional v3 | 1. Vincular 12345 2. Consultar estado | Sigue «accepted» en Funcional v3; `sourceReconciliationRequired` falso; «Actualizar fuente de Azure» visible | DS-02, DS-03 | integration | Propuesto IA | Aceptado |
| ESC-15 | AC-15 | positivo | CASE-A recién vinculado | 1. Abrir «Mi siguiente paso» | Sugiere el siguiente paso de enriquecimiento; no aparece «Pasar a Azure» | DS-02 | e2e | Propuesto IA | Aceptado |
| ESC-16 | AC-16 | negativo | carla.lectora sin rol editor | 1. Abrir CASE-A aceptado 2. POST vincular | Sin botones de Azure; API 403 | DS-01, DS-02 | integration | Propuesto IA | Aceptado |
| ESC-17 | AC-01, AC-03, AC-04, AC-06, AC-08, AC-09, AC-15 | positivo | V4 publicado; piloto SFA Rutas 2026 con sus dos documentos | Crear expediente → subir documentos → enriquecer → Reporte → PDF Ejecutivos → enviar a revisión → aceptar con cita → Crear en Azure → guardar ticket → Vincular ID → Mi siguiente paso | Un solo expediente con historial continuo, ticket vinculado y guía en el paso de enriquecimiento | DS-06 | UAT manual | Propuesto IA | Aceptado |

## 13. Datos De Prueba

| ID | Descripcion | Origen | Registros | Por que aplica (regla / AC) | Validado PO | Comentario PO |
|---|---|---|---|---|---|---|
| DS-01 | Personas y roles | Simulado IA | 4 | BR-10, AC-05, AC-06, AC-16 | Si | |
| DS-02 | Expedientes de prueba | Simulado IA | 3 | BR-01, BR-02, BR-05, BR-06, AC-01..AC-16 | Si | |
| DS-03 | Tickets Azure simulados (doble del lector) | Simulado IA | 4 | BR-04, BR-05, AC-09..AC-13 | Si | |
| DS-04 | Documentos de contexto | Simulado IA | 2 | AC-02 | Si | |
| DS-05 | Enlace precargado esperado para CASE-A | Simulado IA | 1 | BR-03, AC-08 | Si | |
| DS-06 | Piloto SFA Rutas 2026 (documentos del cliente, anonimizado en el expediente) | Proporcionado PO | 1 | ESC-17 | Si | Solo en UAT; no se usa en pruebas automatizadas |

### DS-01 - Personas y roles

| Persona | Roles | Asignación en DS-02 | Nota |
|---|---|---|---|
| ana.editor | editor | Responsable funcional de CASE-A y CASE-C | Crea, sube, crea en Azure, vincula |
| beto.revisor | reviewer | Aprobador funcional de CASE-A y CASE-C | Distinto del responsable y autor (regla actual) |
| carla.lectora | (sin editor) | — | AC-16 |
| dario.coord | coordinator | — | Puede abrir el reporte; no salta la aprobación |

### DS-02 - Expedientes

| Caso | Título | Fuente Azure | Estado | Funcional | Contenido | Nota |
|---|---|---|---|---|---|---|
| CASE-A | Portal de autoservicio | ninguna | accepted (cita: «apruebo el análisis para pasarlo a Azure») | v3 | 3 preguntas (2 bloqueantes abiertas), 4 criterios (1 aceptado), 2 escenarios, 2 documentos | Camino feliz y ESC-03 |
| CASE-B | Integración de pagos | #777 (agileNestCorp) | in-review | v1 | importado de Azure | Ticket ya vinculado (BR-05) |
| CASE-C | Alertas de inventario | ninguna | in-review | v2 | 1 criterio | No aceptado (BR-02) |

### DS-03 - Tickets Azure simulados

| ID | Proyecto | Título | Tipo | Estado de vínculo | Resultado esperado al vincular a CASE-A |
|---|---|---|---|---|---|
| 12345 | agileNestCorp | Portal de autoservicio | Epic | sin vincular | vincula (ESC-09) |
| 777 | agileNestCorp | Integración de pagos | Feature | vinculado a CASE-B | 409 ya vinculado (ESC-10) |
| 4040 | OtroProyecto | Migración de datos | Epic | — | 400 otro proyecto (ESC-11) |
| 999999 | — | — | — | no existe | 400 no encontrado (ESC-11) |

### DS-04 - Documentos de contexto

| Archivo | Tipo | Tamaño | Contenido simulado | Nota |
|---|---|---|---|---|
| requisitos.pdf | application/pdf | 2 páginas | Lista de 5 funciones del portal | Fragmentos `pdf-page` |
| info-comercial.docx | DOCX | 3 párrafos y 1 tabla | Objetivos y volumen de usuarios | Fragmentos `docx-paragraph` y `docx-table` |

### DS-05 - Enlace precargado esperado (CASE-A, tipo Epic)

| Parte | Valor esperado | Nota |
|---|---|---|
| Base | `https://dev.azure.com/MobileappsAmerica/agileNestCorp/_workitems/create/Epic` | Proyecto configurado (BR-04) |
| `[System.Title]` | `Portal de autoservicio` | Título del expediente |
| `[System.Description]` | Contiene la necesidad de CASE-A y la URL `https://iamobilityappsinc.com/dashboard/onboarding-v4/#case/{id de CASE-A}` | Enlace de vuelta al expediente |
| `[System.Tags]` | `Descubrimiento V4` | Identifica el origen |
| Escritura en Azure | ninguna | BR-03 |

## 14. Mapa De Cobertura

| AC | Escenarios | Datos | Estado |
|---|---|---|---|
| AC-01 | ESC-01, ESC-17 | DS-01, DS-02 | cubierto |
| AC-02 | ESC-02 | DS-02, DS-04 | cubierto |
| AC-03 | ESC-03, ESC-17 | DS-02 | cubierto |
| AC-04 | ESC-04, ESC-17 | DS-02 | cubierto |
| AC-05 | ESC-05 | DS-01 | cubierto |
| AC-06 | ESC-06, ESC-17 | DS-01, DS-02 | cubierto |
| AC-07 | ESC-07 | DS-02, DS-03 | cubierto |
| AC-08 | ESC-08, ESC-17 | DS-02, DS-05 | cubierto |
| AC-09 | ESC-09, ESC-17 | DS-01, DS-02, DS-03 | cubierto |
| AC-10 | ESC-10 | DS-02, DS-03 | cubierto |
| AC-11 | ESC-11 | DS-03 | cubierto |
| AC-12 | ESC-12 | DS-02, DS-03 | cubierto |
| AC-13 | ESC-13 | DS-02, DS-03 | cubierto |
| AC-14 | ESC-14 | DS-02, DS-03 | cubierto |
| AC-15 | ESC-15, ESC-17 | DS-02 | cubierto |
| AC-16 | ESC-16 | DS-01, DS-02 | cubierto |

## 15. Requisitos No Funcionales

| ID | Atributo | Requisito medible |
|---|---|---|
| NFR-01 | Rendimiento | El Reporte de un expediente con 50 criterios, 50 escenarios y 30 preguntas carga en menos de 2 s en el servidor publicado |
| NFR-02 | Integración | Ninguna llamada de escritura a Azure en todo el flujo (verificable con el doble del lector y revisión de código) |
| NFR-03 | Auditoría | Toda vinculación y toda aceptación con cita quedan en la auditoría del expediente con actor, fecha y versión |
| NFR-04 | Accesibilidad | Panel «Pasar a Azure», diálogo «Vincular ID» y selector de PDF operables con teclado y con etiquetas accesibles; el foco vuelve al disparador al cerrar |
| NFR-05 | Privacidad | Reporte y PDF solo tras SSO, con los permisos de lectura actuales; sin enlaces públicos ni caché pública (`cache-control: private, no-store`) |
| NFR-06 | Concurrencia | Dos vinculaciones simultáneas del mismo ticket a expedientes distintos terminan con exactamente un vínculo; la otra recibe 409 (escrituras serializadas por el store) |

## 16. Seguridad, Privacidad Y Casos Borde

- **Datos sensibles involucrados:** documentos de clientes en el contexto, y en el reporte
  y el PDF. El enlace precargado lleva título y necesidad en la URL hacia Azure, el mismo
  tenant corporativo.
- **Permisos y abuso:**
  - Vincular solo lo hace un editor con acceso al expediente; el servidor valida rol,
    aceptación vigente y proyecto.
  - No se acepta un ID que el lector de Azure no pueda leer.
  - Un usuario no puede vincular un ticket ajeno a su proyecto ni «robar» un ticket ya
    vinculado (BR-05).
- **Casos borde:**
  - Doble clic o reintento (BR-07).
  - Dos editores vinculan a la vez (NFR-06).
  - El expediente se devuelve después de aceptado (FA-07).
  - El ticket se borra en Azure después de vincular: «Actualizar fuente» informa el error
    actual.
  - El link es de otra organización o tiene un formato inválido.
  - La descripción es muy larga para la URL; se recorta la necesidad y se conserva el
    enlace al expediente.
  - El PDF se genera con el expediente sin datos.
- **Mensajes de error al usuario:** siempre causa y acción, por ejemplo:
  - «Primero se aprueba el análisis».
  - «Ese ticket ya está en «‹título›»: abrir».
  - «El ticket no pertenece al proyecto configurado».
  - «No se puede leer Azure ahora; intenta más tarde».
  - «Escribe la cita de aprobación».

## 17. Puntos Abiertos

| ID | Tipo | Categoria | Pregunta o supuesto | Recomendacion IA | Impacto si se decide mal | Bloquea | Para quien | Respuesta / decision | Estado |
|---|---|---|---|---|---|---|---|---|---|
| Q-01 | Pregunta | Datos / reglas | Hoy, traer Azure a un expediente con contenido crea una nueva versión funcional y exige reconciliación, lo que deja sin vigencia la aprobación. Al vincular desde Descubrimiento, ¿se conserva la aprobación? | Sí: vincular desde Descubrimiento registra el ticket como referencia de origen, sin nueva versión funcional ni reconciliación, porque el ticket nace del contenido aprobado. Un «Actualizar fuente de Azure» posterior sigue la regla normal. Se documenta en un ADR | Si no se conserva, cada vinculación obliga a reconciliar y reaprobar, y el flujo pierde sentido | Si | PO | Aprobada la recomendación: vincular desde Descubrimiento conserva la aprobación, sin nueva versión funcional ni reconciliación; azure-refresh posterior sigue la regla normal; ADR en CP2 | Respondida |
| Q-02 | Pregunta | Alcance / reglas | ¿La aprobación para pasar a Azure es la aceptación funcional existente (aprobador `reviewer` independiente, con criterios y escenarios completos) más una cita obligatoria, o una aprobación más ligera solo del análisis? | Usar la aceptación existente más la cita obligatoria (BR-08): no inventa otro flujo y ya registra quién y cuándo con independencia | Una aprobación paralela duplica reglas y confunde el estado del expediente | Si | PO | Aprobada la recomendación: aceptación funcional existente + cita obligatoria (BR-08) | Respondida |
| Q-03 | Supuesto | Integración | Tipo de work item en el formulario: selector Epic, Feature o User Story, con Epic por defecto | Selector con Epic por defecto, igual que en el piloto SFA | Tipo equivocado en el backlog; se corrige a mano en Azure | No | PO | Validado: selector Epic/Feature/User Story, Epic por defecto | Validado |
| Q-04 | Pregunta | Técnica | ¿El PDF se genera con la impresión del navegador (estilos de impresión) o en el servidor? | Navegador: no agrega Chrome ni librerías a la imagen V4 (agregar una dependencia escalaría el alcance), y el piloto ya demostró el formato | La generación en servidor agrega dependencia, tamaño de imagen y superficie | Si | PO | Aprobada la recomendación: PDF con impresión del navegador (estilos de impresión), sin dependencias nuevas | Respondida |
| Q-05 | Supuesto | Privacidad | El Reporte y el PDF solo se ven en V4 con SSO y los permisos actuales; no hay enlace público | Mantener SSO | Exposición de datos del cliente | No | PO | Validado: solo con SSO y permisos actuales | Validado |
| Q-06 | Supuesto | Contenido | El contenido por audiencia sale solo de datos del expediente; lo que falta se indica «Sin información» y no se generan cifras ni cotización | Mantener (BR-09) | Cifras inventadas en documentos para el cliente | No | PO | Validado: solo datos del expediente; «Sin información» si falta | Validado |
| Q-07 | Diferida | Integración | ¿V4 debe escribir de vuelta en Azure al vincular (comentario o enlace al expediente)? | No en esta historia: Azure sigue de solo lectura y el enlace a V4 va en la descripción precargada | Requiere escritura en Azure (opción B) | No | PO | | Diferida |
| Q-08 | Diferida | Alcance | ¿Hace falta un estado «descartado en descubrimiento» para análisis que nunca van a Azure? | No por ahora: se usa el borrado ya aprobado en la historia de editar y eliminar | Expedientes muertos en la lista «Sin Azure» | No | PO | | Diferida |
| Q-09 | Supuesto | UAT | El piloto SFA Rutas 2026 se carga en V4 como expediente manual con sus dos documentos para la prueba de usuario | Sí, en producción con el login corporativo | Sin prueba real del flujo completo | No | PO | Validado: piloto SFA en producción con login corporativo | Validado |

## 18. Dependencias Y Riesgos

| Tipo | Descripcion | Mitigacion | Responsable |
|---|---|---|---|
| Dependencia | Historia `2026-12-02-onboarding-v4-ecosystem.md` (LISTA): artefactos de Ecosistema que el Reporte muestra | Si no están implementados, el Reporte muestra «Sin información» en esa sección | Backend V4 |
| Dependencia | Guía «Mi siguiente paso» y «Traer de Azure» (publicadas): AC-12 y AC-15 dependen de su detección de duplicados | Pruebas de regresión ESC-12 y ESC-15 | Frontend V4 |
| Dependencia | Conexión de lectura Azure con política `project` y `agileNestCorp` | AC-11 cubre su indisponibilidad | Operación |
| Riesgo | Cambiar la regla de versión funcional al vincular (Q-01) afecta la trazabilidad de fuentes | ADR + pruebas que fijen que `azure-refresh` sigue con su regla actual | Arquitectura |
| Riesgo | La URL precargada supera el límite práctico de longitud | Recortar la necesidad y conservar siempre título y enlace al expediente | Frontend V4 |
| Riesgo | Diferencias de impresión entre navegadores en el PDF | Estilos de impresión probados en Chrome y Edge; Safari como mejor esfuerzo | Frontend V4 |

## 19. Estrategia De Pruebas TDD

| Escenario | Prueba automatizada prevista | Nivel | Datos (fixture) |
|---|---|---|---|
| ESC-01 | `case_view_marks_discovery_when_no_azure_source` | integration | DS-01, DS-02 |
| ESC-02 | `discovery_case_context_and_ecosystem_work_without_ticket` | integration | DS-02, DS-04 |
| ESC-03 | `report_aggregates_case_data_and_marks_missing_sections` | e2e | DS-02 |
| ESC-04 | `report_print_view_filters_sections_by_audience` | e2e | DS-02 |
| ESC-05 | `report_requires_session` | integration | DS-01 |
| ESC-06 | `discovery_accept_requires_approval_quote` | integration | DS-01, DS-02 |
| ESC-07 | `azure_link_rejected_until_case_accepted` | integration | DS-02, DS-03 |
| ESC-08 | `azure_create_link_prefills_title_description_and_tag` | e2e | DS-02, DS-05 |
| ESC-09 | `azure_link_attaches_ticket_to_same_case_with_audit` | integration | DS-01, DS-02, DS-03 |
| ESC-10 | `azure_link_rejects_ticket_linked_to_other_case` | integration | DS-02, DS-03 |
| ESC-11 | `azure_link_rejects_foreign_missing_or_unavailable` | integration | DS-03 |
| ESC-12 | `import_azure_returns_case_linked_from_discovery` | integration | DS-02, DS-03 |
| ESC-13 | `azure_link_is_idempotent_per_request` | integration | DS-02, DS-03 |
| ESC-14 | `azure_link_keeps_acceptance_without_reconciliation` | integration | DS-02, DS-03 |
| ESC-15 | `guide_after_link_suggests_enrichment_step` | e2e | DS-02 |
| ESC-16 | `azure_link_forbidden_without_editor_role` | integration | DS-01, DS-02 |

Comando: `npm run test:v4` (perfil local). Lector Azure con doble en pruebas; sin llamadas
reales.

## 20. Documentacion A Producir

- [ ] Guía de usuario V4 (`docs/onboarding-v4/wiki/user-guide.md`): sección «Analizar antes de Azure».
- [ ] Manual (`docs/onboarding-v4/wiki/user-manual.md`): Reporte, PDF por audiencia, aprobación con cita, Pasar a Azure.
- [ ] ADR sobre la vinculación desde Descubrimiento sin nueva versión funcional (Q-01).
- [ ] Notas de versión de V4.

## 21. Carril Recomendado

- **Carril:** Contrato CP0-CP5
- **Razon:**
  - Crea contratos nuevos en la API de V4 (vincular y reporte).
  - Cambia una regla de datos del modelo (versión funcional al vincular), que amerita ADR.
  - Toca backend e interfaz de V4.
  - Toca la integración con Azure, aunque solo en lectura.
- **Estimacion gruesa:** M (≈ 4–6 días con IA y harness, sin contar decisiones del PO).
- **Siguiente paso:** con la historia LISTA, `/intake` → feature
  `work/features/2026-12-02-onboarding-v4-descubrimiento-azure/` y ADR de Q-01 en CP2.

## 22. Aprobacion Del Product Owner

**Decision del PO:** Aprobada
**Aprobado por (nombre y rol):** solicitante, responsable del producto (PO)
**Fecha de aprobacion:** 2026-12-02
**Evidencia de aprobacion (cita y canal):** «apruebo descubrimiento antes de Azure con lo recomendado» — conversación con el agente (Claude Code), en un intercambio aparte, tras el paquete de revisión con las preguntas bloqueantes Q-01, Q-02 y Q-04 con su recomendación, los supuestos Q-03, Q-05, Q-06 y Q-09, y la indicación de que esa frase aceptaba todo lo recomendado (criterios, escenarios, datos y diseño W-1 a W-5).
**Version aprobada:** v2

## 23. Revisiones

| Version | Fecha | Cambio | Motivo |
|---|---|---|---|
| v1 | 2026-12-02 | Creacion | Propuesta «Descubrimiento antes de Azure» (opción A) aprobada para enriquecer por el solicitante, a partir del piloto SFA Rutas 2026 |
| v2 | 2026-12-02 | Aprobación del PO: Q-01, Q-02 y Q-04 resueltas con la recomendación; supuestos validados; AC, ESC, DS y diseño aceptados; Readiness LISTA | Respuesta del PO «apruebo descubrimiento antes de Azure con lo recomendado» |

## 24. Estimacion Para Cotizacion

No aplica en esta iteración: es una mejora interna de V4 en carril Contrato y no se pidió
cotización. Si se requiere, correr `/estimate` sobre este expediente (Q-01, Q-02 y Q-04
abiertas suben la contingencia).
