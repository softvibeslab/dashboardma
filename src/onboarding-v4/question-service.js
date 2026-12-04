import {QuestionDocumentResponses,documentProposalCurrent} from './question-document-responses.js';
import {contextSourceRecords,getContextSelection} from './context-state.js';
import {randomUUID} from 'node:crypto';
import {hash,fail} from './model.js';
import {assertContextReady,contextDependencyHash} from './context-state.js';
import {TeamDirectory,areaProfile} from './team-directory.js';
import {applyQuestionAction,projectQuestionWorkspace} from './question-workflow.js';
import {createDiagnosisService,diagnosisInputHash} from './diagnosis-service.js';

const active=new Set(['queued','in-progress']);
const now=()=>new Date().toISOString();
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
const safeError=e=>({code:['timeout','invalid-output','context-limit','diagnosis-stale','forbidden','profile-unavailable'].includes(e?.code)?e.code:'analysis-failed',message:e?.code==='timeout'?'Hermes alcanzó el tiempo disponible. Puedes volver a analizar.':e?.code==='context-limit'?'El contexto excede el límite del análisis.':'No se pudo completar el diagnóstico. Las respuestas guardadas se conservan.'});
const publicJob=job=>Object.fromEntries(['id','kind','status','cause','createdAt','finishedAt','error','results'].filter(k=>job[k]!==undefined).map(k=>[k,job[k]]));
function request(input){if(!uuid.test(input?.clientRequestId||''))fail(400,'request-id','Identificador de solicitud inválido.');if(!Number.isSafeInteger(input.expectedRevision)||input.expectedRevision<0)fail(400,'revision','Revisión inválida.');}
function sameRevision(state,input){if(state.revision!==input.expectedRevision)fail(409,'stale-revision','La ficha cambió. Conserva tu borrador y revisa la versión actual.',state.revision);}
function receipt(state,actor,type,input){request(input);const payloadHash=hash({type,input});const prior=(state.requestReceipts||[]).find(x=>x.actor===actor.id&&x.clientRequestId===input.clientRequestId);if(prior&&(prior.type!==type||prior.payloadHash!==payloadHash))fail(409,'request-conflict','Esta solicitud ya se utilizó con otro contenido.');return {prior,payloadHash};}

/** The model recommends. This service serializes human actions and bounded analysis jobs. */
export class QuestionService{
 constructor({caseStore,catalog,profile,users,teamDirectory,view,briefs}){
  this.store=caseStore;this.catalog=catalog;this.profile=profile;this.users=users;this.view=view;this.briefs=briefs;
  this.directory=teamDirectory instanceof TeamDirectory?teamDirectory:new TeamDirectory(teamDirectory?{directory:teamDirectory}:{});
  this.diagnosis=createDiagnosisService({profile,catalog,teamDirectory:this.directory});this.running=new Map();this.automatic=new Map();this.ready=this.recover();this.documents=new QuestionDocumentResponses({questionService:this});
 }
 async recover(){for(const listed of await this.store.list())await this.store.serial(async()=>{const state=await this.store.read(listed.id);if(!state)return;let changed=false;for(const job of state.contextJobs||[])if(active.has(job.status)){job.status='interrupted';job.finishedAt=now();job.error={code:'interrupted-no-retry',message:'El análisis fue interrumpido; no se repitió automáticamente.'};changed=true;}if(changed)await this.store.write(state);});}
 async state(id){const state=await this.store.read(id);if(!state)fail(404,'not-found','Requerimiento no encontrado.');return state;}
 async eligible(state){const ids=[];for(const user of this.users)try{await this.catalog.resolve(state,{...user,authenticated:true});ids.push(user.id);}catch(e){if(![403,409].includes(e.status))throw e;}return ids;}
 async assertAccess(state,actor){await this.catalog.resolve(state,actor);}
 async supported(){try{const h=await this.profile?.available();return Boolean(h?.available&&h.capabilities?.diagnose);}catch{return false;}}
 async current(state,actor){for(const record of (state.contextAnalyses||[]).slice().reverse())try{await this.diagnosis.assertCurrent(state,actor,record);return record;}catch(e){if(!['diagnosis-stale','proposal-stale','scope-changed'].includes(e.code))throw e;}return null;}
 async project(state,actor){
  const directory=await this.directory.load(),eligibleActorIds=await this.eligible(state),allowed=eligibleActorIds.includes(actor.id),projection=allowed?projectQuestionWorkspace(state,actor,{users:this.users,directory,eligibleActorIds}):{questions:[],counts:{total:0}};
  for(const q of projection.questions||[]){q.responseProposals=(state.questionDetails?.[q.id]?.responseProposals||[]).map(p=>({id:p.id,kind:p.kind,status:p.status,current:documentProposalCurrent(state,q.id,p),answer:p.answer,rationale:p.rationale,explanation:p.explanation,matchStatus:p.matchStatus,citations:p.citations,createdAt:p.createdAt,contributorName:p.contributorName,contributorId:p.contributorId}));q.notifications=Object.fromEntries(['email','teams'].map(channel=>{const row=(state.questionNotificationOutbox||[]).findLast(r=>r.questionId===q.id&&r.channel===channel);return [channel,{status:row?.status||'pending-config',lastAttemptAt:row?.attemptedAt||null}];}));}
  const selected=new Set(getContextSelection(state).selectedSourceIds),documentSources=allowed?contextSourceRecords(state).filter(s=>selected.has(s.id)&&s.active!==false&&!s.retired&&['ready','partial'].includes(s.status)&&(['file','url'].includes(s.kind)||s.id.includes(':attachment-'))).map(s=>({id:s.id,name:s.displayName||s.name||s.id,status:s.status})):[];
  const membership=areaProfile(directory,actor.id),record=state.contextAnalyses?.at(-1);let analysis=this.diagnosis.project(record,state);
  if(analysis?.current)try{await this.diagnosis.assertCurrent(state,actor,record);}catch{analysis={...analysis,current:false};}
  return {team:{areas:directory.areas,currentAreaId:membership.primaryAreaId,actorAreaIds:membership.areaIds,eligibleActors:this.users.filter(u=>eligibleActorIds.includes(u.id)).map(u=>({id:u.id,displayName:u.name||u.displayName||u.id,areaIds:areaProfile(directory,u.id).areaIds}))},questionWorkspace:{...projection,documentSources,enabled:true,canAnalyze:allowed&&Boolean(this.profile),canAdopt:allowed&&actor.roles.includes('editor'),canEditQuestions:allowed&&actor.roles.includes('editor'),analysis:allowed?analysis:null,jobs:allowed?(state.contextJobs||[]).slice(-10).map(publicJob):[]}};
 }
 async runDiagnostic(caseId,actor,{clientRequestId,expectedRevision,cause='manual',internal=false,allowPartial=true,reuseCurrent=false}={}){
  await this.ready;
  let launch=false,snapshot;
  const admitted=await this.store.serial(async()=>{
   const state=await this.state(caseId);await this.assertAccess(state,actor);const input={clientRequestId,expectedRevision,...(cause==='context-analyze'?{allowPartial}:{})},type=cause==='context-analyze'?'context.analyze':'context.diagnosis';let r;
   if(!internal){r=receipt(state,actor,type,input);if(r.prior){const prior=state.contextJobs?.find(j=>j.id===r.prior.resultId);if(!prior)fail(409,'request-conflict','No se encontró el trabajo registrado.');return prior;}sameRevision(state,input);}
   assertContextReady(state,{allowPartial});
   if(reuseCurrent){const record=await this.current(state,actor),directory=await this.directory.load(),graph=(state.contextGraphs||[]).findLast(g=>g.inputHash===diagnosisInputHash(state)&&g.contextDependencyHash===contextDependencyHash(state)&&g.directoryRevision===directory.revision),priorJob=record&&(state.contextJobs||[]).find(j=>j.id===record.id&&j.status==='completed');if(record&&graph&&priorJob){if(!internal){state.requestReceipts.push({actor:actor.id,clientRequestId,type,payloadHash:r.payloadHash,resultId:priorJob.id,revision:state.revision});await this.store.write(state);}return priorJob;}}
   const inputHash=diagnosisInputHash(state),existing=(state.contextJobs||[]).find(j=>active.has(j.status)&&j.inputHash===inputHash&&j.actorId===actor.id);
   if(existing){if(!internal){state.requestReceipts.push({actor:actor.id,clientRequestId,type,payloadHash:r.payloadHash,resultId:existing.id,revision:state.revision});await this.store.write(state);}return existing;}
   if(!await this.supported())fail(503,'profile-unavailable','El diagnóstico de Hermes no está disponible.');
   if((state.contextJobs?.length||0)>=100)fail(409,'analysis-limit','Este expediente alcanzó el límite de análisis.');
   if(this.running.size>=50)fail(429,'capacity','La cola de análisis está completa.');
   const job={id:randomUUID(),actorId:actor.id,inputHash,status:'queued',cause,allowPartial,createdAt:now()};snapshot=structuredClone(state);state.contextJobs||=[];state.contextJobs.push(job);state.revision++;state.updatedAt=now();state.audit.push({type:'context.analysis.started',actor:actor.id,at:state.updatedAt,revision:state.revision,jobId:job.id});
   if(!internal)state.requestReceipts.push({actor:actor.id,clientRequestId,type,payloadHash:r.payloadHash,resultId:job.id,revision:state.revision});
   await this.store.write(state);launch=true;return job;
  });
  if(launch){const execution=this.execute(caseId,actor,admitted,snapshot);this.running.set(admitted.id,execution);void execution.finally(()=>this.running.delete(admitted.id)).catch(()=>{});}
  return {job:publicJob(admitted)};
 }
 async execute(caseId,actor,job,snapshot){
  let record,error;
  try{await this.store.serial(async()=>{const state=await this.state(caseId),current=state.contextJobs.find(j=>j.id===job.id);current.status='in-progress';await this.store.write(state);});record=await this.diagnosis.generate(snapshot,actor,{executionId:job.id,allowPartial:job.allowPartial});}catch(e){error=e;}
  await this.store.serial(async()=>{const state=await this.state(caseId),current=state.contextJobs.find(j=>j.id===job.id);if(error){current.status='failed';current.error=safeError(error);}else try{await this.diagnosis.assertCurrent(state,actor,record);state.contextAnalyses||=[];state.contextAnalyses.push(record);state.contextAnalyses=state.contextAnalyses.slice(-20);if(this.graphs){const graph=await this.graphs.build(state,actor,record);state.contextGraphs||=[];state.contextGraphs.push(graph);state.contextGraphs=state.contextGraphs.slice(-20);current.graphId=graph.id;}current.status='completed';}catch(e){current.status=e.status===409?'obsolete':'failed';current.error=safeError(e);}current.finishedAt=now();state.revision++;state.updatedAt=now();state.audit.push({type:'context.analysis.finished',actor:actor.id,at:state.updatedAt,revision:state.revision,jobId:job.id,status:current.status});await this.store.write(state);});
 }
 async ensureCurrent(caseId,actor,cause='before-enrich',{allowPartial=true}={}){
  const state=await this.state(caseId);await this.assertAccess(state,actor);const current=await this.current(state,actor);if(current)return current;
  const {job}=await this.runDiagnostic(caseId,actor,{internal:true,cause,allowPartial});await this.running.get(job.id);
  const fresh=await this.state(caseId),result=await this.current(fresh,actor);if(!result){const saved=fresh.contextJobs?.find(j=>j.id===job.id);throw Object.assign(Error(saved?.error?.message||'Vuelve a analizar el contexto actual.'),{code:saved?.error?.code||'diagnosis-stale',status:409});}return result;
 }
 schedule(caseId,actor,cause){
  const key=caseId+':'+actor.id;if(this.automatic.has(key))return this.automatic.get(key);
  const task=(async()=>{await this.ready;if(!await this.supported())return;
   // E4: el brief se regenera ANTES de capturar el diagnóstico; si cambiara después,
   // el manifiesto capturado dejaría obsoleto el análisis recién producido.
   await this.briefs?.refresh(caseId).catch(()=>{});
   const state=await this.state(caseId);if(await this.current(state,actor))return;const inputHash=diagnosisInputHash(state);if((state.contextJobs||[]).some(job=>job.actorId===actor.id&&job.inputHash===inputHash&&['answer-confirmed','enrichment-applied','review-points-adopted','azure-imported'].includes(job.cause)))return;await this.runDiagnostic(caseId,actor,{internal:true,cause});})().catch(()=>{/* A saved human decision is not undone by unavailable analysis. */}).finally(()=>this.automatic.delete(key));this.automatic.set(key,task);return task;
 }
 async act(caseId,actor,type,input,{questionId,diagnosisId}={}){
  await this.ready;
  const result=await this.store.serial(async()=>{
   const state=await this.state(caseId);await this.assertAccess(state,actor);const routeType='question.'+type+(questionId?':'+questionId:diagnosisId?':'+diagnosisId:''),r=receipt(state,actor,routeType,input);if(r.prior)return {state,replay:true};sameRevision(state,input);
   const directory=await this.directory.load(),eligibleActorIds=await this.eligible(state);let proposedQuestions;
   if(type==='adopt'){const record=state.contextAnalyses?.find(d=>d.id===diagnosisId);await this.diagnosis.assertCurrent(state,actor,record);proposedQuestions=record.output.questions.map(({suggestedAnswer,...q})=>({...q,suggestion:suggestedAnswer}));}
   const next=applyQuestionAction(state,{type,...input,...(questionId?{questionId}:{})},actor,{users:this.users,directory,eligibleActorIds,proposedQuestions,analysisId:diagnosisId});
   if(next.revision===state.revision){next.revision++;next.updatedAt=now();}
   if(this.graphs&&type!=='draft')await this.graphs.reproject(next,actor);
   next.requestReceipts.push({actor:actor.id,clientRequestId:input.clientRequestId,type:routeType,payloadHash:r.payloadHash,revision:next.revision});await this.store.write(next);return {state:next,replay:false};
  });
  if(type==='confirm'&&!result.replay)await this.schedule(caseId,actor,'answer-confirmed');return this.view(await this.state(caseId),actor);
 }
}
