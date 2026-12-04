import {hash,fail} from './model.js';
import {diagnosisInputHash,legacyDiagnosisInputHash} from './diagnosis-contract.js';
import {contextDependencyHash} from './context-state.js';
import {questionDetail,questionContentHash,questionIsConfirmed} from './question-state.js';
import {ContextProfileService} from './context-profile.js';
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
const copy=structuredClone;
const targetRow=(state,target)=>(state.functional[target.kind==='criterion'?'criteria':'scenarios']||[]).find(row=>row.id===target.id);
const currentDiagnosis=(state,record)=>Boolean(record&&record.caseId===state.id&&record.outputHash===hash(record.output)&&record.inputHash===(record.schema==='onboarding.v4.diagnosis.v1'?legacyDiagnosisInputHash(state):diagnosisInputHash(state)));
// Answers/confirmations change the diagnosis hash. They must be able to resolve a
// linked finding without disguising a change to the question, requirement or source.
export function findingCompatibilityHash(state){return hash({functional:{...state.functional,questions:(state.functional.questions||[]).map(q=>({id:q.id,contentHash:questionContentHash(q),questionVersion:questionDetail(state,q.id)?.questionVersion||null}))},declarations:state.sectionDeclarations,context:contextDependencyHash(state)});}
const permissions=(state,actor)=>({canLink:actor.roles.includes('editor'),canDismiss:actor.roles.includes('coordinator')||actor.roles.includes('reviewer')&&state.assignments.functionalApproverId===actor.id});
export function projectContextFindings(state,actor={roles:[]}){
 const latest=state.contextAnalyses?.at(-1),reviews=state.contextFindingReviews||[],records=(state.contextAnalyses||[]).filter(r=>r.id===latest?.id||reviews.some(v=>v.diagnosisId===r.id)),findings=[];
 for(const record of records)for(const [index,finding]of(record.output?.findings||[]).entries()){
  if(finding.kind!=='contradiction')continue;const id=`finding:${record.id}:${index}`,review=reviews.findLast(r=>r.findingId===id),q=review?.questionId?state.functional.questions.find(q=>q.id===review.questionId):null;
  const compatible=review&&review.diagnosisOutputHash===record.outputHash&&record.outputHash===hash(record.output)&&review.compatibilityHash===findingCompatibilityHash(state)&&review.targets.every(t=>targetRow(state,t)&&t.subjectHash===hash(targetRow(state,t)))&&(!review.questionId||q&&review.questionHash===questionContentHash(q));
  const fresh=record.id===latest?.id&&currentDiagnosis(state,record);
  const status=review?(!compatible?'stale':review.action==='dismiss'?'dismissed':q&&questionIsConfirmed(state,q)?'resolved':'awaiting-answer'):fresh?'unreviewed':'stale';
  findings.push({...copy(finding),id,diagnosisId:record.id,inputHash:record.inputHash,outputHash:record.outputHash,targets:copy(review?.targets||[]),review:copy(review||null),status,permissions:{canLink:fresh&&permissions(state,actor).canLink,canDismiss:fresh&&permissions(state,actor).canDismiss}});
 }
 return {caseRevision:state.revision,diagnosisId:latest?.id||null,current:currentDiagnosis(state,latest),findings};
}
export class ContextFindingsService extends ContextProfileService{
 constructor(options={}){super(options);this.graphs=options.graphService;}
 async project(id,actor){const current=await this.state(id,actor);return projectContextFindings(current.state,current.actor);}
 async review(id,actor,input){
  const keys=['expectedRevision','clientRequestId','findingId','action','questionId','targets','reason'];
  if(!input||typeof input!=='object'||Object.keys(input).sort().join(',')!==keys.sort().join(',')||!uuid.test(input.clientRequestId||'')||!Number.isSafeInteger(input.expectedRevision)||typeof input.findingId!=='string'||!['link-question','dismiss'].includes(input.action)||typeof input.reason!=='string'||!input.reason.trim()||input.reason.length>2000||Buffer.byteLength(JSON.stringify(input))>16384)fail(400,'context-finding-input','Revisión de contradicción inválida.');
  const result=await this.store.serial(async()=>{
   const {state,actor:current}=await this.state(id,actor),permission=permissions(state,current);if(!(input.action==='link-question'?permission.canLink:permission.canDismiss))fail(403,'forbidden','No tienes permiso para esta revisión.');
   const payloadHash=hash(input),receipt=(state.contextFindingReceipts||[]).find(r=>r.actorId===current.id&&r.clientRequestId===input.clientRequestId);
   if(receipt){if(receipt.payloadHash!==payloadHash)fail(409,'request-conflict','La solicitud ya tiene otro contenido.');return copy(receipt.result);}
   if(input.expectedRevision!==state.revision)fail(409,'stale-revision','El requerimiento cambió; conserva tu revisión y actualiza.');
   const projection=projectContextFindings(state,current),finding=projection.findings.find(f=>f.id===input.findingId),record=state.contextAnalyses?.at(-1);
   if(!finding||finding.diagnosisId!==record?.id||!projection.current)fail(409,'context-finding-stale','La contradicción pertenece a un diagnóstico anterior. Analiza el contexto actual.');
   // The diagnosis is shared: recheck every cited grant as the current reviewer.
   await this.catalog.revalidate(state,current,{...record.context,scope:{...record.context.scope,actorId:current.id}});
   const manifest=new Map((record.context?.manifest?.sources||[]).map(s=>[s.id,s]));if(!finding.sourceRefs.length||finding.sourceRefs.some(ref=>!record.readSourceIds?.includes(ref)||!manifest.has(ref)||manifest.get(ref).coverage==='not-read'))fail(409,'context-finding-stale','No se pudo verificar la evidencia leída de la contradicción.');
   if(!Array.isArray(input.targets)||input.targets.length>20||new Set(input.targets.map(t=>`${t?.kind}:${t?.id}`)).size!==input.targets.length)fail(400,'context-finding-input','Selecciona hasta 20 criterios o escenarios únicos.');
   const targets=input.targets.map(target=>{if(!target||Object.keys(target).sort().join(',')!=='id,kind'||!['criterion','scenario'].includes(target.kind)||typeof target.id!=='string'||!targetRow(state,target))fail(400,'context-finding-input','Selecciona criterios o escenarios del requerimiento.');return {...target,subjectHash:hash(targetRow(state,target))};});
   const question=state.functional.questions.find(q=>q.id===input.questionId);
   if(input.action==='dismiss'?input.questionId!==null:!question||!questionDetail(state,question.id))fail(400,'context-finding-question','Selecciona una pregunta gestionada del requerimiento.');
   if((state.contextFindingReviews||[]).length>=200)fail(409,'context-finding-limit','Se alcanzó el límite de revisiones del contexto.');
   const next=copy(state),at=new Date().toISOString(),review={findingId:finding.id,diagnosisId:record.id,diagnosisInputHash:record.inputHash,diagnosisOutputHash:record.outputHash,sourceRefs:[...finding.sourceRefs],targets,action:input.action,questionId:input.questionId,questionHash:question?questionContentHash(question):null,compatibilityHash:findingCompatibilityHash(state),reason:input.reason.trim(),actorId:current.id,at};
   next.contextFindingReviews||=[];next.contextFindingReviews.push(review);next.revision++;next.updatedAt=at;next.audit.push({type:input.action==='dismiss'?'context.finding-dismissed':'context.finding-linked',findingId:finding.id,actor:current.id,at,revision:next.revision});
   if(this.graphs)await this.graphs.reproject(next,current);
   const value={caseRevision:next.revision,finding:projectContextFindings(next,current).findings.find(f=>f.id===finding.id)};next.contextFindingReceipts||=[];next.contextFindingReceipts.push({actorId:current.id,clientRequestId:input.clientRequestId,payloadHash,result:copy(value)});await this.store.write(next);return value;
  });
  try{await this.onChanged?.(id);}catch{/* Observer failure cannot roll back a review. */}return result;
 }
}
