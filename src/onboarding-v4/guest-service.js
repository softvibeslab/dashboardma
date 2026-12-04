import {hash,fail} from './model.js';
import {areaProfile} from './team-directory.js';
import {questionDetail,questionStatus} from './question-state.js';

/**
 * Superficie del invitado (feature 2026-12-04-guest-access-external-people).
 * Vista y borradores con alcance mínimo: solo preguntas asignadas a la persona externa o a sus
 * áreas, contexto citado (título, texto y motivo) y nunca correos internos (NFR-004). No comparte
 * handlers con las APIs internas (NFR-003); toda negativa es genérica y auditada (AC-07).
 */
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const denied=()=>fail(403,'forbidden','Acceso no disponible.');

export class GuestService{
 constructor({caseStore,teamDirectory,guestAccess}){
  this.store=caseStore;this.directory=teamDirectory;this.access=guestAccess;
 }
 scoped(state,directory,actorId){
  const profile=areaProfile(directory,actorId);
  return (state.functional?.questions||[]).filter(q=>{
   if(q.ownerId===actorId)return true;
   const areaId=questionDetail(state,q.id)?.areaId;
   return Boolean(areaId&&profile.areaIds.includes(areaId));
  });
 }
 project(state,directory,actorId,q){
  const detail=questionDetail(state,q.id);
  const mine=detail?.guestDraft&&detail.guestDraft.actorId===actorId?{answer:detail.guestDraft.answer,rationale:detail.guestDraft.rationale,updatedAt:detail.guestDraft.updatedAt}:null;
  return {id:q.id,text:q.text,reason:detail?.reason||'',blocking:Boolean(q.blocking),areaId:detail?.areaId||'',
   areaName:directory.areas.find(a=>a.id===detail?.areaId)?.name||'',
   status:questionStatus(state,q)==='confirmed'?'confirmada':mine?'borrador-enviado':'pendiente',myDraft:mine};
 }
 async view(actor){
  const directory=await this.directory.load(),cases=[];
  for(const state of await this.store.list()){
   const questions=this.scoped(state,directory,actor.actorId).map(q=>this.project(state,directory,actor.actorId,q));
   if(questions.length)cases.push({id:state.id,title:state.functional.title||'Sin título',initiative:state.functional.initiative||'',questions});
  }
  cases.sort((a,b)=>a.title.localeCompare(b.title,'es')||a.id.localeCompare(b.id));
  return {schema:'onboarding.v4.guest-view.v1',actor:{actorId:actor.actorId,name:actor.name,label:'Invitado',expiresAt:actor.expiresAt},cases};
 }
 async draft(actor,input,{route='/api/guest/questions/draft'}={}){
  if(!input||typeof input!=='object'||Array.isArray(input)||Object.keys(input).some(k=>!['caseId','questionId','answer','rationale','clientRequestId'].includes(k)))fail(400,'invalid-fields','La solicitud contiene campos no admitidos.');
  if(typeof input.clientRequestId!=='string'||!UUID.test(input.clientRequestId))fail(400,'request-id','Identificador de solicitud inválido.');
  if(typeof input.answer!=='string'||!input.answer.trim()||input.answer.length>20000||typeof (input.rationale??'')!=='string'||String(input.rationale??'').length>20000)fail(400,'invalid-input','Escribe tu respuesta (máximo 20000 caracteres).');
  const refuse=async()=>{await this.access.audit({event:'scope-denied',actorId:actor.actorId,route});denied();};
  if(typeof input.caseId!=='string'||!UUID.test(input.caseId))await refuse();
  return this.store.serial(async()=>{
   const state=await this.store.read(input.caseId);
   if(!state)return refuse();
   const directory=await this.directory.load();
   const q=this.scoped(state,directory,actor.actorId).find(q=>q.id===input.questionId);
   if(!q)return refuse();
   const type='question.guest-draft:'+q.id,payloadHash=hash({type,answer:input.answer,rationale:input.rationale??''});
   const prior=(state.requestReceipts||[]).find(r=>r.actor===actor.actorId&&r.clientRequestId===input.clientRequestId);
   if(prior){
    if(prior.type!==type||prior.payloadHash!==payloadHash)fail(409,'request-conflict','Esta solicitud ya se usó con otro contenido.');
    return {ok:true,replay:true,question:this.project(state,directory,actor.actorId,q)};
   }
   const next=structuredClone(state),at=new Date().toISOString();
   next.questionDetails||={};
   const detail=next.questionDetails[q.id]||(next.questionDetails[q.id]={schema:'onboarding.v4.question-detail.v1',areaId:'',reason:'',questionVersion:1,decisionVersion:0,sourceRefs:[],dependencies:[],history:[],createdBy:actor.actorId,createdAt:at});
   detail.guestDraft={answer:input.answer,rationale:String(input.rationale??''),actorId:actor.actorId,name:actor.name,updatedAt:at};
   next.revision++;next.updatedAt=at;
   next.audit.push({type:'question.guest-draft',actor:actor.actorId,at,revision:next.revision,questionId:q.id});
   next.requestReceipts=(next.requestReceipts||[]);
   next.requestReceipts.push({actor:actor.actorId,clientRequestId:input.clientRequestId,type,payloadHash,revision:next.revision});
   await this.store.write(next);
   return {ok:true,replay:false,question:this.project(next,directory,actor.actorId,q)};
  });
 }
}
