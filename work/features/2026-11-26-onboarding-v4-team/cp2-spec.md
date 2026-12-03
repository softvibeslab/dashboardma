# CP2 — Onboarding V4 para el equipo

**Status:** approved  
**Estado:** APROBADA — paquete v1 aceptado por el responsable del producto  
**Feature:** onboarding-v4-team  
**Product:** dashboardma  
**Owner:** usuario solicitante, responsable del producto  
**Date:** 2026-11-26  
**Carril:** Contrato — frontend, backend, persistencia y contrato de aceptación funcional  
**Baseline inspeccionado:** `1480139`, rama `feature/onboarding-v3-hermes-agent-bridge`  
**Historia:** [expediente de esta iniciativa](../../stories/2026-11-26-onboarding-v4-team.md); su estado LISTA y aprobación son un gate previo a implementación, no hechos acreditados por esta SPEC.

## 1. Problema y resultado esperado

El equipo necesita convertir fuentes y conversaciones en una definición funcional que pueda revisar con Negocio. El recorrido actual pasa del enriquecimiento a tecnologías y áreas, especificaciones y entrega. Esa secuencia no presenta una aceptación funcional independiente antes de la definición técnica y solo mantiene un expediente activo por almacén V3.

V4 permitirá trabajar con varios expedientes, identificar qué necesita atención y conducir cada funcionalidad desde contexto y preguntas hasta una ficha funcional revisada por criterio y aceptada por su responsable. La aceptación habilitará una entrega documental al equipo técnico que conserve la versión exacta del funcional. Las personas seguirán decidiendo; una generación de IA o el cambio de vista no concederán permisos ni aprobación.

Fuente de alcance: [reunión](../../../meet/meet1PM.md), especialmente 1:00:00–1:02:53: primero definición funcional; después técnica, estimaciones y planificación. La plantilla única comprometida en la reunión todavía no se ha identificado entre los materiales examinados. La estructura de esta SPEC es una propuesta revisable, no una reproducción de esa plantilla.

**Hecho cuando:** dos expedientes independientes pueden crearse, asignarse, revisarse, aceptarse y retomarse en el navegador; cada persona ve sus pendientes; la aceptación funcional y la entrega se bloquean ante criterios pendientes, preguntas bloqueantes o versiones obsoletas; ninguna operación altera V1/V2/V3 ni escribe en Azure.

## 2. Personas, vistas y permisos

| Vista de trabajo | Necesidad que atiende | Contenido principal |
|---|---|---|
| Mi trabajo | Saber qué respuesta, edición o revisión me corresponde | Expedientes con responsabilidad propia; siguiente acción y bloqueos |
| Equipo | Coordinar el trabajo compartido | Bandeja por estado, responsable y proyecto; pendientes por expediente |
| Funcional / BA | Refinar una necesidad sin mezclarla con tareas técnicas | Ficha, fuentes, preguntas, criterios, versiones y propuestas IA |
| Revisión / Negocio | Leer y aceptar una versión comprensible del alcance | Ficha limpia, revisión por criterio, devolución o aceptación final |
| Técnico / QA | Preparar el trabajo sobre un funcional aceptado | Criterios y escenarios, dependencias declaradas y paquete de referencia |

Las vistas son proyecciones del mismo expediente. No son roles nuevos ni controles de acceso. Cambiar de vista no cambia el actor, las asignaciones, el contenido persistido ni los permisos. La navegación usará nombres de trabajo; los identificadores CP quedarán como referencia secundaria sin equivalencias automáticas.

Se reutilizan los roles de servidor `editor`, `reviewer`, `qa` y `coordinator`, la identidad SSO exacta `tid + oid` y los nombres/correos de presentación. No se deducen permisos de un correo, del catálogo Azure, de un nombre ni de una vista.

| Operación | Autorización propuesta |
|---|---|
| Consultar bandejas y expedientes | Identidad autenticada presente en el archivo de roles V4 |
| Crear, editar ficha y solicitar IA | `editor`; asignaciones no equivalen a este permiso |
| Responder una pregunta asignada | Actor `ownerId` exacto de esa pregunta, con identidad autorizada; solo puede editar su respuesta/fundamento, no el resto de la ficha |
| Asignar o cambiar responsables y revisores | `coordinator`; destinatarios deben existir y tener los roles requeridos |
| Revisar un criterio | Actor asignado al criterio, con `reviewer` o `qa`, distinto del responsable funcional y del autor de la versión del criterio |
| Aceptar o devolver el funcional completo | Actor `functionalApproverId`, con `reviewer`, distinto del responsable funcional y del autor de la versión funcional |
| Comentar o responder en una sección/criterio | Identidad autorizada; resolver un hilo requiere owner funcional o revisor asignado |
| Preparar paquete técnico de una versión aceptada | `editor` o `coordinator` |

El piloto es un espacio interno compartido por las identidades autorizadas en V4. «Mi trabajo» es un filtro, no privacidad por expediente. No se promete aislamiento por cliente/proyecto ni se ampliará el alcance del conector Azure existente. Una separación por organización/proyecto más amplia requiere otro contrato.

## 3. Alcance de la primera entrega

Incluye:

- Entrada V4 independiente, bandejas Mi trabajo/Equipo y navegación al expediente.
- Creación manual e importación explícita de un ticket mediante el conector Azure de solo lectura existente.
- Ficha funcional estructurada, preguntas por responsable y fuentes con estado real de lectura.
- Versiones, diferencias, revisión por criterio, devolución y aceptación funcional por versión.
- Propuestas IA con el adaptador documental existente cuando esté configurado, conservadas separadamente hasta incorporación humana explícita.
- Paquete funcional para revisión/impresión y paquete estructurado de entrega al equipo técnico después de la aceptación.
- Integridad por revisión/hash, bitácora local y pruebas con datos sintéticos.

Fuera de esta entrega:

- Generación o ejecución automática de código, tareas técnicas, despliegues o cierre de CP.
- Motor de estimación, fórmulas de desarrollo/QA, capacidad, disponibilidad, cronograma, ruta crítica y roadmap automático. La reunión los deja para una revisión posterior.
- Migración automática, edición o lectura masiva de estados operativos V1/V2/V3.
- Nuevos proveedores, OCR, transcripción de reuniones, lectura de URLs arbitrarias, nuevos extractores PDF/Office, indexación global o memoria compartida.
- Activar el puente Hermes nativo candidato, fusionar otras ramas, publicar Azure o cambiar sus estados/permisos.
- Despliegue público, reverse proxy, infraestructura, nuevos usuarios corporativos o concesión de roles reales.
- Un gestor completo de proyectos, calendario o mensajería externa.

## 4. Requisitos funcionales

| ID | Requisito |
|---|---|
| REQ-001 | V4 tendrá ruta, assets, servidor, cookie local de revisión y directorio de datos propios. El arranque normal requerirá SSO configurado y no modificará V1/V2/V3. |
| REQ-002 | El equipo podrá crear y retomar varios expedientes. Mi trabajo filtrará por identidad autenticada y asignaciones; Equipo mostrará el espacio compartido autorizado. Cada tarjeta tendrá estado funcional, responsable, siguiente acción y bloqueos calculados. |
| REQ-003 | Cada expediente conservará fuentes originales y una ficha funcional editable separada con necesidad, alcance, proceso, reglas, dependencias, criterios y preguntas. La importación Azure será explícita y nunca reemplazará otro expediente. |
| REQ-004 | Las preguntas tendrán responsable, carácter bloqueante, respuesta y fundamento. Las asignaciones se validarán en servidor. No se permitirá enviar a revisión una ficha incompleta o con preguntas bloqueantes sin respuesta y fundamento. |
| REQ-005 | Los criterios tendrán identificadores estables, escenarios de prueba planificados, comentarios anclados y revisión propia vinculada al hash exacto del criterio y sus fuentes. Aceptar un criterio no aceptará el funcional completo. Una modificación invalidará la vigencia de las revisiones afectadas, preservando su historial. |
| REQ-006 | Un aprobador funcional asignado e independiente podrá aceptar o devolver la versión exacta. La aceptación requerirá revisión favorable vigente de todos los criterios y cero preguntas bloqueantes abiertas. No requerirá tecnología, repositorio, staffing ni ejecución QA previa. |
| REQ-007 | La edición y todas las decisiones serán persistentes, versionadas y controladas por revisión esperada. Se conservarán autor, fecha y alcance de la decisión. Cambiar contenido funcional aceptado abrirá una nueva revisión y dejará obsoleta la aceptación anterior para el trabajo corriente. |
| REQ-008 | Azure e IA reutilizarán adaptadores disponibles y declararán su estado real. La IA será una acción explícita sobre un único expediente; su salida será propuesta. Solo una incorporación humana explícita cambiará campos de la ficha. No habrá aprobación, resolución de preguntas ni llamada pagada automática. |
| REQ-009 | La ficha podrá verse e imprimirse como documento de Negocio con fuente, estado y versión. La entrega técnica solo se preparará desde una aceptación vigente e incluirá ficha, criterios, fuentes, decisiones, límites y hash. Su preparación no aprobará una SPEC técnica ni ejecutará desarrollo. |
| REQ-010 | La interfaz guiará al equipo desde bandeja hasta próxima acción, conservará borradores visibles y advertirá al salir con cambios. Será utilizable con teclado y en escritorio/móvil; errores, integraciones ausentes y conflictos se mostrarán sin perder la edición humana. |

## 5. Arquitectura propuesta y Repo Paths

| Responsabilidad | Ruta propuesta | Reutilización |
|---|---|---|
| Servidor y contrato HTTP V4 | `src/onboarding-v4/server.js` | Node HTTP; mismo patrón de SSO, Origin, serialización y errores existente |
| Modelo funcional, gates, hashes y decisiones | `src/onboarding-v4/model.js` | Funciones puras; no modificar `src/onboarding-v2/model.js` |
| Persistencia por expediente | `src/onboarding-v4/store.js` | `node:fs/promises`, escritura temporal y rename atómico |
| Proyección Azure / propuestas IA | `src/onboarding-v4/integrations.js` | `AzureIntake`, `v3AzureLinks`, `DocumentaryAI`, validadores documentales |
| UI | `public/onboarding-v4/index.html`, `app.js`, `styles.css` | Identidad visual del producto; assets propios |
| Pruebas | `test/v4-model.test.js`, `v4-http.test.js`, `v4-integrations.test.js`, `v4-browser.test.js` | `node:test`, fixtures sintéticos y navegador real |
| Fixtures | `test-support/v4-fixture.js` | Usuarios y fuentes ficticios; sin datos del equipo real |
| Arranque/checks | `package.json` | Añadir `start:v4`, `test:v4`, `check:v4`; conservar scripts existentes |
| Configuración/operación | `docs/onboarding-v4/README.md` | Variables sin valores privados y límites comprobados |

Ruta base: `/dashboard/onboarding-v4`. Servidor local predeterminado: `127.0.0.1:4194`, configurable con `V4_LISTEN_HOST` y `V4_PORT`. Sin publicación de puertos externos ni nuevo routing en esta entrega. Un puerto ocupado produce error; no se detienen procesos ajenos.

Variables propias: `V4_BASE_PATH`, `V4_DATA_DIR`, `V4_IDENTITY_ROLES_FILE`, `V4_PUBLIC_ORIGIN`, `V4_AUTH_MODE`; adaptadores bajo `V4_AZURE_*` y `V4_HERMES_*`. El consumidor de sesión empleará el `SESSION_SECRET` existente solo si el operador lo suministra deliberadamente. No se leerán automáticamente `.env.auth`, configuración V3 ni archivos de credenciales del host.

SSO es el modo normal y no tiene fallback local. `local-review` será una selección explícita para tests/revisión sintética, con identidades etiquetadas y cookie `v4_session` cuyo Path sea la ruta V4. No se habilita un directorio público de usuarios. Los GET de datos y exportaciones requieren autenticación; ningún documento privado se servirá como asset estático.

No se montará `createV3Server` como backend V4: su servidor fija `public/onboarding-v3` y un único estado global. Se reutilizarán módulos/adaptadores sin mutar sus contratos. La lógica de autenticación HTTP se envolverá en V4 usando `getSession` y `displayIdentity`; no se modificará el flujo OAuth existente.

**Decisión propuesta en [ADR-001](adr-001-v4-isolation.md):** almacenamiento JSON por expediente y escritor único para el piloto. Evita una dependencia nueva y mantiene aislamiento respecto a V3. Alternativa: SQLite, que resolvería transacciones y consultas más amplias, pero amplía el cambio y no se requiere para el volumen del piloto. Aceptar el ADR junto con CP2; no se afirma capacidad multiproceso ni alta disponibilidad.

**Segunda decisión propuesta en ADR-001:** aceptación funcional independiente de las decisiones técnicas V2/V3, vinculada a un sujeto y versión propios. No renombrar `review-context` ni reutilizar `spec` como aprobación de Negocio: hoy esos conceptos tienen otra semántica y el gate de `spec` depende de fases técnicas/QA. `functionalHash` se calculará únicamente sobre la ficha, fuentes funcionales vigentes y asignaciones de revisión relevantes; excluye actividad/comentarios y cualquier preparación técnica. No se reutiliza `objectHash` de V2, que incluye frentes, SPEC y validación técnica.

## 6. Modelo de expediente y persistencia

Un archivo regular por expediente en `${V4_DATA_DIR}/cases/<uuid>.json`, esquema `mobilityapps.onboarding.v4.case`. No se aceptarán rutas proporcionadas por el navegador. El listado se derivará de esos archivos; no habrá un índice mutable separado que pueda divergir del expediente.

```text
Case
  schema, id, revision, createdAt, updatedAt, createdBy, functionalAuthorId, functionalVersion
  creationRequest: {actor, clientRequestId, payloadHash}
  assignments: {functionalOwnerId, functionalApproverId}
  sourceSnapshots[]: {id, kind, version, sourceHash, retrievedAt, snapshot}
  functional: {
    title, initiative, need,
    inScope[], outOfScope[], actors[], processSteps[],
    preconditions[], dependencies[], businessRules[], wireframes[],
    criteria[]: {id, text, expectedOutcome, sourceRefs[], reviewerId, authorId, criterionVersion},
    scenarios[]: {id, criterionId, preconditions, steps[], expectedResult, testData, status: planned},
    questions[]: {id, text, ownerId, blocking, answer, rationale, answeredBy, answeredAt}
  }
  sectionDeclarations: {section: {status: supplied|not-applicable, rationale}}
  criterionReviews[]: {criterionId, criterionVersion, subjectHash, decision, reason, actor, at, revision}
  functionalDecisions[]: {functionalVersion, functionalHash, decision, reason, actor, at, revision}
  comments[]: {id, targetType, targetId, text, author, at, revision, functionalVersion, criterionVersion?, subjectHash, status, resolution}
  proposals[], aiExecutions[], seedVersions[], summaryReviews[]
  history[], handoffs[], audit[], requestReceipts[]
  workflowState: draft|in-review|returned|accepted
```

`initiative` es texto descriptivo del contexto del expediente, no una nueva entidad de portafolio. IDs de criterios, preguntas y pasos son estables dentro del expediente. `sourceRefs` apuntará a fuentes/snapshots existentes; una URL referenciada no será una fuente leída. `wireframes` aceptará referencia HTTPS o descripción textual; no incorpora un editor ni una carga binaria nueva.

La ficha distingue texto confirmado por personas, propuestas todavía no incorporadas y fuentes originales. El contenido se muestra escapado/sanitizado; nunca se ejecutan HTML, scripts, instrucciones de archivos ni prompts incluidos en fuentes. `functionalAuthorId` y `criteria[].authorId` los fija el servidor cuando cambia contenido de alcance/criterio, nunca el cliente. Una respuesta de pregunta asignada registra su propio `answeredBy`/`answeredAt`, no sustituye al autor del alcance ni concede permiso de edición global. Los escenarios son planes; datos simulados se etiquetan y no se admite declarar ejecución QA en esta ficha.

Completitud mínima para revisión: título, necesidad, responsable funcional, aprobador independiente, alcance/exclusiones, actores, proceso y al menos un criterio verificable con revisor. Reglas, precondiciones, dependencias y maquetas requieren contenido o declaración humana `not-applicable` con motivo; no se rellenarán con hechos inventados. Todas las preguntas bloqueantes deben tener respuesta y fundamento. La aprobación final no demuestra veracidad externa de las fuentes.

Se serializarán las mutaciones en el único proceso V4. Cada operación vuelve a leer, comprueba `expectedRevision`, calcula resultado y persiste el documento completo mediante temporal y rename. Nunca se expone un archivo parcialmente escrito. El listado tiene consistencia por expediente, no una transacción simultánea de toda la bandeja.

Límites propuestos del piloto: 200 expedientes; 1 MiB por solicitud editable; hasta 200 criterios/preguntas por expediente; 100 snapshots de versión funcional por expediente. Si un límite se alcanza se devuelve error explícito; no se borran decisiones, fuentes ni historia para dejar pasar una escritura. El conector conserva además sus límites de snapshot/extracción existentes. Estos son límites operativos de esta versión, no métricas acordadas con el negocio.

El directorio V4 se mantendrá fuera de Git y del contexto de imagen. GET, apertura de bandejas, cambio de vista, impresión y polling no crearán versiones ni migrarán archivos. No habrá DELETE de expedientes en esta entrega.

## 7. Estados, revisión y trazabilidad

Recorrido funcional: `draft → in-review → accepted`; una devolución lleva a `returned`; una edición de contenido revisado/aceptado vuelve a `draft`. El servidor calcula qué acciones están permitidas. No existe un endpoint para asignar libremente el estado.

1. `submit-review` comprueba completitud y bloqueos; registra autor/versión.
2. El revisor asignado revisa cada criterio: `accept` o `return`. La devolución exige motivo. Un criterio revisado se identifica por hash canónico de su ID, texto, resultado esperado y referencias/versiones de fuente.
3. El aprobador funcional acepta o devuelve el hash canónico del documento completo y las asignaciones relevantes. Para aceptar, todos los criterios deben tener una revisión favorable vigente y no debe haber bloqueos.
4. La aceptación queda asociada a actor, modo de autenticación, fecha, revisión y hash. `local-review` nunca se presenta como aprobación corporativa real.
5. Editar un criterio invalida su revisión vigente. Editar otro campo funcional preserva revisiones de criterios cuyo sujeto no cambió, pero invalida la aceptación global. Cambiar el revisor invalida su revisión; cambiar el aprobador invalida la aceptación global.
6. Reimportar una fuente añade snapshot y conserva el original anterior. No sobrescribe la ficha humana. La nueva revisión de fuente queda pendiente de reconciliación y bloquea aceptar/entregar hasta que el editor confirme la referencia vigente mediante una nueva versión funcional.
7. Preparar una entrega toma una copia inmutable del funcional aceptado y su evidencia. Una edición posterior no cambia el paquete histórico; lo marca obsoleto para el estado actual y exige nueva aceptación antes de otra entrega.
8. Los comentarios apuntan a sección o criterio, al hash leído y a su versión de sujeto. El servidor registra la revisión del expediente y la versión funcional; si el destino es un criterio, registra además su versión. Responder/resolver conserva el hilo y autoría; no altera por sí solo el contenido, revisión de criterio ni aceptación. Los hilos obsoletos se distinguen de los de la versión corriente, incluso tras una reversión de contenido. Incorporar una corrección requiere la edición normal y sus invalidaciones.

`functionalVersion` y `criterionVersion` son contadores monotónicos de sujeto, independientes de `revision` del expediente. Una modificación semántica de la ficha, preguntas/respuestas, fuentes vigentes o asignaciones relevantes incrementa `functionalVersion`; un cambio del criterio/fuentes propias/revisor incrementa además su `criterionVersion`. Crear un comentario, resolverlo, recibir una propuesta IA todavía no incorporada, registrar una revisión/decisión o preparar una entrega no incrementa esas versiones. Guardar contenido idéntico no cambia el sujeto.

La vigencia requiere a la vez versión de sujeto y hash iguales a los corrientes, más asignación vigente; el hash por sí solo no basta. El ciclo A→B→A, incluyendo cambio de revisor y retorno al anterior, no reactiva una decisión antigua. El revisor debe emitir una nueva decisión sobre la nueva versión. Las revisiones de criterios no afectados siguen vigentes. No se deriva vigencia de `revision` global: comentar o preparar un handoff no invalida el alcance aceptado.

Los comentarios son informativos y no bloquean automáticamente. Un impedimento que deba bloquear se registra como pregunta bloqueante o devolución de criterio/funcional mediante las operaciones autorizadas, conservando la referencia al hilo si corresponde.

La revisión por criterio significa revisión documental de lo esperado. No acredita que una prueba se ejecutó. La aceptación funcional significa acuerdo interno sobre el alcance de esa versión; no firma legal, SPEC técnica aprobada, aprobación CP2 global ni autorización de producción.

## 8. Contrato HTTP propuesto

Todas las rutas siguientes se sitúan bajo `/dashboard/onboarding-v4`. Se usan DTOs con lista permitida de campos; no se admiten roles, actor, fechas de aprobación ni hashes de salida elegidos por el cliente. `Origin` exacto se comprueba en mutaciones. Se reutiliza la sesión existente y se resuelve el actor en servidor.

| Método y ruta | Entrada | Salida y efecto |
|---|---|---|
| `GET /api/access` | Sesión | Actor, permisos efectivos y modo; sin secretos |
| `GET /api/cases` | `scope=mine|team`, `q`, `state`, `owner`, `limit`, `offset` | `{items,total,hasMore}`; solo metadatos de bandeja y bloqueos |
| `POST /api/cases` | `{clientRequestId,title}` | `201 {case}` manual con UUID servidor; creador como owner; aprobador pendiente |
| `GET /api/cases/:id` | UUID | `{case,permissions,blockers,nextActions,integrations}` |
| `POST /api/cases/:id/functional` | `{clientRequestId,expectedRevision,functional,sectionDeclarations}` | Guarda nueva versión y devuelve estado vigente |
| `POST /api/cases/:id/assignments` | `{clientRequestId,expectedRevision,functionalOwnerId,functionalApproverId,criterionReviewers}` | Cambia asignaciones válidas; no concede roles |
| `POST /api/cases/:id/questions/:questionId/answer` | `{clientRequestId,expectedRevision,answer,rationale}` | Solo el owner exacto de la pregunta puede responder; registra actor/fecha servidor y nueva versión funcional; no modifica texto, owner, carácter bloqueante ni otros campos |
| `POST /api/cases/:id/submit-review` | `{clientRequestId,expectedRevision}` | Pasa a revisión si el gate se cumple |
| `POST /api/cases/:id/criteria/:criterionId/review` | `{clientRequestId,expectedRevision,criterionVersion,subjectHash,decision,reason}` | Registra revisión `accept|return` exacta |
| `POST /api/cases/:id/comments` | `{clientRequestId,expectedRevision,targetType,targetId,subjectHash,text,parentId?}` | Añade comentario/respuesta anclado a sección o criterio, sin aprobar ni editar la ficha |
| `POST /api/cases/:id/comments/:commentId/resolve` | `{clientRequestId,expectedRevision,resolution}` | Registra resolución del hilo y actor; conserva historial y no acepta funcional |
| `POST /api/cases/:id/functional-decision` | `{clientRequestId,expectedRevision,functionalVersion,functionalHash,decision,reason}` | Registra aceptación/devolución por aprobador asignado |
| `GET /api/azure/search` | `q`, 2–120 caracteres o ID numérico | Resultados read-only del adaptador existente |
| `POST /api/cases/import-azure` | `{clientRequestId,workItemId}` | Crea expediente con snapshot, o devuelve expediente ya vinculado al mismo ticket en V4; no reemplaza otro |
| `POST /api/cases/:id/azure-refresh` | `{clientRequestId,expectedRevision}` | Lee el mismo ticket vinculado y añade snapshot si cambió; sin URL/ID arbitrario |
| `GET /api/cases/:id/ai/preview` | `purpose=summary|enrich`, `includeSummary` | Proyección exacta que se enviaría, sin inferencia |
| `POST /api/cases/:id/ai/seed` | `{clientRequestId,expectedRevision,text}` | Semilla humana versionada, máximo 4000 caracteres |
| `POST /api/cases/:id/ai/generate` | `{executionId,expectedRevision,purpose,includeSummary}` | `202` y ejecución persistente del expediente; consultar detalle para progreso |
| `POST /api/cases/:id/ai/review-summary` | `{clientRequestId,expectedRevision,proposalId,outputHash}` | Revisión de resumen como contexto, nunca aceptación funcional |
| `POST /api/cases/:id/ai/adopt` | `{clientRequestId,expectedRevision,proposalId,outputHash,selection}` | Incorpora únicamente valores elegidos en la vista previa; nueva versión humana, sin aprobación |
| `GET /api/cases/:id/functional-export` | `format=json|markdown` | Documento funcional con estado, revisión/hash y referencias; exportar borrador es permitido y visible |
| `POST /api/cases/:id/handoffs` | `{clientRequestId,expectedRevision,functionalVersion,functionalHash}` | Crea paquete de entrega solo con aceptación vigente; no inicia desarrollo |
| `GET /api/cases/:id/handoffs/:handoffId` | IDs | Paquete histórico inmutable con manifiesto, decisiones y hash |

`scope=mine` se calcula en servidor: owner, aprobador, revisor de criterio o responsable de pregunta del actor. `owner` solo filtra la bandeja Equipo. `limit` es 1–50, por defecto 20; `offset` es entero no negativo. La ordenación estable es fecha de actualización descendente e ID. Se admiten `q` de hasta 120 caracteres y valores de estado conocidos.

Respuestas de error: `{error:{code,message},currentRevision?}`. `400` estructura inválida, `401` sesión ausente, `403` permiso/origen inválido, `404` expediente/recurso inexistente, `409` revisión/hash obsoleto o transición bloqueada, `413` límites de entrada, `429` inferencia en curso, `502` fallo de fuente/proveedor, `503` integración no configurada. Los mensajes no incluyen credenciales ni respuestas crudas del proveedor.

`expectedRevision` es la revisión del expediente, no un contador global de la bandeja. Editar A no invalida el borrador B. Dos escrituras sobre la misma revisión de A no pueden sobrescribirse: la segunda devuelve `409` y la UI conserva su edición para comparar.

`clientRequestId` es UUID. Cada expediente conserva recibos de solicitud por actor/operación/payloadHash. Una repetición idéntica no aplica otra mutación; el mismo ID con contenido distinto produce `409`. La creación/importación se serializa y busca el recibo/ticket ya vinculado antes de crear un archivo, evitando duplicados por reintento. `executionId` mantiene la semántica durable/idempotente del adaptador IA; nunca se reutiliza entre expedientes.

## 9. Reutilización real de Azure e IA

Azure: importar `AzureIntake` de `src/onboarding-v2/azure-intake.js` y el validador de enlaces de `src/onboarding-v3/azure-links.js`. Mantener organización/proyecto y política del conector actual. Conservar snapshots inmutables, fecha, revisión, comentarios parciales y estados `extracted`, `metadata-only` o `failed`. TXT/MD/CSV/JSON extraídos son el alcance existente; PDF/Office, URLs embebidas y videos no se presentarán como analizados. Usar un ticket existente no publica nada en Azure.

No reutilizar directamente `importProposal` como ficha V4: añade preguntas técnicas de entorno/build y reproducción por defecto. V4 proyectará título, descripción y criterios como material de origen, y propondrá preguntas funcionales solo cuando correspondan a la ficha. No inventará que todo ticket es un defecto.

IA: reutilizar `DocumentaryAI.generate/preview`, `brokerTransport`, proyección de snapshots y validación de `onboarding.documentary.bounded.v2`. Un adaptador V4 producirá la forma mínima de estado que esas funciones esperan y almacenará su resultado como propuesta del expediente. No llamar a `applyEnrichment` para aplicar directamente la salida: esa función sustituye contexto y añade preguntas técnicas predeterminadas. La incorporación V4 será explícita, por campos y con revisión esperada.

El alcance IA inicial es el mismo de la integración reutilizada: snapshot Azure y texto realmente extraído, semilla y resumen revisado seleccionado. Un expediente manual sin snapshot compatible sigue siendo editable y revisable; su botón IA queda deshabilitado con motivo. No se declara generación IA sobre archivos/URLs manuales no conectados.

Se conservan límites del servicio existente: 48 KB de entrada, 2000 tokens/32 KB de salida, 45 segundos y sin reintento automático. V4 mantiene como máximo una ejecución IA activa por proceso; otras solicitudes reciben `429`, no una falsa cola en ejecución. El trabajo se reserva en el expediente antes de llamar al proveedor y el resultado solo se incorpora a propuestas si actor, expediente, revisión, sourceHash y derivados siguen vigentes. Un fallo o resultado obsoleto no modifica la ficha. Tras reinicio una ejecución incierta se muestra interrumpida y no se reintenta automáticamente.

La UI dirá «Asistencia IA» y distinguirá proveedor configurado, no ejecutado, propuesta generada y fallo. El puente `HermesAgentEngine` de esta rama es candidato y no forma parte del wiring V3 normal; esta SPEC no lo habilita ni atribuye herramientas, repositorios o memoria a la asistencia reutilizada.

## 10. Documento y paquete de entrega

La vista de Negocio contiene la ficha y criterios completos, preguntas pendientes, referencias legibles, estado y versión. El historial técnico, los hashes largos y el detalle del broker se ubican en detalles de evidencia; no interrumpen la lectura funcional. Exportar/impimir un borrador debe conservar el rótulo «Borrador — pendiente de aceptación».

Un handoff aceptado incluye `schema`, `caseId`, `functionalRevision`, `functionalHash`, `preparedBy`, `preparedAt`, `functional`, `criteriaReviews`, `functionalDecision`, `sourceReferences`, `manifest`, `packageHash` y `limitations`. Solo se incluyen referencias y fragmentos necesarios; no credenciales ni estados privados de otras versiones/productos.

Los límites del paquete indican que aún se requieren análisis técnico/arquitectura, estimación, planificación y la SPEC técnica aplicable antes de desarrollar. La vista Técnico/QA usa este paquete como entrada y permite consultar su vigencia; esta primera entrega no promete un editor completo de la arquitectura ni tareas automáticas. Preparar un paquete no equivale a enviarlo por correo/Teams ni a recibir aceptación del destinatario.

## 11. Requisitos no funcionales y seguridad

| ID | Requisito | Evidencia prevista |
|---|---|---|
| NFR-001 | Identidad y permisos se validan en cada endpoint de datos/mutación; seleccionar vista o alterar IDs no concede acceso/decisión. | HTTP con roles/actores sintéticos y casos negativos |
| NFR-002 | V4 usa datos, rutas y cookies propios; las pruebas no alteran V1/V2/V3 ni leen credenciales operativas. | Archivos centinela y comparación antes/después |
| NFR-003 | Ninguna escritura pierde una revisión concurrente; reiniciar conserva expedientes, decisiones y estado de ejecuciones. | Store/HTTP y reinicio de servidor |
| NFR-004 | Campos y fuentes no ejecutan HTML/script; exportaciones privadas requieren sesión y disposición de descarga. | Payloads XSS, cabeceras y acceso anónimo |
| NFR-005 | Teclado, labels, foco visible, errores anunciados y layout sin desborde a 390 px y 1440 px. | Recorrido real de navegador y revisión visual |
| NFR-006 | Consultar/cambiar vista no genera IA, consulta automática Azure ni escritura; los límites y fallos preservan estado humano. | Contadores de adaptadores fixture y snapshots de disco |
| NFR-007 | La bitácora registra actor/fecha/operación/revisión/hash con origen de servidor y conserva decisiones previas. Es evidencia local, no registro inmune al administrador del host. | Modelo/HTTP y verificación de exportación |

Datos tratados: documentación interna, fuentes Azure, asignaciones y nombres/correos de identidad. No se incluyen datos reales en fixtures ni en esta SPEC. Roles/configuración y datos V4 permanecen privados, fuera de Git. El acceso compartido del piloto debe mostrarse claramente y respetar el proyecto autorizado del conector. Se aplica `database-context/database-context-policy.md` de la raíz de gobierno del marco (o `.ecosystem360/` si se instala): esta preparación usa esquema y fixtures anónimos; no incorpora dumps, registros de bases productivas, secretos ni datos reales. El tratamiento de amenazas se detalla también en [threat-model.md](threat-model.md).

Threat model acotado propuesto: manipulación de rol desde UI, aprobación por actor no asignado, replay de una versión vieja, contaminación entre expedientes, inyección en fuentes, respuesta IA tardía, pérdida de actualización y exposición de exportación. Los controles anteriores y sus pruebas son el alcance de validación; no una certificación de seguridad general.

## 12. RACI y decisiones a validar

| Responsabilidad | Accountable / Responsible propuesto |
|---|---|
| Alcance V4 y aceptación de esta SPEC | Solicitante/PO designado |
| Plantilla funcional y circuito del equipo | PM/BA, consultando al responsable de Negocio |
| Aceptación de una funcionalidad en V4 | Aprobador funcional asignado; identidad real se configura fuera de esta SPEC |
| Revisión de criterios | Revisores/QA asignados e independientes del owner |
| Implementación y evidencia | Equipo frontend/backend; responsable técnico |
| Credenciales, roles y publicación futura | Operador autorizado; fuera de la primera entrega local |

Decisiones de producto incluidas en la propuesta CP2 y que requieren aprobación junto con ella:

1. Adoptar la ficha propuesta como primer formato o sustituir sus campos por la plantilla única de PM/BA antes de implementar. La plantilla de la reunión no se presume recibida/aprobada.
2. Aceptar un espacio interno compartido y mapear el aprobador funcional a una identidad ya autorizada con rol `reviewer`; los nombres reales no se asignan por inferencia.
3. Aceptar revisión favorable de todos los criterios antes de la aceptación funcional final, sin exigir fases técnicas previas.
4. Aprobar [ADR-001](adr-001-v4-isolation.md), incluyendo aislamiento, almacenamiento y sujeto de aceptación funcional; confirmar que esta primera entrega acaba en paquete funcional listo para análisis técnico.

Elecciones rutinarias resueltas por esta SPEC: nombres de carpetas/ruta, puerto local, UUID, JSON por expediente, revisión optimista, scripts npm separados y reutilización de adaptadores existentes. No requieren preguntas adicionales una vez aprobado el contrato completo.

## 13. Criterios de aceptacion y plan de pruebas

| ID | Dado / Cuando / Entonces | REQ | Prueba propuesta |
|---|---|---|---|
| AC-01 | Dado V4 con configuración propia, cuando arranca y opera, entonces sirve solo su ruta/datos; cookies V3 no son sesiones locales V4; SSO sin secreto no arranca y no hay escritura en V1/V2/V3. | REQ-001 | `v4 isolates routes sessions and stores` |
| AC-02 | Dados dos expedientes con distintos responsables, cuando dos actores consultan Mi trabajo/Equipo y recargan, entonces ven sus pendientes correctos y se conservan ambos sin reemplazo ni contaminación. | REQ-002 | `v4 lists independent team cases and my assignments` |
| AC-03 | Dado ticket sintético o creación manual, cuando se crea/importa y edita la ficha, entonces original y propuesta/ficha quedan separados; un reintento de importación reutiliza el vínculo y formatos no extraídos se etiquetan correctamente. | REQ-003 | `v4 imports sources without replacing cases or human content` |
| AC-04 | Dadas asignaciones inválidas o preguntas bloqueantes sin respuesta/fundamento, cuando se solicita revisión, entonces el servidor rechaza y señala pendientes; el owner exacto puede responder su pregunta aunque no sea editor, sin modificar el resto de la ficha, y completar permite avanzar. | REQ-004 | `v4 requires assigned owners and resolved functional blockers` |
| AC-05 | Dado criterio con revisión favorable, escenario planificado e hilo de comentarios, cuando cambia su texto/fuente/revisor, entonces esa revisión deja de ser vigente; criterios no afectados conservan la suya, el hilo permanece anclado y nunca se acepta automáticamente el funcional ni se declara QA ejecutado. | REQ-005 | `v4 binds criterion reviews and comments to exact subjects` |
| AC-06 | Dada ficha completa y criterios revisados, cuando el aprobador asignado acepta el hash vigente, entonces queda aceptación funcional sin requerir repositorios, tecnologías ni QA ejecutado; otro actor o hash obsoleto es rechazado. | REQ-006 | `v4 accepts functional scope independently before technical work` |
| AC-07 | Dadas dos ediciones sobre una revisión, cuando se guardan concurrentemente, entonces solo una aplica y la otra devuelve conflicto sin perder su borrador; reinicio conserva historia/decisiones; el ciclo A→B→A nunca reactiva revisiones/aceptaciones antiguas y comentar o preparar handoff no invalida el sujeto funcional. | REQ-007 | `v4 preserves history and rejects stale concurrent writes` |
| AC-08 | Dado adaptador IA/Azure no configurado, fixture válido, fallo o respuesta tardía, cuando el usuario actúa, entonces se muestra el estado real; GET no invoca proveedor; salida es propuesta ligada a un expediente y solo selección humana cambia ficha. | REQ-008 | `v4 keeps cited AI proposals scoped explicit and unapplied` |
| AC-09 | Dado borrador o funcional aceptado, cuando se exporta/prepara handoff, entonces el documento conserva estado/versión; handoff se bloquea sin aceptación y un paquete histórico no cambia tras futuras ediciones. | REQ-009 | `v4 exports business documents and immutable accepted handoffs` |
| AC-10 | Dado navegador real de escritorio/móvil, cuando se recorre bandeja→edición→revisión→aceptación→entrega con teclado, entonces acciones/bloqueos son legibles, no hay desborde y una salida o conflicto preserva/advierte edición pendiente. | REQ-010 | `v4 team journey works across views keyboard and viewport sizes` |

TDD CP3 propuesto: un par `T01-test`/`T01-impl` por grupo de comportamiento anterior, extendido con negativos de permisos, obsolescencia y errores del proveedor donde corresponda. Cada test debe fallar por ausencia/comportamiento incorrecto esperado antes de implementar y registrar RED→GREEN en CP4. Los fixtures no se describirán como ejecuciones corporativas o inferencia real.

Comandos nuevos propuestos: `npm run test:v4` y `npm run check:v4`. La suite V4 usará Node y un navegador Chromium/Chrome ya disponible; el runner descubrirá su ruta mediante configuración, sin instalar dependencias nuevas. Si falta navegador, el gate E2E queda bloqueado y se informa; no se reemplaza por un éxito ficticio.

Regresión proporcional: suites existentes de los módulos importados y pruebas V3 relevantes, sin repetir llamadas pagadas. No se ejecutarán despliegues ni probes reales como parte del test normal. Validación de SSO corporativo/integraciones reales se reportará separadamente si llega a ejecutarse con configuración autorizada.

No se encontró perfil local del producto durante la inspección. Los gates actuales comprobables proceden de `package.json`: `npm test`, `npm run check`, `npm run test:v3` y `npm run check:v3`; los gates V4 se añaden sin sustituirlos. La implementación afecta frontend/backend Node. Se puede proponer un perfil local coherente con esos comandos, pero no es una aprobación adicional ni justifica bloquear de nuevo tras aprobar este contrato; no se cambia el runtime del marco central.

## 14. Gate CP2 → CP3

- [x] Requisitos funcionales REQ-001–REQ-010 y no funcionales identificados como propuesta.
- [x] Contratos de datos, endpoints, permisos y estados definidos como propuesta.
- [x] Criterios AC-01–AC-10 enlazados a pruebas propuestas; ninguna se presenta como ejecutada.
- [x] Alcance y límites reales de Azure/IA documentados.
- [x] Plantilla funcional/alcance y responsables aceptados por el PO.
- [x] Historia LISTA con aprobación citable, o excepción Ready explícita aprobada.
- [x] [ADR-001](adr-001-v4-isolation.md) aceptado y registrado.
- [x] Aprobación humana textual de esta versión CP2 y canal registrados.
- [ ] [CP3](cp3-implementation-plan.md) con Repo Paths, tareas RED→GREEN, perfil/gates y plan TRUST 5 preparado.

**Aprobación humana:** «si» — usuario solicitante, conversación del proyecto, 2026-11-26, respuesta a «¿Apruebas este contrato V4 para construirla?». Aprueba el paquete v1 y autoriza su implementación local. Despliegue público y conexión a credenciales reales siguen fuera del alcance aprobado.
