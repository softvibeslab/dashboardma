import {fail,hash,functionalHash} from './model.js';
import {contextDependencyHash} from './context-state.js';
import {readPublishedData,TEAM_AREAS,AREAS} from './discovery-data.js';
import {areaProfile} from './team-directory.js';
import {applyQuestionAction} from './question-workflow.js';

const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const DIGEST=/^[a-f0-9]{64}$/;
const plain=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
const exact=(value,keys)=>{
 if(!plain(value)||Object.keys(value).sort().join(',')!==[...keys].sort().join(','))fail(400,'invalid-input','La solicitud contiene campos inválidos.');
};
const now=()=>new Date().toISOString();
const currentReport=(state,report)=>Boolean(report.source&&report.source.functionalHash===functionalHash(state)&&report.source.contextDependencyHash===contextDependencyHash(state));
const publicAdoption=entry=>entry?{reportId:entry.reportId,contentHash:entry.contentHash,snapshotHash:entry.snapshotHash,mapping:structuredClone(entry.mapping)}:null;
const snapshotError=()=>fail(409,'report-snapshot-invalid','Esta versión no contiene preguntas verificables. Genera una nueva versión del reporte.');
function reportText(value,max,{required=false,fallback=''}={}){
 const text=value===undefined?fallback:value;
 if(typeof text!=='string'||text.length>max||required&&!text.trim())snapshotError();
 return text;
}

/** Operational metadata stays outside the content hashes used by running analysis jobs. */
export class DiscoveryOnboardingService{
 constructor({store,catalog,users,teamDirectory,discoveryReports,authorizeAzure=null,view=null}){
  Object.assign(this,{store,catalog,users,directory:teamDirectory,reports:discoveryReports,authorizeAzure,view});
 }
 configuredActor(actor){
  if(!actor?.authenticated)fail(401,'authentication','Identificación requerida.');
  const user=this.users.find(u=>u.id===actor.id&&u.enabled!==false&&u.disabled!==true);
  if(!user||!Array.isArray(user.roles))fail(403,'forbidden','La identidad ya no está habilitada.');
  return {...actor,roles:[...user.roles]};
 }
 async authorize(state,actor){await this.catalog.resolve(state,actor);if(this.authorizeAzure)await this.authorizeAzure(state,actor);}
 async access(caseId,actor){const configured=this.configuredActor(actor),state=await this.reports.state(caseId);await this.authorize(state,configured);return {state,actor:configured};}
 async eligible(state){
  const people=[];
  for(const user of this.users){
   if(user.enabled===false||user.disabled===true)continue;
   try{await this.authorize(state,{...user,authenticated:true});people.push(user);}catch(error){if(![401,403,409].includes(error.status))throw error;}
  }
  return people;
 }
 receipt(state,actor,type,input){
  const payloadHash=hash(input),prior=(state.requestReceipts||[]).find(r=>r.actor===actor.id&&r.clientRequestId===input.clientRequestId);
  if(prior&&(prior.type!==type||prior.payloadHash!==payloadHash))fail(409,'request-conflict','Esta solicitud ya se utilizó con otro contenido.');
  return {prior,payloadHash};
 }
 record(state,actor,type,input,payloadHash){
  state.requestReceipts||=[];
  // Keep durable idempotency evidence; do not evict another workflow's receipts.
  if(state.requestReceipts.filter(r=>['participation.save','discovery-onboarding.adopt'].includes(r.type)).length>=1000)fail(409,'request-limit','Se alcanzó el límite de solicitudes de esta guía.');
  state.requestReceipts.push({actor:actor.id,clientRequestId:input.clientRequestId,type,payloadHash,revision:state.revision});
 }
 async participationProjection(state,actor){
  const directory=await this.directory.load(),people=await this.eligible(state);
  return {caseId:state.id,revision:state.participation?.revision||0,entries:structuredClone(state.participation?.entries||[]),canManage:actor.roles.includes('coordinator'),areas:directory.areas.map(a=>({id:a.id,name:a.name,active:a.active!==false})),people:people.map(u=>({id:u.id,displayName:u.displayName||u.name||u.id,areaIds:areaProfile(directory,u.id).areaIds}))};
 }
 async participation(caseId,actor){const access=await this.access(caseId,actor);return this.participationProjection(access.state,access.actor);}
 async saveParticipation(caseId,actor,input){
  exact(input,['clientRequestId','expectedParticipationRevision','entries']);
  if(!UUID.test(input.clientRequestId||'')||!Number.isSafeInteger(input.expectedParticipationRevision)||input.expectedParticipationRevision<0||!Array.isArray(input.entries)||input.entries.length>50)fail(400,'invalid-input','Selecciona hasta 50 áreas participantes.');
  for(const entry of input.entries){exact(entry,['areaId','ownerId']);if(typeof entry.areaId!=='string'||!entry.areaId||entry.areaId.length>120||typeof entry.ownerId!=='string'||entry.ownerId.length>120)fail(400,'invalid-input','Área o responsable inválido.');}
  if(new Set(input.entries.map(e=>e.areaId)).size!==input.entries.length)fail(400,'invalid-input','Cada área puede participar una sola vez.');
  return this.store.serial(async()=>{
   const access=await this.access(caseId,actor),state=access.state;actor=access.actor;
   if(!actor.roles.includes('coordinator'))fail(403,'forbidden','Se requiere permiso de coordinación.');
   const type='participation.save',receipt=this.receipt(state,actor,type,input);
   if(receipt.prior)return this.participationProjection(state,actor);
   if(input.expectedParticipationRevision!==(state.participation?.revision||0))fail(409,'stale-participation','La participación cambió. Conserva tus cambios y revisa los responsables.',state.participation?.revision||0);
   const directory=await this.directory.load(),people=await this.eligible(state);
   for(const entry of input.entries){
    if(!directory.areas.some(a=>a.id===entry.areaId&&a.active!==false))fail(400,'invalid-input','Selecciona un área activa.');
    if(entry.ownerId){const member=people.find(p=>p.id===entry.ownerId),areaIds=areaProfile(directory,entry.ownerId).areaIds;if(!member||areaIds.length&&!areaIds.includes(entry.areaId))fail(403,'forbidden','El responsable necesita acceso vigente y pertenecer al área.');}
   }
   await this.authorize(state,actor);
   const at=now();state.participation={schema:'onboarding.v4.participation.v1',revision:(state.participation?.revision||0)+1,entries:structuredClone(input.entries),updatedAt:at,updatedBy:actor.id};
   state.revision++;state.updatedAt=at;state.audit.push({type,actor:actor.id,at,revision:state.revision,participationRevision:state.participation.revision});
   this.record(state,actor,type,input,receipt.payloadHash);await this.store.write(state);return this.participationProjection(state,actor);
  });
 }
 async publishedSnapshot(state,report,actor,directory){
  if(!DIGEST.test(report.contentHash||''))snapshotError();
  const published=await this.reports.readPublished({caseId:state.id,reportId:report.id},actor);
  if(published.report.contentHash!==report.contentHash)snapshotError();
  const data=readPublishedData(published.html),story=data?.story;
  if(!plain(story)||!Array.isArray(story.questions)||story.questions.length>200||story.questionAreas!==undefined&&!plain(story.questionAreas))snapshotError();
  const summary=reportText(story.summary,20000),questions=story.questions.map((q,index)=>{
   if(!plain(q))snapshotError();
   const label=reportText(q.ID,120,{required:true}),text=reportText(q['Pregunta o supuesto'],4000,{required:true}),reason=reportText(q['Impacto si se decide mal'],4000);
   const blockingText=reportText(q.Bloquea,20,{required:true}).toLocaleLowerCase().trim();
   if(!['sí','si','no'].includes(blockingText))snapshotError();
   const classification=story.questionAreas&&Object.hasOwn(story.questionAreas,label)?story.questionAreas[label]:undefined;if(classification!==undefined&&!plain(classification))snapshotError();
   const code=reportText(classification?.area,160),mappedArea=Object.hasOwn(TEAM_AREAS,code)?TEAM_AREAS[code]:'',areaId=directory.areas.some(a=>a.id===mappedArea&&a.active!==false)?mappedArea:'';
   return {id:'RQ-'+hash({reportId:report.id,index,question:q}).slice(0,32),label,text,reason,areaId,areaLabel:(Object.hasOwn(AREAS,code)?AREAS[code]:code)||reportText(q['Para quien'],160),blocking:blockingText!=='no'};
  });
  // Directory membership may change after publication. Identity binds immutable report data only.
  return {hash:hash({reportId:report.id,contentHash:report.contentHash,summary,questions:story.questions,questionAreas:story.questionAreas||{}}),summary,questions};
 }
 async get(caseId,actor,{reportId}={}){
  if(reportId!==undefined&&!UUID.test(reportId))fail(400,'invalid-input','Selecciona una versión válida del reporte.');
  const access=await this.access(caseId,actor),state=access.state;actor=access.actor;
  const reports=state.discoveryReports||[],report=reportId?reports.find(r=>r.id===reportId):reports.at(-1);
  if(reportId&&!report)fail(404,'report-not-found','Versión no encontrada.');
  if(!report)return {caseId,caseRevision:state.revision,report:null,snapshot:null,adoption:null,canAdopt:false};
  const current=currentReport(state,report),adoption=publicAdoption((state.reportQuestionAdoptions||[]).find(r=>r.reportId===report.id));
  const snapshot=report.status==='published'?await this.publishedSnapshot(state,report,actor,await this.directory.load()):null;
  return {caseId,caseRevision:state.revision,report:{id:report.id,version:report.version||reports.indexOf(report)+1,status:report.status,current,contentHash:report.contentHash||null,url:report.versionUrl||report.url||null},snapshot,adoption,canAdopt:Boolean(snapshot?.questions.length&&current&&!adoption&&actor.roles.includes('editor'))};
 }
 async adopt(caseId,actor,input){
  exact(input,['clientRequestId','expectedRevision','reportId','contentHash','snapshotHash','selection']);
  if(!UUID.test(input.clientRequestId||'')||!UUID.test(input.reportId||'')||!Number.isSafeInteger(input.expectedRevision)||input.expectedRevision<0||!DIGEST.test(input.contentHash||'')||!DIGEST.test(input.snapshotHash||'')||!Array.isArray(input.selection)||!input.selection.length||input.selection.length>40||input.selection.some(id=>typeof id!=='string'||id.length>120)||new Set(input.selection).size!==input.selection.length)fail(400,'invalid-input','Selecciona hasta 40 preguntas de esta versión del reporte.');
  const state=await this.store.serial(async()=>{
   const access=await this.access(caseId,actor),state=access.state;actor=access.actor;
   if(!actor.roles.includes('editor'))fail(403,'forbidden','Se requiere permiso de edición.');
   const type='discovery-onboarding.adopt',receipt=this.receipt(state,actor,type,input);
   if(receipt.prior)return state;
   if((state.reportQuestionAdoptions||[]).some(r=>r.reportId===input.reportId))fail(409,'report-already-adopted','Las preguntas de esta versión ya están incorporadas. Continúa con el recorrido guardado.');
   if(input.expectedRevision!==state.revision)fail(409,'stale-revision','El caso cambió. Conserva tu selección y revisa la versión vigente.',state.revision);
   const report=state.discoveryReports?.find(r=>r.id===input.reportId);
   if(!report||report.status!=='published')fail(409,'report-not-ready','La versión aún no está publicada.');
   if(!currentReport(state,report))fail(409,'report-stale','El reporte cambió de contexto. Genera una versión vigente antes de incorporar preguntas.');
   if(report.contentHash!==input.contentHash)fail(409,'report-snapshot-changed','El contenido del reporte no coincide con la selección.');
   const directory=await this.directory.load(),snapshot=await this.publishedSnapshot(state,report,actor,directory);
   if(snapshot.hash!==input.snapshotHash)fail(409,'report-snapshot-changed','Las preguntas no coinciden con la versión del reporte.');
   if(input.selection.some(id=>!snapshot.questions.some(q=>q.id===id)))fail(400,'invalid-input','Selecciona preguntas de esta versión del reporte.');
   if((state.reportQuestionAdoptions||[]).length>=100)fail(409,'question-adoption-limit','Se alcanzó el límite de incorporaciones.');
   const people=await this.eligible(state);await this.authorize(state,actor);
   const proposedQuestions=snapshot.questions.map(q=>({id:q.id,text:q.text,reason:q.reason,areaId:q.areaId,blocking:q.blocking,sourceRefs:[],suggestion:{text:'',basis:'unknown',sourceRefs:[]}}));
   const next=applyQuestionAction(state,{type:'adopt',expectedRevision:input.expectedRevision,clientRequestId:input.clientRequestId,selection:input.selection},actor,{users:this.users,directory,eligibleActorIds:people.map(p=>p.id),proposedQuestions,analysisId:report.id});
   const receiptQuestions=next.questionAdoptions.at(-1),mapping=input.selection.map(candidateId=>{
    const created=receiptQuestions.adopted.find(m=>m.candidateId===candidateId),reused=receiptQuestions.duplicates.find(m=>m.candidateId===candidateId);
    return {candidateId,questionId:(created||reused).questionId,status:created?'created':'reused'};
   });
   next.reportQuestionAdoptions||=[];next.reportQuestionAdoptions.push({schema:'onboarding.v4.report-question-adoption.v1',actorId:actor.id,reportId:report.id,contentHash:report.contentHash,snapshotHash:snapshot.hash,selection:[...input.selection],mapping,clientRequestId:input.clientRequestId,at:now(),revision:next.revision});
   this.record(next,actor,type,input,receipt.payloadHash);await this.store.write(next);return next;
  });
  // Adoption is a human operation, not an implicit request for another inference run.
  return this.view?this.view(state,actor):state;
 }
}
