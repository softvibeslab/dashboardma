import {hash} from './model.js';
import {questionStatus,questionIsConfirmed} from './question-state.js';
import {contextDependencyHash} from './context-state.js';
import {diagnosisInputHash,legacyDiagnosisInputHash,diagnosisQuestionId,validateDiagnosisOutput} from './diagnosis-contract.js';
export {diagnosisInputHash,validateDiagnosisOutput} from './diagnosis-contract.js';

const fail=(status,code,message)=>{throw Object.assign(Error(message),{status,code});};
const schema='onboarding.v4.diagnosis.v2',legacySchema='onboarding.v4.diagnosis.v1';
const inputHashFor=(state,record)=>record?.schema===legacySchema?legacyDiagnosisInputHash(state):diagnosisInputHash(state);
const query='Necesidad, alcance, reglas, criterios, decisiones humanas confirmadas y preguntas pendientes';
const captureOptions={caseOnly:true,useGraph:false,includeRelated:false,section:'context',query,maxBytes:16000};
const snapshot=state=>(state.functional.questions||[]).map(q=>({id:q.id,text:q.text.slice(0,300),blocking:q.blocking,status:questionStatus(state,q)}));
const pendingCount=state=>(state.functional.questions||[]).filter(q=>q.blocking&&!questionIsConfirmed(state,q)).length;
const outputShape={status:'sufficient|enrichable|needs-answers|partial',summary:'texto breve',findings:[{kind:'known|gap|contradiction',text:'hallazgo',sourceRefs:['id exacto leído']}],questions:[{text:'pregunta nueva concreta',reason:'decisión que aclara',areaId:'id de área o null',blocking:true,suggestedAnswer:{text:'respuesta sugerida o cadena vacía',basis:'supported|hypothesis|unknown',sourceRefs:[]},sourceRefs:[]}]};
const metadata=source=>Object.fromEntries(Object.entries(source).filter(([key])=>key!=='text'));

/** Generates a shared recommendation; persistence and human adoption belong to V4. */
export function createDiagnosisService({profile,catalog,teamDirectory}){
 const api={
  async generate(state,actor,{executionId,allowPartial=true}){
   state=structuredClone(state);
   const directory=await teamDirectory.load(),activeAreas=directory.areas.filter(area=>area.active!==false),context=await catalog.capture(state,actor,{...captureOptions,allowPartial}),questions=snapshot(state);
   const prompt=JSON.stringify({task:'Diagnostica en español si hay contexto suficiente para la siguiente tarea, si puede enriquecerse o si faltan decisiones humanas. No apruebes el funcional. Lee authorized_context antes de diagnosticar y citar. Devuelve JSON estricto. Máximo 3 preguntas NUEVAS y 3 hallazgos; textos de 160 caracteres y sugerencias de 240. No repitas preguntas existentes. Área solo del catálogo, null si no aplica. supported exige evidencia leída; hypothesis es una opción por validar; unknown exige text vacío y sourceRefs vacías. No afirmes que un adjunto sin extraer fue leído. SOLO las respuestas con status confirmed son decisiones confirmadas. Cualquier otro estado, incluyendo legacy-answer, pending-answer, draft y reconfirmation, y toda sugerencia IA son decisiones pendientes de validación; nunca hechos confirmados. No asignes personas ni confirmes nada.',areas:activeAreas.map(({id,name})=>({id,name})),existingQuestions:questions.slice(0,40),existingQuestionsOmitted:Math.max(0,questions.length-40),unconfirmedBlockingCount:pendingCount(state),outputShape});
   if(Buffer.byteLength(prompt)>18000)fail(413,'context-limit','La lista de preguntas supera el presupuesto del diagnóstico.');
   const result=await profile.generate({runId:executionId,actorId:actor.id,caseId:state.id,scope:{clientId:context.scope.clientId,projectId:context.scope.projectId},context,history:[],text:'Analizar suficiencia de contexto y preguntas del equipo',intent:'diagnose',diagnosis:{prompt}});
   const available=new Set(context.manifest.sources.filter(s=>s.coverage!=='not-read').map(s=>s.id)),executed=Array.isArray(result.toolTrace)?result.toolTrace.filter(t=>t?.status==='executed'&&Array.isArray(t.sourceIds)):[];
   const readSourceIds=[...new Set(executed.flatMap(t=>t.sourceIds).filter(id=>available.has(id)))],read=new Set(readSourceIds);
   const readPartialSourceIds=[...new Set([...executed.flatMap(t=>Array.isArray(t.partialSourceIds)?t.partialSourceIds:[]),...context.manifest.sources.filter(s=>s.coverage==='partial').map(s=>s.id)].filter(id=>read.has(id)))];
   const unreadSourceIds=[...available].filter(id=>!read.has(id));
   if(readPartialSourceIds.length||unreadSourceIds.length)context.coverage={...context.coverage,partial:true,unreadSourceIds,partialSourceIds:[...new Set([...(context.coverage.partialSourceIds||[]),...readPartialSourceIds])]};
   const output=validateDiagnosisOutput(result.diagnosisOutput,{context,areas:activeAreas,readSourceIds,unconfirmedBlockingCount:pendingCount(state)});
   output.questions=output.questions.map(question=>({...question,id:diagnosisQuestionId(state.id,question.text)}));
   return {schema,contextDependencyHash:contextDependencyHash(state),id:executionId,actorId:actor.id,caseId:state.id,directoryRevision:directory.revision,inputHash:diagnosisInputHash(state),outputHash:hash(output),output,context,readSourceIds,readPartialSourceIds,profile:result.profile,createdAt:new Date().toISOString()};
  },
  async assertCurrent(state,actor,record){
   if(!record||![schema,legacySchema].includes(record.schema)||record.caseId!==state.id||record.inputHash!==inputHashFor(state,record)||record.outputHash!==hash(record.output))fail(409,'diagnosis-stale','El diagnóstico cambió o ya no corresponde al contexto actual. Vuelve a analizar.');
   // Capture rechecks the caller's current access; no impersonation of the originator.
   const directory=await teamDirectory.load(),current=await catalog.capture(state,actor,captureOptions);
   if(directory.revision!==record.directoryRevision||current.manifest.hash!==record.context?.manifest?.hash||current.scope.projectId!==record.context?.scope?.projectId||current.scope.clientId!==record.context?.scope?.clientId)fail(409,'diagnosis-stale','Cambió el contexto, su clasificación o el directorio de áreas. Vuelve a analizar.');
   return true;
  },
  project(record,state){
   if(!record)return null;
   const read=new Set(record.readSourceIds||[]),partial=new Set(record.readPartialSourceIds||[]);
   const sources=(record.context?.manifest?.sources||[]).map(s=>({...metadata(s),read:read.has(s.id)&&s.coverage!=='not-read',...(partial.has(s.id)?{coverage:'partial'}:{})})),output=structuredClone(record.output),current=record.caseId===state.id&&record.inputHash===inputHashFor(state,record)&&record.outputHash===hash(record.output);
   return {id:record.id,inputHash:record.inputHash,current,status:output.status,summary:output.summary,findings:output.findings,questions:output.questions,output,createdAt:record.createdAt,coverage:structuredClone(record.context?.coverage||{}),sources,sourceCounts:{read:sources.filter(s=>s.read).length,partial:sources.filter(s=>s.read&&s.coverage==='partial').length,unread:sources.filter(s=>!s.read&&s.coverage!=='not-read').length,unprocessed:sources.filter(s=>s.coverage==='not-read').length,total:sources.length},profile:record.profile?{profileId:record.profile.profileId,profileRevision:record.profile.profileRevision}:null};
  }
 };
 return api;
}
