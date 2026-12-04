# Contrato: reportes de descubrimiento, planeación y entrega Azure

**Estado:** contrato propuesto para integrar en CP2 de `2026-12-03-meeting-contributions`.
**Autorización de trabajo:** el usuario indicó «hazlo» sobre el plan; la implementación de este módulo comienza tras el gate CP2 coordinado por el agente principal. Este documento no acredita una aprobación adicional ni una publicación.
**Base inspeccionada:** `aaa9605`, Node ESM + HTML/CSS/JavaScript. Fecha funcional: 2026-12-03.
**Diseño:** [wireframe adaptable](../design/reports.html) y [flujo](../design/reports-flow.svg). Todos los datos del diseño son sintéticos.

## Evidencia y límites del alcance

- Reunión 3 dic, 18:02–19:03 y 25:10–27:05: el prospecto debe avanzar sin proyecto ni ticket; Negocios coordina, las áreas responden. 24:02: identificar cliente/prospecto.
- 21:34–22:30: formato funcional, versiones, descarga y continuidad del contexto. 32:43–34:12: asignaciones en borrador y entrega explícita al terminar. 56:29: el ciclo con Azure aún no estaba cerrado.
- 20:06–20:30 y 58:33–59:07: se mencionan **dos** calculadoras, una de esfuerzo de desarrollo y otra de cronograma general. Se localizaron dos PDFs en `docs/estrella` del checkout principal: `ID_Estimación DEV_PERT_ Plantilla.pdf` contiene una matriz DEV PERT y `ID_Estimación DEV_PERT_ Plantilla (1).pdf` contiene una ficha de prospecto/iniciativa, no el cronograma general. La extracción, los valores contrastados y las reglas pendientes quedan en [el contrato de calculadoras](calculators.md). No se infieren fórmulas no verificadas, jornadas, productividad, capacidad, calendario laboral ni duración de sprint.
- `DiscoveryReportService` existe y exige Azure; escribe el último HTML en `published-reports/<azureId>/index.html`, conserva diez registros y permite resumen pendiente si Hermes falla. La ruta numeric actual valida sesión, pero no la autorización del caso. Se extiende este servicio; no se construye otro generador.
- `public/onboarding-v4/report.js` ya compone el reporte del caso sin Azure y ofrece impresión por audiencia. Se reutilizan sus secciones y etiquetas de aprobación. El SFA estático y sus tableros `AssignmentBoards` conservan su contrato.
- `implementation-handoff/estimate` de Ecosystem es texto; no constituye una WBS estructurada ni una estimación validada. `POST /api/cases/{id}/handoffs` prepara un paquete local y declara que no publica en Azure. No debe presentarse como entrega Azure ejecutada.

## Fases y dependencias

| Fase | Entrega concreta | Dependencia / estado |
|---|---|---|
| R1 | Reportes sin Azure, archivo de versiones y acceso por caso | Implementable tras CP2, independiente de calculadoras y de escritura Azure |
| P1 | WBS estructurada, revisión humana y responsables visibles | Implementable tras CP2; no parsear prosa IA como tareas aprobadas |
| P2 | Horas y fechas **manuales**, totales y estado incompleto explícitos | Implementable tras P1; no necesita fórmulas externas |
| P3 | Cálculo automático de esfuerzo y cronograma | **Bloqueado** por validación de las reglas extraídas del PDF DEV y por el cronograma general aún no identificado; detalle y adenda en `calculators.md` |
| AM1 | Importación, búsqueda y vinculación entre varias organizaciones autorizadas | **Contrato propuesto pendiente de aprobación CP2/ADR**; preferencia de usuario «Varias organizaciones autorizadas». No afirmar que existe hoy ni asumir conexiones/credenciales |
| A1 | Vista previa local y descargable de entrega Azure | Implementable tras P1; reutiliza aceptación funcional vigente y paquete handoff |
| A2 | Confirmación que publica tareas/asignaciones en Azure | **Bloqueado** por mapa de work items/campos y escritor autorizado por conexión/destino; no sustituir por un éxito simulado. La lectura multi-org AM1 no otorga escritura |

## R1: modelo exacto y compatibilidad

Se mantiene `state.discoveryReports`, con entradas nuevas `schema: 'onboarding.v4.discovery-report.v2'`. Los campos existentes continúan; no se eliminan versiones publicadas al superar diez entradas. Las versiones previas sin HTML propio se muestran como `legacy` y no se inventa su contenido histórico.

```ts
type ReportEntry = {
  schema: 'onboarding.v4.discovery-report.v2';
  id: string;                  // UUID servidor, reportId
  caseId: string;              // UUID expediente
  version: number;             // entero monotónico por caso, incluye intentos fallidos
  requestId: string;           // UUID clientRequestId
  requestHash: string;         // SHA-256 de actor + body normalizado
  actorId: string;
  azureId: number | null;
  status: 'running' | 'published' | 'failed';
  startedAt: string; finishedAt?: string;
  source: {
    caseRevision: number; functionalVersion: number;
    functionalHash: string; contextDependencyHash: string;
    ecosystemJobId: string | null;
    azure: { connectionId: string|null; organization: string; project: string; workItemId: number } | null;
  };
  stages: Array<{
    id: 'recolectar' | 'redactar' | 'renderizar' | 'publicar';
    status: 'pending' | 'completed' | 'skipped' | 'cancelled';
    finishedAt?: string; reason?: string;
  }>;
  url?: string;               // alias latest, compatible con consumidor actual
  versionUrl?: string;        // URL canónica inmutable
  contentHash?: string;       // SHA-256 bytes HTML
  errorCode?: string;
};
```

El cliente no envía `caseId`, `actorId`, `version`, hashes ni URL dentro del body. Se derivan del servidor. Sin fuente Azure, `azureId/source.azure = null` y encabezado «Descubrimiento · sin Azure». La identidad comercial usa la clasificación explícita del caso si existe; nunca se deduce del título ni se inventa una empresa. Fuentes no leídas se señalan como tales.

Se captura **una sola instantánea** del expediente admitido, antes de incrementar su revisión por el job. Resumen, cuerpo, referencias y hashes se generan desde ella; no se combina el resumen antiguo con un `fresh` posterior. Una modificación concurrente no invalida el HTML histórico: la UI lo muestra como «versión anterior» comparando hashes. Generar reporte no aprueba el funcional ni cambia `functionalVersion`.

### APIs

Base JSON: `/dashboard/onboarding-v4/api/cases/{caseId}`. Toda respuesta JSON conserva `Cache-Control: no-store`.

| Método y ruta | Entrada | Salida / reglas |
|---|---|---|
| `POST /discovery-report` existente | `{clientRequestId, expectedRevision?}` | `202 {report, replay:false}`. `expectedRevision` es opcional para compatibilidad con el hook/UI actual; si se envía debe coincidir. Replay idéntico: `200 {report,replay:true}`. UUID con otro actor/payload: `409 request-conflict`. Solo editor autorizado al caso. |
| `GET /discovery-report` existente | — | `200 {report: ReportEntry|null}`; conserva último intento/progreso, aunque falle. |
| `GET /discovery-reports` nuevo | — | `200 {reports: ReportEntry[], latestPublishedId:string|null}` orden descendente por versión; nunca rutas de disco ni snapshot privado. |
| `GET /discovery-reports/{reportId}` nuevo | — | `200 {report}`; el report debe pertenecer a ese caso; `404 report-not-found`. |
| `GET /dashboard/enrich/cases/{caseId}/` nuevo | — | HTML de la última versión publicada del caso; un intento fallido no desplaza la última válida. |
| `GET /dashboard/enrich/cases/{caseId}/versions/{reportId}/` nuevo | — | HTML inmutable de esa versión; `409 report-not-ready` si no está publicada, `404` si no pertenece. |
| `GET /dashboard/enrich/{azureId}/` existente | — | Alias de última publicación del caso asociado a ese ticket; mantiene slash opcional/index.html y redirección existente. Resolver caso, autorizar y servir. |

`/dashboard/enrich/sfa/` **no** es capturada por ninguna expresión de estas rutas. El servicio V4 continúa devolviendo 404 para ella, permitiendo que su servicio estático habitual la atienda. No cambiar su contenido ni su tablero con R1.

Un ID numeric no identifica organización/proyecto por sí mismo. Los aliases numeric ya existentes quedan ligados a su tuple legado `{organization,project,workItemId}` mediante índice servidor: habilitar otra organización no puede redirigir el enlace histórico hacia otro caso. Si no existe ese vínculo legacy y hay más de un tuple con el mismo número, devolver `409 report-ambiguous` sin títulos/datos ajenos y utilizar la URL canónica por caso. No escoger silenciosamente el primero ni limitar la ambigüedad a lo visible por un usuario. El alias se resuelve contra el almacén y la vinculación Azure; no se acepta un `caseId` arbitrario aportado por el cliente. Si el índice legacy no puede reconstruirse inequívocamente, bloquear ese alias hasta su conciliación; el HTML por caso sigue disponible.

Persistencia nueva: `published-reports/cases/<caseId>/<reportId>/index.html`, directorios `0700`, archivo `0600`, escritura temporal + rename. El registro publicado se compromete solo después del archivo completo. El último publicado se obtiene de metadatos, no de un archivo suelto. Lectura limita UUIDs y rechaza symlinks como `CaseStore`. Reporte borrado lógicamente: `410 case-deleted`; no servir su archivo residual.

Compatibilidad legacy: el alias numeric puede servir su `index.html` anterior **solo** tras resolver inequívocamente su caso por metadatos Azure y aplicar autorización. Un HTML huérfano sin caso no se sirve (`404`). El índice de versiones identifica `legacy:true`, `versionUrl:null` cuando no existe un snapshot propio. No atribuir el contenido actual a varios reportes históricos. No retirar archivos existentes en una migración destructiva.

### Autorización y generación

- Tanto cada API como cada HTML llaman a `catalog.resolve(state, actor)` antes de leer contenido, progreso o hashes. Una sesión corporativa por sí sola no concede acceso al caso. `403 forbidden` según la política existente; 401 en revisión local y redirección SSO cuando falta sesión.
- `DiscoveryReportService.generate` también comprueba rol y acceso; no depende exclusivamente del router. La pérdida de acceso antes de publicar termina el job como `failed/forbidden`, sin generar un archivo nuevo.
- El hook automático conserva `discoveryReport.auto=false` por defecto, usa al actor autorizado del job y no recurre al primer editor global si ese actor perdió permiso. `syntheticReportRequestId(job.id)` mantiene idempotencia.
- Si Hermes no está disponible, se publica la instantánea autorizada con resumen pendiente, como hoy. Un error de autorización del catálogo **no** se captura como si fuera indisponibilidad de Hermes.
- HTML con `artifactHtml`, sin scripts activos; CSP `default-src 'none'; style-src 'unsafe-inline'; img-src data:; frame-ancestors 'self'; base-uri 'none'; form-action 'none'`, `private, no-store`, `nosniff`. La descarga/impresión conserva la misma autorización.

## P1/P2: WBS, revisión y planeación manual

Agregado nuevo `state.planning` (ausente equivale a vacío). Sus cambios incrementan `state.revision` y `planning.revision`, pero no son aceptación funcional ni cambian el hash funcional existente. La revisión WBS se liga al hash funcional y queda obsoleta cuando cambia alcance/funcional.

```ts
type Planning = {
  schema: 'onboarding.v4.planning.v1'; revision: number;
  tasks: Array<{
    id: string; parentId: string|null; title: string; // id local estable
    areaId: string; ownerId: string|null;
    sourceRefs: string[]; dependsOn: string[];
    basis: 'human'|'ai-proposed';
    estimatedHours: number|null;                  // manual, jamás inferido
    estimateNote: string;
    startDate: string|null; endDate: string|null; // YYYY-MM-DD manual
    sprintLabel: string|null;                     // etiqueta, no cálculo
  }>;
  wbsReview: null|{
    decision:'accept'|'return'; actorId:string; at:string;
    reason:string; wbsHash:string; functionalHash:string;
  };
  updatedAt: string|null;
};
```

`wbsHash = hash(tasks.map(({id,parentId,title,areaId,ownerId,sourceRefs,dependsOn,basis}) => ...))`, en orden estable por id. La estimación y fechas no participan de ese hash. Los responsables deben existir y tener acceso previo al caso; `ownerId:null` se muestra «Sin responsable». No se concede acceso por asignar ni se modifica `TeamDirectory` o el tablero SFA. El selector reutiliza personas/áreas elegibles y muestra el origen del responsable cuando se importe desde un tablero.

| Método/ruta | Body exacto | Comportamiento |
|---|---|---|
| `GET /planning` | — | `{planning, caseRevision, canEdit, status, metrics, calculatorStatus}`. `status`: `empty|needs-review|reviewed|stale`; `metrics`: `{leafCount,estimatedLeafCount,knownHours,complete}`; `calculatorStatus:{effort:'not-configured',schedule:'not-configured'}` hasta P3. |
| `POST /planning` | `{expectedRevision,clientRequestId,action:'replace-wbs',tasks}` | Reemplaza estructura propuesta. Cada tarea envía solo `id,parentId,title,areaId,ownerId,sourceRefs,dependsOn,basis`; conserva horas/fechas por id si no cambió el contenido de esa tarea. Una tarea nueva/cambiada tiene horas/fechas null. Invalida revisión WBS. |
| `POST /planning` | `{expectedRevision,clientRequestId,action:'review-wbs',decision,reason,wbsHash,functionalHash}` | Editor con acceso acepta/devuelve estructura exacta. `reason` requerido. Hash cambiado: `409 stale-subject`. No sustituye aprobación funcional del PO. |
| `POST /planning` | `{expectedRevision,clientRequestId,action:'set-estimates',items:[{taskId,estimatedHours,estimateNote}]}` | Requiere WBS aceptada vigente; solo hojas, horas numéricas finitas ≥0 o null. Sin default 0. |
| `POST /planning` | `{expectedRevision,clientRequestId,action:'set-calendar',items:[{taskId,startDate,endDate,sprintLabel}]}` | Requiere WBS aceptada y estimaciones de hojas completas; fechas manuales reales y fin≥inicio. `null/null` permite quitar fecha. No autocalcula duración, disponibilidad ni sprint. |

Mutaciones devuelven la misma vista que GET. Autorización de caso + editor, Origin y recibos idempotentes según patrón `mutate`; `expectedRevision` refiere **al caso**, no al agregado. Replay no duplica auditoría; contenido diferente con UUID repetido: `409 request-conflict`; revisión vieja: `409 stale-revision`.

Validación: máximo 1000 tareas y 100 dependencias/referencias por tarea; ids 1–120 caracteres alfanuméricos con `_.:-`; título 1–2000, nota/motivo ≤4000, sprint ≤120. No referencias a ids inexistentes, padre a sí mismo, ciclos padre/dependencias ni dependencia a sí mismo. `sourceRefs` pertenecen a artefactos/fuentes autorizados del caso; un item humano puede tener lista vacía. Campos extra: `400 invalid-input`. Body máximo actual 1 MiB.

Solo se suman horas de hojas (`knownHours`); no se suman subtotales de padres dos veces. `complete` es falso mientras una hoja tenga null. UI: «Horas capturadas» si incompleto; no mostrar total final ni días inferidos. P2 presenta una agenda de fechas manuales; el modo «Calcular cronograma» permanece deshabilitado con dependencia explícita. Cambiar una estimación invalida fechas de esa tarea (las pone null) y exige revisarlas; no altera otras fechas silenciosamente.

P3 reutiliza la evidencia del PDF DEV localizado y [contracts/calculators.md](calculators.md). Antes del cálculo automático se ratifican versión, entradas, fórmulas contrastadas y ejemplos esperados. El segundo PDF no acredita reglas de cronograma: aún se necesita identificar ese instrumento y distinguir esfuerzo, duración, capacidad, días no laborables y duración de sprint. El formulario manual funciona durante ese bloqueo. `calculatorStatus` indica integración no configurada, no ausencia de documentos.

## AM1: varias organizaciones autorizadas — propuesta contractual

**Preferencia registrada:** el usuario eligió «Varias organizaciones autorizadas». Esto define el alcance deseado, pero no acredita una lista de organizaciones, permisos o credenciales ya configurada. La implementación AM1 queda sujeta a aprobación del contrato CP2/ADR. El servidor actual utiliza un solo `azureScope`/conector; lo siguiente es comportamiento propuesto.

El servidor administra un registro versionado de conexiones, fuera de formularios públicos. La UI selecciona referencias de ese registro; no registra organizaciones arbitrarias ni recibe tokens. No crear conexiones reales con nombres de clientes mencionados en reuniones.

```ts
type AzureConnectionRegistry = {
  schema:'onboarding.v4.azure-connections.v1'; revision:number;
  legacyDefault: {connectionId:string; project:string}|null;
  connections:Array<{
    id:string; label:string; organization:string; // URL HTTPS canónica registrada
    enabled:boolean; secretRef:string;           // referencia privada, nunca valor secreto
    readerActorIds:string[]; writerActorIds:string[];
    projects:Array<{
      project:string; readerActorIds:string[]; writerActorIds:string[];
    }>;
  }>;
};
type AzureTarget = {
  connectionId:string; organization:string; project:string; workItemId:number;
};
```

`id` es estable, opaco y único (1–120 caracteres alfanuméricos con `_.:-`). Una organización normalizada tiene una sola conexión activa en este registro; se rotan referencias de credencial sin cambiar el id. `organization/project/workItemId` identifica el recurso externo; `connectionId` identifica su conector autorizado. No tratar `workItemId` ni `project` aislados como claves globales.

Permiso efectivo de lectura: conexión habilitada **y** actor en `readerActorIds` de conexión **y** de proyecto, además de `catalog.resolve` para el caso/proyecto contextual. Escritura requiere además listas writer y conector de escritura de A2. Rol editor no salta estas comprobaciones. Otorgar acceso a una conexión no concede acceso a fuentes/repositorios del catálogo ni reclasifica un caso. La revocación se comprueba en cada búsqueda, importación, refresh, lectura de reporte y confirmación; no solo en el selector. Los reportes sin Azure aplican únicamente autorización de caso.

Para casos existentes, `sourceSnapshot.snapshot.organization/project/root.id` conserva su forma y su hash original. Nuevas capturas agregan `sourceSnapshot.azureConnectionId` como metadata de servidor fuera del snapshot. En legacy se resuelve el tuple contra el registro sin alterar hashes/versiones funcionales; `connectionId:null` solo indica captura antigua aún no conciliada. Si no hay conexión única autorizada, una lectura remota falla explícitamente y no se usa el conector default como fallback.

### APIs multi-org propuestas

Las rutas de esta tabla llevan prefijo `/dashboard/onboarding-v4/api`. Origin, sesión y rol editor conservan sus reglas actuales; conexiones/targets se validan antes de realizar llamadas remotas.

| Método/ruta | Entrada | Respuesta y compatibilidad |
|---|---|---|
| `GET /azure/connections` nuevo | — | `200 {registryRevision, legacyDefault:{connectionId,project}|null, connections:[{id,label,organization,projects:[{project,canRead,canWrite}]}]}`. Solo conexiones/destinos autorizados; sin secretRef, credenciales ni listas de actores. `legacyDefault` proyecta únicamente el destino fijo autorizado para conservar el flujo existente; nunca selecciona la primera conexión. |
| `POST /guide/azure/lookup` existente, ampliado | `{input, connectionId?, project?}` | `input` admite URL completa, ID o título. URL completa resuelve organización/proyecto contra registro y devuelve `items:[{id,title,project,target:AzureTarget,importAllowed,existingCaseId}]`. ID/título requieren destino explícito o `legacyDefault` fijo. Los dos campos adicionales van juntos; si contradicen la URL: `409 azure-target-mismatch`. |
| `GET /azure/search` existente, ampliado | `q`, `connectionId?`, `project?` | Mismo alcance explícito/default que lookup; cada resultado incluye `target`. No búsqueda cruzada automática que combine resultados indistinguibles. |
| `POST /cases/import-azure` existente, ampliado | `{clientRequestId,workItemId,connectionId?,project?}` | Los campos opcionales van juntos. La organización se deriva del registro. Deduplicación/recibos por tuple completo; un ticket igual en otro ámbito no devuelve el caso equivocado. Si el caso ya existe y no es legible por el actor, 403 sin título/id de ese caso. |
| `POST /cases/{id}/azure-link` existente, ampliado | `{expectedRevision,clientRequestId,workItemId,connectionId?,project?}` | Preserva aprobación vigente, unicidad y ADR-010; autorización del caso actual y prospectivo con la vinculación. Un destino contradictorio con el catálogo: `409 scope-changed`, no reclasificación silenciosa. |
| `POST /cases/{id}/azure-refresh` existente | `{expectedRevision,clientRequestId}` | Usa exclusivamente connectionId + tuple de la fuente guardada. El cliente no puede cambiar organización/proyecto mediante refresh. |

Las peticiones antiguas sin connectionId/project solo usan `legacyDefault` configurado expresamente con el alcance anterior. Si no está configurado: `400 azure-target-required`. No escoger la primera conexión, la única visible temporalmente ni una organización según el texto de negocio. Un UUID de solicitud reutilizado con otro destino produce `409 request-conflict`.

Parser de URL: aceptar únicamente la forma HTTPS de work item soportada por el parser y cuyo host/organización/proyecto resuelvan al registro, con ID entero positivo. Permitir el formato legacy de Azure solo si su equivalencia está declarada por configuración; nunca deducir un dominio libre. La URL se interpreta localmente: la consulta se realiza mediante el conector registrado, sin fetch directo a la URL del usuario. Rechazar credenciales embebidas, hosts arbitrarios, paths inválidos y destino no autorizado (`422 azure-target-not-allowed`, sin revelar configuraciones ajenas). Sin disponibilidad del conector: `503 azure-disabled`; recurso no encontrado dentro del destino autorizado: `404 work-item-not-found`.

Las URLs de creación precargadas se construyen desde el destino seleccionado/registrado; no fijar una empresa en el código. La UI muestra conexión, organización, proyecto y número antes de importar/vincular y en el borrador de entrega. La política actual de catálogo decide si un contexto no mapeado puede consultarse como expediente: nunca se busca automáticamente conocimiento de otra organización/cliente.

El índice de aliases numeric registra `{azureId,caseId,organization,project,workItemId}` para el vínculo legacy; se crea bajo lock y valida contra el almacén. Un nuevo reporte en otra organización con el mismo azureId obtiene URL por caso y no reemplaza el índice ni el HTML legacy. El acceso al alias vuelve a comprobar la conexión/destino que representa además de `catalog.resolve`. `/enrich/sfa/` queda fuera de este mecanismo.

## A1/A2: borrador revisado antes de escribir en Azure

La creación/consulta de borradores es local; el gateway actual sigue declarando `azure.mode:'read-only'`. A1 no modifica tickets. No confundir «publicar reporte HTML» con «publicar en Azure».

`POST /delivery/azure-drafts` recibe `{expectedRevision,clientRequestId,handoffId,planningRevision}` y genera un borrador inmutable si el handoff y la aceptación funcional siguen vigentes, existe fuente Azure inequívoca y WBS aceptada. Si no hay ticket, devuelve `409 azure-link-required`; el flujo existente crear en Azure/vincular sigue siendo el paso previo. No se exige calendario automático. Tras AM1, el destino se deriva de connectionId + tuple vinculado y sus permisos; no se envía una URL/destino arbitrario en esta operación. Un cambio de destino exige nueva vinculación/revisión según contrato y nuevo borrador, no editar el borrador congelado.

```ts
type AzureDeliveryDraft = {
  schema:'onboarding.v4.azure-delivery-draft.v1';
  id:string; caseId:string; status:'draft'|'publishing'|'published'|'failed'|'uncertain';
  actorId:string; createdAt:string; handoffId:string;
  source:{functionalHash:string; planningRevision:number; planningHash:string};
  target:{connectionId:string; organization:string; project:string; parentWorkItemId:number};
  items:Array<{
    localTaskId:string; parentLocalTaskId:string|null; title:string;
    areaId:string; ownerId:string|null; estimatedHours:number|null;
    startDate:string|null; endDate:string|null; dependsOn:string[];
  }>;
  previewHash:string;
  blockers:Array<{code:string;taskId?:string;message:string}>;
  results:Array<{localTaskId:string;workItemId:number;url:string}>;
};
```

Respuesta `201 {draft}`; `GET /delivery/azure-drafts/{draftId}` devuelve `{draft, canPublish:false}` en A1. La UI muestra destino, parent, tareas, asignados, horas, fechas y faltantes; permite exportar el borrador por descarga local. El campo `results` permanece vacío. Datos internos del conector no salen al cliente.

Endpoint reservado para A2, **no habilitar en A1**: `POST /delivery/azure-drafts/{draftId}/confirm` body `{expectedRevision,clientRequestId,previewHash,confirm:true}`. Requiere editor autorizado al caso, permisos vigentes de escritura en conexión/destino, aceptación/hash vigentes y cero bloqueantes; admite `202 {delivery}` solo cuando exista escritor configurado para ese connectionId. Sin escritor: `503 azure-write-disabled`, nunca `published`. Hash desactualizado: `409 stale-delivery`. El contrato A2 debe fijar tipos/campos Azure por destino, traducción de personas/áreas, jerarquías y política de operaciones remotas antes de implementarse.

La confirmación publica exactamente la versión revisada; guarda recibos por tarea local y destino. Reintento confirmado no vuelve a crear tareas. Respuesta remota incierta ⇒ `uncertain`, conciliar antes de reintentar; no repetir escritura ciegamente ni por otro conector. Ese comportamiento forma parte de los tests A2, no una capacidad acreditada de A1.

## Criterios de aceptación y pares TDD

| Par | Prueba RED antes de implementar → GREEN | Fase |
|---|---|---|
| RP01 | `discovery_report_without_azure_publishes_case_url` — reporte de expediente documental sin ticket, fuentes y resumen pendiente honestos | R1 |
| RP02 | `report_versions_preserve_previous_bytes_and_latest_success` — v1 permanece igual tras v2 y fallo v3 | R1 |
| RP03 | `report_uses_single_snapshot_when_case_changes_during_summary` — texto/hashes de una sola revisión | R1 |
| RP04 | `report_api_and_html_require_case_access` — editor de otro caso no genera/lista/lee por URL directa; revocación efectiva | R1 |
| RP05 | `numeric_report_alias_authorizes_case_and_preserves_sfa_route` — numeric válido, ambiguo, huérfano y `/sfa/` | R1 |
| RP06 | `report_request_replay_is_bound_to_actor_and_payload` — doble click/reintento y conflicto | R1 |
| RP07 | `report_deleted_case_and_unsafe_paths_never_serve_html` — borrado lógico, UUID extraño, traversal/symlink | R1 |
| RP08 | `auto_report_never_falls_back_to_unrelated_editor` — revocación del actor original y toggle apagado | R1 |
| RP09 | `planning_requires_review_before_hours_and_calendar` — revisar WBS→horas→fechas; rechazo y hashes viejos | P1/P2 |
| RP10 | `planning_validates_graph_and_does_not_double_count_parents` — ciclos, faltantes, horas null/0 y hojas | P1/P2 |
| RP11 | `planning_manual_estimates_never_invent_calendar_or_formula` — fechas manuales, calculadoras no configuradas, invalidación | P2 |
| RP12 | `planning_replay_and_concurrent_edits_preserve_audit` — revisión concurrente y recibos | P1/P2 |
| RP13 | `azure_delivery_preview_never_calls_writer` — A1 solo local, fuente/aceptación requeridas | A1 |
| RP14 | `azure_delivery_confirm_requires_current_preview_and_reconciles_unknown` — contrato escritor y respuesta incierta | A2 bloqueada |
| RP15 | `report_and_planning_mobile_keyboard_states` — versión, carga, error, datos vacíos, permisos, agenda y foco a 390 px/1280 px | R1/P1/P2 |
| RP16 | `azure_full_url_resolves_only_registered_authorized_target` — URL completa, selector contradictorio, host arbitrario y conexión revocada | AM1 propuesta |
| RP17 | `azure_same_work_item_id_in_two_organizations_stays_isolated` — lookup, importación, vínculo y refresh por tuple completo | AM1 propuesta |
| RP18 | `azure_legacy_default_and_numeric_alias_never_switch_target` — conexión nueva no altera alias/import legacy; ambigüedad explícita | AM1 propuesta |
| RP19 | `azure_connection_grant_never_bypasses_catalog_or_write_permission` — lectura/escritura y grants de catálogo independientes | AM1/A2 propuestas |

Modificar los tests vigentes que exigen rechazo de reportes sin Azure: esa expectativa cambia expresamente por RP01. Mantener los casos de rol, Hermes ausente, hook y rutas legacy con fixtures autorizados por caso. No adaptar una expectativa para esconder un bug.

Comandos de gates: `npm run check:v4`, `npm run test:v4`; suites focales `node --test test/v4-discovery-report.test.js` y nuevos tests de planeación/entrega según CP3. Registrar salida RED/GREEN en CP4, no marcar pruebas ejecutadas desde esta especificación. TRUST 5, governance strict y comprobación de adaptadores pertenecen al cierre de la feature coordinado por el agente principal.

## Repo Paths y decisiones pendientes

| Ruta | Cambio previsto |
|---|---|
| `src/onboarding-v4/discovery-report.js` | Extender servicio, snapshot, autorización, historial y publicación por caso |
| `src/onboarding-v4/server.js` | APIs, rutas canónicas, alias seguro; no enrutar SFA |
| `src/onboarding-v4/knowledge-catalog.js` | Reutilizar `resolve`; no abrir permisos globales |
| `public/onboarding-v4/app.js`, `report.js`, `report-print.css` | Historial y enlace de versión; mantener impresión por audiencia |
| `src/onboarding-v4/planning-service.js` nuevo | Agregado y validaciones P1/P2 |
| `public/onboarding-v4/planning.js` nuevo | WBS, horas y fechas manuales |
| `src/onboarding-v4/azure-delivery.js` nuevo | Solo borrador local A1; escritor A2 tras adenda |
| `src/onboarding-v4/runtime-config.js`, `integrations.js`, `guide.js` y nuevo adaptador de conexiones | AM1 propuesto: registro servidor, resolución de URL y conectores por destino, tras aprobar contrato |
| `test/v4-discovery-report.test.js`, nuevos `test/v4-planning*.test.js`, `test/v4-azure-delivery*.test.js` | Evidencia de comportamiento y autorización |

Decisiones para ADR de la feature: identidad de reporte por caso frente a Azure; versiones inmutables y alias legacy; registro de conexiones multi-org y autorización por destino; planeación separada de aceptación funcional; escritor Azure en fase propia. Pendientes para P3: validar reglas del PDF DEV y localizar/ratificar cronograma según `calculators.md`. Para AM1: aprobar contrato y configurar lista real de conexiones/destinos/permisos por servidor; para A2, mapa y permisos del escritor. Ninguna de estas dependencias impide R1/P1/P2/A1 sobre el alcance Azure actual autorizado. No crear conexiones/clientes reales, migrar SFA ni publicar cambios externos como parte de esta documentación.
