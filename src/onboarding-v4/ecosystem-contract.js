import {hash,fail,functionalHash} from './model.js';
import {validateCitations,validateProposal} from './chat-contract.js';
import {validateDiagnosisOutput,diagnosisQuestionId} from './diagnosis-contract.js';
import {questionIsConfirmed} from './question-state.js';

export const ECOSYSTEM_SCHEMA='onboarding.v4.ecosystem.v1';
export const ECOSYSTEM_STAGES=Object.freeze([
 {id:'functional-overview',label:'Necesidad y resultado',intent:'propose',fields:['title','initiative','need']},
 {id:'scope',label:'Alcance y recorrido',intent:'propose',fields:['inScope','outOfScope','actors','processSteps']},
 {id:'rules',label:'Reglas y referencias',intent:'propose',fields:['businessRules','preconditions','dependencies','wireframes']},
 {id:'acceptance',label:'Criterios y escenarios',intent:'propose',fields:['criteria','scenarios']},
 {id:'business-context',label:'Contexto de negocio',intent:'documentary',fields:[]},
 {id:'quality-security',label:'Calidad y seguridad',intent:'documentary',fields:[]},
 {id:'implementation-handoff',label:'Implementación y relevo',intent:'documentary',fields:[]},
 {id:'questions',label:'Preguntas por área',intent:'diagnose',fields:[]}
]);
export const ACTIVE_ECOSYSTEM_JOBS=new Set(['queued','running']);
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
const outputError=message=>fail(502,'invalid-output',message||'Hermes devolvió una etapa fuera del contrato.');
const plain=value=>value&&typeof value==='object'&&!Array.isArray(value)&&[Object.prototype,null].includes(Object.getPrototypeOf(value));
function exact(value,keys,error=outputError){if(!plain(value)||Object.keys(value).some(k=>!keys.includes(k)))error();}
const text=(value,max=4000,required=true)=>{if(typeof value!=='string'||value.length>max||required&&!value.trim())outputError();return value;};
export function validateEcosystemRequest(input,extras=[]){
 exact(input,['expectedRevision','clientRequestId',...extras],()=>fail(400,'invalid-input','La solicitud contiene campos no permitidos.'));
 if(!uuid.test(input.clientRequestId||'')||!Number.isSafeInteger(input.expectedRevision)||input.expectedRevision<0)fail(400,'invalid-input','La solicitud necesita revisión e identificador válidos.');
 return input;
}
export function readEvidence(result,context){
 const available=new Set(context.manifest.sources.filter(s=>s.coverage!=='not-read').map(s=>s.id));
 const executed=(result.toolTrace||[]).filter(t=>t?.status==='executed'&&Array.isArray(t.sourceIds));
 const sourceIds=[...new Set(executed.flatMap(t=>t.sourceIds).filter(id=>available.has(id)))];
 const partialSourceIds=[...new Set(executed.flatMap(t=>t.partialSourceIds||[]).filter(id=>sourceIds.includes(id)))];
 const unreadSourceIds=[...available].filter(id=>!sourceIds.includes(id));
 return {sourceIds,partialSourceIds,unreadSourceIds,partial:Boolean(context.coverage.partial||partialSourceIds.length||unreadSourceIds.length)};
}
export function validationContext(context,readSourceIds){
 const read=new Set(readSourceIds),value=structuredClone(context);value.sources=value.sources.filter(s=>read.has(s.id));value.manifest.sources=value.manifest.sources.filter(s=>read.has(s.id));
 return value;
}
export function validateStageResult(stage,result,{state,actor,context,areas,definitions,jobId}){
 const uncertain=new Set(context.manifest.sources.filter(source=>['hypothesis','pending'].includes(source.basis)).map(source=>source.id));
 const evidence=readEvidence(result,context),read=new Set(evidence.sourceIds),sourceRefs=value=>{
  if(!Array.isArray(value)||value.length>30||new Set(value).size!==value.length||value.some(ref=>!read.has(ref)))outputError('La etapa cita una fuente que Hermes no leyó.');
  return [...value];
 };
 if(!evidence.sourceIds.length)outputError('La etapa no acredita lectura del contexto.');
 const common={evidence,coverage:{...structuredClone(context.coverage),partial:evidence.partial,unreadSourceIds:evidence.unreadSourceIds},profile:result.profile?{profileId:result.profile.profileId,profileRevision:result.profile.profileRevision,model:result.profile.model}:null};
 if(stage.intent==='propose'){
  text(result.text,8000);if(!Array.isArray(result.operations)||result.operations.length>20||result.teamAreas!==undefined)outputError();
  if(result.operations.some(op=>!stage.fields.includes(op?.field)))outputError('La etapa intentó modificar otra sección.');
  const operations=structuredClone(result.operations);for(const op of operations)sourceRefs(op.evidenceRefs||[]);
  const citations=validateCitations(result.citations||[],context,{readSourceIds:evidence.sourceIds});
  // The ordinary chat validator owns field schemas and scenario dependencies.
  if(operations.length)validateProposal({summary:result.text,operations,citations:result.citations||[]},{state,actor,context:validationContext(context,evidence.sourceIds),sessionId:jobId});
  return {...common,summary:result.text,operations,citations};
 }
 if(stage.intent==='documentary'){
  const output=result.documentaryOutput;exact(output,['sections']);if(!Array.isArray(output.sections))outputError();
  const expected=definitions.filter(d=>d.stage===stage.id),allowed=new Map(expected.map(d=>[d.id,d]));
  if(output.sections.length!==expected.length||new Set(output.sections.map(s=>s?.id)).size!==expected.length)outputError('La etapa debe declarar cada apartado como sustentado, hipótesis o pendiente.');
  const sections=output.sections.map(section=>{exact(section,['id','title','text','sourceRefs','basis']);const definition=allowed.get(section.id);if(!definition||!['supported','hypothesis','pending'].includes(section.basis))outputError();text(section.title,300);text(section.text,6000);const refs=sourceRefs(section.sourceRefs);if(section.basis==='supported'&&(!refs.length||refs.some(ref=>uncertain.has(ref))))outputError('Un detalle sustentado necesita fuentes leídas y no puede convertir hipótesis en hechos.');return {...structuredClone(section),title:definition.title};});
  if(Buffer.byteLength(JSON.stringify(sections))>24000)outputError();return {...common,sections,summary:sections.map(s=>s.title).join(' · ')};
 }
 const output=validateDiagnosisOutput(result.diagnosisOutput,{context,areas,readSourceIds:evidence.sourceIds,unconfirmedBlockingCount:state.functional.questions.filter(q=>q.blocking&&!questionIsConfirmed(state,q)).length});
 return {...common,diagnosis:{...output,questions:output.questions.map(q=>({...q,id:diagnosisQuestionId(state.id,q.text)}))},summary:output.summary};
}
export function combinedContext(job){
 const captures=job.stages.filter(s=>s.result&&s.context);if(!captures.length)outputError();const first=structuredClone(captures[0].context),sources=new Map(),texts=new Map();
 for(const stage of captures){const read=new Set(stage.result.evidence.sourceIds);for(const source of stage.context.manifest.sources.filter(s=>read.has(s.id))){const existing=sources.get(source.id);if(existing&&(existing.contentHash!==source.contentHash||existing.version!==source.version))outputError('Las capturas de la propuesta no son coherentes.');sources.set(source.id,structuredClone(source));}for(const source of stage.context.sources.filter(s=>read.has(s.id)))texts.set(source.id,structuredClone(source));}
 first.manifest={sources:[...sources.values()],retrievalOrder:[{scope:'case',status:'captured',sourceIds:[...sources.keys()]}]};first.manifest.hash=hash(first.manifest);first.sources=[...texts.values()];first.binding={...first.binding,manifestHash:first.manifest.hash};first.coverage={partial:captures.some(s=>s.result.coverage.partial)};return first;
}
export function ecosystemProposalDigest(proposal){return hash(Object.fromEntries(['id','summary','operations','sections','questions','sourceManifest','coverage','methodology','baseFunctionalHash'].map(k=>[k,proposal[k]])));}
function stageOperations(stage){
 const operations=structuredClone(stage.result?.operations||[]),keys=new Map(operations.filter(op=>op.key).map(op=>[op.key,'K-'+hash({stage:stage.id,key:op.key}).slice(0,24)]));
 for(const operation of operations){if(operation.key)operation.key=keys.get(operation.key);const reference=operation.value?.criterionRef;if(reference?.operationId&&keys.has(reference.operationId))reference.operationId=keys.get(reference.operationId);}
 return operations;
}
export function assembleEcosystemProposal(job,state,actor){
 const context=combinedContext(job),operations=job.stages.flatMap(stageOperations),sections=job.stages.flatMap(s=>s.result?.sections||[]),questions=job.stages.flatMap(s=>s.result?.diagnosis?.questions||[]);
 const summary='Propuesta del Ecosistema 360 para revisar por sección. Los cambios y decisiones requieren incorporación humana.';
 const citations=[...new Set(job.stages.flatMap(s=>(s.result?.citations||[]).map(c=>c.sourceId)))];
 const chatProposal=operations.length?validateProposal({summary,operations,citations},{state,actor,context,sessionId:job.id}):null;
 const uncertain=new Set(context.manifest.sources.filter(source=>['hypothesis','pending'].includes(source.basis)).map(source=>source.id));
 const publicOperations=(chatProposal?.operations||[]).map(op=>({...structuredClone(op),previousValue:structuredClone(op.targetId?state.functional[op.field].find(row=>row.id===op.targetId):state.functional[op.field]),basis:op.evidenceRefs.length&&!op.evidenceRefs.some(ref=>uncertain.has(ref))?'supported':'hypothesis'}));
 const fields=ECOSYSTEM_STAGES.flatMap(s=>s.fields),fieldCoverage=fields.map(field=>({field,status:publicOperations.some(op=>op.field===field)?'proposed':typeof state.functional[field]==='string'?state.functional[field].trim()?'existing':'missing':state.functional[field].length?'existing':'missing'}));
 const proposal={id:job.id,summary,operations:publicOperations,sections,questions,sourceManifest:structuredClone(context.manifest),coverage:{partial:context.coverage.partial,fieldCoverage},methodology:structuredClone(job.methodology),baseFunctionalHash:functionalHash(state),status:'pending-review'};
 proposal.proposalHash=ecosystemProposalDigest(proposal);return {proposal,chatProposal};
}
