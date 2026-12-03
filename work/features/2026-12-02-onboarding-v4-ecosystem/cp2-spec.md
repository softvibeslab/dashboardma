# CP2 SPEC: Ecosistema 360 y avance guiado

**Status:** approved
**Historia:** ../../stories/2026-12-02-onboarding-v4-ecosystem.md
**Aprobación de alcance y diseño:** «hazlo» y «sigue», usuario solicitante/PO, conversación Codex del 2026-12-02 tras los dos planes y wireframes. Este contrato concreta ese alcance; no agrega acciones autónomas de despliegue o aceptación de productos.

## Requisitos y Criterios de aceptacion

REQ-01 (AC-01): bundle inmutable del marco a0d4f9f con hash por recurso, pin compilado, instrucciones por etapa y referencia registrada por ejecución. No usar contenido de requerimientos como instrucciones metodológicas.
REQ-02 (AC-02): ocho etapas: functional-overview, scope, rules, acceptance, business-context, quality-security, implementation-handoff, questions. Cuatro propuestas funcionales, tres documentos de detalles y un diagnóstico. Cubrir 24 apartados según design/methodology-contract.md; aprobación/revisiones provienen exclusivamente del servidor.
REQ-03 (AC-03): jobs queued/running/completed/failed/interrupted/obsolete, etapas pending/running/completed/failed. Máximo tres intentos por etapa. Reinicio conserva resultados y requiere reanudación explícita. Una etapa terminada no se vuelve a inferir. Nunca repetir automáticamente una escritura incierta.
REQ-04 (AC-04): aplicar selección exacta del actor generador, validar hash/contexto/metodología y funcional actual. Campos, detalles y preguntas se guardan con recibo idempotente. No cambiar responsables/aprobaciones vía modelo. Las preguntas nuevas se incorporan al flujo compartido existente por área y se asignan mediante sus controles existentes.
REQ-05 (AC-05): CP0–CP5 proyectados con artefactos Markdown/JSON, hashes, versiones, requisitos pendientes y decisiones humanas. Formularios para contexto revisado, datos técnicos, evidencia de pruebas y cierre. CP3 requiere CP2 aprobado y datos técnicos; CP4 requiere evidencias registradas reales y revisión independiente; CP5 CP4 y cierre humano. Etiquetar evidencia declarada por persona, no afirmar ejecución automática. No confundir entrega funcional de V4 con cierre de implementación CP5.
REQ-06 (AC-06): cinco porcentajes servidor, basados en requisitos cumplidos/aplicables; floor(100*completed/total). No aplica requiere justificación, se excluye del denominador; sin elementos evaluables percent=null. 100 solo sin requisitos/bloqueantes pendientes. Contexto manual válido no obliga Azure. No considerar propuesta generada como guardada o aprobada.
REQ-07 (AC-07): UI compacta tras stepper, checklist por etapa, bloqueantes, responsable, CTA destino y ruta de dependencias hasta siguiente hito. Hermes puede preparar orientación en compositor y explicar recibos de aplicación. No enviar mensajes sin acción humana. Rutas críticas sin duración se etiquetan cadena de bloqueo, nunca estimación temporal.
REQ-08 (AC-08): preservar fuentes compactas, grafos, adjuntos, selección, SharePoint, preguntas/áreas, revisión, borradores y contratos existentes. Despliegue solo web porque el transporte nativo existente soporta salida documental estructurada.

## Contrato de datos y API

Persistencia aditiva sin migración destructiva:
- `state.ecosystem`: schema, jobs, acceptedDetails, applyReceipts. Job con actor, captura por etapa, baseFunctionalHash, contextDependencyHash, metodología, stage results/attempts, propuesta y recibos. Nunca copiar el expediente completo recursivamente dentro del job.
- `state.ecosystemCheckpoints`: contextReview, technical, evidence, closure, decisions y receipts. Versiones previas/auditoría preservadas. Bindings por datos relevantes, fuentes y metodología.
- Las capturas y jobs privados no se exponen desde `view.case`; se proyectan con acceso y actor vigente. Los detalles ya incorporados son compartibles con el caso.

`view.stageProgress = {schema,stages,criticalPath,nextAction}`.
Stage: `{id,label,percent,completed,total,status,requirements,blockers,nextAction}`. IDs `context,functional,questions,review,delivery`. Status `complete,in-progress,blocked,pending`.
Requirement: `{id,label,status,blocking,reason,dependsOn,target,ownerId,areaId}`; status `complete,pending,not-applicable,blocked`. Target `{tab,field?,questionId?,action?,checkpointId?}`; action `context-review,checkpoints,enrich,assign,review,handoff,analyze` o navegación a campo. Cada blocker/nextAction/ruta contiene los mismos requisitos. No se inventan dependencias entre preguntas: únicamente relaciones conocidas con etapa/criterio/decisión.

`view.ecosystem = {schema,caseRevision,methodology,jobs,details,canEnrich,latestJobId,checkpoints}`. `checkpoints` es array de `{id,title,status,artifactHash,content,requirements,blockers,decision,canApprove,canEdit,dependencies}`; ids `cp0`…`cp5`; status `draft,pending,ready,approved,returned,stale`. Artifact content Markdown literal. Requisitos igual shape de progress. Decisiones y evidencia nunca vienen del LLM.

Rutas bajo `/api/cases/:caseId`, con autenticación, same-origin para POST, límites JSON existentes y control de acceso catálogo:
- GET `/ecosystem`: proyección `{...view.ecosystem,stageProgress}`.
- POST `/ecosystem/enrich`: `{expectedRevision,clientRequestId,allowPartial}` →202 `{job,replay,caseRevision}`.
- POST `/ecosystem/jobs/:id/resume`: `{expectedRevision,clientRequestId}` →202 misma forma.
- POST `/ecosystem/jobs/:id/apply`: `{expectedRevision,clientRequestId,proposalHash,selection,userInstruction}` → `{view,receipt,summary}`.
- GET `/ecosystem/jobs/:id/artifact`: propuesta autorizada en JSON y Markdown (objeto `{filename,markdown,job}`). No consultar archivos por rutas arbitrarias.
- POST `/ecosystem/checkpoints`: `{expectedRevision,clientRequestId,action,...payload}` → vista completa actualizada. Actions detalladas abajo.
- GET `/ecosystem/artifacts`: `{filename,markdown,checkpoints,methodology}` para expediente y CP actuales; no muta.

Propuesta del job: `{id,proposalHash,status,summary,operations,sections,questions,sourceManifest,coverage,methodology}`. Selection: IDs de operaciones, `section:<id>` y IDs canónicos de preguntas. Aplicación parcial única; regenerar resto sobre revisión actual. Details: `{id,title,text,sourceRefs,basis}` donde basis `supported,hypothesis,pending`; referencias validadas contra fuentes realmente leídas. Ningún campo de NFR sin evidencia se presenta como decisión confirmada.

Acciones checkpoints:
- `review-context`: `{rationale}` editor confirma revisión de fuentes/limitaciones de selección vigente.
- `save-technical`: `{repository,commit,paths,contracts,tasks,gates,rollback}` editor/coordinador registra referencias técnicas; repository URL https, commit hexadecimal40, paths array de rutas relativas, demás texto. Datos identificados como registro humano; aprobación CP3 requiere validación del revisor independiente.
- `record-evidence`: `{kind,title,reference,result,executedAt,notes}` por QA/revisor; kind `test|security|trust5`, reference HTTPS o ID de evidencia del equipo, result `passed|failed`; fecha ISO no futura. Se liga al CP3/funcional actual y actor real.
- `save-closure`: `{summary,handoff,remaining}` editor/coordinador; texto de cierre, responsable/referencia relevo y pendientes (puede declarar ninguno).
- `decide`: `{checkpointId,artifactHash,decision,reason}` por aprobador funcional independiente, decision `approve|return`; hash exacto y gates previos obligatorios. El modelo no puede decidir. ContextReview no sustituye decisión CP0; aceptación funcional existente cuenta para CP2 solo cuando requisitos de especificación/escenarios/detalles están completos.

## Progreso por etapa

Contexto: origen Azure o necesidad manual, selección, lectura/limitaciones atendidas, revisión humana vigente. Fuentes parciales aceptadas permanecen explícitas; pendientes de extracción bloquean hasta resolver o aceptar límite con razón.
Funcional: título/necesidad/iniciativa, alcance/exclusiones/actores/proceso, reglas/precondiciones/dependencias/diseño o No aplica justificado, criterios y escenario completo con datos por criterio; detalles NFR/seguridad/riesgos adoptados y pendientes identificados.
Preguntas: diagnóstico actual cuando existe; preguntas con responsable y respuesta confirmada, sin inferir respuestas. Sin preguntas y análisis no realizado implica pendiente de evaluar, no100.
Revisión: asignaciones independientes, solicitud de revisión, criterios aceptados vigentes, comentarios pendientes resueltos y decisión funcional vigente; requisitos faltantes del funcional son dependencias visibles.
Entrega: aceptación vigente, paquete/handoff existente, CP disponibles con sus estados y pendientes de relevo; no exigir CP5 de implementación para declarar preparada la entrega funcional, pero mostrarlo pendiente en checkpoints.

## Seguridad y no funcionales

NFR-01: hasta40KB por inferencia; contexto por etapa ≤presupuesto existente. No subir límites globales. NFR-02: etapas durable/reanudables, escrituras idempotentes y anticorrupción por hashes. NFR-03: accesibilidad teclado, dialog, focus y390px. NFR-04: versión y auditoría; no exponer capturas privadas ni URLs de autenticación en evidencias. NFR-05: mantener máximo200casos y límites existentes; añadir límites explícitos de jobs/evidencias para no crecer sin control.

## Clarificación de accesos al enriquecimiento

REQ-02/REQ-07: el acceso **Enriquecer funcional** del chat converge al mismo diálogo de enriquecimiento completo, junto a **Generar propuesta** y el botón de etapa. Abrirlo conserva el mensaje escrito y no envía una consulta ni inicia un trabajo; el usuario confirma **Generar propuesta completa**. **Completar sección** conserva la propuesta puntual del chat. Esta convergencia concreta el enriquecimiento completo ya aprobado, sin añadir permisos ni acciones autónomas.

## Diseño aprobado

Wireframes del plan, refinados visualmente sin cambio de alcance: [escritorio](design/wireframe-desktop.png), [móvil](design/wireframe-mobile.png), [popup](design/review-wireframe.png), [flujo](design/flow.md).

## Repo Paths / verificación

Ver cp3-implementation-plan y test-plan. T01 metodología, T02 servicio/jobs, T03 checkpoints/progreso, T04 UI, T05 integración/regresión/proveedorreal. Todas las pruebas usan datos sintéticos; registrar RED→GREEN en cp4-validation. Publicar después de gates y verificación de base productiva.
