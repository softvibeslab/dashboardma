# Verificación independiente de hallazgos

**Fecha:** 2026-12-04, zona America/Cancun.  
**Ejecutor:** agente `mapear_qa`, verificador independiente.  
**Modo:** inspección de código y reproducción local con datos sintéticos.  
**Resultado:** cuatro hallazgos de severidad **medio** y uno **bajo** respaldados por inspección y reproducciones locales; sin cambios productivos. F03 tiene síntoma confirmado en vivo y causa reproducida localmente; no se compararon hashes exactos de producción. F06/F07 se verificaron en el worktree del renderer indicado en sus secciones.  
**Base local:** worktree `dashboardma/.runtime/v4-meeting-contributions`, HEAD `cd12bdd6c8c492481b49696ba23a3882cb35d6eb`.

La observación en navegador fue aportada por el agente que ejecutó la prueba: enlace humano Azure ausente, apertura del adjunto Azure deshabilitada, copia del PDF disponible en bóveda y cobertura con una referencia sin lectura. Este verificador no operó la UI ni consultó APIs o secretos. Los ejemplos de este documento son sintéticos; no contienen información del requerimiento real.

**Límite de evidencia:** identificar el HEAD y reproducir las funciones locales no certifica que producción ejecute ese commit o que no existan diferencias locales. Los hallazgos de código respaldan los síntomas aportados; no sustituyen una comparación del artefacto desplegado. Las reproducciones no evalúan conectividad, permisos reales, contenido del PDF ni calidad de la respuesta del modelo.

## F01 — Apertura Azure incompatible con conexiones múltiples

**Severidad: medio. Estado: confirmado en código local y reproducción sintética.**

La UI restringe el enlace humano y la apertura del adjunto a una organización y un proyecto históricos, mientras que el conector servidor acepta destinos autorizados por conexión. Además, el conector canonicaliza la organización a minúsculas y la UI compara con un literal de distinta capitalización. Esto puede ocultar enlaces y deshabilitar adjuntos válidos aunque el servidor pueda recuperarlos y guardarlos en la bóveda.

Referencias relativas a la raíz del worktree:

- `public/onboarding-v4/attachment-viewer.js:11`: validación de organización/proyecto mediante literales y comparación sensible a mayúsculas.
- `public/onboarding-v4/attachment-viewer.js:13`: URL humana fijada al destino histórico.
- `public/onboarding-v4/attachment-viewer.js:14`: exige `item.webUrl` idéntico a esa URL.
- `public/onboarding-v4/attachment-viewer.js:18`: ruta de adjuntos limitada al destino histórico.
- `public/onboarding-v4/attachment-viewer.js:23`: calcula `available` con el mismo destino fijo.
- `public/onboarding-v4/context.js:59`: la acción depende de `available` o del texto extraído del snapshot.
- `public/onboarding-v4/context.js:61`: sin acción, el botón se renderiza `disabled`.
- `src/onboarding-v4/azure-connections.js:4`: normalización de la organización a minúsculas.
- `src/onboarding-v4/azure-intake.js:6`: el conector utiliza esa organización canonicalizada.
- `src/onboarding-v4/azure-intake.js:74`: devuelve los datos del work item y no sintetiza `webUrl`.
- `src/onboarding-v4/azure-intake.js:89`: la organización del snapshot procede del conector.
- `src/onboarding-v4/server.js:132`: el servicio de adjuntos resuelve el conector según la fuente.
- `src/onboarding-v4/attachments.js:30`: valida contra el scope del conector resuelto.
- `src/onboarding-v4/attachments.js:70`: obtiene el conector de la fuente antes de recuperar el archivo.

**Impacto observado:** acceso humano al origen/adjunto bloqueado desde esa sección. La copia de bóveda es una ruta alternativa; no se concluye que el archivo falte o que haya fallado la credencial.

## F02 — Cobertura conserva el adjunto sin lectura tras su ingesta

**Severidad: medio. Estado: confirmado en código local y reproducción sintética.**

Conservar el snapshot Azure y una copia inmutable en bóveda es intencional. El defecto está en su reconciliación para la selección y la cobertura: la referencia Azure continúa como `unsupported/not-read`, la referencia de bóveda se agrega como lista y ambas se cuentan. El gate de contexto completo sigue rechazando la referencia anterior aunque la copia ya tenga extracción disponible.

Referencias relativas a la raíz del worktree:

- `work/features/2026-12-03-v4-azure-import-enriquecimiento-inicial/cp4-validation.md:37`: decisión explícita de conservar el snapshot y registrar procedencia en `origin`.
- `src/onboarding-v4/azure-intake.js:63`: el adjunto nace como `metadata-only`.
- `src/onboarding-v4/azure-intake.js:66`: la extracción directa de ese conector omite formatos como PDF; la bóveda los procesa después.
- `src/onboarding-v4/vault-ingest.js:49`: guarda `origin.sourceRef` y la relación con la fuente Azure.
- `src/onboarding-v4/vault-ingest.js:53`: registra la nueva referencia de bóveda.
- `src/onboarding-v4/vault-ingest.js:58`: une la selección anterior con la nueva referencia sin retirar ni sustituir la referencia Azure.
- `src/onboarding-v4/context-state.js:31`: el adjunto sin texto en el snapshot se proyecta como `not-read` y `unsupported`.
- `src/onboarding-v4/context-state.js:38`: comienza con las referencias Azure.
- `src/onboarding-v4/context-state.js:44`: agrega las referencias de archivo de bóveda.
- `src/onboarding-v4/context-state.js:57`: rechaza contexto completo cuando alguna referencia seleccionada no está lista.
- `src/onboarding-v4/context-coverage.js:8`: selecciona ambas referencias sin conciliarlas por procedencia.
- `src/onboarding-v4/context-coverage.js:19`: contabiliza por separado la referencia extraída y la no disponible.
- `src/onboarding-v4/auto-enrich.js:54`: el enriquecimiento automático usa `allowPartial:true`, lo cual permite continuar.

**Impacto comprobado:** dos referencias para el mismo adjunto producen una extraída y una no disponible, y el gate sin permiso parcial devuelve `context-not-ready`. Esto respalda una advertencia de cobertura duplicada o desactualizada. No demuestra doble descarga, pérdida del PDF ni que Hermes haya omitido su copia extraída.

## Reproducción ejecutada

Comando ejecutado desde la raíz del worktree: `node --input-type=module`, con el siguiente programa por entrada estándar. No escribe archivos, no instancia conectores de red ni llama servicios externos. Resultado del proceso: **exit 0**; se capturan y muestran los resultados para inspección, sin tratar ese código de salida como aprobación del comportamiento.

```javascript
import {boundWorkItemUrl,attachmentPresentation} from './public/onboarding-v4/attachment-viewer.js';
import {canonicalOrganization} from './src/onboarding-v4/azure-connections.js';
import {contextSourceRecords,assertContextReady} from './src/onboarding-v4/context-state.js';
import {contextCoverageSummary} from './src/onboarding-v4/context-coverage.js';
const organization=canonicalOrganization('https://dev.azure.com/QA_DEMO'),project='Sandbox';
const attachment={name:'synthetic.pdf',url:`${organization}/${project}/_apis/wit/attachments/abcd-1234`,status:'metadata-only'};
const item={id:8101,rev:13,fields:{'System.TeamProject':project},webUrl:`${organization}/${project}/_workitems/edit/8101`,attachments:[attachment],relations:[{rel:'AttachedFile',url:attachment.url}]};
const snapshot={organization,project,root:item};
console.log(JSON.stringify({test:'F01',organization,boundUrl:boundWorkItemUrl(snapshot),attachment:attachmentPresentation(snapshot,item,attachment)},null,2));
const fileId='00000000-0000-4000-8000-000000000001',sourceRef='AZ-8101-r13:attachment-0';
const state={sourceSnapshots:[{id:'snapshot',version:13,snapshot}],contextFiles:[{id:fileId,name:'synthetic.pdf',activeVersion:1,origin:{sourceRef},versions:[{version:1,sourceId:'FILE-'+fileId+'-v1',status:'ready',fragmentCount:5,extractedHash:'a'.repeat(64),coverage:{partial:false,processedUnits:5,discoveredUnits:5}}]}]};
let readiness;try{assertContextReady(state);readiness='ready';}catch(e){readiness={code:e.code,sources:e.sources};}
console.log(JSON.stringify({test:'F02',sources:contextSourceRecords(state).map(s=>({id:s.id,status:s.status})),coverage:contextCoverageSummary(state),readiness},null,2));
```

Salida observada:

```json
{
  "test": "F01",
  "organization": "https://dev.azure.com/qa_demo",
  "boundUrl": "",
  "attachment": {
    "name": "synthetic.pdf",
    "format": "PDF",
    "preview": true,
    "available": false,
    "origin": ""
  }
}
{
  "test": "F02",
  "sources": [
    { "id": "AZ-8101-r13:attachment-0", "status": "unsupported" },
    { "id": "FILE-00000000-0000-4000-8000-000000000001-v1", "status": "ready" }
  ],
  "coverage": {
    "totalActive": 2,
    "selected": 2,
    "extractedComplete": 1,
    "extractedPartial": 0,
    "unavailable": 1,
    "analyzedComplete": 0,
    "analyzedPartial": 0,
    "selectedNotAnalyzed": 2,
    "analysisId": null,
    "analysisCurrent": false
  },
  "readiness": {
    "code": "context-not-ready",
    "sources": [ { "id": "AZ-8101-r13:attachment-0", "status": "unsupported" } ]
  }
}
```

La fixture de F02 modela metadatos de extracción existentes; no procesa un PDF. No incluye análisis del modelo, por lo que sus contadores `analyzedComplete:0` y `analysisCurrent:false` son esperados y no constituyen un hallazgo adicional. Las reproducciones iniciales se repitieron con los datos enteramente sintéticos documentados aquí.

## Observaciones descartadas o pendientes

- **Dos representaciones del PDF:** esperado para trazabilidad; no se clasifica por sí solo como defecto.
- **Hermes en ejecución con una etapa terminada:** pendiente de observar el resultado; sin error, timeout comprobado o incumplimiento de umbral no se clasifica como defecto.
- **Lectura efectiva del PDF por Hermes:** requiere las referencias/manifest y el resultado final. Abrir cinco páginas en el visor prueba la consulta humana del original, no la lectura del modelo.
- **Correcciones:** no implementadas. Este documento registra evidencia y no modifica contratos, aprobaciones ni estados del requerimiento.

## F03 — Regenerar el brief al finalizar puede invalidar la propuesta terminada

**Severidad: medio. Estado: síntoma confirmado en vivo por el ejecutor y mecanismo causal reproducido en memoria con código local. Hashes exactos de producción no comparados.**

Observación posterior aportada por el ejecutor: las ocho etapas finalizaron, pero la propuesta mostró la advertencia de versión no incorporable y todas las casillas deshabilitadas. Este diagnóstico no se basa en el botón «Incorporar» sin selección, que sería normal: se investiga `canApply:false` y la deshabilitación de las selecciones.

**Correlación en vivo aportada por el ejecutor:** el historial de la UI mostró, en ese orden, `ecosystem.enrichment.finished` revisión 18 a las 15:38, `brief.updated` revisión 19 por `system` a las 15:38 y `discovery-report.started` revisión 20. La cobertura de la propuesta citaba el brief versión 1. Después de «Consultar estado», la misma propuesta continuó terminada con la advertencia y las selecciones bloqueadas. Horas según la UI observada; el verificador no interpretó ni convirtió su zona horaria. Esta secuencia coincide con la actualización posterior a la captura reproducida abajo.

La secuencia del código permite que el brief capture la cobertura anterior a la bóveda, permanezca igual durante las etapas y cambie al finalizar. Como el brief es una fuente citable incluida en sus manifests, la regeneración vuelve obsoleta la propuesta que acaba de terminar, aunque el funcional y las fuentes originales no hayan cambiado durante ese análisis.

Referencias relativas a la raíz del worktree:

- `src/onboarding-v4/server.js:353`: refresca brief inicial antes de disparar enriquecimiento automático.
- `src/onboarding-v4/server.js:140`: `ContextFileService.onChanged` sólo avisa a `chat.sourceChanged`; no refresca el brief.
- `src/onboarding-v4/auto-enrich.js:87`: ingesta la bóveda.
- `src/onboarding-v4/auto-enrich.js:88`: espera la extracción.
- `src/onboarding-v4/auto-enrich.js:90`: inicia las etapas sin regenerar el brief entre extracción y captura.
- `src/onboarding-v4/knowledge-catalog.js:82`: incluye versión y hash del brief como fuente citable.
- `src/onboarding-v4/ecosystem-service.js:139`: termina el ensamblado y marca el job `completed`.
- `src/onboarding-v4/ecosystem-service.js:143`: ejecuta `onFinished` después de guardar la finalización.
- `src/onboarding-v4/server.js:149`: `onFinished` refresca el brief y luego dispara reporte automático.
- `src/onboarding-v4/case-brief.js:59`: el texto del brief incluye los contadores de cobertura.
- `src/onboarding-v4/case-brief.js:86`: si cambia su hash, incrementa la versión y lo persiste.
- `src/onboarding-v4/ecosystem-service.js:45`: revalida todas las capturas de las etapas al proyectar/aplicar.
- `src/onboarding-v4/knowledge-catalog.js:247`: rechaza una fuente del expediente cuyo hash o versión haya cambiado, incluido el brief.
- `src/onboarding-v4/ecosystem-service.js:48`: cualquier error de esa revalidación vuelve `current=false`.
- `src/onboarding-v4/ecosystem-service.js:53`: condiciona `canApply` a que siga vigente.
- `src/onboarding-v4/ecosystem-service.js:54`: proyecta la propuesta pendiente como `obsolete`, manteniendo el estado almacenado del job.
- `public/onboarding-v4/ecosystem-ui.js:77`: calcula la capacidad de seleccionar/incorporar usando `canApply`.
- `public/onboarding-v4/ecosystem-ui.js:82`: muestra la advertencia y deshabilita las casillas.

**Alternativa descartada en reproducción:** `source.link-existing` en `server.js:347` sólo incrementa revisión y auditoría; `assertCurrent` compara hashes funcionales/contextuales, metodología, directorio y fuentes, no la revisión numérica del caso. La reproducción conserva `canApply:true` tras simular esa retoma.

**Límite de atribución:** el verificador no leyó el estado privado del job real. La secuencia en vivo confirma que `brief.updated` ocurrió después de `ecosystem.enrichment.finished`; falta comparar el hash del brief actual contra `stage.context.manifest.sources` para afirmar identidad exacta del cambio que disparó la revalidación. El síntoma en producción y el mecanismo local están confirmados y correlacionados, pero no se asevera un hash exacto de producción ni que sea la única causa posible. Una modificación independiente del directorio, permiso o metodología también puede volver `canApply:false`.

### Reproducción F03 ejecutada

Programa ejecutado mediante `node --input-type=module`, entrada estándar, desde la raíz del worktree. `store` es un objeto en memoria; no se escribieron expedientes ni se llamó Hermes. La fixture modela una captura completa sintética y prueba las funciones reales de revalidación/proyección antes y después de regenerar el brief. No pretende ejecutar las ocho inferencias reales.

```javascript
import {createCase,hash,functionalHash} from './src/onboarding-v4/model.js';
import {contextDependencyHash} from './src/onboarding-v4/context-state.js';
import {composeBrief,BriefService} from './src/onboarding-v4/case-brief.js';
import {KnowledgeCatalog} from './src/onboarding-v4/knowledge-catalog.js';
import {EcosystemService} from './src/onboarding-v4/ecosystem-service.js';
import {TeamDirectory} from './src/onboarding-v4/team-directory.js';
const actor={id:'qa-synthetic',authenticated:true,roles:['editor']};
let state=createCase({id:'00000000-0000-4000-8000-000000000010',title:'Caso sintético',actor,clientRequestId:'00000000-0000-4000-8000-000000000011',payloadHash:'synthetic'});
state.brief={...composeBrief(state),version:1};
const initialHash=state.brief.hash;
const fileId='00000000-0000-4000-8000-000000000001',sourceId='FILE-'+fileId+'-v1',text='Contenido sintético extraído de bóveda';
state.contextFiles=[{id:fileId,name:'synthetic.pdf',activeVersion:1,versions:[{version:1,sourceId,status:'ready',fragmentCount:1,originalHash:'b'.repeat(64),extractedHash:'a'.repeat(64),coverage:{partial:false}}]}];
const fragment={id:sourceId+'-f1',sourceId,version:1,originalHash:'b'.repeat(64),extractedHash:'a'.repeat(64),text,textHash:hash(text),ordinal:1,locator:{label:'page 1'}};
const catalog=new KnowledgeCatalog({readContextSource:async()=>[fragment]});
const store={list:async()=>[],read:async()=>structuredClone(state),write:async next=>{state=structuredClone(next)},serial:async fn=>fn()};
const directory={schema:'onboarding.v4.team-directory.v1',revision:1,areas:[{id:'qa',name:'QA'}],memberships:[{actorId:actor.id,areaIds:['qa'],primaryAreaId:'qa'}]};
const methodology={metadata:()=>({revision:'a'.repeat(40),bundleHash:'b'.repeat(64)})};
const service=new EcosystemService({caseStore:store,catalog,users:[actor],teamDirectory:new TeamDirectory({directory}),methodology});await service.ready;
const context=await catalog.capture(state,actor,{section:'functional',caseOnly:true,includeRelated:false,maxBytes:26000,allowPartial:true});
const job={id:'00000000-0000-4000-8000-000000000020',actorId:actor.id,status:'completed',baseFunctionalHash:functionalHash(state),contextDependencyHash:contextDependencyHash(state),directoryHash:hash(await service.directory.load()),methodology:methodology.metadata(),stages:[{id:'functional-overview',status:'completed',context}],proposal:{status:'pending-review'}};
const before=await service.publicJob(state,actor,job);
state.revision++;state.audit.push({type:'source.link-existing',actor:actor.id,revision:state.revision});
const afterReimport=await service.publicJob(state,actor,job);
await new BriefService({store}).refresh(state.id);
let error;try{await service.assertCurrent(state,actor,job)}catch(e){error={code:e.code,message:e.message}}
const afterFinish=await service.publicJob(state,actor,job);
console.log(JSON.stringify({test:'F03',allInputsSynthetic:true,before:{status:before.status,canApply:before.canApply},afterReimport:{canApply:afterReimport.canApply},afterOnFinishedBriefRefresh:{status:afterFinish.status,proposalStatus:afterFinish.proposal.status,canApply:afterFinish.canApply,briefVersion:state.brief.version,briefHashChanged:state.brief.hash!==initialHash,error}},null,2));
```

Salida observada, proceso **exit 0**:

```json
{
  "test": "F03",
  "allInputsSynthetic": true,
  "before": { "status": "completed", "canApply": true },
  "afterReimport": { "canApply": true },
  "afterOnFinishedBriefRefresh": {
    "status": "completed",
    "proposalStatus": "obsolete",
    "canApply": false,
    "briefVersion": 2,
    "briefHashChanged": true,
    "error": {
      "code": "proposal-stale",
      "message": "Cambió una fuente del expediente."
    }
  }
}
```

### Contador de lectura y número de criterios/escenarios

- **Cero fuentes analizadas después de ocho etapas:** `context-coverage.js:9` consulta sólo `state.contextAnalyses`, correspondiente al diagnóstico separado, y `:11` toma sus referencias leídas. No agrega `ecosystem.jobs[].stages[].result.evidence`. En cambio, cada etapa del ecosistema necesita al menos una fuente acreditada (`ecosystem-contract.js:46`) y conserva su evidencia (`:47`). Por tanto, ese cero puede coexistir con etapas que sí leyeron fuentes. Se registra como limitación del alcance/rotulado de la métrica; no prueba ausencia de lectura ni cobertura completa del PDF.
- **Dos criterios y dos escenarios:** no se encontró un tope de dos. El contrato permite hasta veinte operaciones por etapa (`ecosystem-contract.js:49`); el contexto por etapa tiene presupuesto de 26.000 bytes (`ecosystem-service.js:98`) y se pide omitir operaciones que requieren una decisión pendiente (`:102`). La cantidad por sí sola no confirma un defecto ni suficiencia funcional. Debe cotejarse contra los criterios y escenarios de la fuente y sus referencias; ese cotejo no fue parte de esta verificación de código.

## F06 — El reporte admite cobertura contradictoria entre tablas

**Severidad: medio. Estado: inconsistencia observada en vivo por el ejecutor; ausencia de reconciliación reproducida en renderer local.**

**Base adicional:** `dashboardma/.runtime/v4-reporte-cliente`, HEAD `13c474d35c564c6e69fd67386f0dce0314a49cfe`. Las referencias de F06/F07 corresponden a ese worktree. También se localizaron las mismas etiquetas en los worktrees `v4-azure-multiorg` y `v4-azure-tokens`; eso no certifica por sí solo la identidad del despliegue.

El ejecutor observó que el criterio `AC-01` se mostraba con «Sin escenarios recuperados que acrediten cobertura» y el banner «Hueco declarado: AC-01», mientras la tabla de escenarios mostraba `ESC-01` con `AC-01 (propuesto)` y un resultado esperado correspondiente. Son identificadores de trazabilidad; no se conserva aquí texto funcional real.

El renderer recibe criterios, cobertura y escenarios como listas independientes y las publica sin conciliar sus referencias. Es posible mostrar simultáneamente un hueco y un escenario que declara cubrir ese criterio.

- `src/onboarding-v4/discovery-data.js:40`: solicita criterios y cobertura en una llamada.
- `src/onboarding-v4/discovery-data.js:42`: solicita escenarios en otra llamada.
- `src/onboarding-v4/discovery-report.js:91`: cada llamada recibe el contexto común y `history:[]`; no recibe explícitamente la respuesta anterior de criterios/cobertura.
- `src/onboarding-v4/discovery-report.js:94`: combina las respuestas por grupo mediante `Object.assign`.
- `src/onboarding-v4/discovery-data.js:110`: selecciona la lista de criterios.
- `src/onboarding-v4/discovery-data.js:111`: selecciona la lista de escenarios de forma independiente.
- `src/onboarding-v4/discovery-data.js:163`: incorpora `coverage` directamente desde la respuesta analizada, sin cruzarla con los escenarios.
- `src/onboarding-v4/discovery-report-template.html:801`: indexa cobertura por su campo `AC`.
- `src/onboarding-v4/discovery-report-template.html:803`: elige el primer hueco según `coverage.Estado`.
- `src/onboarding-v4/discovery-report-template.html:809`: muestra ese hueco como banner.
- `src/onboarding-v4/discovery-report-template.html:815`: la tabla de criterios usa los escenarios declarados por `coverage`.
- `src/onboarding-v4/discovery-report-template.html:821`: la tabla de escenarios muestra independientemente `esc['AC cubiertos']`.

**Precisión del hallazgo:** no se demostró que el sufijo `(propuesto)` cause un error de normalización de IDs. El código revisado no realiza ese cruce; conserva ambas declaraciones de entrada. Tampoco se afirma que el escenario constituya cobertura ejecutada o suficiente: es una propuesta pendiente. El defecto comprobado es publicar afirmaciones internas contradictorias sin advertencia de conciliación.

## F07 — Horas propuestas por IA etiquetadas como manuales

**Severidad: bajo. Estado: etiqueta incorrecta observada en vivo y confirmada en código local.**

El ejecutor observó un total de horas y la leyenda «subtareas con horas (manual)» en el reporte recién generado, sin haber introducido horas. La publicación también muestra etiquetas generales «Propuesto IA», pero esas etiquetas no cambian la leyenda local de procedencia.

- `src/onboarding-v4/discovery-data.js:48`: el prompt solicita horas de desarrollo asistido por IA y harness.
- `src/onboarding-v4/discovery-data.js:89`: toma el grupo `plan` del análisis.
- `src/onboarding-v4/discovery-data.js:114`: copia `analysis.plan.wbs[].hours` a las tareas del reporte; no agrega un indicador de captura manual.
- `src/onboarding-v4/discovery-report-template.html:301`: selecciona hojas con `parseFloat(hours)>0`.
- `src/onboarding-v4/discovery-report-template.html:302`: suma esas horas.
- `src/onboarding-v4/discovery-report-template.html:445`: muestra incondicionalmente «subtareas con horas (manual)» en el resumen interno.
- `src/onboarding-v4/discovery-report-template.html:662`: muestra «Horas manuales; luego calculadora de contexto».
- `src/onboarding-v4/discovery-report-template.html:663`: muestra «Suma de horas manuales registradas».

**Precisión del hallazgo:** la reproducción confirma una suma aritmética correcta con datos sintéticos y una etiqueta fija de origen manual. No se afirma que el total real esté mal sumado ni que la estimación sea apropiada. El problema es atribuir captura manual a una propuesta generada por IA.

### Reproducción F06/F07 ejecutada

Comando: `node --input-type=module` con este programa por entrada estándar desde `dashboardma/.runtime/v4-reporte-cliente`. Sólo compone HTML en memoria y lee la plantilla local; no publica, no abre navegador y no modifica archivos.

```javascript
import {readFileSync} from 'node:fs';
import {composeDiscoveryData,renderDiscoveryPage,readPublishedData} from './src/onboarding-v4/discovery-data.js';
const state={id:'00000000-0000-4000-8000-000000000010',functionalVersion:1,functional:{title:'Reporte sintético',questions:[]}};
const analysis={calidad:{ac:[{ID:'AC-01','Criterio (Dado / Cuando / Entonces)':'Resultado sintético','Estado PO':'Propuesto IA'}],coverage:[{AC:'AC-01',Escenarios:'Sin escenarios recuperados que acrediten cobertura',Estado:'Hueco declarado'}],esc:[{ID:'ESC-01','AC cubiertos':'AC-01 (propuesto)','Resultado esperado':'Resultado sintético','Estado PO':'Propuesto IA'}]},plan:{wbs:[{id:'1.1',task:'Tarea sintética A',area:'QA',phase:'F0',leaf:true,hours:'1'},{id:'1.2',task:'Tarea sintética B',area:'QA',phase:'F0',leaf:true,hours:'7'}]}};
const data=composeDiscoveryData(state,{analysis,generatedAt:new Date('2026-12-04T12:00:00Z')});
const published=readPublishedData(renderDiscoveryPage(data));
const template=readFileSync('./src/onboarding-v4/discovery-report-template.html','utf8');
const leaves=published.wbs.filter(w=>w.leaf),withHours=leaves.filter(w=>parseFloat(w.hours)>0);
console.log(JSON.stringify({test:'F06',coverage:published.story.coverage,scenarios:published.story.esc,contradictoryInputRetained:published.story.coverage[0].Estado==='Hueco declarado'&&published.story.esc[0]['AC cubiertos']==='AC-01 (propuesto)',gapBannerSelected:published.story.coverage.find(c=>/hueco/i.test(c.Estado))?.AC},null,2));
console.log(JSON.stringify({test:'F07',hoursFromAnalysis:published.wbs.map(w=>w.hours),hoursTotal:withHours.reduce((a,w)=>a+parseFloat(w.hours),0),withHours:withHours.length,leafCount:leaves.length,hardcodedManualSummary:template.includes('subtareas con horas (manual)'),hardcodedManualTotal:template.includes('Suma de horas manuales registradas')},null,2));
```

Salida observada, proceso **exit 0**:

```json
{
  "test": "F06",
  "coverage": [
    {
      "AC": "AC-01",
      "Escenarios": "Sin escenarios recuperados que acrediten cobertura",
      "Estado": "Hueco declarado"
    }
  ],
  "scenarios": [
    {
      "ID": "ESC-01",
      "AC cubiertos": "AC-01 (propuesto)",
      "Resultado esperado": "Resultado sintético",
      "Estado PO": "Propuesto IA"
    }
  ],
  "contradictoryInputRetained": true,
  "gapBannerSelected": "AC-01"
}
{
  "test": "F07",
  "hoursFromAnalysis": ["1", "7"],
  "hoursTotal": 8,
  "withHours": 2,
  "leafCount": 2,
  "hardcodedManualSummary": true,
  "hardcodedManualTotal": true
}
```
