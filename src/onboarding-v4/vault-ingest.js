import {randomUUID} from 'node:crypto';
import {fail} from './model.js';
import {getContextSelection} from './context-state.js';

/**
 * Bóveda por requerimiento (feature 2026-12-03-v4-azure-import-enriquecimiento-inicial, E1).
 *
 * Descarga los adjuntos del snapshot Azure del caso y los ingresa como fuentes de
 * contexto (ContextFileService): original inmutable con huella en
 * data/onboarding-v4/context-files/<caso>/, extracción sin red y fragmentos citables.
 * El snapshot Azure nunca se modifica (su sourceHash es evidencia); la procedencia
 * queda en `origin` de cada archivo y el resumen por adjunto en `state.vaultIngests`.
 * Nada de lo ingresado se aplica a la ficha: solo habilita contexto citable.
 */
const SUPPORTED_EXTENSIONS=new Set(['txt','md','sql','csv','json','pdf','png','jpg','jpeg','webp','docx','xlsx']);
const now=()=>new Date().toISOString();
const extensionOf=name=>{const parts=String(name||'').split('.');return parts.length>1?parts.at(-1).toLowerCase():'';};

export class VaultIngestService{
 constructor({store,contextFiles,attachments,users=[]}={}){Object.assign(this,{store,contextFiles,attachments,users});}
 async state(caseId){const state=await this.store.read(caseId);if(!state)fail(404,'not-found','Requerimiento no encontrado.');return state;}
 /** Las extracciones en segundo plano commitean revisiones; reintenta la mutación con la revisión fresca. */
 async withFreshRevision(caseId,action){
  for(let attempt=0;;attempt++){
   const state=await this.state(caseId);
   try{return await action(state);}catch(e){if(e.code!=='stale-revision'||attempt>=5)throw e;}
  }
 }
 /** Un adjunto por vez, re-leyendo la revisión: la ingesta convive con el escritor único. */
 async ingest(caseId,actor){
  if(!actor?.authenticated||!actor.roles?.includes('editor')||!this.users.some(u=>u.id===actor.id))fail(403,'forbidden','Se requiere permiso de edición.');
  let state=await this.state(caseId);
  const source=(state.sourceSnapshots||[]).findLast(s=>s.kind==='azure'&&s.snapshot?.root);
  if(!source)fail(409,'source-required','Este expediente no tiene fuente Azure para ingestar.');
  const snapshot=source.snapshot,startedAt=now(),items=[],newSourceIds=[];
  const targets=[snapshot.root,...(Array.isArray(snapshot.children)?snapshot.children:[]).filter(x=>x?.fields)]
   .flatMap(item=>(Array.isArray(item.attachments)?item.attachments:[]).map((attachment,index)=>({item,index,attachment})));
  for(const {item,index,attachment} of targets){
   const name=String(attachment.name||'adjunto'),sourceRef=`AZ-${item.id}-r${item.rev}:attachment-${index}`;
   const record={workItemId:item.id,attachmentIndex:index,name,sourceRef};
   if(attachment.status==='extracted'){items.push({...record,outcome:'skipped-extracted'});continue;}
   if(!SUPPORTED_EXTENSIONS.has(extensionOf(name))){items.push({...record,outcome:'skipped-unsupported',errorCode:'unsupported-format'});continue;}
   state=await this.state(caseId);
   if((state.contextFiles||[]).some(f=>!f.deletedAt&&f.origin?.attachmentUrl===attachment.url)){items.push({...record,outcome:'skipped-existing'});continue;}
   let body;
   try{({body}=await this.attachments.read(state,actor,{sourceId:source.id,workItemId:item.id,attachmentIndex:index,mode:'download'}));}
   catch(e){items.push({...record,outcome:'failed',errorCode:typeof e.code==='string'?e.code:'attachment-source'});continue;}
   try{
    const origin={kind:'azure-attachment',attachmentUrl:attachment.url,sourceRef,sourceSnapshotId:source.id,workItemId:item.id,attachmentIndex:index,ingestedAt:now()};
    const uploaded=await this.withFreshRevision(caseId,current=>this.contextFiles.upload(caseId,actor,{expectedRevision:current.revision,clientRequestId:randomUUID(),name},{name,bytes:body},null,origin));
    const version=uploaded.file.versions.at(-1);
    newSourceIds.push(version.sourceId);
    items.push({...record,outcome:'ingested',fileId:uploaded.file.id,jobId:uploaded.job?.id||null,sourceId:version.sourceId});
   }catch(e){items.push({...record,outcome:'failed',errorCode:typeof e.code==='string'?e.code:'vault-ingest-failed'});}
  }
  // Las fuentes ingresadas entran a la selección vigente: sin esto el enriquecimiento no las ve.
  if(newSourceIds.length)await this.withFreshRevision(caseId,current=>{
   const ids=[...new Set([...getContextSelection(current).selectedSourceIds,...newSourceIds])];
   return this.contextFiles.select(caseId,actor,{expectedRevision:current.revision,clientRequestId:randomUUID(),selectedSourceIds:ids});
  });
  const ingest={id:randomUUID(),schema:'onboarding.v4.vault-ingest.v1',actorId:actor.id,sourceSnapshotId:source.id,startedAt,finishedAt:now(),items};
  await this.store.serial(async()=>{
   const current=await this.store.read(caseId);if(!current)return;
   current.vaultIngests=[...(current.vaultIngests||[]),ingest].slice(-20);
   current.revision++;current.updatedAt=now();current.audit||=[];
   current.audit.push({type:'vault.ingest.finished',actor:actor.id,at:current.updatedAt,revision:current.revision,ingestId:ingest.id,outcomes:items.map(i=>i.outcome)});
   await this.store.write(current);
  });
  return {ingestId:ingest.id,sourceSnapshotId:source.id,items};
 }
}
