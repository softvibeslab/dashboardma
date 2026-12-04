/**
 * Reporte de descubrimiento publicado por requerimiento Azure
 * (feature 2026-12-03-v4-reporte-descubrimiento).
 *
 * Agente de flujo con etapas visibles (recolectar → redactar → renderizar → publicar):
 * toma el contexto del requerimiento importado, la PROPUESTA del ecosistema y las
 * preguntas abiertas, pide a Hermes solo el resumen ejecutivo (citable) y publica un
 * HTML autocontenido en `published-reports/<idAzure>/index.html`, que el servidor sirve
 * en `/dashboard/enrich/<idAzure>/` tras la sesión corporativa. Todo el contenido de IA
 * queda marcado «Propuesto IA»: el reporte es una propuesta, no una aprobación.
 */
import path from 'node:path';
import {mkdir,writeFile,rename,lstat,open,rm} from 'node:fs/promises';
import {constants} from 'node:fs';
import {randomUUID,createHash} from 'node:crypto';
import {fail,hash,functionalHash} from './model.js';
import {artifactHtml} from './artifact-html.js';
import {KnowledgeCatalog} from './knowledge-catalog.js';
import {contextDependencyHash,contextSourceRecords} from './context-state.js';

const now=()=>new Date().toISOString();
const STAGES=['recolectar','redactar','renderizar','publicar'];
const list=v=>Array.isArray(v)?v:[];

function azureSource(state){
 const snapshot=(state.sourceSnapshots||[]).findLast(s=>s.kind==='azure'||s.snapshot?.root);
 return snapshot?.snapshot?.root?.id?snapshot:null;
}

function latestCompletedJob(state){
 return (state.ecosystem?.jobs||[]).findLast(j=>j.status==='completed')||null;
}

/** Operaciones propuestas por etapa, agrupadas por campo del funcional. */
function proposedByField(job){
 const byField=new Map();
 for(const stage of job?.stages||[])for(const op of list(stage.result?.operations)){
  if(!byField.has(op.field))byField.set(op.field,[]);
  byField.get(op.field).push(op.value);
 }
 return byField;
}

const flat=values=>values.flatMap(v=>Array.isArray(v)?v:[v]);
const bullet=v=>typeof v==='string'?`- ${v}`:null;

export function composeDiscoveryReport(state,{summary=null}={}){
 const snapshot=azureSource(state),root=snapshot?.snapshot?.root||{},azureId=root.id||null;
 const job=latestCompletedJob(state);
 const proposed=proposedByField(job);
 const title=state.functional?.title||String(root.fields?.['System.Title']||'Descubrimiento');
 const lines=[`# Reporte de descubrimiento — ${title}`,'',
  azureId?`Requerimiento Azure #${azureId} · proyecto ${snapshot.snapshot.project||''}`:'Descubrimiento · sin Azure','',
  '## Resumen ejecutivo','',
  summary?summary:'_Pendiente: el perfil Hermes no estuvo disponible al redactar; vuelve a generar el reporte para completarlo._',''];
 const section=(heading,rows,empty)=>{lines.push(`## ${heading}`,'');const items=rows.filter(Boolean);lines.push(...(items.length?items:[`_${empty}_`]),'');};
 const proposedList=field=>flat(proposed.get(field)||[]).map(bullet).filter(Boolean).map(t=>`${t} _(Propuesto IA)_`);
 section('Necesidad',[state.functional?.need?`${state.functional.need}`:null,...proposedList('need')],'Sin necesidad registrada.');
 section('Alcance propuesto',[...list(state.functional?.inScope).map(bullet),...proposedList('inScope')],'Sin alcance registrado.');
 section('Fuera de alcance',[...list(state.functional?.outOfScope).map(bullet),...proposedList('outOfScope')],'Sin exclusiones registradas.');
 section('Actores',[...list(state.functional?.actors).map(bullet),...proposedList('actors')],'Sin actores registrados.');
 section('Proceso',[...list(state.functional?.processSteps).map(bullet),...proposedList('processSteps')],'Sin pasos registrados.');
 section('Reglas de negocio',[...list(state.functional?.businessRules).map(bullet),...proposedList('businessRules')],'Sin reglas registradas.');
 const criteria=[
  ...list(state.functional?.criteria).map(c=>`- ${c.text} → ${c.expectedOutcome||''}`),
  ...flat(proposed.get('criteria')||[]).map(c=>c&&typeof c==='object'?`- ${c.text} → ${c.expectedOutcome||''} _(Propuesto IA)_`:null)
 ];
 section('Criterios de aceptación',criteria,'Sin criterios aún; la propuesta queda pendiente de revisión.');
 const scenarios=[
  ...list(state.functional?.scenarios).map(s=>`- ${s.preconditions||''} · ${list(s.steps).join(' / ')} → ${s.expectedResult||''}`),
  ...flat(proposed.get('scenarios')||[]).map(s=>s&&typeof s==='object'?`- ${s.preconditions||''} · ${list(s.steps).join(' / ')} → ${s.expectedResult||''} · ${s.testData||''} _(Propuesto IA)_`:null)
 ];
 section('Escenarios de prueba',scenarios,'Sin escenarios aún.');
 const details=(job?.stages||[]).flatMap(st=>list(st.result?.sections).map(sec=>`### ${sec.title}\n${sec.text}${sec.basis==='supported'?'':` _(${sec.basis==='hypothesis'?'Hipótesis':'Pendiente'} — Propuesto IA)_`}`));
 if(details.length)lines.push('## Detalle del descubrimiento','',...details,'');
 const diagnosed=(job?.stages||[]).flatMap(st=>list(st.result?.diagnosis?.questions).map(q=>({text:q.text,blocking:q.blocking,proposed:true})));
 const open=[...list(state.functional?.questions).filter(q=>!q.answer).map(q=>({text:q.text,blocking:q.blocking})),...diagnosed];
 section('Preguntas abiertas',open.map(q=>`- ${q.blocking?'**Bloqueante:** ':''}${q.text}${q.proposed?' _(Propuesto IA)_':''}`),'Sin preguntas abiertas.');
 const fields=root.fields||{};
 const sources=[
  fields['System.Title']?'- Título del work item (leído)':null,
  fields['System.Description']?'- Descripción del work item (leída)':null,
  fields['Microsoft.VSTS.Common.AcceptanceCriteria']?'- Criterios del work item (leídos)':null,
  ...(root.comments?.items||[]).length?[`- ${(root.comments.items).length} comentario(s) del work item (leídos)`]:[],
  ...list(state.vaultIngests).at(-1)?.items?.map(i=>`- Adjunto ${i.name}: ${i.outcome==='ingested'?'en la bóveda, extraído':`no leído (${i.errorCode||i.outcome})`}`)||[],
  ...contextSourceRecords(state).filter(s=>s.kind!=='azure'&&s.active!==false).map(s=>`- ${s.displayName||s.name||s.id}: ${['ready','partial'].includes(s.status)?'extraído; cobertura '+s.status:'no leído ('+s.status+')'}`)
 ];
 section('Fuentes y cobertura',sources,'Sin fuentes registradas.');
 lines.push('---','','Este reporte es una **propuesta de descubrimiento**: el contenido marcado «Propuesto IA» no está aprobado y se revisa en el expediente de Onboarding V4. Generado el '+now().slice(0,10)+'.');
 return {azureId,title,markdown:lines.join('\n')};
}

const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const clonePublic=entry=>entry?structuredClone(entry):null;
const targetOf=state=>{const source=azureSource(state),s=source?.snapshot;return s?{connectionId:source.azureConnectionId||null,organization:s.organization||'',project:s.project||'',workItemId:s.root.id}:null;};
const tuple=t=>JSON.stringify([String(t?.organization||'').toLowerCase().replace(/\/+$/,''),String(t?.project||'').toLowerCase(),t?.workItemId]);
const caseUrl=id=>`/dashboard/enrich/cases/${id}/`;

export class DiscoveryReportService{
 #running=new Set();
 constructor({store,users=[],catalog=null,profile=null,publishRoot,authorizeAzure=null}){
  this.store=store;this.users=users;this.catalog=catalog||new KnowledgeCatalog();this.profile=profile;this.publishRoot=path.resolve(publishRoot);this.authorizeAzure=authorizeAzure;
 }
 async drain(){await Promise.allSettled([...this.#running]);}
 async state(id){
  if(!UUID.test(id||''))fail(404,'not-found','Expediente no encontrado.');
  const state=await this.store.read(id);if(!state){if(await this.store.isDeleted?.(id))fail(410,'case-deleted','El requerimiento fue eliminado.');fail(404,'not-found','Expediente no encontrado.');}return state;
 }
 async authorize(state,actor){await this.catalog.resolve(state,actor);if(targetOf(state)&&this.authorizeAzure)await this.authorizeAzure(state,actor);}
 async autoAfterEnrichment(caseId,config){
  const cfg=await config.read();if(!cfg.discoveryReport?.auto)return {status:'disabled'};
  const state=await this.store.read(caseId);if(!state)return {status:'skipped'};
  const job=(state.ecosystem?.jobs||[]).findLast(j=>j.cause==='azure-imported'&&j.status==='completed');if(!job)return {status:'skipped'};
  const user=this.users.find(u=>u.id===job.actorId&&u.roles?.includes('editor'));if(!user)return {status:'skipped'};
  const actor={...user,authenticated:true,mode:'auto'};
  try{await this.authorize(state,actor);}catch(e){if([401,403].includes(e.status))return {status:'skipped'};throw e;}
  return this.generate(caseId,actor,{clientRequestId:syntheticReportRequestId(job.id)});
 }
 latest(state){return clonePublic((state.discoveryReports||[]).at(-1)||null);}
 async list(caseId,actor){
  const state=await this.state(caseId);await this.authorize(state,actor);
  const reports=(state.discoveryReports||[]).map((r,i)=>({...clonePublic(r),caseId,version:r.version||i+1,...(!r.schema?{legacy:true,versionUrl:null}:{}),current:r.source? r.source.functionalHash===functionalHash(state)&&r.source.contextDependencyHash===contextDependencyHash(state):false})).reverse();
  return {reports,latestPublishedId:reports.find(r=>r.status==='published')?.id||null};
 }
 async get(caseId,reportId,actor){const result=await this.list(caseId,actor),report=result.reports.find(r=>r.id===reportId);if(!report)fail(404,'report-not-found','Versión no encontrada.');return {report};}
 async generate(caseId,actor,input){
  if(!input||typeof input!=='object'||Object.keys(input).some(k=>!['clientRequestId','expectedRevision'].includes(k))||!UUID.test(input.clientRequestId||'')||input.expectedRevision!==undefined&&!Number.isSafeInteger(input.expectedRevision))fail(400,'invalid-input','Solicitud de reporte inválida.');
  if(!actor?.authenticated||!actor.roles?.includes('editor'))fail(403,'forbidden','Solo un editor puede generar el reporte de descubrimiento.');
  const requestHash=hash({actorId:actor.id,input});let captured;
  const admitted=await this.store.serial(async()=>{
   const state=await this.state(caseId);await this.authorize(state,actor);
   const prior=(state.discoveryReports||[]).find(r=>r.requestId===input.clientRequestId);
   if(prior){if(prior.actorId!==actor.id||prior.requestHash&&prior.requestHash!==requestHash||!prior.requestHash&&input.expectedRevision!==undefined)fail(409,'request-conflict','La solicitud ya se utilizó con otro contenido.');return {report:clonePublic(prior),replay:true};}
   if(input.expectedRevision!==undefined&&input.expectedRevision!==state.revision)fail(409,'stale-revision','El expediente cambió; vuelve a revisar.',state.revision);
   captured=structuredClone(state);const azure=targetOf(captured);
   const entry={schema:'onboarding.v4.discovery-report.v2',id:randomUUID(),caseId,version:Math.max(0,...(state.discoveryReports||[]).map((r,i)=>r.version||i+1))+1,requestId:input.clientRequestId,requestHash,actorId:actor.id,azureId:azure?.workItemId||null,status:'running',startedAt:now(),source:{caseRevision:state.revision,functionalVersion:state.functionalVersion,functionalHash:functionalHash(state),contextDependencyHash:contextDependencyHash(state),ecosystemJobId:latestCompletedJob(state)?.id||null,azure},stages:STAGES.map(id=>({id,status:'pending'}))};
   state.discoveryReports=[...(state.discoveryReports||[]),entry];state.revision++;state.updatedAt=now();state.audit.push({type:'discovery-report.started',actor:actor.id,at:state.updatedAt,revision:state.revision,reportId:entry.id});await this.store.write(state);
   return {report:clonePublic(entry),replay:false};
  });
  if(!admitted.replay){const task=this.#run(caseId,actor,admitted.report.id,captured).catch(()=>{}).finally(()=>this.#running.delete(task));this.#running.add(task);}return admitted;
 }
 async #update(caseId,reportId,fn){return this.store.serial(async()=>{const state=await this.store.read(caseId);if(!state)return null;const entry=state.discoveryReports?.find(r=>r.id===reportId);if(!entry)return null;await fn(entry,state);state.revision++;state.updatedAt=now();await this.store.write(state);return clonePublic(entry);});}
 #stage(entry,id,patch){Object.assign(entry.stages.find(s=>s.id===id),patch);}
 async directory(...parts){
  let dir=this.publishRoot;
  for(const part of [null,...parts]){if(part!==null)dir=path.join(dir,part);try{await mkdir(dir,{mode:0o700,recursive:part===null});}catch(e){if(e.code!=='EEXIST')throw e;}const stat=await lstat(dir);if(stat.isSymbolicLink()||!stat.isDirectory())fail(500,'report-integrity','Directorio de reporte inválido.');}return dir;
 }
 async readFile(...parts){
  let file=this.publishRoot;
  try{for(const part of [null,...parts]){if(part!==null)file=path.join(file,part);const st=await lstat(file);if(st.isSymbolicLink())fail(500,'report-integrity','Archivo de reporte inválido.');}
   const handle=await open(file,constants.O_RDONLY|constants.O_NOFOLLOW);try{const st=await handle.stat();if(!st.isFile()||st.size>8*1024*1024)fail(500,'report-integrity','Archivo de reporte inválido.');return await handle.readFile('utf8');}finally{await handle.close();}
  }catch(e){if(e.code==='ENOENT')return null;throw e;}
 }
 async atomic(dir,name,content){const tmp=path.join(dir,`.${name}-${randomUUID()}.tmp`);try{await writeFile(tmp,content,{mode:0o600,flag:'wx'});await rename(tmp,path.join(dir,name));}catch(e){await rm(tmp,{force:true}).catch(()=>{});throw e;}}
 async alias(azureId){const raw=await this.readFile('aliases',`${azureId}.json`);if(!raw)return null;let a;try{a=JSON.parse(raw);}catch{fail(500,'report-integrity','Alias inválido.');}if(!UUID.test(a.caseId||'')||a.workItemId!==Number(azureId)||typeof a.organization!=='string'||typeof a.project!=='string')fail(500,'report-integrity','Alias inválido.');return a;}
 async resolveNumeric(azureId){
  if(!/^[1-9]\d{0,9}$/.test(String(azureId)))fail(404,'not-found','Reporte no encontrado.');
  const alias=await this.alias(azureId);if(alias)return alias;
  const all=await this.store.list(),matching=all.filter(s=>(s.sourceSnapshots||[]).some(x=>x.snapshot?.root?.id===Number(azureId)));
  if(matching.length>1)fail(409,'report-ambiguous','Usa el enlace por expediente para este reporte.');
  const state=matching[0],source=state?.sourceSnapshots?.findLast(x=>x.snapshot?.root?.id===Number(azureId));if(!state||!source)fail(404,'not-found','Reporte no encontrado.');
  return {caseId:state.id,organization:source.snapshot.organization||'',project:source.snapshot.project||'',workItemId:Number(azureId)};
 }
 async readPublished({caseId,reportId,azureId}={},actor){
  let numeric;
  if(azureId!==undefined){numeric=await this.resolveNumeric(azureId);caseId=numeric.caseId;}
  const state=await this.state(caseId);await this.authorize(state,actor);
  if(numeric&&!state.sourceSnapshots?.some(x=>tuple({organization:x.snapshot?.organization,project:x.snapshot?.project,workItemId:x.snapshot?.root?.id})===tuple(numeric)))fail(409,'report-ambiguous','El vínculo del reporte requiere conciliación.');
  if(reportId!==undefined&&!UUID.test(reportId))fail(404,'report-not-found','Versión no encontrada.');
  const reports=state.discoveryReports||[],report=reportId?reports.find(r=>r.id===reportId):reports.findLast(r=>r.status==='published');
  if(report&&report.status!=='published')fail(409,'report-not-ready','La versión aún no está publicada.');
  let html;
  if(report?.schema==='onboarding.v4.discovery-report.v2')html=await this.readFile('cases',caseId,report.id,'index.html');
  else if(numeric&&!reportId)html=await this.readFile(String(azureId),'index.html');
  if(!html)fail(404,'report-not-found','No hay una versión publicada disponible.');
  if(report?.contentHash&&createHash('sha256').update(html).digest('hex')!==report.contentHash)fail(500,'report-integrity','El reporte publicado cambió.');
  return {html,report:report?{...clonePublic(report),caseId}:{caseId,azureId:Number(azureId),legacy:true,status:'published',versionUrl:null}};
 }
 async #run(caseId,actor,reportId,captured){
  try{
   let context=null;try{context=await this.catalog.capture(captured,actor,{section:'functional',query:'Reporte de descubrimiento: necesidad, alcance, criterios y riesgos',caseOnly:true,includeRelated:false,maxBytes:26000,allowPartial:true});}catch(e){if([401,403].includes(e.status))throw e;}
   await this.#update(caseId,reportId,e=>this.#stage(e,'recolectar',{status:'completed',finishedAt:now()}));
   let summary=null;const availability=await this.profile?.available?.().catch(()=>null);
   if(availability?.available&&context){try{const result=await this.profile.generate({runId:randomUUID(),actorId:actor.id,caseId,scope:{clientId:context.scope.clientId,projectId:context.scope.projectId},context,history:[],intent:'ask',text:JSON.stringify({task:'Redactar en español un resumen ejecutivo de hasta 1200 caracteres. Usar únicamente authorized_context y fuentes leídas; conservar propuestas como propuestas; no inventar alcance ni decisiones.'})});if(typeof result?.text==='string')summary=result.text.trim().slice(0,2000)||null;await this.#update(caseId,reportId,e=>this.#stage(e,'redactar',{status:'completed',finishedAt:now()}));}catch(error){if([401,403].includes(error.status))throw error;await this.#update(caseId,reportId,e=>this.#stage(e,'redactar',{status:'skipped',reason:error.code==='profile-unavailable'?'profile-unavailable':'draft-failed',finishedAt:now()}));}}
   else await this.#update(caseId,reportId,e=>this.#stage(e,'redactar',{status:'skipped',reason:'profile-unavailable',finishedAt:now()}));
   const {azureId,title,markdown}=composeDiscoveryReport(captured,{summary});
   const html=artifactHtml({markdown,title:`Reporte de descubrimiento — ${title}`,subtitle:`${azureId?'Requerimiento Azure #'+azureId:'Descubrimiento · sin Azure'} · Onboarding V4 · Propuesta sin aprobar`});
   await this.#update(caseId,reportId,e=>this.#stage(e,'renderizar',{status:'completed',finishedAt:now()}));
   await this.#update(caseId,reportId,async(e,state)=>{
    await this.authorize(state,actor);
    const dir=await this.directory('cases',caseId,reportId);await this.atomic(dir,'index.html',html);
    e.url=caseUrl(caseId);e.versionUrl=`${caseUrl(caseId)}versions/${reportId}/`;e.contentHash=createHash('sha256').update(html).digest('hex');
    if(azureId){let alias=await this.alias(azureId);if(!alias){try{alias=await this.resolveNumeric(azureId);}catch(error){if(error.code!=='report-ambiguous')throw error;}}
     if(alias&&alias.caseId===caseId&&tuple(alias)===tuple(e.source.azure)){await this.atomic(await this.directory('aliases'),`${azureId}.json`,JSON.stringify(alias));await this.atomic(await this.directory(String(azureId)),'index.html',html);e.url=`/dashboard/enrich/${azureId}/`;}}
    this.#stage(e,'publicar',{status:'completed',finishedAt:now()});e.status='published';e.finishedAt=now();state.audit.push({type:'discovery-report.published',actor:actor.id,at:e.finishedAt,revision:state.revision+1,reportId,url:e.url});
   });
  }catch(error){await this.#update(caseId,reportId,e=>{for(const stage of e.stages)if(stage.status==='pending')stage.status='cancelled';e.status='failed';e.errorCode=error.code||'internal';e.finishedAt=now();}).catch(()=>{});}
 }
}

/** UUID determinista por job: el redisparo del mismo enriquecimiento no duplica reportes. */
export function syntheticReportRequestId(jobId){
 const h=createHash('sha256').update('auto-report:'+jobId).digest('hex');
 return `${h.slice(0,8)}-${h.slice(8,12)}-4${h.slice(13,16)}-8${h.slice(17,20)}-${h.slice(20,32)}`;
}
