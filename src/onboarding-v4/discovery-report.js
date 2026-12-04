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
import {composeDiscoveryData,renderDiscoveryPage,analysisRequests,parseAnalysisJson,boardManifest,boardIdFor,boardApi} from './discovery-data.js';

const now=()=>new Date().toISOString();
const STAGES=['recolectar','redactar','renderizar','publicar'];
const list=v=>Array.isArray(v)?v:[];

function azureSource(state){
 const snapshot=(state.sourceSnapshots||[]).findLast(s=>s.kind==='azure'||s.snapshot?.root);
 if(!snapshot?.snapshot?.root?.id)fail(409,'source-required','Este expediente no tiene un requerimiento Azure importado.');
 return snapshot;
}


export class DiscoveryReportService{
 #running=new Set();
 constructor({store,users=[],catalog=null,profile=null,publishRoot,boardsRoot=path.join(path.dirname(publishRoot),'assignment-boards'),basePath='/dashboard/onboarding-v4'}){
  this.store=store;this.users=users;this.catalog=catalog;this.profile=profile;this.publishRoot=publishRoot;this.boardsRoot=boardsRoot;this.basePath=basePath;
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
   // redactar: análisis por secciones (funcional / calidad / plan), todo «Propuesto IA»;
   // sin Hermes el reporte sale igual con la base del caso y el resumen pendiente.
   const analysis={};
   const failures=[];
   const availability=await this.profile?.available?.().catch(()=>null);
   if(availability?.available&&context){
    for(const request of analysisRequests()){
     try{
      const result=await this.profile.generate({runId:randomUUID(),actorId:actor.id,caseId,scope:{clientId:context.scope.clientId,projectId:context.scope.projectId},context,history:[],intent:'ask',text:JSON.stringify(request.prompt)});
      const parsed=parseAnalysisJson(result?.text);
      // Secciones compactas (presupuesto de salida del worker) fusionadas por grupo.
      if(parsed)analysis[request.group]=Object.assign(analysis[request.group]||{},parsed);
      else failures.push(request.seccion);
     }catch(error){
      if(error.code==='profile-unavailable'){failures.push(request.seccion);break;}
      failures.push(request.seccion);
     }
    }
    const drafted=Object.keys(analysis).length;
    const patch=drafted?{status:'completed',finishedAt:now(),...(failures.length?{reason:'partial:'+failures.join(',')}:{})}:{status:'skipped',reason:'draft-failed',finishedAt:now()};
    await this.#update(caseId,reportId,e=>this.#stage(e,'redactar',patch));
   }else{
    await this.#update(caseId,reportId,e=>this.#stage(e,'redactar',{status:'skipped',reason:'profile-unavailable',finishedAt:now()}));
   }
   // renderizar: plantilla interactiva (paridad enrich/sfa) con el DATA del caso + análisis.
   const fresh=await this.store.read(caseId);
   const data=composeDiscoveryData(fresh,{analysis});
   const azureId=azureSource(fresh).snapshot.root.id;
   // Tablero de responsables del reporte (feature 2026-12-04, REQ-01): manifiesto sin personas.
   data.board={id:boardIdFor(azureId),api:boardApi(azureId,this.basePath)};
   const html=renderDiscoveryPage(data);
   await this.#update(caseId,reportId,e=>this.#stage(e,'renderizar',{status:'completed',finishedAt:now()}));
   // publicar: escritura atómica; el servidor lo sirve tras la sesión corporativa.
   // El manifiesto va antes que la página: la página publicada nunca apunta a un tablero inexistente.
   await writeAtomic(path.join(this.boardsRoot,'manifests'),boardIdFor(azureId)+'.json',JSON.stringify(boardManifest(data,azureId),null,1));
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

async function writeAtomic(dir,name,content){
 await mkdir(dir,{recursive:true,mode:0o700});
 const tmp=path.join(dir,`.${name}-${randomUUID()}.tmp`);
 await writeFile(tmp,content,{mode:0o600});await rename(tmp,path.join(dir,name));
}

/** UUID determinista por job: el redisparo del mismo enriquecimiento no duplica reportes. */
export function syntheticReportRequestId(jobId){
 const h=createHash('sha256').update('auto-report:'+jobId).digest('hex');
 return `${h.slice(0,8)}-${h.slice(8,12)}-4${h.slice(13,16)}-8${h.slice(17,20)}-${h.slice(20,32)}`;
}
