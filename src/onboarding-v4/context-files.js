import path from 'node:path';
import {createHash,randomUUID} from 'node:crypto';
import {mkdir,lstat,readdir,readFile,writeFile,rename,rm} from 'node:fs/promises';
import {hash} from './model.js';
import {CHAT_FIELDS} from './chat-contract.js';
import {syncQuestionChanges} from './question-state.js';
import {contextSourceRecords,getContextSelection,ensureContextState,applyContextSelection,replaceContextSelectionSource} from './context-state.js';
import {ContextExtractor,contextMediaType,CONTEXT_MAX_BYTES} from './context-extractor.js';
import {ContextUrlCapture,validateContextUrl} from './context-url.js';
import {contextCoverageSummary} from './context-coverage.js';

const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const fail=(status,code,message)=>{throw Object.assign(Error(message),{status,code});};
const now=()=>new Date().toISOString();
const clone=value=>structuredClone(value);
const exact=(input,keys)=>{if(!input||typeof input!=='object'||Array.isArray(input)||Object.keys(input).some(k=>!keys.includes(k)))fail(400,'context-input','La solicitud contiene campos no admitidos.');};
const validName=value=>{if(typeof value!=='string'||!value.trim()||[...value].length>180||Buffer.from(value).toString('utf8')!==value||/[\u0000-\u001f\u007f/\\]/.test(value))fail(400,'context-name','El nombre de archivo no es válido.');return value.trim();};
const emptyCoverage=()=>({unit:'character',discoveredUnits:null,processedUnits:0,omittedUnits:null,limitations:[],ocr:{engineId:null,engineVersion:null,configuredLanguages:[],processedUnits:0,failedUnits:0,omittedUnits:0,units:[]}});
const jobFields=['id','caseId','kind','fileId','urlId','version','diagnosisJobId','requestedBy','createdAt','startedAt','finishedAt','status','stage','processedUnits','totalUnits','inputHash','graphId','errorCode'];
const publicJob=job=>Object.fromEntries(jobFields.map(key=>[key,job[key]??null]));
const publicEntity=entity=>{const value=clone(entity);for(const record of value.versions||value.captures||[])delete record.storedName;return value;};
const busy=job=>['queued','running'].includes(job.status);
const ids=(caseId,entityId,version)=>{if(!uuid.test(caseId||'')||!uuid.test(entityId||'')||!Number.isInteger(version)||version<1||version>60)fail(404,'context-not-found','Fuente no encontrada en este expediente.');};
const disposition=(name,mode)=>{const safe=[...name.replace(/[\u0000-\u001f\u007f"<>:|?*\\/\u202a-\u202e\u2066-\u2069]/g,'_')].slice(0,180).join('')||'archivo';return `${mode==='download'?'attachment':'inline'}; filename="${safe.replace(/[^\x20-\x7e]/g,'_')}"; filename*=UTF-8''${encodeURIComponent(safe).replace(/['()*]/g,c=>'%'+c.charCodeAt(0).toString(16))}`;};

/** Originals and immutable fragments are local files; case JSON contains bounded manifests only. */
export class ContextFileService{
 constructor({store,catalog,users=[],extractor=new ContextExtractor(),urlCapture=new ContextUrlCapture(),onChanged}={}){
  Object.assign(this,{store,catalog,users,extractor,urlCapture,onChanged});this.queue=Promise.resolve();this.pending=new Map();this.ready=this.recover();
 }
 async get(id,actor,{edit=false}={}){
  if(!uuid.test(id||''))fail(404,'context-not-found','Expediente no encontrado.');const state=await this.store.read(id);if(!state)fail(404,'context-not-found','Expediente no encontrado.');
  await this.catalog.resolve(state,actor);if(edit&&!actor?.roles?.includes('editor'))fail(403,'forbidden','Se requiere permiso de edición.');return state;
 }
 async commit(before,next,type,actor){
  const at=now();syncQuestionChanges(before,next,at);next.revision=before.revision+1;next.updatedAt=at;next.audit||=[];next.audit.push({type,actor:actor.id,at,revision:next.revision,functionalVersion:next.functionalVersion});await this.store.write(next);return next;
 }
 async mutate(id,actor,input,type,extra,change){
  await this.ready;if(!uuid.test(input?.clientRequestId||'')||!Number.isSafeInteger(input.expectedRevision))fail(400,'context-input','La revisión o identidad de solicitud no es válida.');
  const result=await this.store.serial(async()=>{
   const before=await this.get(id,actor,{edit:true}),state=ensureContextState(clone(before)),payloadHash=hash({type,input,extra}),receipt=state.contextFileReceipts.find(r=>r.actorId===actor.id&&r.clientRequestId===input.clientRequestId);
   if(receipt){if(receipt.payloadHash!==payloadHash)fail(409,'request-conflict','La solicitud ya se utilizó con otro contenido.');return {state,result:receipt.result,replayed:true};}
   if(state.revision!==input.expectedRevision)fail(409,'stale-revision','La versión cambió; actualiza el contexto antes de guardar.');
   if(state.contextFileReceipts.length>=500)fail(409,'context-receipt-limit','Se alcanzó el límite de operaciones de contexto del expediente.');
   const result=await change(state);state.contextFileReceipts.push({actorId:actor.id,clientRequestId:input.clientRequestId,payloadHash,result:clone(result),at:now()});
   await this.commit(before,state,type,actor);return {state,result,replayed:false};
  });
  if(!result.replayed)await this.notifyChanged(id);return result;
 }
 async notifyChanged(id){try{await this.onChanged?.(id);}catch{/* A failed observer cannot undo an already committed source/receipt. */}}
 async extractorIdentity(){
  const health=typeof this.extractor.available==='function'?await this.extractor.available():null,identity=health?.extractor;
  if(health?.available!==true||!identity||typeof identity.id!=='string'||!identity.id||identity.id.length>120||typeof identity.version!=='string'||!identity.version||identity.version.length>120||!/^[a-f0-9]{64}$/.test(identity.configHash||''))fail(503,'extractor-unavailable','El extractor no está disponible con una identidad verificable.');
  return {id:identity.id,version:identity.version,configHash:identity.configHash};
 }
 sameExtractor(reserved,current){if(reserved&&hash(reserved)!==hash(current))fail(409,'extractor-changed','Cambió la versión o configuración del extractor. Carga una nueva versión del archivo para procesarla.');}
 quota(state,{newSource=false,newVersion=false,bytes=0}={}){
  const records=[...state.contextFiles.flatMap(f=>f.versions),...state.contextUrls.flatMap(u=>u.captures)],reserved=records.reduce((sum,r)=>sum+(r.originalHash?r.sizeBytes:['queued','capturing'].includes(r.status)?CONTEXT_MAX_BYTES:0),0);
  if(newSource&&[...state.contextFiles,...state.contextUrls].filter(e=>!e.deletedAt).length>=20||newVersion&&records.length>=60||reserved+bytes>200*1024*1024)fail(409,'context-capacity','Se alcanzó la capacidad del contexto: 20 fuentes, 60 versiones o 200 MiB.');
  if(newVersion&&this.pending.size>=20)fail(429,'context-busy','La cola de extracción está llena. Intenta más tarde.');
 }
 async directory(caseId,entityId,version,{create=false}={}){
  ids(caseId,entityId,version);let current=this.store.dataDir;
  const rootStat=await lstat(current);if(rootStat.isSymbolicLink()||!rootStat.isDirectory())fail(500,'context-integrity','Directorio de contexto inválido.');
  for(const segment of ['context-files',caseId,entityId,String(version)]){
   current=path.join(current,segment);if(create)await mkdir(current,{mode:0o700}).catch(e=>{if(e.code!=='EEXIST')throw e;});
   const stat=await lstat(current);if(stat.isSymbolicLink()||!stat.isDirectory())fail(500,'context-integrity','Directorio de contexto inválido.');
  }return current;
 }
 async writeOriginal(caseId,entityId,version,bytes){
  const dir=await this.directory(caseId,entityId,version,{create:true}),file=path.join(dir,'original');
  try{await writeFile(file,bytes,{flag:'wx',mode:0o600});}catch(e){if(e.code!=='EEXIST')throw e;const existing=await this.readBlob(caseId,entityId,version,'original',CONTEXT_MAX_BYTES);if(digest(existing)!==digest(bytes))fail(409,'context-integrity','El original inmutable ya tiene otro contenido.');}
 }
 async readBlob(caseId,entityId,version,name,maxBytes){
  try{const dir=await this.directory(caseId,entityId,version),file=path.join(dir,name),stat=await lstat(file);if(stat.isSymbolicLink()||!stat.isFile()||stat.size>maxBytes)fail(409,'context-integrity','La integridad de la fuente no puede verificarse.');return await readFile(file);}catch(e){if(e.status)throw e;fail(409,'context-integrity','La fuente guardada no está disponible.');}
 }
 makeJob(state,actor,{kind,fileId=null,urlId=null,version,inputHash}){
  if(state.contextFileJobs.length>=200)fail(409,'context-job-limit','Se alcanzó el límite de trabajos de contexto.');
  const job={id:randomUUID(),caseId:state.id,kind,fileId,urlId,version,diagnosisJobId:null,requestedBy:actor.id,createdAt:now(),startedAt:null,finishedAt:null,status:'queued',stage:'queued',processedUnits:null,totalUnits:null,inputHash,graphId:null,errorCode:null};state.contextFileJobs.push(job);return job;
 }
 response(state,result){
  const entity=result.fileId?state.contextFiles.find(f=>f.id===result.fileId):state.contextUrls.find(u=>u.id===result.urlId),job=state.contextFileJobs.find(j=>j.id===result.jobId);
  return {caseRevision:state.revision,...(result.fileId?{file:publicEntity(entity)}:{url:publicEntity(entity)}),...(result.version&&result.urlId?{capture:publicEntity(entity).captures.find(c=>c.version===result.version)}:{}),...(job?{job:publicJob(job)}:{}),selection:getContextSelection(state)};
 }
 async upload(id,actor,input,file,fileId=null,origin=null){
  exact(input,['expectedRevision','clientRequestId','name']);const name=validName(input.name);if(file?.name!==input.name)fail(400,'context-name','El nombre del archivo no coincide con sus metadatos.');const bytes=file.bytes,mediaType=contextMediaType(bytes,name),originalHash=digest(bytes);
  const r=await this.mutate(id,actor,input,fileId?'context-file-version':'context-file-upload',{fileId,originalHash,origin},async state=>{
   let entity=fileId?state.contextFiles.find(f=>f.id===fileId):null;if(fileId&&!entity)fail(404,'context-not-found','Archivo no encontrado en este expediente.');
   this.quota(state,{newSource:!entity,newVersion:true,bytes:bytes.length});
   const old=entity?.versions.find(v=>v.version===entity.activeVersion),version=(entity?.versions.length||0)+1;
   // Procedencia de la bóveda (E1): el origen identifica el adjunto Azure del que proviene el original.
   if(!entity){entity={id:randomUUID(),caseId:id,name,...(origin?{origin:clone(origin)}:{}),createdBy:actor.id,createdAt:now(),activeVersion:version,versions:[]};state.contextFiles.push(entity);}
   const sourceId=`FILE-${entity.id}-v${version}`,job=this.makeJob(state,actor,{kind:'extract',fileId:entity.id,version,inputHash:hash({originalHash,name})});
   await this.writeOriginal(id,entity.id,version,bytes);
   entity.versions.push({version,sourceId,candidate:Boolean(old),originalHash,sizeBytes:bytes.length,mediaType,createdBy:actor.id,createdAt:now(),extractionJobId:job.id,status:'queued',extractedHash:null,extractor:null,fragmentCount:0,coverage:emptyCoverage(),errorCode:null,storedName:name});if(old){entity.pendingVersion=version;}else entity.activeVersion=version;
   // Replacement becomes effective only after complete extraction or explicit partial promotion.
   return {fileId:entity.id,version,jobId:job.id};
  });if(!r.replayed)this.schedule(r.state,r.result,actor);return this.response(r.state,r.result);
 }
 async registerUrl(id,actor,input){
  exact(input,['expectedRevision','clientRequestId','name','url']);const name=validName(input.name),url=validateContextUrl(input.url,{deniedHosts:this.urlCapture.deniedHosts||[]}).href;
  const r=await this.mutate(id,actor,input,'context-url-register',null,state=>{this.quota(state,{newSource:true});const entity={id:randomUUID(),caseId:id,name,originalUrl:url,createdBy:actor.id,createdAt:now(),activeVersion:0,captures:[]};state.contextUrls.push(entity);replaceContextSelectionSource(state,null,`URL-${entity.id}-v0`,actor);return {urlId:entity.id};});return this.response(r.state,r.result);
 }
 startCapture(state,actor,entity){
  const urlId=entity.id,old=`URL-${entity.id}-v${entity.activeVersion}`,version=entity.captures.length+1,sourceId=`URL-${entity.id}-v${version}`,job=this.makeJob(state,actor,{kind:'capture',urlId,version,inputHash:hash({url:entity.originalUrl,version})});
  entity.captures.push({version,sourceId,candidate:entity.activeVersion>0,originalUrl:entity.originalUrl,finalUrl:null,redirectChain:[],requestedBy:actor.id,requestedAt:now(),capturedAt:null,captureJobId:job.id,status:'queued',httpStatus:null,mediaType:null,sizeBytes:0,originalHash:null,extractedHash:null,extractor:null,fragmentCount:0,coverage:emptyCoverage(),errorCode:null});if(entity.activeVersion>0)entity.pendingVersion=version;else{entity.activeVersion=version;replaceContextSelectionSource(state,old,sourceId,actor);}return {urlId,version,jobId:job.id,sourceId};
 }
 async captureUrl(id,actor,urlId,input){
  exact(input,['expectedRevision','clientRequestId']);const r=await this.mutate(id,actor,input,'context-url-capture',{urlId},state=>{
   const entity=state.contextUrls.find(u=>u.id===urlId&&!u.deletedAt);if(!entity)fail(404,'context-not-found','Enlace no encontrado en este expediente.');if(entity.captures.some(c=>c.provider==='microsoft-drive'))fail(409,'document-connection-required','Importa de nuevo desde Documentos Microsoft para conservar la conexión autenticada.');this.quota(state,{newVersion:true,bytes:CONTEXT_MAX_BYTES});
   const {sourceId,...result}=this.startCapture(state,actor,entity);return result;
  });if(!r.replayed)this.schedule(r.state,r.result,actor);return this.response(r.state,r.result);
 }
 // Editar y eliminar fuentes (historia 2026-12-02-onboarding-v4-editar-eliminar).
 activeEntity(state,kind,entityId){const entity=(kind==='file'?state.contextFiles:state.contextUrls).find(e=>e.id===entityId&&!e.deletedAt);if(!entity)fail(404,'context-not-found',kind==='file'?'Archivo no encontrado en este expediente.':'Enlace no encontrado en este expediente.');return entity;}
 /** Retiro lógico: fuera de selección; trabajos en curso cancelados sin publicar; evidencia conservada. */
 retireEntity(state,actor,kind,entity){
  const at=now(),prefix=`${kind==='file'?'FILE':'URL'}-${entity.id}-v`,cancelled=[];
  entity.deletedAt=at;entity.deletedBy=actor.id;entity.pendingVersion=null;
  for(const job of state.contextFileJobs)if((kind==='file'?job.fileId:job.urlId)===entity.id&&busy(job)){job.status='cancelled';job.finishedAt=at;job.errorCode='source-deleted';cancelled.push(job.id);}
  for(const intent of state.contextImportIntents||[])if(intent.sourceId.startsWith(prefix)&&!['applied','failed','cancelled'].includes(intent.state))intent.state='cancelled';
  for(const record of entity.versions||entity.captures||[])if(['queued','extracting','capturing','running'].includes(record.status))record.status='cancelled';
  const selection=getContextSelection(state);if(selection.selectedSourceIds.some(id=>id.startsWith(prefix)))applyContextSelection(state,selection.selectedSourceIds.filter(id=>!id.startsWith(prefix)),actor);
  return cancelled;
 }
 abortJobs(ids){for(const id of ids||[])this.pending.get(id)?.abort();}
 async rename(id,actor,kind,entityId,input){
  exact(input,['expectedRevision','clientRequestId','name']);const name=validName(input.name);
  const r=await this.mutate(id,actor,input,'context-source-rename',{kind,entityId},state=>{const entity=this.activeEntity(state,kind,entityId);entity.displayName=name;entity.renamedBy=actor.id;entity.renamedAt=now();return {...(kind==='file'?{fileId:entityId}:{urlId:entityId}),name};});
  return this.response(r.state,r.result);
 }
 async retire(id,actor,kind,entityId,input){
  exact(input,['expectedRevision','clientRequestId']);
  const r=await this.mutate(id,actor,input,'context-source-delete',{kind,entityId},state=>{const entity=this.activeEntity(state,kind,entityId);return {...(kind==='file'?{fileId:entityId}:{urlId:entityId}),cancelledJobs:this.retireEntity(state,actor,kind,entity)};});
  if(!r.replayed)this.abortJobs(r.result.cancelledJobs);return this.response(r.state,r.result);
 }
 /** Cambiar enlace: enlace nuevo con su lectura; el anterior se retira (sus capturas conservan su URL y huella). */
 async replaceUrl(id,actor,urlId,input){
  exact(input,['expectedRevision','clientRequestId','url']);const url=validateContextUrl(input.url,{deniedHosts:this.urlCapture.deniedHosts||[]}).href;
  const r=await this.mutate(id,actor,input,'context-url-replace',{urlId},state=>{
   const old=this.activeEntity(state,'url',urlId);if(old.captures.some(c=>c.provider==='microsoft-drive'))fail(409,'document-connection-required','Importa el enlace desde Documentos Microsoft.');const wasSelected=getContextSelection(state).selectedSourceIds.some(s=>s.startsWith(`URL-${old.id}-v`));
   const cancelledJobs=this.retireEntity(state,actor,'url',old);old.replacedAt=now();
   this.quota(state,{newSource:true,newVersion:true,bytes:CONTEXT_MAX_BYTES});
   const entity={id:randomUUID(),caseId:id,name:old.name,...(old.displayName?{displayName:old.displayName}:{}),originalUrl:url,replaces:old.id,createdBy:actor.id,createdAt:now(),activeVersion:0,captures:[]};
   state.contextUrls.push(entity);old.replacedBy=entity.id;
   const {sourceId,...result}=this.startCapture(state,actor,entity);
   if(wasSelected){const selection=getContextSelection(state);applyContextSelection(state,[...selection.selectedSourceIds.filter(s=>s!==sourceId),sourceId],actor);}
   return {...result,replacedUrlId:old.id,cancelledJobs};
  });
  if(!r.replayed){this.abortJobs(r.result.cancelledJobs);this.schedule(r.state,r.result,actor);}return this.response(r.state,r.result);
 }
 async retry(id,actor,fileId,version,input){
  exact(input,['expectedRevision','clientRequestId']);await this.ready;const before=await this.get(id,actor,{edit:true}),replay=(before.contextFileReceipts||[]).some(r=>r.actorId===actor.id&&r.clientRequestId===input.clientRequestId);let identity=null;
  if(!replay){const record=before.contextFiles?.find(f=>f.id===fileId)?.versions.find(v=>v.version===version);if(!record)fail(404,'context-not-found','Versión no encontrada.');if(!['failed','interrupted'].includes(record.status))fail(409,'context-retry','Solo puede reintentarse una extracción fallida o interrumpida.');identity=await this.extractorIdentity();this.sameExtractor(record.extractor,identity);}
  const r=await this.mutate(id,actor,input,'context-file-retry',{fileId,version},state=>{
   const entity=state.contextFiles.find(f=>f.id===fileId),record=entity?.versions.find(v=>v.version===version);if(!record)fail(404,'context-not-found','Versión no encontrada.');if(!['failed','interrupted'].includes(record.status))fail(409,'context-retry','Solo puede reintentarse una extracción fallida o interrumpida.');
   if(!identity)fail(409,'extractor-changed','Vuelve a consultar la disponibilidad del extractor.');this.sameExtractor(record.extractor,identity);
   if(this.pending.size>=20)fail(429,'context-busy','La cola de extracción está llena.');const job=this.makeJob(state,actor,{kind:'extract',fileId,version,inputHash:hash({originalHash:record.originalHash,name:record.storedName||entity.name})});job.extractorIdentity=clone(identity);record.extractor=clone(identity);record.extractionJobId=job.id;record.status='queued';record.errorCode=null;return {fileId,version,jobId:job.id};
  });if(!r.replayed)this.schedule(r.state,r.result,actor);return {caseRevision:r.state.revision,job:publicJob(r.state.contextFileJobs.find(j=>j.id===r.result.jobId))};
 }
 completeImportIntent(state,actor,entity,record,{acceptPartial=false}={}){const intent=(state.contextImportIntents||[]).find(i=>i.sourceId===record.sourceId&&['waiting','awaiting-partial-confirmation'].includes(i.state));if(!intent||entity.deletedAt)return;if(record.status==='ready'||record.status==='partial'&&acceptPartial){const selection=getContextSelection(state);if(!selection.selectedSourceIds.includes(record.sourceId))applyContextSelection(state,[...selection.selectedSourceIds,record.sourceId],actor);intent.state='applied';}else if(record.status==='partial'){intent.state='awaiting-partial-confirmation';entity.pendingVersion=record.version;}else if(['failed','unsupported'].includes(record.status))intent.state='failed';}
 promoteVersion(state,actor,entity,record){const old=(entity.versions||entity.captures||[]).find(v=>v.version===entity.activeVersion);entity.activeVersion=record.version;entity.pendingVersion=null;record.candidate=false;replaceContextSelectionSource(state,old?.sourceId,record.sourceId,actor);this.completeImportIntent(state,actor,entity,record,{acceptPartial:true});}
 async promote(id,actor,kind,entityId,input){
  exact(input,['expectedRevision','clientRequestId','version','acceptPartial']);if(input.acceptPartial!==true||!Number.isSafeInteger(input.version))fail(400,'context-input','Confirma explícitamente la cobertura parcial.');
  const r=await this.mutate(id,actor,input,'context-source-promote',{kind,entityId},state=>{const entity=this.activeEntity(state,kind,entityId),record=(entity.versions||entity.captures).find(v=>v.version===input.version);if(entity.pendingVersion!==input.version||record?.status!=='partial'||!record.extractedHash||!record.fragmentCount)fail(409,'context-promote','La versión parcial ya no está pendiente o no tiene texto verificable.');this.promoteVersion(state,actor,entity,record);return {...(kind==='file'?{fileId:entityId}:{urlId:entityId}),sourceId:record.sourceId};});return {...this.response(r.state,r.result),sourceId:r.result.sourceId};
 }
 async select(id,actor,input){exact(input,['expectedRevision','clientRequestId','selectedSourceIds']);const r=await this.mutate(id,actor,input,'context-selection',null,state=>{applyContextSelection(state,input.selectedSourceIds,actor);return {};});return {caseRevision:r.state.revision,selection:getContextSelection(r.state)};}
 locate(state,job){const entity=job.fileId?state.contextFiles.find(f=>f.id===job.fileId):state.contextUrls.find(u=>u.id===job.urlId);return {entity,record:(entity?.versions||entity?.captures||[]).find(v=>v.version===job.version)};}
 schedule(state,result,actor){
  const jobId=result.jobId;if(!jobId||this.pending.has(jobId))return;const controller=new AbortController();this.pending.set(jobId,controller);
  const work=this.queue.then(()=>this.run(state.id,jobId,actor,controller.signal)).catch(()=>{}).finally(()=>this.pending.delete(jobId));this.queue=work;
 }
 async updateJob(id,jobId,actor,change,{authorize=true}={}){
  return this.store.serial(async()=>{const before=authorize?await this.get(id,actor,{edit:true}):await this.store.read(id);if(!before)return null;const state=ensureContextState(clone(before)),job=state.contextFileJobs.find(j=>j.id===jobId);if(!job)return null;const {entity,record}=this.locate(state,job);if(!record||entity?.deletedAt||job.status==='cancelled')return null;await change(state,job,entity,record);await this.commit(before,state,'context-job',actor);return state;});
 }
 async run(id,jobId,originalActor,signal){
  const configured=this.users.find(u=>u.id===originalActor.id),actor=configured?{...originalActor,roles:configured.roles}:originalActor;
  try{
   let state=await this.updateJob(id,jobId,actor,(_state,job,_entity,record)=>{job.status='running';job.stage=job.kind==='capture'?'capturing':'extracting';job.startedAt=now();record.status=job.kind==='capture'?'capturing':'extracting';});if(!state)return;
   let job=state.contextFileJobs.find(j=>j.id===jobId),{entity,record}=this.locate(state,job);
   if(job.kind==='capture'){
    const captured=await this.urlCapture.capture(entity.originalUrl,{signal});
    if(captured.status==='requires-access'){
     await this.updateJob(id,jobId,actor,(_s,j,_e,r)=>{Object.assign(r,{status:'requires-access',errorCode:'url-access-required',finalUrl:captured.finalUrl||null,httpStatus:captured.httpStatus||null,redirectChain:captured.redirectChain||[]});Object.assign(j,{status:'requires-access',stage:'finished',finishedAt:now(),errorCode:'url-access-required'});});return;
    }
    const type=contextMediaType(captured.bytes,captured.name,{allowHtml:true});if(type==='text/html'&&captured.bytes.length>5*1024*1024)fail(413,'url-limit','El HTML supera el límite de captura de 5 MiB.');
    state=await this.updateJob(id,jobId,actor,async(s,j,e,r)=>{await this.writeOriginal(id,e.id,r.version,captured.bytes);Object.assign(r,{originalHash:digest(captured.bytes),sizeBytes:captured.bytes.length,mediaType:type,storedName:captured.name,capturedAt:captured.capturedAt||now(),finalUrl:captured.finalUrl,redirectChain:captured.redirectChain||[],httpStatus:captured.httpStatus,status:'extracting'});j.stage='extracting';});
    job=state.contextFileJobs.find(j=>j.id===jobId);({entity,record}=this.locate(state,job));
   }
   const identity=await this.extractorIdentity();
   state=await this.updateJob(id,jobId,actor,(_s,j,_e,r)=>{this.sameExtractor(r.extractor,identity);this.sameExtractor(j.extractorIdentity,identity);r.extractor=clone(identity);j.extractorIdentity=clone(identity);});
   job=state.contextFileJobs.find(j=>j.id===jobId);({entity,record}=this.locate(state,job));
   const output=await this.extractor.extract({caseId:id,fileId:entity.id,version:record.version,name:record.storedName||entity.name,originalHash:record.originalHash},{signal,onProgress:progress=>this.updateJob(id,jobId,actor,(_s,j)=>{if(['extracting','ocr'].includes(progress.stage))j.stage=progress.stage;j.processedUnits=progress.processedUnits??null;j.totalUnits=progress.totalUnits??null;})});
   const validated=this.validateExtraction(output,record);
   this.sameExtractor(identity,validated.extractor);
   await this.updateJob(id,jobId,actor,async(_s,j,e,r)=>{
    this.sameExtractor(r.extractor,validated.extractor);this.sameExtractor(j.extractorIdentity,validated.extractor);
    const raw=validated.fragments,extractedHash=hash(raw),fragments=raw.map((f,i)=>({...f,id:`${r.sourceId}-f${i+1}`,sourceId:r.sourceId,version:r.version,originalHash:r.originalHash,extractedHash,ordinal:i+1,textHash:hash(f.text)}));
    const dir=await this.directory(id,e.id,r.version),file=path.join(dir,'fragments.json'),temp=file+'.'+randomUUID()+'.pending';try{await writeFile(temp,JSON.stringify({schema:'onboarding.v4.context-fragments.v1',fragments}),{mode:0o600,flag:'wx'});await rename(temp,file);}finally{await rm(temp,{force:true}).catch(()=>{});}
    Object.assign(r,{status:validated.status,mediaType:r.mediaType||validated.mediaType,extractedHash,extractor:validated.extractor,fragmentCount:fragments.length,coverage:validated.coverage,errorCode:validated.errorCode||null});
    if(validated.status==='ready'&&e.pendingVersion===r.version)this.promoteVersion(_s,actor,e,r);this.completeImportIntent(_s,actor,e,r);
    Object.assign(j,{status:validated.status==='ready'?'completed':validated.status,stage:'finished',finishedAt:now(),processedUnits:validated.coverage.processedUnits,totalUnits:validated.coverage.discoveredUnits,errorCode:r.errorCode});
   });await this.notifyChanged(id);
  }catch(e){
   const code=typeof e.code==='string'&&/^[a-z][a-z0-9-]{0,80}$/.test(e.code)?e.code:'context-processing-failed';
   await this.updateJob(id,jobId,actor,(_s,j,_e,r)=>{r.status=e.status===415?'unsupported':'failed';r.errorCode=code;this.completeImportIntent(_s,actor,_e,r);Object.assign(j,{status:r.status,stage:'finished',finishedAt:now(),errorCode:code});},{authorize:false}).catch(()=>{});
  }
 }
 validateExtraction(value){
  if(!value||!['ready','partial','unsupported','failed'].includes(value.status)||!Array.isArray(value.fragments)||value.fragments.length>800||!value.extractor||!value.coverage||!Array.isArray(value.coverage.limitations))fail(502,'extractor-output','El extractor devolvió una salida inválida.');
  if(typeof value.extractor.id!=='string'||typeof value.extractor.version!=='string'||!/^[a-f0-9]{64}$/.test(value.extractor.configHash||''))fail(502,'extractor-output','Identidad de extractor inválida.');
  const integer=n=>Number.isSafeInteger(n)&&n>=0,nullable=n=>n===null||n===undefined||integer(n),coverage=clone(value.coverage);
  if(!['character','page','paragraph','cell','image','block'].includes(coverage.unit)||!integer(coverage.processedUnits)||!nullable(coverage.discoveredUnits)||!nullable(coverage.omittedUnits)||coverage.limitations.length>250||coverage.limitations.some(x=>typeof x!=='string'||x.length>1000))fail(502,'extractor-output','Cobertura de extracción inválida.');
  coverage.ocr??=emptyCoverage().ocr;const ocr=coverage.ocr;
  if(!ocr||!Array.isArray(ocr.units)||ocr.units.length>200||!Array.isArray(ocr.configuredLanguages)||ocr.configuredLanguages.length>10||ocr.configuredLanguages.some(x=>typeof x!=='string'||x.length>30)||!['processedUnits','failedUnits','omittedUnits'].every(k=>integer(ocr[k])))fail(502,'extractor-output','Cobertura OCR inválida.');
  for(const unit of ocr.units){const c=unit.confidence;if(!integer(unit.ordinal)||!['native','ocr','native-and-ocr'].includes(unit.method)||!['read','no-text','failed','omitted'].includes(unit.status)||unit.language!==null&&(typeof unit.language!=='string'||unit.language.length>30)||c!==null&&(!c||![c.value,c.min,c.max].every(Number.isFinite)||c.min>c.value||c.value>c.max||c.max<=c.min||typeof c.metric!=='string'||c.metric.length>100))fail(502,'extractor-output','Procedencia OCR inválida.');}
  let count=0,bytes=0;const kinds=new Set(['lines','json-pointer','csv-cells','pdf-page','docx-paragraph','docx-table','xlsx-range','ocr-image','html-block']);
  const fragments=value.fragments.map(f=>{if(typeof f?.text!=='string'||!f.text.trim()||f.text.length>2000||!kinds.has(f.locator?.kind)||typeof f.locator.label!=='string'||f.locator.label.length>1000||!nullable(f.locator.start)||!nullable(f.locator.end)||!nullable(f.ocrUnitOrdinal))fail(502,'extractor-output','Fragmento del extractor inválido.');
   const box=f.locator.box;if(box&&(![box.x,box.y,box.width,box.height,box.imageWidth,box.imageHeight].every(n=>Number.isFinite(n)&&n>=0)||box.x+box.width>box.imageWidth||box.y+box.height>box.imageHeight||box.imageWidth*box.imageHeight>20000000))fail(502,'extractor-output','Región OCR inválida.');
   count+=[...f.text].length;bytes+=Buffer.byteLength(f.text);return {text:f.text,locator:{kind:f.locator.kind,label:f.locator.label,start:f.locator.start??null,end:f.locator.end??null,box:box??null},ocrUnitOrdinal:f.ocrUnitOrdinal??null};});
  if(count>500000||bytes>2*1024*1024||Buffer.byteLength(JSON.stringify(value))>3*1024*1024||value.status==='ready'&&!fragments.length)fail(502,'extractor-output','La extracción supera sus límites.');
  const partial=coverage.limitations.length||coverage.omittedUnits>0||ocr.failedUnits>0||ocr.omittedUnits>0;
  return {...clone(value),status:value.status==='ready'&&partial?'partial':value.status,coverage,fragments};
 }
 async readSource(state,source){
  let wrapper=false;if(source===undefined){wrapper=true;const ref=state;state=await this.store.read(ref.caseId);source=contextSourceRecords(state).find(s=>s.id===ref.sourceId);}
  if(!state||!source||!['file','url'].includes(source.kind))return wrapper?{fragments:[]}:[];
  const stored=contextSourceRecords(state).find(s=>s.id===source.id);if(!stored||stored.extractedHash!==source.extractedHash||stored.originalHash!==source.originalHash)fail(409,'context-integrity','La versión de la fuente cambió.');
  source=stored;if(!['ready','partial'].includes(source.status))return wrapper?{fragments:[]}:[];
  const bytes=await this.readBlob(state.id,source.fileId||source.urlId,source.version,'fragments.json',3*1024*1024);let data;try{data=JSON.parse(bytes);}catch{fail(409,'context-integrity','Los fragmentos no pueden verificarse.');}
  const fragments=data.fragments;if(data.schema!=='onboarding.v4.context-fragments.v1'||!Array.isArray(fragments)||fragments.length!==source.record.fragmentCount)fail(409,'context-integrity','Los fragmentos no corresponden a la fuente.');
  const raw=fragments.map((f,i)=>{if(f.id!==`${source.id}-f${i+1}`||f.ordinal!==i+1||f.sourceId!==source.id||f.version!==source.version||f.originalHash!==source.originalHash||f.extractedHash!==source.extractedHash||f.textHash!==hash(f.text))fail(409,'context-integrity','Un fragmento no coincide con su versión.');return {text:f.text,locator:f.locator,ocrUnitOrdinal:f.ocrUnitOrdinal};});
  if(hash(raw)!==source.extractedHash)fail(409,'context-integrity','La huella del texto extraído no coincide.');return wrapper?{fragments}:fragments;
 }
 readFragments(state,source){return this.readSource(state,source);}
 async content(id,actor,reference){
  await this.ready;const {kind,id:entityId,version,mode}=reference;if(!['file','url'].includes(kind)||!['preview','download'].includes(mode))fail(400,'context-input','Selecciona vista previa o descarga.');ids(id,entityId,version);
  const state=await this.get(id,actor),entity=(state[kind==='file'?'contextFiles':'contextUrls']||[]).find(e=>e.id===entityId),record=(entity?.versions||entity?.captures||[]).find(r=>r.version===version);
  if(!record?.originalHash)fail(404,'context-not-found','No hay original capturado para esta versión.');
  const bytes=await this.readBlob(id,entityId,version,'original',CONTEXT_MAX_BYTES);if(digest(bytes)!==record.originalHash)fail(409,'context-integrity','La huella del original no coincide.');
  const name=record.storedName||entity.name;let body=bytes,contentType='application/octet-stream';
  if(mode==='preview'){
   const type=contextMediaType(bytes,name,{allowHtml:true});
   if(type==='text/html'){
    const source=contextSourceRecords(state).find(s=>s.id===record.sourceId);const fragments=await this.readSource(state,source);body=Buffer.from(fragments.map(f=>f.text).join('\n'));if(!body.length)fail(415,'context-preview','No hay texto extraído para visualizar.');contentType='text/plain; charset=utf-8';
   }else if(type.startsWith('text/')||type==='application/json')contentType='text/plain; charset=utf-8';
   else if(['application/pdf','image/png','image/jpeg','image/webp'].includes(type))contentType=type;
   else fail(415,'context-preview','Este formato solo permite descargar el original.');
   if(contentType.startsWith('text/')&&(body.length>1024*1024||[...body.toString('utf8')].length>500000))fail(413,'context-preview-limit','El texto supera el límite de vista previa; descarga el original.');
  }
  const current=await this.get(id,actor),currentEntity=(current[kind==='file'?'contextFiles':'contextUrls']||[]).find(e=>e.id===entityId),currentRecord=(currentEntity?.versions||currentEntity?.captures||[]).find(r=>r.version===version);
  if(currentRecord?.originalHash!==record.originalHash)fail(409,'context-integrity','La versión cambió durante la lectura.');return {body,contentType,fileName:name,disposition:disposition(name,mode)};
 }
 async project(id,actor){
  await this.ready;const state=await this.get(id,actor),selection=getContextSelection(state),sources=contextSourceRecords(state).map(s=>({id:s.id,kind:s.kind,name:s.displayName||s.name,version:s.version,contentHash:s.contentHash,status:s.status,selected:selection.selectedSourceIds.includes(s.id),selectable:!s.retired&&!s.pending,active:s.active!==false,pending:Boolean(s.pending),retired:Boolean(s.retired),coverage:typeof s.coverage==='string'?{partial:s.coverage!=='complete',limitations:s.coverage==='not-read'?['Fuente sin texto extraído.']:[]}:s.coverage}));
  const base=CHAT_FIELDS.filter(key=>state.functional[key]!==undefined).map(key=>({id:`case.${id}.${key}`,kind:'case-field',name:key,version:state.functionalVersion,contentHash:hash(state.functional[key]),status:'ready',selected:true,selectable:false,coverage:{partial:false,limitations:[]}}));
  const analysisJobs=(state.contextJobs||[]).map(j=>publicJob({...j,kind:'analyze',fileId:null,urlId:null,version:null,diagnosisJobId:j.id,requestedBy:j.actorId,status:j.status==='in-progress'?'running':j.status,stage:j.status==='queued'?'queued':j.status==='in-progress'?'analyzing':'finished'}));
  const currentGraph=state.contextGraphs?.at(-1);
  return {caseRevision:state.revision,selection,coverageSummary:contextCoverageSummary(state),files:(state.contextFiles||[]).map(publicEntity),urls:(state.contextUrls||[]).map(publicEntity),sources:[...base,...sources],jobs:[...(state.contextFileJobs||[]).map(publicJob),...analysisJobs],currentGraphId:currentGraph?.id||null,coverage:{partial:sources.some(s=>s.selected&&s.status!=='ready'),limitations:[]}};
 }
 async job(id,actor,jobId){await this.ready;const state=await this.get(id,actor),job=(state.contextFileJobs||[]).find(j=>j.id===jobId);if(!job)fail(404,'context-job-not-found','Trabajo no encontrado.');return {job:publicJob(job),caseRevision:state.revision};}
 async recover(){
  const states=await this.store.list();for(const state of states)if((state.contextFileJobs||[]).some(busy))await this.store.serial(async()=>{const before=await this.store.read(state.id),next=ensureContextState(clone(before));let changed=false;for(const job of next.contextFileJobs)if(busy(job)&&!this.pending.has(job.id)){job.status='interrupted';job.stage='finished';job.finishedAt=now();job.errorCode='context-interrupted';const {record}=this.locate(next,job);if(record){record.status='interrupted';record.errorCode=job.errorCode;}changed=true;}if(changed)await this.commit(before,next,'context-recovery',{id:'system'});});
  // Only startup orphans within known cases are removed. Historical referenced
  // versions, unknown paths, symlinks and active jobs are always preserved.
  for(const item of states)await this.store.serial(async()=>{
   const state=await this.store.read(item.id);if(!state||(state.contextFileJobs||[]).some(j=>busy(j)||this.pending.has(j.id)))return;
   const root=path.join(this.store.dataDir,'context-files'),caseDir=path.join(root,state.id);
   try{for(const folder of [this.store.dataDir,root,caseDir]){const stat=await lstat(folder);if(stat.isSymbolicLink()||!stat.isDirectory())return;}}catch(e){if(e.code==='ENOENT')return;throw e;}
   const referenced=new Set([...(state.contextFiles||[]).flatMap(e=>e.versions.map(v=>e.id+'/'+v.version)),...(state.contextUrls||[]).flatMap(e=>e.captures.map(v=>e.id+'/'+v.version))]);
   for(const entry of await readdir(caseDir,{withFileTypes:true})){
    if(!uuid.test(entry.name)||!entry.isDirectory()||entry.isSymbolicLink())continue;
    const entityDir=path.join(caseDir,entry.name);for(const version of await readdir(entityDir,{withFileTypes:true})){
     if(!/^(?:[1-9]|[1-5]\d|60)$/.test(version.name)||!version.isDirectory()||version.isSymbolicLink()||referenced.has(entry.name+'/'+version.name))continue;
     const folder=path.join(entityDir,version.name),children=await readdir(folder,{withFileTypes:true});
     if(children.some(child=>child.isSymbolicLink()||!child.isFile()||!['original','fragments.json'].includes(child.name)&&!/^fragments\.json\.[a-f0-9-]+\.pending$/.test(child.name)))continue;
     await rm(folder,{recursive:true,force:true});
    }
   }
  });
 }
 async drain(){await this.ready;let current;do{current=this.queue;await current;}while(current!==this.queue);}
}
