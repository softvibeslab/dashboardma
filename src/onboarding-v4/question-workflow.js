import {hash,fail,touchQuestionWorkflow} from './model.js';
import {contextSourceRecords} from './context-state.js';
import {ecosystemDetailSources} from './ecosystem-details.js';
import {areaProfile,validateTeamDirectory,isGuestActorId} from './team-directory.js';
import {questionDetail,questionStatus,questionIsConfirmed,questionDependencies,questionContentHash,questionAnswerHash,stableQuestionId,normalizedQuestion,invalidateQuestion} from './question-state.js';
const ID=/^[A-Za-z0-9][A-Za-z0-9_.@:-]{0,119}$/,UUID=/^[a-f0-9]{8}-[a-f0-9]{4}-[1-5][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
const copy=value=>structuredClone(value),bad=message=>fail(400,'invalid-input',message),forbidden=()=>fail(403,'forbidden','No tienes permiso o acceso previo para esta pregunta.');
const exact=(v,keys)=>{if(!v||typeof v!=='object'||Array.isArray(v)||Object.keys(v).some(k=>!keys.includes(k)))bad('La pregunta contiene campos no permitidos.');};
const text=(value,max=20000,required=false)=>{if(typeof value!=='string'||value.length>max||required&&!value.trim())bad('Texto de pregunta o respuesta inválido.');return value;};
const identifier=value=>{if(typeof value!=='string'||!ID.test(value))bad('Identificador de pregunta inválido.');};
function configuredActor(actor,users){if(!actor?.authenticated)fail(401,'authentication','Identificación requerida.');const user=users?.find(u=>u.id===actor.id);if(!user||!Array.isArray(user.roles))forbidden();return {...actor,roles:[...user.roles]};}
function eligible(options){return new Set(options.eligibleActorIds||[]);}
function detailFor(state,q,actor,at){state.questionDetails||={};return questionDetail(state,q.id)||(state.questionDetails[q.id]={schema:'onboarding.v4.question-detail.v1',areaId:'',reason:'',questionVersion:1,decisionVersion:0,sourceRefs:[],dependencies:[],history:[],createdBy:actor.id,createdAt:at});}
function history(detail,event){detail.history||=[];if(detail.history.length>=100)fail(409,'question-history-full','La pregunta alcanzó el límite de historial.');detail.history.push(event);}
function validateSuggestion(value){
 if(value==null)return {text:'',basis:'unknown',sourceRefs:[]};exact(value,['text','basis','rationale','sourceRefs']);text(value.text,8000);if(!['supported','hypothesis','unknown'].includes(value.basis)||!Array.isArray(value.sourceRefs)||value.sourceRefs.length>30||value.sourceRefs.some(r=>typeof r!=='string'||r.length>1000))bad('Sugerencia de respuesta inválida.');if(value.rationale!==undefined)text(value.rationale,4000);if(value.basis==='unknown'&&value.text!==''||value.basis==='supported'&&(!value.text.trim()||!value.sourceRefs.length))bad('La sugerencia debe distinguir evidencia y ausencia de información.');return copy(value);
}
function validateCandidate(c,directory,state){
 exact(c,['id','text','reason','areaId','blocking','suggestion','sourceRefs','dependencies']);identifier(c.id);text(c.text,4000,true);text(c.reason||'',4000);if(typeof c.blocking!=='boolean'||c.areaId&&!directory.areas.some(a=>a.id===c.areaId&&a.active!==false))bad('Clasificación de pregunta inválida.');if(!Array.isArray(c.sourceRefs)||c.sourceRefs.length>30||c.sourceRefs.some(r=>typeof r!=='string'||r.length>1000))bad('Referencias de pregunta inválidas.');const suggestion=validateSuggestion(c.suggestion),sourceRefs=[...new Set([...c.sourceRefs,...suggestion.sourceRefs])],known=new Set([...Object.keys(state.functional).map(field=>`case.${state.id}.${field}`),...(state.sourceSnapshots||[]).flatMap(source=>[source.id,...(source.sourceRefs||[])]),...contextSourceRecords(state).map(s=>s.id),...ecosystemDetailSources(state).map(s=>s.id),...(state.contextAnalyses||[]).flatMap(r=>(r.context?.manifest?.sources||[]).map(s=>s.id)),...(state.proposals||[]).filter(p=>p.schema==='onboarding.v4.profile-documentary.v2').flatMap(p=>(p.context?.manifest?.sources||[]).map(s=>s.id))]);if(sourceRefs.some(ref=>!known.has(ref)))bad('La pregunta compartida solo admite fuentes vinculadas al expediente.');return {...copy(c),sourceRefs,suggestion};
}
/** Pure state transition; the server serializes, checks scope and persists its receipt atomically. */
export function applyQuestionAction(state,action,actor,options){
 actor=configuredActor(actor,options.users);const allowed=eligible(options);if(!allowed.has(actor.id))forbidden();const directory=validateTeamDirectory(options.directory);
 const fields={assign:['areaId','ownerId'],claim:[],draft:['answer','rationale'],confirm:['answer','rationale'],adopt:['selection']};if(!fields[action?.type])bad('Acción de pregunta inválida.');exact(action,['type','expectedRevision','clientRequestId',...(action.type==='adopt'?[]:['questionId']),...fields[action.type]]);
 if(!UUID.test(action.clientRequestId||''))bad('La solicitud requiere un UUID.');if(action.expectedRevision!==state.revision)fail(409,'stale-revision','La ficha cambió; conserva tu borrador.',state.revision);if(Buffer.byteLength(JSON.stringify(action))>100000)fail(413,'input-limit','La solicitud de pregunta supera el límite.');
 const next=copy(state),at=new Date().toISOString();let functionalChanged=false;
 if(action.type==='adopt'){
  if(!actor.roles.includes('editor'))forbidden();const candidates=(options.proposedQuestions||[]).map(c=>validateCandidate(c,directory,state));if(!Array.isArray(action.selection)||!action.selection.length||action.selection.length>40||new Set(action.selection).size!==action.selection.length||action.selection.some(id=>!candidates.some(c=>c.id===id)))bad('Selecciona preguntas existentes del análisis.');
  const adopted=[],duplicates=[];
  for(const id of action.selection){const c=candidates.find(c=>c.id===id),existing=next.functional.questions.find(q=>normalizedQuestion(q.text)===normalizedQuestion(c.text));if(existing){duplicates.push({candidateId:id,questionId:existing.id});if(!questionDetail(next,existing.id)){const d=detailFor(next,existing,actor,at);Object.assign(d,{areaId:c.areaId||'',reason:c.reason||'',suggestion:c.suggestion,sourceRefs:[...c.sourceRefs],dependencies:questionDependencies(state,c.sourceRefs),analysisId:options.analysisId||null});history(d,{type:'legacy-adopted',actorId:actor.id,at,candidateId:id});functionalChanged=true;}continue;}
   if(next.functional.questions.length>=200)fail(409,'question-limit','El expediente alcanzó el límite de preguntas.');const q={id:stableQuestionId(state.id,c.text),text:c.text,ownerId:'',blocking:c.blocking,answer:'',rationale:''};if(next.functional.questions.some(row=>row.id===q.id))fail(409,'question-id-conflict','El identificador de pregunta ya existe.');next.functional.questions.push(q);
   const d=detailFor(next,q,actor,at);Object.assign(d,{areaId:c.areaId||'',reason:c.reason||'',suggestion:c.suggestion,sourceRefs:[...c.sourceRefs],dependencies:questionDependencies(state,c.sourceRefs),analysisId:options.analysisId||null});adopted.push({candidateId:id,questionId:q.id});functionalChanged=true;
  }
  if(options.forceFunctionalChange===true)functionalChanged=true;
  next.questionAdoptions||=[];if(next.questionAdoptions.length>=100)fail(409,'question-adoption-limit','Se alcanzó el límite de adopciones de preguntas.');next.questionAdoptions.push({analysisId:options.analysisId||null,actorId:actor.id,at,selection:[...action.selection],adopted,duplicates,clientRequestId:action.clientRequestId,revision:state.revision+1});
 }else{
  identifier(action.questionId);const q=next.functional.questions.find(q=>q.id===action.questionId);if(!q)fail(404,'question-not-found','Pregunta no encontrada.');
  if(action.type==='assign'){
   if(!actor.roles.includes('coordinator'))forbidden();if(typeof action.areaId!=='string'||typeof action.ownerId!=='string'||!action.areaId&&!action.ownerId)bad('Selecciona un área o una persona.');
   const selectedArea=directory.areas.find(a=>a.id===action.areaId);if(action.areaId&&(!selectedArea||selectedArea.active===false&&questionDetail(next,q.id)?.areaId!==action.areaId))bad('Selecciona un área activa. Una pregunta previa puede conservar su área archivada.');
   if(action.ownerId){
    // ADR-001: un actor guest declarado en externalActors es asignable; responde solo por la
    // superficie de invitado, nunca por las APIs internas.
    if(isGuestActorId(action.ownerId)){if(!(directory.externalActors||[]).some(x=>x.actorId===action.ownerId))forbidden();}
    else if(!options.users.some(u=>u.id===action.ownerId)||!allowed.has(action.ownerId))forbidden();
    const membership=areaProfile(directory,action.ownerId);if(action.areaId&&membership.areaIds.length&&!membership.areaIds.includes(action.areaId))bad('La persona no pertenece al área seleccionada.');
   }
   const wasManaged=Boolean(questionDetail(next,q.id)),d=detailFor(next,q,actor,at);if(!wasManaged||q.ownerId!==action.ownerId||d.areaId!==action.areaId){history(d,{type:'assigned',actorId:actor.id,at,previousAreaId:d.areaId,previousOwnerId:q.ownerId,areaId:action.areaId,ownerId:action.ownerId});invalidateQuestion(d,'Cambió la asignación responsable.',at);d.questionVersion++;d.decisionVersion++;q.ownerId=action.ownerId;d.areaId=action.areaId;delete d.draft;functionalChanged=true;}
  }else if(action.type==='claim'){
   const d=questionDetail(next,q.id);if(q.ownerId)fail(409,'question-assigned','La pregunta ya tiene una persona responsable.');if(!d?.areaId||!areaProfile(directory,actor.id).areaIds.includes(d.areaId))forbidden();q.ownerId=actor.id;d.questionVersion++;d.decisionVersion++;history(d,{type:'claimed',actorId:actor.id,at});invalidateQuestion(d,'Cambió la persona responsable.',at);functionalChanged=true;
  }else{
   if(q.ownerId!==actor.id)forbidden();text(action.answer,20000,action.type==='confirm');text(action.rationale,20000,action.type==='confirm');const wasManaged=Boolean(questionDetail(next,q.id)),d=detailFor(next,q,actor,at);
   if(action.type==='draft'){d.draft={answer:action.answer,rationale:action.rationale,authorId:actor.id,updatedAt:at};if(!wasManaged)functionalChanged=true;}
   else{if(d.confirmation)history(d,{type:'confirmed-again',actorId:actor.id,at,confirmation:copy(d.confirmation)});d.decisionVersion++;Object.assign(q,{answer:action.answer,rationale:action.rationale,answeredBy:actor.id,answeredAt:at});d.dependencies=questionDependencies(next,d.sourceRefs||[]);d.confirmation={actorId:actor.id,at,questionVersion:d.questionVersion,decisionVersion:d.decisionVersion,questionHash:questionContentHash(q),answerHash:questionAnswerHash(q),dependencies:copy(d.dependencies)};delete d.draft;functionalChanged=true;}
  }
 }
 return touchQuestionWorkflow(state,next,actor,{type:'question.'+action.type,questionId:action.questionId,at,functionalChanged});
}
export function projectQuestionWorkspace(state,actor,options){
 actor=configuredActor(actor,options.users);const directory=validateTeamDirectory(options.directory),allowed=eligible(options),profile=areaProfile(directory,actor.id);if(!allowed.has(actor.id))forbidden();
 const questions=state.functional.questions.map(q=>{const d=questionDetail(state,q.id),owner=q.ownerId===actor.id,status=questionStatus(state,q),canAssign=actor.roles.includes('coordinator'),canClaim=!q.ownerId&&Boolean(d?.areaId)&&profile.areaIds.includes(d.areaId);return {id:q.id,text:q.text,reason:d?.reason||'',areaId:d?.areaId||'',ownerId:q.ownerId,blocking:q.blocking,managed:Boolean(d),status,suggestion:copy(d?.suggestion||{text:'',basis:'unknown',sourceRefs:[]}),answer:q.answer,rationale:q.rationale,...(owner&&d?.draft?{draft:copy(d.draft)}:{}),...(d?.guestDraft?{guestDraft:copy(d.guestDraft)}:{}),...(d?.confirmation?{confirmation:copy(d.confirmation)}:{}),sourceRefs:[...(d?.sourceRefs||[])],permissions:{canAssign,canClaim,canDraft:owner,canConfirm:owner}};});
 questions.sort((a,b)=>{const areaRank=q=>profile.primaryAreaId&&q.areaId===profile.primaryAreaId?0:profile.areaIds.includes(q.areaId)?1:2;return areaRank(a)-areaRank(b)||Number(b.ownerId===actor.id)-Number(a.ownerId===actor.id)||Number(b.blocking&&b.status!=='confirmed')-Number(a.blocking&&a.status!=='confirmed')||a.areaId.localeCompare(b.areaId)||a.id.localeCompare(b.id);});
 const counts={total:questions.length,blocking:questions.filter(q=>q.blocking&&q.status!=='confirmed').length,confirmed:questions.filter(q=>q.status==='confirmed').length,pending:questions.filter(q=>q.status!=='confirmed').length,mine:questions.filter(q=>q.ownerId===actor.id).length,myArea:questions.filter(q=>profile.areaIds.includes(q.areaId)).length};
 const eligiblePeople=[...options.users.filter(u=>allowed.has(u.id)).map(u=>({id:u.id,displayName:u.displayName||u.name||u.id,...areaProfile(directory,u.id)})),...(directory.externalActors||[]).map(x=>({id:x.actorId,displayName:x.name,external:true,...areaProfile(directory,x.actorId)}))];
 return {questions,areas:copy(directory.areas),currentUserArea:profile.primaryAreaId,actorAreaIds:profile.areaIds,eligiblePeople,counts,directoryRevision:directory.revision};
}
