# CP2 — diagnóstico y preguntas por área

**Estado:** contrato de implementación del plan y mockup aprobados el 2026-11-27. Cita y alcance de aprobación en CP0 e historia. REQ-001…016 / criterios de aceptacion AC-001…016 son normativos; el detalle siguiente concreta el diseño autorizado sin ampliar permisos.

## 1. Modelo y compatibilidad

Se conserva `functional.questions` (id,text,ownerId,blocking,answer,rationale,answeredBy,answeredAt). Metadata nueva vive en `questionDetails[questionId]`: área, motivo, sugerencia, referencias/dependencias, borrador humano, confirmación e historial/versiones. El borrador nunca escribe `q.answer`; confirmar usa el dominio existente y vincula identidad, respuesta, fundamento y evidencia actual. La sugerencia IA conserva basis `supported|hypothesis|unknown`; unknown tiene texto vacío, supported requiere referencias leídas.

Estados proyectados: pending-assignment, pending-answer, draft, confirmed, reconfirmation, legacy-answer. Legado sin metadata conserva su gate anterior pero no se etiqueta como confirmado. Una acción explícita assign/claim/draft/confirm/adopt incorpora la pregunta al nuevo flujo. Las preguntas bloqueantes gestionadas necesitan confirmación vigente. Confirmar no aprueba todo el funcional.

`question-state.js` contiene helpers puros de binding/estado/dependencias usados por model y question-workflow sin circularidad. Bindings de decisiones/confirmaciones se incorporan a functionalHash; drafts y sugerencias quedan fuera. Cambiar asignación/decisión invalida aceptación; editar borrador de una pregunta ya gestionada solo incrementa revisión/audit. La primera acción sobre una pregunta legada, incluido guardar su primer borrador, activa gestión y cambia functionalVersion/hash, dejando la ficha en borrador: no se conserva una aceptación previa sobre un gate distinto. Dependencias comparan contenido pertinente, no la revisión global; se excluye el agregado de todas las preguntas para evitar autoinvalidación al confirmar. A→B→A no revive una confirmación anterior. Se conserva historial.

`question-workflow.js`: `projectQuestionWorkspace(state,actor,{users,directory,eligibleActorIds})` devuelve questions/areas/currentUserArea/eligiblePeople/counts/directoryRevision. `applyQuestionAction(state,action,actor,{users,directory,eligibleActorIds,proposedQuestions?,analysisId?})` devuelve nextState, sin persistir; action.type assign|claim|draft|confirm|adopt. `questionDependencies(state,sourceRefs)` aporta hashes pertinentes. Root serializa y registra recibos con el patrón V4. La edición de preguntas por la ruta funcional también exige acceso previo del actor; no permite eludir el flujo gestionado.

Adopción recibe candidatos validados del diagnóstico, nunca del navegador: `{id,text,reason,areaId,blocking,suggestion,sourceRefs,dependencies}`. Selección exacta de IDs; ID estable por normalización de texto/caso; duplicados exactos normalizados reutilizan identidad sin pisar respuesta/owner ni regenerar confirmaciones. Adoptar explícitamente un duplicado legado incorpora metadata de área/sugerencia/fuentes, conserva la respuesta previa y exige confirmación humana; un duplicado ya gestionado conserva íntegros su metadata y decisión. Preguntas similares se mantienen para revisión, sin fusión destructiva automática.

## 2. Directorio y autorización

Archivo privado `V4_TEAM_DIRECTORY_FILE`, schema `onboarding.v4.team-directory.v1`, revision, areas:[{id,name}], memberships:[{actorId,primaryAreaId,areaIds}]. `TeamDirectory.load()` valida estructura, IDs únicos, áreas referenciadas y revisión; rechaza revisiones menores a la última leída por la instancia y contenido diferente con la misma revisión. El operador incrementa la revisión al cambiar el archivo; no se persiste un contador separado. defaultTeamDirectory incluye las ocho categorías del plan, sin membresías inventadas. Sin archivo se puede usar default sin inferir áreas de roles.

Área principal primero; dentro del área, asignadas a mí/bloqueantes; restantes áreas visibles y conteo global de bloqueantes. Sin membresía: Sin área asignada. El coordinador asigna a personas de la lista elegible calculada ANTES de mutar ownerId; la elegibilidad proviene de acceso vigente de KnowledgeCatalog, no de la asignación nueva. Un miembro previamente autorizado puede tomar una pregunta sin dueño de su área bajo serialización; dos tomas concurrentes no generan dos responsables. Personas sin área pueden recibir asignación individual, sin atribuir membresía falsa.

## 3. Diagnóstico compartido

`createDiagnosisService({profile,catalog,teamDirectory})` expone generate(state,actor,{executionId}), assertCurrent(state,actor,record), project(record,state). Exporta diagnosisInputHash y validateDiagnosisOutput. Usa `catalog.capture(...,{caseOnly:true})`, donde la selección excluye fuentes externas ANTES de leerlas. Solo ficha y fuentes vinculadas visibles en el expediente entran en análisis compartido y en el chat centrado en pregunta. El chat general conserva RK-001 completo. No se publica una derivación privada de otro proyecto por asignarla a un área.

Intent nativo `diagnose`; payload diagnóstico `{prompt}`; respuesta `diagnosisOutput`. DTO validado: `{status:'sufficient'|'enrichable'|'needs-answers'|'partial',summary,findings:[{kind:'known'|'gap'|'contradiction',text,sourceRefs}],questions:[{text,reason,areaId:null|id,blocking,suggestedAnswer:{text,basis,sourceRefs},sourceRefs}]}`. Máximo 4 preguntas/6 hallazgos; prompt pide 3/3 concisos para presupuesto. El servidor añade IDs `DQ-…` estables; LLM no decide IDs, permisos ni confirmación. Referencias deben existir y haber sido leídas por herramientas. Fuentes incompletas fuerzan partial y preguntas bloqueantes sin confirmar impiden sufficient; no se inventa porcentaje.

Record `{schema:'onboarding.v4.diagnosis.v1',id,actorId,caseId,directoryRevision,inputHash,outputHash,output,context,profile,createdAt}`. inputHash considera contenido/confirmaciones relevantes y excluye trabajos/diagnósticos/drafts. Recaptura caseOnly y acceso vigente para publicar/adoptar; actor distinto autorizado puede adoptar sin suplantar autor. El proveedor no recibe borradores de respuesta ni los trata como hechos; respuestas legadas no confirmadas se distinguen en contexto.

`state.contextAnalyses` conserva hasta 20 resultados; `contextJobs` hasta 100 ejecuciones (queued|in-progress|completed|failed|obsolete|interrupted), request hash, actor, versión, causa y timestamps. No se reintentan inciertos tras reinicio. La generación no altera functional ni adopta preguntas. Mismo perfil/cola compartida con chat y documental. Mantener NFR actuales: entrada real 40KB, salida 2000 tokens/32KB, tres inferencias, cuatro herramientas, deadline60s por ejecución nativa.

## 4. Contratos HTTP y vista

Base `/dashboard/onboarding-v4/api`, identidad/Origin actuales. Todas las mutaciones exigen expectedRevision y clientRequestId UUID, exact fields, revisión optimista y replay con mismo payload; distinta carga con mismo ID produce409.

- POST `/cases/:id/diagnosis` `{expectedRevision,clientRequestId}` ->202 `{job,view}`; replay devuelve trabajo existente.
- POST `/cases/:id/diagnoses/:diagnosisId/adopt` `{expectedRevision,clientRequestId,selection:[candidateId]}` ->200 vista completa. Solo editor; resultado vigente y selección no vacía.
- POST `/cases/:id/questions/:qid/assign` `{expectedRevision,clientRequestId,areaId,ownerId}` ->vista; solo coordinador, personas elegibles antes de asignar. areaId puede ser vacío si asignación individual.
- POST `/cases/:id/questions/:qid/claim` `{expectedRevision,clientRequestId}` ->vista; miembro elegible y pregunta libre de su área.
- POST `/cases/:id/questions/:qid/draft` y `/confirm` `{expectedRevision,clientRequestId,answer,rationale}` ->vista; solo responsable. Confirm exige ambos textos no vacíos; no hay segunda confirmación genérica.
- GET de caso existente entrega `team:{areas,currentAreaId,actorAreaIds,eligibleActors:[{id,displayName,areaIds}]}` y `questionWorkspace:{questions,counts,analysis,jobs}`. Preguntas incluyen managed y permissions.canAssign/canClaim/canDraft/canConfirm; managed distingue una pregunta incorporada al flujo de otra legada. Analysis UI: `{id,current,status,summary,findings,questions,coverage,sourceCounts:{read,partial,unprocessed,total}}`; raw context/drafts ajenos no se exponen. canEditQuestions refleja acceso previo más rol editor. sourceCounts distingue read, partial, unread y unprocessed según las lecturas realmente ejecutadas.

## 5. Chat de pregunta y sincronización

POST de mensajes acepta questionId opcional. Si está presente debe existir en el caso, intent=ask, sin draft funcional. El servidor captura fuentes compartibles y pregunta/version/hash actuales; historial limitado a esa pregunta y sus fuentes vigentes, sin mezclar chat general privado. Run/message devuelven questionId y solo mensajes assistant compartibles del responsable exponen canCopyToQuestion=true. La UI ofrece llevar a borrador local mediante callback `{caseId,questionId,messageId,text}`; no escribe al conversar. Nueva navegación no reasigna respuesta tardía.

Public chat.js agrega openQuestion y salida Volver al requerimiento; mismos controles de sesión/Origin/replay. Borradores se conservan por caso/pregunta/formulario y al aceptar vistas. Panel y pestaña Preguntas muestran las mismas entidades; las preguntas manuales siguen disponibles y no se crean dos colecciones.

## 6. Automatización acotada

Botón Analizar/Reanalizar explícito. Antes de enriquecer (`purpose=enrich`) el backend obtiene diagnóstico vigente si falta o es obsoleto, dentro del trabajo visible; si falla el diagnóstico no declara enriquecimiento terminado. Diagnóstico antes de propuesta no obliga a inventar las decisiones faltantes.

Tras confirmar respuesta, incorporar enriquecimiento o aplicar propuesta de chat se agenda un reanálisis por hash del contenido/actor; repetir un recibo no reintenta una ejecución automática fallida/interrumpida con ese mismo contenido; se combina con uno ya vigente/en curso, sin bucle ni nueva generación funcional. Eventos solo de diagnóstico no disparan diagnóstico. Si cambió contexto mientras corría, resultado obsolete, no auto-reintento ilimitado; UI permite reanalizar. La confirmación/persistencia humana se conserva aunque falle el reanálisis. Actualizar fuentes invalida resultados y confirmaciones afectadas.

## 7. Seguridad, documentación y entrega

No secretos/datos corporativos en Git ni logs; documentación con ejemplos sintéticos, roles/estados/fuentes/acciones reales, diferencias de legado, guía paso a paso y troubleshooting. Mantener historial y volumen V4. Desplegar con respaldo, jobs drenados, perfil actualizado verificado, pruebas nativas y smoke público. V3 no se recrea ni se cambian sus datos. Wiki/manual futuros consumen Markdown del producto; no crear plataforma externa ni enviar notificaciones.


## Requisitos no funcionales trazables

- NFR-001: presupuestos nativos conservados (40 000 bytes de entrada real; 2 000 tokens y 32 000 bytes de salida; 3 inferencias, 4 herramientas, 60 s por trabajo).
- NFR-002: serialización, revisión optimista y recibos idempotentes; no reintentar trabajos inciertos tras reinicio.
- NFR-003: CSP local, identidad vigente y fuentes autorizadas; borradores y conversaciones personales no se publican a otras personas.
- NFR-004: compatibilidad aditiva de datos y entrega reversible con respaldo; V3 permanece sin cambios.
- NFR-005: controles utilizables en escritorio/móvil, etiquetas de estado y conservación de borradores entre pestañas.
