import {createHash,randomUUID} from 'node:crypto';
import {questionDetail,questionIsConfirmed,questionBindingHash,syncQuestionChanges} from './question-state.js';
import {contextSourceRecords,getContextSelection} from './context-state.js';
import {contextProfileBinding,contextProfileValues,validateContextProfile} from './context-profile-contract.js';

const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const ID=/^[A-Za-z0-9][A-Za-z0-9_.@:-]{0,119}$/;
const LISTS=['inScope','outOfScope','actors','processSteps','preconditions','dependencies','businessRules','wireframes'];
const DECLARATIONS=['preconditions','dependencies','businessRules','wireframes'];
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const canonical=value=>Array.isArray(value)?value.map(canonical):value&&typeof value==='object'?Object.fromEntries(Object.keys(value).sort().filter(k=>value[k]!==undefined).map(k=>[k,canonical(value[k])])):value;
export const hash=value=>createHash('sha256').update(JSON.stringify(canonical(value))).digest('hex');
export const fail=(status,code,message,currentRevision)=>{throw Object.assign(Error(message),{status,code,...(currentRevision===undefined?{}:{currentRevision})});};
const bad=message=>fail(400,'invalid-input',message);
const forbidden=()=>fail(403,'forbidden','No tienes permiso o asignación para esta acción.');
const plain=value=>!!value&&typeof value==='object'&&!Array.isArray(value)&&[Object.prototype,null].includes(Object.getPrototypeOf(value));
function exact(value,keys){if(!plain(value)||Object.keys(value).some(k=>!keys.includes(k)))bad('Campos no permitidos o estructura inválida.');}
function string(value,label,{max=20000,required=false}={}){if(typeof value!=='string'||value.length>max||required&&!value.trim())bad(`${label}: texto inválido.`);return value;}
function identifier(value,label='Identificador'){if(typeof value!=='string'||!ID.test(value))bad(`${label} inválido.`);return value;}
function uuid(value){if(typeof value!=='string'||!UUID.test(value))bad('UUID inválido.');return value;}
function rows(value,label,max=200){if(!Array.isArray(value)||value.length>max)bad(`${label}: lista inválida o excede ${max}.`);return value;}
function unique(items){if(new Set(items.map(x=>x.id)).size!==items.length)bad('Los identificadores deben ser únicos.');}
const has=(actor,role)=>actor.roles.includes(role);
function authenticated(actor,users){
 if(!actor?.authenticated)fail(401,'unauthenticated','Identidad autenticada requerida.');
 const configured=users?.find(user=>user.id===actor.id);
 if(users&&!configured)forbidden();
 const user=configured||actor;
 if(!Array.isArray(user.roles))forbidden();
 return {...actor,id:user.id,roles:[...user.roles]};
}
function assignedUser(id,users,roles){
 identifier(id,'Responsable');const user=users.find(u=>u.id===id);
 if(!user||roles&&!roles.some(r=>user.roles?.includes(r)))bad('Responsable inexistente o sin el rol requerido.');
 return user;
}
const sourceReferences=s=>(s.sourceSnapshots||[]).map(x=>({id:x.id,kind:x.kind,version:x.version,sourceHash:x.sourceHash,retrievedAt:x.retrievedAt}));
// ADR-010: a ticket linked from Discovery is traced but does not alter the approved content.
const approvalReferences=s=>sourceReferences({sourceSnapshots:(s.sourceSnapshots||[]).filter(x=>x.origin!=='discovery-link')});
const sourceDigest=s=>hash(approvalReferences(s));
export const isDiscovery=s=>!(s.sourceSnapshots||[]).some(x=>x.kind==='azure'||x.snapshot?.root);
const sourceIds=s=>new Set((s.sourceSnapshots||[]).flatMap(x=>[x.id,...(x.sourceRefs||[])]));
const sourceBindings=(s,refs)=>(s.sourceSnapshots||[]).filter(x=>refs.includes(x.id)||(x.sourceRefs||[]).some(r=>refs.includes(r))).map(x=>({id:x.id,sourceHash:x.sourceHash,version:x.version}));
const criterionContent=c=>({id:c.id,text:c.text,expectedOutcome:c.expectedOutcome,sourceRefs:c.sourceRefs,reviewerId:c.reviewerId});
export function criterionHash(s,id){const c=s.functional.criteria.find(c=>c.id===id);if(!c)fail(404,'criterion-not-found','Criterio no encontrado.');return hash({criterion:criterionContent(c),criterionVersion:c.criterionVersion,authorId:c.authorId,sources:sourceBindings(s,c.sourceRefs),...(s.contextProfile?{contextProfile:contextProfileBinding(s)}:{})});}
export const functionalHash=s=>{const questionBindings=questionBindingHash(s);return hash({functionalVersion:s.functionalVersion,functionalAuthorId:s.functionalAuthorId,functional:s.functional,sectionDeclarations:s.sectionDeclarations,assignments:s.assignments,sources:approvalReferences(s),sourceReconciliationRequired:Boolean(s.sourceReconciliationRequired),...(questionBindings?{questionBindings}:{}),...(s.contextProfile?{contextProfile:contextProfileBinding(s)}:{})});};
const emptyFunctional=title=>({title,initiative:'',need:'',...Object.fromEntries(LISTS.map(k=>[k,[]])),criteria:[],scenarios:[],questions:[]});

export function createCase({id,title,actor,clientRequestId,payloadHash,now=new Date().toISOString()}){
 actor=authenticated(actor);if(!has(actor,'editor'))forbidden();uuid(id);uuid(clientRequestId);string(title,'Título',{max:2000,required:true});string(payloadHash,'Hash',{max:200,required:true});
 return {schema:'mobilityapps.onboarding.v4.case',id,revision:0,createdAt:now,updatedAt:now,createdBy:actor.id,functionalAuthorId:actor.id,functionalVersion:0,
  creationRequest:{actor:actor.id,clientRequestId,payloadHash},assignments:{functionalOwnerId:actor.id,functionalApproverId:''},functional:emptyFunctional(title),sectionDeclarations:{},criterionEpochs:{},
  sourceSnapshots:[],sourceReconciliationRequired:false,functionalSourceHash:hash([]),criterionReviews:[],functionalDecisions:[],comments:[],proposals:[],aiExecutions:[],seedVersions:[],summaryReviews:[],history:[],handoffs:[],requestReceipts:[],workflowState:'draft',
  audit:[{type:'create',actor:actor.id,at:now,revision:0,functionalVersion:0}]};
}

function metadata(row,previous,fields){for(const key of fields)if(own(row,key)&&(!previous||row[key]!==previous[key]))bad(`Campo de servidor no editable: ${key}.`);}
function normalizeFunctional(s,input,actor,users,at){
 exact(input,['title','initiative','need',...LISTS,'criteria','scenarios','questions']);
 const f={...structuredClone(s.functional),...structuredClone(input)};
 for(const key of ['title','initiative','need'])string(f[key],key,{max:key==='title'?2000:20000});
 for(const key of LISTS)f[key]=rows(f[key],key).map(value=>string(value,key,{max:5000}));
 const refs=sourceIds(s),oldCriteria=s.functional.criteria;
 f.criteria=rows(f.criteria,'Criterios').map(row=>{
  exact(row,['id','text','expectedOutcome','sourceRefs','reviewerId','authorId','criterionVersion']);identifier(row.id);const old=oldCriteria.find(c=>c.id===row.id);metadata(row,old,['authorId','criterionVersion']);
  string(row.text,'Criterio');string(row.expectedOutcome,'Resultado esperado');const sourceRefs=rows(row.sourceRefs||[],'Referencias').map(ref=>string(ref,'Referencia',{max:1000,required:true}));if(sourceRefs.some(ref=>!refs.has(ref)))bad('Referencia de fuente inexistente.');
  const reviewerId=row.reviewerId||'';if(reviewerId)assignedUser(reviewerId,users,['reviewer','qa']);
  if(reviewerId!==(old?.reviewerId||'')&&!has(actor,'coordinator'))forbidden();
  return {id:row.id,text:row.text,expectedOutcome:row.expectedOutcome,sourceRefs,reviewerId,...(old?{authorId:old.authorId,criterionVersion:old.criterionVersion}:{})};
 });unique(f.criteria);
 f.scenarios=rows(f.scenarios,'Escenarios').map(row=>{
  exact(row,['id','criterionId','preconditions','steps','expectedResult','testData','status']);identifier(row.id);identifier(row.criterionId);
  if(!f.criteria.some(c=>c.id===row.criterionId)||row.status!=='planned')bad('Escenario requiere criterio existente y estado planned.');
  for(const key of ['preconditions','expectedResult','testData'])string(row[key],key);
  return {...row,steps:rows(row.steps,'Pasos').map(value=>string(value,'Paso',{max:5000}))};
 });unique(f.scenarios);
 f.questions=rows(f.questions,'Preguntas').map(row=>{
  exact(row,['id','text','ownerId','blocking','answer','rationale','answeredBy','answeredAt']);identifier(row.id);const old=s.functional.questions.find(q=>q.id===row.id);metadata(row,old,['answeredBy','answeredAt']);
  string(row.text,'Pregunta');if(typeof row.blocking!=='boolean')bad('La condición bloqueante requiere booleano.');
  const managed=questionDetail(s,row.id);if(old&&managed&&(row.ownerId!==old.ownerId||(row.answer??'')!==old.answer||(row.rationale??'')!==old.rationale))fail(409,'question-workflow-required','Usa la asignación y confirmación de esta pregunta.');
  if(row.ownerId||!managed)assignedUser(row.ownerId,users);else if(typeof row.ownerId!=='string')bad('Responsable inválido.');
  if(row.ownerId!==(old?old.ownerId:actor.id)&&!has(actor,'coordinator'))forbidden();
  const answer=row.answer??'',rationale=row.rationale??'';string(answer,'Respuesta');string(rationale,'Fundamento');
  const answered=answer!==(old?.answer||'')||rationale!==(old?.rationale||'');if(answered&&row.ownerId!==actor.id)forbidden();
  return {id:row.id,text:row.text,ownerId:row.ownerId,blocking:row.blocking,answer,rationale,...(answered?{answeredBy:actor.id,answeredAt:at}:old?.answeredBy?{answeredBy:old.answeredBy,answeredAt:old.answeredAt}:{})};
 });unique(f.questions);return f;
}
function normalizeDeclarations(input){
 exact(input,DECLARATIONS);const result={};
 for(const [section,value]of Object.entries(input)){exact(value,['status','rationale']);if(!['supplied','not-applicable'].includes(value.status))bad('Declaración de sección inválida.');string(value.rationale,'Motivo',{max:5000});result[section]={...value};}
 return result;
}
function remember(s,actor,at,subject=s){
 if(s.history.length>=100)fail(409,'history-full','Se alcanzó el límite de versiones; no se elimina evidencia.');
 s.history.push({revision:subject.revision,functionalVersion:subject.functionalVersion,functionalAuthorId:subject.functionalAuthorId,functional:structuredClone(subject.functional),sectionDeclarations:structuredClone(subject.sectionDeclarations),assignments:structuredClone(subject.assignments),sourceReferences:sourceReferences(subject),...(subject.contextProfile?{contextProfile:structuredClone(subject.contextProfile)}:{}),functionalHash:functionalHash(subject),at,actor:actor.id});
}
function newFunctionalVersion(s,actor,at,subject=s){remember(s,actor,at,subject);s.functionalVersion++;s.workflowState='draft';}
function nextCriterionVersion(s,id,previous=0){const current=own(s.criterionEpochs,id)?s.criterionEpochs[id]:previous;const next=current+1;s.criterionEpochs[id]=next;return next;}
function installFunctional(s,f,declarations,actor,at,{reconcile=true,historyState=s}={}){
 const changed=hash({functional:s.functional,declarations:s.sectionDeclarations})!==hash({functional:f,declarations})||(reconcile&&(s.sourceReconciliationRequired||s.functionalSourceHash!==sourceDigest(s)));
 if(!changed)return false;
 newFunctionalVersion(s,actor,at,historyState);
 const previous=s.functional;
 for(const c of f.criteria){const old=previous.criteria.find(x=>x.id===c.id);if(!old||hash(criterionContent(old))!==hash(criterionContent(c))){c.criterionVersion=nextCriterionVersion(s,c.id,old?.criterionVersion||0);c.authorId=actor.id;}}
 s.functional=f;s.sectionDeclarations=declarations;s.functionalAuthorId=actor.id;
 if(reconcile){s.sourceReconciliationRequired=false;s.functionalSourceHash=sourceDigest(s);}return true;
}
function criterionReview(s,c){return s.criterionReviews.findLast(r=>r.criterionId===c.id&&r.criterionVersion===c.criterionVersion&&r.subjectHash===criterionHash(s,c.id)&&r.actor===c.reviewerId);}
function currentDecision(s){return s.functionalDecisions.findLast(d=>d.functionalVersion===s.functionalVersion&&d.functionalHash===functionalHash(s)&&d.actor===s.assignments.functionalApproverId);}
function completeness(s,users){
 const f=s.functional,b=[],exists=(id,roles)=>users.some(u=>u.id===id&&(!roles||roles.some(role=>u.roles?.includes(role))));
 if(!f.title.trim()||!f.need.trim())b.push('Completa el título y la necesidad funcional.');
 if(!exists(s.assignments.functionalOwnerId,['editor']))b.push('Asigna un responsable funcional autorizado.');
 if(!exists(s.assignments.functionalApproverId,['reviewer'])||[s.assignments.functionalOwnerId,s.functionalAuthorId].includes(s.assignments.functionalApproverId))b.push('Asigna un aprobador funcional independiente del responsable y autor.');
 for(const key of ['inScope','outOfScope','actors','processSteps'])if(!f[key].some(x=>x.trim()))b.push(`Completa ${key}.`);
 for(const key of DECLARATIONS)if(!f[key].some(x=>x.trim())&&!(s.sectionDeclarations[key]?.status==='not-applicable'&&s.sectionDeclarations[key].rationale.trim()))b.push(`Completa ${key} o declara por qué no aplica.`);
 if(!f.criteria.length)b.push('Añade al menos un criterio verificable.');
 for(const c of f.criteria){if(!c.text.trim()||!c.expectedOutcome.trim())b.push(`Completa el criterio ${c.id} y su resultado esperado.`);if(!exists(c.reviewerId,['reviewer','qa'])||[s.assignments.functionalOwnerId,c.authorId].includes(c.reviewerId))b.push(`Asigna un revisor independiente para ${c.id}.`);}
 for(const q of f.questions){const managed=Boolean(questionDetail(s,q.id));if(!q.text.trim()||!exists(q.ownerId)&&(!managed||q.blocking||q.ownerId)||q.blocking&&(!q.answer.trim()||!q.rationale.trim()||managed&&!questionIsConfirmed(s,q)))b.push(`Resuelve la pregunta ${q.id} con responsable, respuesta${managed?' confirmada':''} y fundamento.`);}
 if(s.sourceReconciliationRequired)b.push('Revisa y guarda la ficha para reconciliar la nueva versión de fuentes.');
 return b;
}
function reviewBlockers(s){return s.functional.criteria.filter(c=>criterionReview(s,c)?.decision!=='accept').map(c=>`Revisión favorable vigente pendiente: ${c.id}.`);}
/** Why a case cannot be linked from Discovery right now, or null (BR-02). */
export function discoveryLinkBlocker(s,users){if(!isDiscovery(s))return {code:'already-linked',message:'Este expediente ya tiene un ticket Azure vinculado.'};if(!accepted(s,users))return {code:'approval-required',message:'Primero se aprueba el análisis.'};return null;}
function accepted(s,users){return s.workflowState==='accepted'&&currentDecision(s)?.decision==='accept'&&!completeness(s,users).length&&!reviewBlockers(s).length;}
function canCriterion(s,c,actor){return c.reviewerId===actor.id&&(has(actor,'reviewer')||has(actor,'qa'))&&actor.id!==s.assignments.functionalOwnerId&&actor.id!==c.authorId;}
function canDecide(s,actor){return has(actor,'reviewer')&&actor.id===s.assignments.functionalApproverId&&![s.assignments.functionalOwnerId,s.functionalAuthorId].includes(actor.id);}
function canResolve(s,comment,actor){return actor.id===s.assignments.functionalOwnerId||actor.id===s.assignments.functionalApproverId&&has(actor,'reviewer')||comment.targetType==='criterion'&&s.functional.criteria.some(c=>c.id===comment.targetId&&canCriterion(s,c,actor));}

export function caseView(state,actor,users){
 actor=authenticated(actor,users);const s=structuredClone(state),blockers=completeness(s,users),reviews=reviewBlockers(s),isAccepted=accepted(s,users);
 const permissions={canEdit:has(actor,'editor'),canAssign:has(actor,'coordinator'),canSubmitReview:has(actor,'editor')&&!blockers.length,canComment:true,canDecideFunctional:canDecide(s,actor),canHandoff:(has(actor,'editor')||has(actor,'coordinator'))&&isAccepted,
  answerQuestions:s.functional.questions.filter(q=>q.ownerId===actor.id).map(q=>q.id),reviewCriteria:s.functional.criteria.filter(c=>canCriterion(s,c,actor)).map(c=>c.id),resolveComments:s.comments.filter(c=>canResolve(s,c,actor)).map(c=>c.id)};
 const nextActions=[];
 if(blockers.length)nextActions.push(blockers[0]);
 else if(s.workflowState==='draft'||s.workflowState==='returned')nextActions.push('Enviar la ficha a revisión.');
 else if(reviews.length)nextActions.push(reviews[0]);
 else if(!isAccepted)nextActions.push('Solicitar aceptación del funcional.');
 else nextActions.push('Preparar entrega del funcional aceptado.');
 const identities=users.map(u=>({id:u.id,name:u.name||u.id,email:u.email||'',roles:[...(u.roles||[])]}));
 return {case:s,discovery:isDiscovery(s),permissions,blockers,reviewBlockers:reviews,nextActions,functionalHash:functionalHash(s),criterionHashes:Object.fromEntries(s.functional.criteria.map(c=>[c.id,criterionHash(s,c.id)])),identities};
}

const FIELDS={
 functional:['functional','sectionDeclarations'],assignments:['functionalOwnerId','functionalApproverId','criterionReviewers'],answer:['questionId','answer','rationale'],
 'submit-review':[],'criterion-review':['criterionId','criterionVersion','subjectHash','decision','reason'],'functional-decision':['functionalVersion','functionalHash','decision','reason'],
 comment:['targetType','targetId','subjectHash','text','parentId'],'resolve-comment':['commentId','resolution'],handoff:['functionalVersion','functionalHash'],
 'source-import':['sourceSnapshot','functional','initial'],'source-link-discovery':['sourceSnapshot','workItemId'],'context-profile':['profile']
};
export function applyAction(state,action,actor,users){
 actor=authenticated(actor,users);if(!plain(action)||!own(FIELDS,action.type))bad('Acción no admitida.');exact(action,['type','expectedRevision','clientRequestId',...FIELDS[action.type]]);uuid(action.clientRequestId);
 if(Buffer.byteLength(JSON.stringify(action))>1024*1024&&action.type!=='source-import')fail(413,'input-limit','Solicitud demasiado grande.');
 const payloadHash=hash(action),receipt=state.requestReceipts.find(r=>r.actor===actor.id&&r.clientRequestId===action.clientRequestId);
 if(receipt){if(receipt.type!==action.type||receipt.payloadHash!==payloadHash)fail(409,'idempotency-conflict','Solicitud repetida con contenido diferente.');return structuredClone(state);}
 if(!Number.isSafeInteger(action.expectedRevision)||action.expectedRevision!==state.revision)fail(409,'stale-revision','La versión cambió; conserva tu borrador y recarga.',state.revision);
 const s=structuredClone(state),at=new Date().toISOString();let resultId;
 if(action.type==='context-profile'){
  if(!has(actor,'editor'))forbidden();
  if(Buffer.byteLength(JSON.stringify(action))>16384)fail(413,'context-profile-input','El contexto supera 16 KiB.');
  const profile=validateContextProfile(action.profile,{sources:contextSourceRecords(s),selectedSourceIds:getContextSelection(s).selectedSourceIds});
  if(s.contextProfile&&hash(profile)===hash(contextProfileValues(s.contextProfile))){s.requestReceipts.push({actor:actor.id,clientRequestId:action.clientRequestId,type:action.type,payloadHash,revision:s.revision});return s;}
  newFunctionalVersion(s,actor,at);s.contextProfile={schema:'onboarding.v4.context-profile.v1',version:(s.contextProfile?.version||0)+1,...profile,updatedBy:actor.id,updatedAt:at};s.functionalAuthorId=actor.id;
 }else if(action.type==='functional'){
  if(!has(actor,'editor'))forbidden();const f=normalizeFunctional(s,action.functional,actor,users,at),d=normalizeDeclarations(action.sectionDeclarations??s.sectionDeclarations);installFunctional(s,f,d,actor,at);
 }else if(action.type==='assignments'){
  if(!has(actor,'coordinator'))forbidden();const owner=action.functionalOwnerId??s.assignments.functionalOwnerId,approver=action.functionalApproverId??s.assignments.functionalApproverId;
  assignedUser(owner,users,['editor']);if(approver)assignedUser(approver,users,['reviewer']);if(approver&&(approver===owner||approver===s.functionalAuthorId))bad('El aprobador debe ser independiente del responsable y autor.');
  const mapping=action.criterionReviewers??{};exact(mapping,s.functional.criteria.map(c=>c.id));const changedCriteria=[];
  for(const [id,reviewer]of Object.entries(mapping)){if(reviewer)assignedUser(reviewer,users,['reviewer','qa']);const c=s.functional.criteria.find(c=>c.id===id);if(reviewer&&(reviewer===owner||reviewer===c.authorId))bad('El revisor debe ser independiente.');if(c.reviewerId!==reviewer)changedCriteria.push({id,reviewer});}
  if(owner!==s.assignments.functionalOwnerId||approver!==s.assignments.functionalApproverId||changedCriteria.length){newFunctionalVersion(s,actor,at);s.assignments={functionalOwnerId:owner,functionalApproverId:approver};for(const {id,reviewer}of changedCriteria){const c=s.functional.criteria.find(c=>c.id===id);c.reviewerId=reviewer;c.criterionVersion=nextCriterionVersion(s,id,c.criterionVersion||0);}}
 }else if(action.type==='answer'){
  const q=s.functional.questions.find(q=>q.id===action.questionId);if(!q)fail(404,'question-not-found','Pregunta no encontrada.');if(questionDetail(s,q.id))fail(409,'question-workflow-required','Usa el borrador y la confirmación de esta pregunta.');if(q.ownerId!==actor.id)forbidden();string(action.answer,'Respuesta');string(action.rationale,'Fundamento');
  if(q.answer!==action.answer||q.rationale!==action.rationale){newFunctionalVersion(s,actor,at);Object.assign(q,{answer:action.answer,rationale:action.rationale,answeredBy:actor.id,answeredAt:at});}
 }else if(action.type==='submit-review'){
  if(!has(actor,'editor'))forbidden();const pending=completeness(s,users);if(pending.length)fail(409,'review-blocked',pending.join(' '));s.workflowState='in-review';
 }else if(action.type==='criterion-review'){
  const c=s.functional.criteria.find(c=>c.id===action.criterionId);if(!c)fail(404,'criterion-not-found','Criterio no encontrado.');if(!canCriterion(s,c,actor))forbidden();
  if(c.criterionVersion!==action.criterionVersion||criterionHash(s,c.id)!==action.subjectHash)fail(409,'stale-subject','El criterio o su versión cambiaron.');
  if(!['in-review','accepted'].includes(s.workflowState)||completeness(s,users).length)fail(409,'review-blocked','Envía una ficha completa a revisión.');
  if(!['accept','return'].includes(action.decision))bad('Decisión inválida.');string(action.reason??'','Motivo',{required:action.decision==='return'});
  s.criterionReviews.push({criterionId:c.id,criterionVersion:c.criterionVersion,subjectHash:action.subjectHash,decision:action.decision,reason:action.reason||'',actor:actor.id,at,revision:s.revision+1,mode:actor.mode||'sso'});if(action.decision==='return')s.workflowState='returned';
 }else if(action.type==='functional-decision'){
  if(!canDecide(s,actor))forbidden();if(action.functionalVersion!==s.functionalVersion||action.functionalHash!==functionalHash(s))fail(409,'stale-subject','El funcional o su versión cambiaron.');
  if(!['accept','return'].includes(action.decision))bad('Decisión inválida.');
  if(action.decision==='accept'&&isDiscovery(s)&&!String(action.reason??'').trim())fail(400,'approval-quote-required','Escribe la cita de aprobación.');string(action.reason??'','Motivo',{required:action.decision==='return'});
  if(!['in-review','accepted'].includes(s.workflowState))fail(409,'review-blocked','Envía primero el funcional a revisión.');
  const pending=[...completeness(s,users),...reviewBlockers(s)];if(action.decision==='accept'&&pending.length)fail(409,'acceptance-blocked',pending.join(' '));
  s.functionalDecisions.push({functionalVersion:s.functionalVersion,functionalHash:action.functionalHash,decision:action.decision,reason:action.reason||'',actor:actor.id,at,revision:s.revision+1,mode:actor.mode||'sso'});s.workflowState=action.decision==='accept'?'accepted':'returned';
 }else if(action.type==='comment'){
  if(!['section','criterion'].includes(action.targetType))bad('Destino del comentario inválido.');
  const c=action.targetType==='criterion'?s.functional.criteria.find(c=>c.id===action.targetId):null;
  if(action.targetType==='criterion'&&!c||action.targetType==='section'&&!['functional',...Object.keys(s.functional)].includes(action.targetId))bad('Sección o criterio inexistente.');
  const subject=c?criterionHash(s,c.id):functionalHash(s);if(action.subjectHash!==subject)fail(409,'stale-subject','El destino del comentario cambió.');string(action.text,'Comentario',{max:10000,required:true});
  if(action.parentId&&!s.comments.some(p=>p.id===action.parentId&&p.targetType===action.targetType&&p.targetId===action.targetId))bad('El hilo original no coincide con el destino.');
  resultId=randomUUID();s.comments.push({id:resultId,targetType:action.targetType,targetId:action.targetId,text:action.text,author:actor.id,at,revision:s.revision+1,functionalVersion:s.functionalVersion,...(c?{criterionVersion:c.criterionVersion}:{}),subjectHash:subject,status:'open',resolution:'',...(action.parentId?{parentId:action.parentId}:{})});
 }else if(action.type==='resolve-comment'){
  const comment=s.comments.find(c=>c.id===action.commentId);if(!comment)fail(404,'comment-not-found','Comentario no encontrado.');if(!canResolve(s,comment,actor))forbidden();string(action.resolution,'Resolución',{max:10000,required:true});
  if(comment.status==='resolved')fail(409,'comment-resolved','El comentario ya tiene resolución.');Object.assign(comment,{status:'resolved',resolution:action.resolution,resolvedBy:actor.id,resolvedAt:at,resolvedRevision:s.revision+1});
 }else if(action.type==='handoff'){
  if(!has(actor,'editor')&&!has(actor,'coordinator'))forbidden();if(action.functionalVersion!==s.functionalVersion||action.functionalHash!==functionalHash(s))fail(409,'stale-subject','El funcional o su versión cambiaron.');if(!accepted(s,users))fail(409,'handoff-blocked','Se requiere aceptación funcional vigente.');
  resultId=randomUUID();const content={schema:'mobilityapps.onboarding.v4.handoff',id:resultId,caseId:s.id,functionalRevision:s.functionalVersion,functionalHash:action.functionalHash,preparedBy:actor.id,preparedAt:at,functional:structuredClone(s.functional),sectionDeclarations:structuredClone(s.sectionDeclarations),criteriaReviews:s.functional.criteria.map(c=>structuredClone(criterionReview(s,c))),functionalDecision:structuredClone(currentDecision(s)),sourceReferences:sourceReferences(s),limitations:['Aceptación documental interna; no aprobación de SPEC técnica ni cierre CP.','Análisis técnico, arquitectura, estimación y planificación pendientes.','No se ejecutó desarrollo, QA de software, publicación Azure ni despliegue.']};
  if(s.contextProfile)content.contextProfile=structuredClone(s.contextProfile);
  const manifest=Object.fromEntries(['functional','sectionDeclarations','criteriaReviews','functionalDecision','sourceReferences','limitations',...(s.contextProfile?['contextProfile']:[])].map(k=>[k,hash(content[k])]));const payload={...content,manifest};s.handoffs.push({...payload,packageHash:hash(payload)});
 }else if(action.type==='source-link-discovery'){
  if(!has(actor,'editor'))forbidden();const blocked=discoveryLinkBlocker(s,users);if(blocked)fail(409,blocked.code,blocked.message);
  const source=action.sourceSnapshot;exact(source,['id','kind','version','sourceHash','retrievedAt','snapshot','sourceRefs','azureConnectionId']);identifier(source.id);if(source.azureConnectionId!==undefined)identifier(source.azureConnectionId);
  if(source.kind!=='azure'||!plain(source.snapshot)||source.sourceHash!==hash(source.snapshot)||source.snapshot.root?.id!==action.workItemId)bad('Fuente Azure o integridad inválida.');
  if(!Number.isSafeInteger(source.version)||source.version<1)bad('Versión de fuente inválida.');string(source.retrievedAt,'Fecha',{max:100,required:true});rows(source.sourceRefs||[],'Referencias',2000).forEach(ref=>string(ref,'Referencia',{max:1000,required:true}));
  s.sourceSnapshots.push({...structuredClone(source),origin:'discovery-link'});
 }else if(action.type==='source-import'){
  if(!has(actor,'editor'))forbidden();const source=action.sourceSnapshot;exact(source,['id','kind','version','sourceHash','retrievedAt','snapshot','sourceRefs','azureConnectionId']);identifier(source.id);if(source.azureConnectionId!==undefined)identifier(source.azureConnectionId);if(source.kind!=='azure'||!plain(source.snapshot)||source.sourceHash!==hash(source.snapshot))bad('Fuente Azure o integridad inválida.');if(!Number.isSafeInteger(source.version)||source.version<1)bad('Versión de fuente inválida.');string(source.retrievedAt,'Fecha',{max:100,required:true});rows(source.sourceRefs||[],'Referencias',2000).forEach(ref=>string(ref,'Referencia',{max:1000,required:true}));
  if(!s.sourceSnapshots.some(x=>x.sourceHash===source.sourceHash)){
   if(s.sourceSnapshots.some(x=>x.id===source.id))bad('ID de fuente ya utilizado con otro contenido.');
   if(action.initial&&s.sourceSnapshots.length)bad('La importación inicial no reemplaza fuentes existentes.');
   if(action.initial){
    const before=structuredClone(s);s.sourceSnapshots.push(structuredClone(source));const f=normalizeFunctional(s,action.functional??s.functional,actor,users,at);installFunctional(s,f,s.sectionDeclarations,actor,at,{historyState:before});s.sourceReconciliationRequired=false;s.functionalSourceHash=sourceDigest(s);
   }else{
    const bindings=new Map(s.functional.criteria.map(c=>[c.id,hash(sourceBindings(s,c.sourceRefs))]));newFunctionalVersion(s,actor,at);s.sourceSnapshots.push(structuredClone(source));s.sourceReconciliationRequired=true;
    for(const c of s.functional.criteria)if(bindings.get(c.id)!==hash(sourceBindings(s,c.sourceRefs)))c.criterionVersion=nextCriterionVersion(s,c.id,c.criterionVersion);
   }
  }
 }
 syncQuestionChanges(state,s,at);
 s.revision++;s.updatedAt=at;s.audit.push({type:action.type==='source-link-discovery'?'source.link-discovery':action.type,actor:actor.id,at,revision:s.revision,functionalVersion:s.functionalVersion,functionalHash:functionalHash(s),...(action.type==='source-link-discovery'?{workItemId:action.workItemId}:{})});
 s.requestReceipts.push({actor:actor.id,clientRequestId:action.clientRequestId,type:action.type,payloadHash,revision:s.revision,...(resultId?{resultId}:{})});return s;
}

/** Internal question workflow commit: caller validates assignments and exact action payload. */
export function touchQuestionWorkflow(before,next,actor,{type,questionId,at=new Date().toISOString(),functionalChanged=false}={}){
 if(before.id!==next.id||before.revision!==next.revision)fail(409,'stale-revision','La pregunta parte de otra versión.');
 if(functionalChanged)newFunctionalVersion(next,actor,at,before);
 next.revision=before.revision+1;next.updatedAt=at;
 next.audit.push({type,actor:actor.id,at,revision:next.revision,functionalVersion:next.functionalVersion,functionalHash:functionalHash(next),...(questionId?{questionId}:{})});
 return next;
}
