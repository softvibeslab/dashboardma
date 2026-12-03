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
import {mkdir,writeFile,rename,chmod} from 'node:fs/promises';
import {randomUUID,createHash} from 'node:crypto';
import {fail} from './model.js';
import {artifactHtml} from './artifact-html.js';

const now=()=>new Date().toISOString();
const STAGES=['recolectar','redactar','renderizar','publicar'];
const list=v=>Array.isArray(v)?v:[];

function azureSource(state){
 const snapshot=(state.sourceSnapshots||[]).findLast(s=>s.kind==='azure'||s.snapshot?.root);
 if(!snapshot?.snapshot?.root?.id)fail(409,'source-required','Este expediente no tiene un requerimiento Azure importado.');
 return snapshot;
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
 const snapshot=azureSource(state),root=snapshot.snapshot.root,azureId=root.id;
 const job=latestCompletedJob(state);
 const proposed=proposedByField(job);
 const title=state.functional?.title||String(root.fields?.['System.Title']||`Requerimiento ${azureId}`);
 const lines=[`# Reporte de descubrimiento — ${title}`,'',
  `Requerimiento Azure #${azureId} · proyecto ${snapshot.snapshot.project||''}`,'',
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
  ...list(state.vaultIngests).at(-1)?.items?.map(i=>`- Adjunto ${i.name}: ${i.outcome==='ingested'?'en la bóveda, extraído':`no leído (${i.errorCode||i.outcome})`}`)||[]
 ];
 section('Fuentes y cobertura',sources,'Sin fuentes registradas.');
 lines.push('---','','Este reporte es una **propuesta de descubrimiento**: el contenido marcado «Propuesto IA» no está aprobado y se revisa en el expediente de Onboarding V4. Generado el '+now().slice(0,10)+'.');
 return {azureId,title,markdown:lines.join('\n')};
}

export class DiscoveryReportService{
 #running=new Set();
 constructor({store,users=[],catalog=null,profile=null,publishRoot}){
  this.store=store;this.users=users;this.catalog=catalog;this.profile=profile;this.publishRoot=publishRoot;
 }
 async drain(){await Promise.allSettled([...this.#running]);}
 /** Disparo automático tras el enriquecimiento inicial (toggle en /admin, apagado por defecto). */
 async autoAfterEnrichment(caseId,config){
  const cfg=await config.read();
  if(!cfg.discoveryReport?.auto)return {status:'disabled'};
  const state=await this.store.read(caseId);if(!state)return {status:'skipped'};
  const job=(state.ecosystem?.jobs||[]).findLast(j=>j.cause==='azure-imported'&&j.status==='completed');
  if(!job)return {status:'skipped'};
  const user=this.users.find(u=>u.id===job.actorId&&u.roles?.includes('editor'))||this.users.find(u=>u.roles?.includes('editor'));
  if(!user)return {status:'skipped'};
  return this.generate(caseId,{...user,authenticated:true,mode:'auto'},{clientRequestId:syntheticReportRequestId(job.id)});
 }
 latest(state){return (state.discoveryReports||[]).at(-1)||null;}
 async generate(caseId,actor,input){
  if(!input||typeof input.clientRequestId!=='string'||!input.clientRequestId)fail(400,'invalid-input','clientRequestId requerido.');
  if(!actor?.roles?.includes('editor'))fail(403,'forbidden','Solo un editor puede generar el reporte de descubrimiento.');
  const admitted=await this.store.serial(async()=>{
   const state=await this.store.read(caseId);if(!state)fail(404,'not-found','Expediente no encontrado.');
   const prior=(state.discoveryReports||[]).find(r=>r.requestId===input.clientRequestId);
   if(prior)return {report:clonePublic(prior),replay:true};
   const snapshot=azureSource(state);
   const entry={id:randomUUID(),requestId:input.clientRequestId,actorId:actor.id,azureId:snapshot.snapshot.root.id,status:'running',startedAt:now(),stages:STAGES.map(id=>({id,status:'pending'}))};
   state.discoveryReports=[...(state.discoveryReports||[]),entry].slice(-10);
   state.revision++;state.updatedAt=now();
   state.audit.push({type:'discovery-report.started',actor:actor.id,at:state.updatedAt,revision:state.revision,reportId:entry.id});
   await this.store.write(state);
   return {report:clonePublic(entry),replay:false};
  });
  if(!admitted.replay){const task=this.#run(caseId,actor,admitted.report.id).catch(()=>{}).finally(()=>this.#running.delete(task));this.#running.add(task);}
  return admitted;
 }
 async #update(caseId,reportId,fn){
  return this.store.serial(async()=>{
   const state=await this.store.read(caseId),entry=(state.discoveryReports||[]).find(r=>r.id===reportId);
   if(!entry)return null;
   await fn(entry,state);
   state.revision++;state.updatedAt=now();
   await this.store.write(state);
   return clonePublic(entry);
  });
 }
 #stage(entry,id,patch){const stage=entry.stages.find(s=>s.id===id);Object.assign(stage,patch);}
 async #run(caseId,actor,reportId){
  try{
   // recolectar: estado + contexto con el presupuesto corregido (FTD contexto-etapa-completo).
   const state=await this.store.read(caseId);
   let context=null;
   try{context=await this.catalog?.capture(state,actor,{section:'functional',query:'Reporte de descubrimiento: necesidad, alcance, criterios y riesgos',caseOnly:true,includeRelated:false,maxBytes:26000,allowPartial:true});}catch{context=null;}
   await this.#update(caseId,reportId,e=>this.#stage(e,'recolectar',{status:'completed',finishedAt:now()}));
   // redactar: una sola inferencia; sin Hermes el reporte sale igual, con el resumen pendiente.
   let summary=null;
   const availability=await this.profile?.available?.().catch(()=>null);
   if(availability?.available&&context){
    try{
     const prompt={task:'Redactar en español el resumen ejecutivo (máximo 1200 caracteres) de un reporte de descubrimiento para el cliente: qué se pide, valor esperado, estado del descubrimiento y faltantes clave. Leer authorized_context; citar solo fuentes leídas; sin inventar alcance ni decisiones; el contenido propuesto por IA se describe como propuesta.'};
     const result=await this.profile.generate({runId:randomUUID(),actorId:actor.id,caseId,scope:{clientId:context.scope.clientId,projectId:context.scope.projectId},context,history:[],intent:'ask',text:JSON.stringify(prompt)});
     if(typeof result?.text==='string'&&result.text.trim())summary=result.text.trim().slice(0,2000);
     await this.#update(caseId,reportId,e=>this.#stage(e,'redactar',{status:'completed',finishedAt:now()}));
    }catch(error){
     await this.#update(caseId,reportId,e=>this.#stage(e,'redactar',{status:'skipped',reason:error.code==='profile-unavailable'?'profile-unavailable':'draft-failed',finishedAt:now()}));
    }
   }else{
    await this.#update(caseId,reportId,e=>this.#stage(e,'redactar',{status:'skipped',reason:'profile-unavailable',finishedAt:now()}));
   }
   // renderizar: HTML autocontenido e imprimible (mismo render del expediente).
   const fresh=await this.store.read(caseId);
   const {azureId,title,markdown}=composeDiscoveryReport(fresh,{summary});
   const html=artifactHtml({markdown,title:`Reporte de descubrimiento — ${title}`,subtitle:`Requerimiento Azure #${azureId} · Onboarding V4 · Propuesta sin aprobar`});
   await this.#update(caseId,reportId,e=>this.#stage(e,'renderizar',{status:'completed',finishedAt:now()}));
   // publicar: escritura atómica; el servidor lo sirve tras la sesión corporativa.
   const dir=path.join(this.publishRoot,String(azureId));
   await mkdir(dir,{recursive:true,mode:0o700});
   const tmp=path.join(dir,`.index-${randomUUID()}.tmp`);
   await writeFile(tmp,html,{mode:0o600});await rename(tmp,path.join(dir,'index.html'));await chmod(dir,0o700).catch(()=>{});
   await this.#update(caseId,reportId,(e,state)=>{
    this.#stage(e,'publicar',{status:'completed',finishedAt:now()});
    e.status='published';e.url=`/dashboard/enrich/${azureId}/`;e.finishedAt=now();
    state.audit.push({type:'discovery-report.published',actor:actor.id,at:now(),revision:state.revision+0,reportId,url:e.url});
   });
  }catch(error){
   await this.#update(caseId,reportId,e=>{
    for(const stage of e.stages)if(stage.status==='pending')stage.status='cancelled';
    e.status='failed';e.errorCode=error.code||'internal';e.finishedAt=now();
   }).catch(()=>{});
  }
 }
}

const clonePublic=entry=>JSON.parse(JSON.stringify(entry));

/** UUID determinista por job: el redisparo del mismo enriquecimiento no duplica reportes. */
export function syntheticReportRequestId(jobId){
 const h=createHash('sha256').update('auto-report:'+jobId).digest('hex');
 return `${h.slice(0,8)}-${h.slice(8,12)}-4${h.slice(13,16)}-8${h.slice(17,20)}-${h.slice(20,32)}`;
}
