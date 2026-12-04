import {createHash,randomUUID} from 'node:crypto';

/**
 * Disparo automático del enriquecimiento tras importar de Azure
 * (feature 2026-12-03-v4-azure-import-enriquecimiento-inicial, E2 · REQ-004..007, 012, 017).
 *
 * Orquesta, SIN bloquear el import: bóveda (ingesta de adjuntos) → enriquecimiento del
 * Ecosistema 360 con las etapas del preset vigente (o solo el diagnóstico contextual en
 * modo diagnose-only). Cada corrida queda registrada en `state.autoEnrichRuns` con su
 * resultado; un fallo deja el expediente usable y el reintento es humano (el botón normal
 * de enriquecer). La idempotencia es natural: el clientRequestId se deriva del snapshot.
 */
const now=()=>new Date().toISOString();

/** UUID determinista por snapshot: el mismo import jamás encola dos jobs. */
export function syntheticEnrichRequestId(sourceSnapshotId){
 const h=createHash('sha256').update('auto-enrich:'+String(sourceSnapshotId)).digest('hex');
 return `${h.slice(0,8)}-${h.slice(8,12)}-4${h.slice(13,16)}-8${h.slice(17,20)}-${h.slice(20,32)}`;
}

export class AutoEnrichService{
 constructor({store,config,vault,ecosystem,questions,contextFiles}={}){
  Object.assign(this,{store,config,vault,ecosystem,questions,contextFiles});
 }
 async #record(caseId,fn){
  return this.store.serial(async()=>{
   const state=await this.store.read(caseId);if(!state)return null;
   state.autoEnrichRuns||=[];state.audit||=[];
   const result=fn(state);
   state.autoEnrichRuns=state.autoEnrichRuns.slice(-20);
   state.revision++;state.updatedAt=now();
   await this.store.write(state);
   return result;
  });
 }
 async #append(caseId,run){
  return this.#record(caseId,state=>{
   state.autoEnrichRuns=[...(state.autoEnrichRuns||[]),run];
   state.audit.push({type:'auto-enrich.recorded',actor:run.actorId,at:now(),revision:state.revision+1,runId:run.id,status:run.status,...(run.reason?{reason:run.reason}:{})});
   return run;
  });
 }
 async #finish(caseId,runId,patch){
  return this.#record(caseId,state=>{
   const run=(state.autoEnrichRuns||[]).find(r=>r.id===runId);if(!run)return null;
   Object.assign(run,patch,{finishedAt:now()});
   state.audit.push({type:'auto-enrich.finished',actor:run.actorId,at:run.finishedAt,revision:state.revision+1,runId,status:run.status,...(run.errorCode?{errorCode:run.errorCode}:{})});
   return run;
  });
 }
 async #startWithFreshRevision(caseId,actor,requestId,preset,cause){
  for(let attempt=0;;attempt++){
   const state=await this.store.read(caseId);
   try{return await this.ecosystem.start(caseId,actor,{expectedRevision:state.revision,clientRequestId:requestId,allowPartial:true},{stageIds:preset.stages,cause});}
   catch(e){if(e.code!=='stale-revision'||attempt>=5)throw e;}
  }
 }
 /** Nunca lanza: el import no se bloquea por el enriquecimiento automático. */
 async trigger(caseId,actor,{cause='azure-imported'}={}){
  try{return await this.#run(caseId,actor,cause);}catch{return null;}
 }
 async #run(caseId,actor,cause){
  const config=await this.config.read();
  if(!config.flag.enabled)return {status:'disabled'};
  const preset=config.presets.find(p=>p.active);
  if(!preset)return {status:'disabled'};
  const state=await this.store.read(caseId);if(!state)return null;
  const source=(state.sourceSnapshots||[]).findLast(s=>s.kind==='azure'&&s.snapshot?.root);
  if(!source)return {status:'skipped',reason:'source-required'};
  const requestId=syntheticEnrichRequestId(source.id);
  const base={id:randomUUID(),requestId,cause,presetId:preset.id,mode:preset.mode,actorId:actor.id,sourceSnapshotId:source.id,startedAt:now()};
  // Idempotencia: el mismo snapshot ya produjo un job o una corrida completa.
  const priorJob=(state.ecosystem?.jobs||[]).find(j=>j.requestId===requestId);
  const priorRun=(state.autoEnrichRuns||[]).find(r=>r.requestId===requestId&&r.status==='completed');
  if(priorJob||priorRun)return this.#append(caseId,{...base,status:'skipped',reason:'already-enriched',jobId:priorJob?.id||priorRun?.jobId||null});
  // Topes del administrador: por importación y diario (corridas efectivas, no las omitidas).
  const effective=run=>!['skipped','disabled'].includes(run.status);
  if((state.autoEnrichRuns||[]).filter(effective).length>=config.caps.perImportRuns)
   return this.#append(caseId,{...base,status:'skipped',reason:'per-import-cap'});
  const today=now().slice(0,10);
  let daily=0;for(const listed of await this.store.list())daily+=(listed.autoEnrichRuns||[]).filter(r=>effective(r)&&String(r.startedAt||'').startsWith(today)).length;
  if(daily>=config.caps.dailyRuns)
   return this.#append(caseId,{...base,status:'skipped',reason:'daily-cap'});
  const run=await this.#append(caseId,{...base,status:'running'});
  let jobId=null,status='completed',errorCode=null;
  try{
   await this.vault.ingest(caseId,actor);
   await this.contextFiles?.drain?.();
   if(preset.mode==='diagnose-only')await this.questions?.schedule?.(caseId,actor,cause);
   else jobId=(await this.#startWithFreshRevision(caseId,actor,requestId,preset,cause)).job.id;
  }catch(e){status='failed';errorCode=typeof e.code==='string'?e.code:'auto-enrich-failed';}
  return this.#finish(caseId,run.id,{status,jobId,...(errorCode?{errorCode}:{})});
 }
 /** azure-refresh: vuelve a revisar adjuntos y re-analiza sin crear otra corrida completa. */
 async onRefresh(caseId,actor,{cause='azure-imported'}={}){
  try{
   const config=await this.config.read();
   if(!config.flag.enabled)return {status:'disabled'};
   await this.vault.ingest(caseId,actor);
   await this.contextFiles?.drain?.();
   await this.questions?.schedule?.(caseId,actor,cause);
   return {status:'refreshed'};
  }catch{return null;}
 }
}
