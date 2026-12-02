import {hash,functionalHash} from './model.js';
import {contextDependencyHash} from './context-state.js';
import {questionBindingHash,normalizedQuestion} from './question-state.js';

const fail=()=>{throw Object.assign(Error('Hermes no devolvió un diagnóstico válido.'),{status:502,code:'invalid-output'});};
const exact=(value,keys)=>{if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).sort().join(',')!==keys.slice().sort().join(','))fail();};
const text=(value,max=600,{empty=false}={})=>{if(typeof value!=='string'||value.length>max||!empty&&!value.trim())fail();return value;};
export const normalizedQuestionText=normalizedQuestion;
export const diagnosisQuestionId=(caseId,text)=>'DQ-'+hash({caseId,text:normalizedQuestionText(text)}).slice(0,20);
/** Operational revisions, jobs, draft answers and suggestions are not decision input. */
export const legacyDiagnosisInputHash=state=>hash({functionalHash:functionalHash(state),questionBinding:questionBindingHash(state)});
export const diagnosisInputHash=state=>hash({version:2,functionalHash:functionalHash(state),questionBinding:questionBindingHash(state),contextDependencyHash:contextDependencyHash(state)});

export function validateDiagnosisOutput(value,{context,areas=[],readSourceIds=[],unconfirmedBlockingCount=0}={}){
 exact(value,['status','summary','findings','questions']);
 if(!['sufficient','enrichable','needs-answers','partial'].includes(value.status)||Buffer.byteLength(JSON.stringify(value))>32000)fail();
 text(value.summary,800);
 if(!Array.isArray(value.findings)||value.findings.length>6||!Array.isArray(value.questions)||value.questions.length>4)fail();
 const visible=new Set((context?.manifest?.sources||[]).filter(s=>s.coverage!=='not-read').map(s=>s.id)),read=new Set(readSourceIds),areaIds=new Set(areas.filter(a=>a.active!==false).map(a=>a.id));
 const uncertain=new Set((context?.manifest?.sources||[]).filter(s=>['hypothesis','pending'].includes(s.basis)).map(s=>s.id));
 if(![...read].some(id=>visible.has(id)))fail();
 const refs=(value,{required=false,confirmed=false}={})=>{if(!Array.isArray(value)||value.length>8||required&&!value.length||new Set(value).size!==value.length||value.some(ref=>typeof ref!=='string'||!visible.has(ref)||!read.has(ref)||confirmed&&uncertain.has(ref)))fail();};
 for(const finding of value.findings){exact(finding,['kind','text','sourceRefs']);if(!['known','gap','contradiction'].includes(finding.kind))fail();text(finding.text);refs(finding.sourceRefs,{required:finding.kind!=='gap',confirmed:finding.kind==='known'});}
 const seen=new Set();
 for(const question of value.questions){
  exact(question,['text','reason','areaId','blocking','suggestedAnswer','sourceRefs']);text(question.text);text(question.reason);if(question.areaId!==null&&!areaIds.has(question.areaId)||typeof question.blocking!=='boolean')fail();
  const normalized=normalizedQuestionText(question.text);if(!normalized||seen.has(normalized))fail();seen.add(normalized);refs(question.sourceRefs);
  const answer=question.suggestedAnswer;exact(answer,['text','basis','sourceRefs']);if(!['supported','hypothesis','unknown'].includes(answer.basis))fail();
  text(answer.text,1000,{empty:answer.basis==='unknown'});refs(answer.sourceRefs,{required:answer.basis==='supported',confirmed:answer.basis==='supported'});
  if(answer.basis==='unknown'&&(answer.text!==''||answer.sourceRefs.length))fail();
 }
 const output=structuredClone(value);
 if(context?.coverage?.partial===true||(context?.manifest?.sources||[]).some(s=>s.coverage==='not-read')||[...visible].some(id=>!read.has(id)))output.status='partial';
 else if(unconfirmedBlockingCount>0||output.questions.some(q=>q.blocking))output.status='needs-answers';
 return output;
}
