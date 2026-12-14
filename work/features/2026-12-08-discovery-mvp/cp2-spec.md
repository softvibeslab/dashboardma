# CP2 · Contrato del MVP

**Status:** approved
**Fecha:** 2026-12-08
**Aprobación:** alcance y diseño de tres pasos autorizados por Roger en la cita de la historia; contratos técnicos derivados bajo esa delegación, definidos antes del código.

## Requerimientos

- REQ-001: matriz de participación por caso, revisionada independientemente, editable por coordinador autorizado durante generación. No modifica functionalVersion, functionalHash, contextDependencyHash, directorio global ni permisos.
- REQ-002: snapshot mínimo de resumen/preguntas del HTML inmutable de una versión publicada del reporte. Reutilizar readPublishedData y readPublished con hash obligatorio, autorización de caso/Azure y límite existente de archivo; nunca eval ni scraping visual. No modificar HTML histórico ni guardar otro snapshot del mismo contenido.
- REQ-003: selección explícita de hasta 40 preguntas en un lote. Sólo primera incorporación con reporte vigente. Motor applyQuestionAction('adopt') para deduplicar; recibo durable reportQuestionAdoptions con reportId/contentHash/snapshotHash y mapping. Conservar respuestas previas. Luego el reporte es origen histórico y las preguntas usan su revisión actual; sus propias ediciones no bloquean el recorrido.
- REQ-004: asistente de tres pasos, pregunta por pregunta, guardar respuesta/borrador, asignar o tomar usando endpoints existentes y permisos por pregunta. Los responsables del roster son sugerencias, no asignaciones silenciosas. Puede guardar y continuar después.
- REQ-005: invitar contacto externo activo por coordinación existente; elegir persona, mostrar preguntas invitadas en este caso y advertir que enlace personal permite otras preguntas donde ya esté invitada. Una creación explícita por persona, aviso de que reemplaza enlaces previos; copiar sin envío. Respuestas externas pendientes de revisión interna.
- REQ-006: resumen operativo al volver al dashboard con pendientes; abrir Hermes con contexto de planeación preparado, sin enviar ni aprobar. La preparación consulta GET /planning y la vista actual del caso y agrega al mensaje visible un resumen acotado de participación, pendientes y tareas guardadas; si la planeación no se pudo consultar, lo indica y no la inventa. Botón adicional abre planeación existente.
- REQ-007: entrada automática durante análisis/reporte en curso o publicación nueva; reabrir manualmente. La demo de ocho escenas sigue disponible como material de presentación. No competir con borradores, chat o diálogos existentes; historial visto por actor/caso/reporte y sólo después de abrir. Se mantiene la guía anterior como consulta manual de reporte. Entrada cliente `?discoveryOnboarding=1` sobre un hash de caso, consumida sólo al abrir; botón «Preparar tarea». El enlace existente `?guideReport=reportId` de reportes publicados abre el MVP fijado a esa versión; no cambia el HTML histórico. La guía anterior se abre con su botón manual y desde la demo de ocho escenas.

## Contratos nuevos

Base existente `/api/cases/:caseId` bajo onboarding-v4. Todos con SSO/actor configurado y autorización actual del caso/Azure. Escrituras dentro de CaseStore.serial, lecturas sin mutaciones.

### GET /participation

Respuesta `{caseId, revision, entries:[{areaId,ownerId}], canManage, areas:[{id,name,active}], people:[{id,displayName,areaIds}]}`. revision es la revisión propia de participación; ausencia del campo persistido equivale a revision 0 y entries vacías. people contiene internos elegibles al caso (incluido acceso Azure), no contactos externos. Sin correos ni datos privados.

### POST /participation

Payload exacto `{clientRequestId, expectedParticipationRevision, entries:[{areaId,ownerId}]}`. UUID, revisión no negativa, máximo 50 áreas activas únicas, ownerId string vacío o interno elegible y compatible con membresías (sin membresías puede asignarse como permite el flujo actual). El coordinador guarda. Revisión propia evita conflicto por progreso del job; actualiza case.revision/updatedAt/audit para refrescar UI. requestReceipts idempotentes por actor+request+payload; repetición exacta no escribe, distinta 409. IDs deshabilitados/desautorizados se rechazan. Borrar fila sólo retira participación y no cambia preguntas. Respuesta: mismo DTO que GET /participation; el cliente consulta la vista de caso vigente después de guardar.

### GET /discovery-onboarding[?reportId=UUID]

Respuesta `{caseId,caseRevision,report:null|{id,version,status,current,contentHash,url},snapshot:null|{hash,summary,questions:[{id,label,text,reason,areaId,areaLabel,blocking}]},adoption:null|{reportId,contentHash,snapshotHash,mapping:[{candidateId,questionId,status}]},canAdopt}`. Por defecto toma última versión; reportId conserva selección explícita. Si en curso/fallido, snapshot null. Publicado sin hash/DATA válido devuelve error legible, nunca inventa preguntas. Máximo 200 preguntas y límites de texto del motor; IDs canónicos ligados a reportId/índice/contenido. Áreas del reporte se mapean sólo a IDs existentes mediante tabla de códigos (tabla TEAM_AREAS existente: PM→product, AN→mobile, BE→backend, FE→frontend, QA→qa, DA→data, IN→devops, SE→security, UX→808175d3-c8ef-46eb-85f9-fa7587c44e38; sólo si el área está activa); desconocidas quedan sin área y conservan etiqueta original. Las preguntas exactas del snapshot no se sustituyen por otras propuestas.

### POST /discovery-onboarding/adopt

Payload exacto `{clientRequestId,expectedRevision,reportId,contentHash,snapshotHash,selection:[candidateId]}`. Editor autorizado; compara hashes y vigencia antes de la primera adopción; un lote por versión del reporte, compartido en el caso. Hasta 40 selecciones únicas; rechazo de selección ajena. Reuso por texto normalizado y preservación de respuestas. Registro de procedencia separado, sourceRefs=[] cuando reporte no contiene citas validadas por el motor; no inventar sourceRefs. Retorna la vista vigente del caso, igual a las mutaciones de preguntas existentes. Idempotencia comprobada antes de freshness para reintentos exactos; nueva selección después del primer lote devuelve 409 y muestra mapping existente. No lanzar inferencia automática al adoptar: la siguiente conversación es explícita.

## Contratos reutilizados

`/questions/:id/assign`, `/claim`, `/draft`, `/confirm`, `/coordination`, `/response-proposals/:id/review`; `/guest-invitations`; GET `/planning` y su UI. Se conservan validaciones, roles, caducidad máxima de siete días y revocación existente. No agregar transporte saliente.

## Datos y ADR

Nuevo campo opcional `participation` (schema, revision, entries, updatedAt, updatedBy) y `reportQuestionAdoptions`; metadatos internos separados de hashes de contenido. No migración destructiva. Recibos limitados según patrón existente. Lectura/escritura del caso más reciente en la cola única. ADR-001 en este expediente define separación y snapshot inmutable.

## Seguridad y no funcionales

- NFR-001: ningún nuevo rol ni acceso concedido por participación; endpoints rechazan no autenticado y actor sin acceso, datos externos existentes se muestran sólo al coordinador.
- NFR-002: toda mutación exige acción explícita y preserva borradores en 409/red. No retry ciego de escrituras ni logs con tokens/enlaces de invitación.
- NFR-003: foco visible, Escape y botones con nombres; layout usable a 390 px, sin desbordamiento horizontal.
- NFR-004: snapshot sin ejecución de código, tamaño acotado; no cambiar reportes históricos. Respuestas tardías no afectan otro actor/caso/reporte.
- NFR-005: pruebas sintéticas. UAT productiva de lectura; no compartir datos ni invitar contactos reales como prueba.

## Criterios de aceptacion

| ID | Criterio | REQ | Prueba |
|---|---|---|---|
| AC-01 | Preparar áreas y responsables durante la generación sin cambiar los hashes del contenido analizado. | REQ-001 | participation_preserves_running_report |
| AC-02 | Al publicar, mostrar resumen y preguntas de la versión exacta del reporte, con procedencia y selección explícita. | REQ-002 | published_snapshot_is_exact |
| AC-03 | Incorporar la selección una sola vez, reutilizar preguntas equivalentes y conservar respuestas existentes. | REQ-003 | report_adoption_is_idempotent |
| AC-04 | Recorrer preguntas una por una y responder o asignar con permisos y revisiones vigentes. | REQ-004 | wizard_assigns_and_answers |
| AC-05 | Invitar contactos externos y generar un enlace personal con su alcance visible, sin envío automático. | REQ-005 | wizard_external_link_scope |
| AC-06 | Volver al dashboard con pendientes y abrir Hermes para revisar planeación sin aprobar ni enviar automáticamente. | REQ-006 | wizard_returns_to_planning |
| AC-07 | Conservar borradores ante errores/conflictos; ignorar callbacks de otro caso/actor y funcionar con teclado y a 390 px. | REQ-007 | wizard_preserves_drafts_and_scope |

## Repo Paths

Backend: src/onboarding-v4/discovery-onboarding.js (nuevo servicio), server.js (rutas/asset allowlist). Frontend: public/onboarding-v4/discovery-onboarding.js y .css (nuevo wizard), app.js (entrada/coordinación/dashboard), reutilizar question-workspace.js y planning-ui.js. Checks: package.json check:v4 para módulos nuevos. Tests: test/v4-discovery-onboarding*.test.js. Sin dependencia nueva.

## Plan de pruebas

HTTP real con CaseStore temporal: permisos y acceso Azure, snapshot exacto/hash/tamper, idempotencia y conflicto, dedup con respuestas, conservación de hashes durante reporte en vuelo. Controlador: borradores/teclado/caso/actor/retomar. Browser real: tres pasos completos, roster guardado durante carga, publicación, adopción/assign/confirm, invitación externa y portal sintético, retorno/dashboard/Hermes sin inferencia, móvil. Suite V4 serial y check:v4 completos antes del release.
