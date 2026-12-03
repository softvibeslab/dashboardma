import {hash,fail} from './model.js';
import {applyQuestionAction} from './question-workflow.js';
import {validateDocumentaryOutput} from '../onboarding-v2/documentary-contract.js';
const SCHEMA='onboarding.v4.profile-documentary.v2';
const UUID=/^[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
const invalid=()=>fail(502,'invalid-output','Hermes devolvió puntos de revisión inválidos.');
export function reviewTargets(output,purpose){
 const result=new Map(),add=(target,kind,item)=>result.set(target,{target,kind,text:typeof item==='string'?item:item.text,sourceRefs:typeof item==='string'?[]:[...item.sourceRefs]});
 add('need','need',purpose==='summary'?output.businessNeed:output.context);
 for(const [field,prefix,kind]of [['scope','scope','scope'],['criteria','criterion','criterion'],['ambiguities','ambiguity','ambiguity'],['questions','question','question'],['limitations','limitation','limitation']])for(const [index,item]of(output[field]||[]).entries())add(`${prefix}:${index}`,kind,item);
 if(purpose==='enrich')add('constraints','constraint',output.constraints);return result;
}
export function validateReviewOutput(value,purpose,sourceRefs,areas=[]){
 if(!value||!Array.isArray(value.reviewPoints)||value.reviewPoints.length>6)invalid();
 const {reviewPoints,...base}=value,output=validateDocumentaryOutput(base,purpose,sourceRefs),targets=reviewTargets(output,purpose),seen=new Set(),active=new Set(areas.filter(a=>a.active!==false).map(a=>a.id));
 for(const p of reviewPoints){if(!p||typeof p!=='object'||Array.isArray(p)||Object.keys(p).sort().join(',')!=='areaId,blocking,reason,target'||!targets.has(p.target)||seen.has(p.target)||p.areaId!==null&&!active.has(p.areaId)||typeof p.reason!=='string'||!p.reason.trim()||p.reason.length>400||typeof p.blocking!=='boolean')invalid();seen.add(p.target);}
 return {...output,reviewPoints:structuredClone(reviewPoints)};
}
export function canonicalReviewPoints(proposalId,output,purpose){const targets=reviewTargets(output,purpose);return output.reviewPoints.map(point=>{const target=targets.get(point.target);return {id:'RP-'+hash({proposalId,target:point.target}).slice(0,24),...target,questionText:target.kind==='question'?target.text:'Revisar: '+target.text,reason:point.reason,areaId:point.areaId,blocking:point.blocking};});}
export class ProposalReviewService{
 constructor({caseStore,catalog,documentary,questionService,view}){this.store=caseStore;this.catalog=catalog;this.documentary=documentary;this.questions=questionService;this.view=view;}
 async adopt(caseId,actor,input){
  const keys=['expectedRevision','clientRequestId','proposalId','outputHash','selection'];
  if(!input||Object.keys(input).sort().join(',')!==keys.sort().join(',')||!UUID.test(input.clientRequestId||'')||!Number.isSafeInteger(input.expectedRevision)||!Array.isArray(input.selection)||!input.selection.length||input.selection.length>6||new Set(input.selection).size!==input.selection.length||input.selection.some(id=>typeof id!=='string'))fail(400,'invalid-input','Selecciona hasta seis puntos de esta propuesta.');
  if(!actor?.authenticated)fail(401,'authentication','Identificación requerida.');if(!actor.roles?.includes('editor'))fail(403,'forbidden','Se requiere permiso de edición.');
  const result=await this.store.serial(async()=>{
   const state=await this.questions.state(caseId);await this.catalog.resolve(state,actor);
   const payloadHash=hash(input),type='ai.review-points.adopt',prior=(state.requestReceipts||[]).find(r=>r.actor===actor.id&&r.clientRequestId===input.clientRequestId);
   if(prior){if(prior.type!==type||prior.payloadHash!==payloadHash)fail(409,'request-conflict','Esta solicitud ya se utilizó con otro contenido.');return {state,replay:true};}
   if(input.expectedRevision!==state.revision)fail(409,'stale-revision','La ficha cambió. Conserva tu selección.',state.revision);
   const proposal=state.proposals?.find(p=>p.id===input.proposalId);if(!proposal||proposal.actor!==actor.id)fail(403,'forbidden','La propuesta no está disponible para este usuario.');if(proposal.schema!==SCHEMA||proposal.outputHash!==input.outputHash)fail(409,'proposal-stale','Esta propuesta no admite puntos actuales.');
   await this.documentary.assertCurrent(state,proposal,actor);
   const points=canonicalReviewPoints(proposal.id,proposal.output,proposal.purpose);if(hash(points)!==hash(proposal.reviewPoints)||input.selection.some(id=>!points.some(p=>p.id===id)))fail(400,'invalid-input','Selecciona puntos canónicos de esta propuesta.');
   if((state.proposalReviewAdoptions||[]).length>=100)fail(409,'question-adoption-limit','Se alcanzó el límite de incorporaciones.');
   const directory=await this.questions.directory.load(),eligibleActorIds=await this.questions.eligible(state),proposedQuestions=points.map(p=>({id:p.id,text:p.questionText,reason:p.reason,areaId:p.areaId,blocking:p.blocking,sourceRefs:p.sourceRefs,suggestion:{text:'',basis:'unknown',sourceRefs:[]}}));
   let next=applyQuestionAction(state,{type:'adopt',expectedRevision:input.expectedRevision,clientRequestId:input.clientRequestId,selection:input.selection},actor,{users:this.questions.users,directory,eligibleActorIds,proposedQuestions,analysisId:proposal.id,forceFunctionalChange:true});
   if(next.revision===state.revision)next.revision++;const qreceipt=next.questionAdoptions.at(-1),mapping=input.selection.map(pointId=>{const created=qreceipt.adopted.find(m=>m.candidateId===pointId),reused=qreceipt.duplicates.find(m=>m.candidateId===pointId);return {pointId,questionId:(created||reused).questionId,status:created?'created':'reused'};});
   next.proposalReviewAdoptions||=[];next.proposalReviewAdoptions.push({actorId:actor.id,proposalId:proposal.id,outputHash:proposal.outputHash,selection:[...input.selection],mapping,clientRequestId:input.clientRequestId,at:new Date().toISOString(),revision:next.revision});
   if(this.questions.graphs)await this.questions.graphs.reproject(next,actor);
   next.requestReceipts||=[];next.requestReceipts.push({actor:actor.id,clientRequestId:input.clientRequestId,type,payloadHash,revision:next.revision});await this.store.write(next);return {state:next,replay:false};
  });
  if(!result.replay)await this.questions.schedule(caseId,actor,'review-points-adopted');
  return this.view?this.view(await this.questions.state(caseId),actor):result.state;
 }
}
