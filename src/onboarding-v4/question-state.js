import {contextProfileHash} from './context-profile-contract.js';
import {createHash} from 'node:crypto';
import {contextReferenceDependency} from './context-state.js';
import {ecosystemDetailDependency} from './ecosystem-details.js';
const canonical=value=>Array.isArray(value)?value.map(canonical):value&&typeof value==='object'?Object.fromEntries(Object.keys(value).sort().filter(k=>value[k]!==undefined).map(k=>[k,canonical(value[k])])):value;
export const questionDetail=(state,id)=>state.questionDetails&&Object.hasOwn(state.questionDetails,id)&&!state.questionDetails[id].coordinationOnly?state.questionDetails[id]:undefined;
export const questionValueHash=value=>createHash('sha256').update(JSON.stringify(canonical(value))).digest('hex');
export const normalizedQuestion=text=>String(text).normalize('NFKC').toLocaleLowerCase().replace(/[¿?¡!.,;:]+/g,' ').replace(/\s+/g,' ').trim();
export const stableQuestionId=(caseId,text)=>'Q-'+questionValueHash({caseId,text:normalizedQuestion(text)}).slice(0,24);
const logicalSource=ref=>String(ref).replace(/^AZ-(\d+)-r\d+:/,'azure:$1:').replace(/:comment-(\d+)-v\d+$/,':comment:$1');
function sourceContents(state){
 const values=new Map(),aliases=new Map();
 for(const source of state.sourceSnapshots||[]){
  const root=source.snapshot?.root;if(!root)continue;const whole='snapshot:'+root.id;aliases.set(source.id,whole);values.set(whole,questionValueHash(source.snapshot));
  for(const item of [root,...(source.snapshot.children||[]).filter(x=>x.fields)]){
   for(const key of values.keys())if(key.startsWith(`azure:${item.id}:`))values.delete(key);
   for(const [field,name]of [['System.Title','title'],['System.Description','description'],['Microsoft.VSTS.Common.AcceptanceCriteria','acceptanceCriteria']])values.set(`azure:${item.id}:${name}`,questionValueHash(String(item.fields?.[field]||'')));
   for(const comment of item.comments?.items||[])values.set(`azure:${item.id}:comment:${comment.id}`,questionValueHash(String(comment.text||'')));
   for(const [index,attachment]of (item.attachments||[]).entries())values.set(`azure:${item.id}:attachment-${index}`,questionValueHash(attachment.status==='extracted'?String(attachment.text||''):{name:attachment.name,status:attachment.status}));
  }
 }
 return {values,aliases};
}
/** Dependency identities use local field/source content, never global functional revisions. */
export function questionDependencies(state,sourceRefs=[]){
 const {values,aliases}=sourceContents(state),result=new Map(),prefix=`case.${state.id}.`;
 for(const ref of sourceRefs){
  if(typeof ref!=='string')continue;
  if(ref===prefix+'context-profile'){result.set('context-profile',{kind:'context-profile',sourceId:ref,contentHash:contextProfileHash(state)});}
  else if(ref.startsWith(prefix)){const field=ref.slice(prefix.length);if(field==='questions'||!Object.hasOwn(state.functional,field))continue;result.set('field:'+field,{kind:'field',field,contentHash:questionValueHash(state.functional[field])});}
  else if(ecosystemDetailDependency(state,ref)){const dependency=ecosystemDetailDependency(state,ref);result.set(dependency.sourceId,dependency);}
  else if(contextReferenceDependency(state,ref)){const dependency=contextReferenceDependency(state,ref);result.set(dependency.sourceId,dependency);}
  else{const sourceId=aliases.get(ref)||logicalSource(ref);if(values.has(sourceId))result.set('source:'+sourceId,{kind:'source',sourceId,locator:ref,contentHash:values.get(sourceId)});}
 }
 return [...result.values()];
}
function dependencyHash(state,dependency){
 if(dependency.kind==='context-profile')return contextProfileHash(state);
 if(dependency.kind==='ecosystem-detail')return ecosystemDetailDependency(state,dependency.sourceId)?.contentHash||null;
 if(dependency.kind==='context-source')return contextReferenceDependency(state,dependency.locator||dependency.sourceId)?.contentHash||null;
 if(dependency.kind==='field')return Object.hasOwn(state.functional,dependency.field)&&dependency.field!=='questions'?questionValueHash(state.functional[dependency.field]):null;
 return sourceContents(state).values.get(dependency.sourceId)||null;
}
export const questionContentHash=q=>questionValueHash({text:q.text,blocking:q.blocking,ownerId:q.ownerId});
export const questionAnswerHash=q=>questionValueHash({answer:q.answer,rationale:q.rationale});
export function questionIsConfirmed(state,question){
 const d=questionDetail(state,question.id),c=d?.confirmation;
 return Boolean(c&&!c.invalidatedAt&&question.ownerId===c.actorId&&question.answer?.trim()&&question.rationale?.trim()&&c.questionVersion===d.questionVersion&&c.decisionVersion===d.decisionVersion&&c.questionHash===questionContentHash(question)&&c.answerHash===questionAnswerHash(question)&&(c.dependencies||[]).every(dep=>dep.contentHash===dependencyHash(state,dep)));
}
export function questionStatus(state,question){
 const d=questionDetail(state,question.id);if(!d)return question.answer?.trim()?'legacy-answer':question.ownerId?'pending-answer':'pending-assignment';
 if(!question.ownerId)return 'pending-assignment';if(questionIsConfirmed(state,question))return 'confirmed';if(d.confirmation)return 'reconfirmation';if(d.draft)return 'draft';return question.answer?.trim()?'legacy-answer':'pending-answer';
}
export function questionBindingHash(state){
 const records=(state.functional?.questions||[]).filter(q=>questionDetail(state,q.id)).map(q=>{const d=state.questionDetails[q.id];return {id:q.id,areaId:d.areaId||'',questionVersion:d.questionVersion,decisionVersion:d.decisionVersion,confirmation:d.confirmation||null};});
 return records.length?questionValueHash(records):undefined;
}
export function invalidateQuestion(detail,reason,at){
 if(detail.confirmation&&!detail.confirmation.invalidatedAt){detail.history||=[];if(detail.history.length>=100)throw Object.assign(Error('La pregunta alcanzó el límite de historial.'),{status:409,code:'question-history-full'});detail.history.push({type:'confirmation-invalidated',reason,at,confirmation:structuredClone(detail.confirmation)});detail.confirmation={...detail.confirmation,invalidatedAt:at,reason};}
}
/** Called by the existing domain before committing edits/imports; prevents A→B→A revival. */
export function syncQuestionChanges(before,next,at){
 for(const [id,detail]of Object.entries(next.questionDetails||{})){
  if(detail.coordinationOnly)continue;
  const old=before.functional.questions.find(q=>q.id===id),current=next.functional.questions.find(q=>q.id===id);
  const changed=!old||!current||questionContentHash(old)!==questionContentHash(current)||questionAnswerHash(old)!==questionAnswerHash(current);
  const dependencies=detail.confirmation?.dependencies||detail.dependencies||[];
  const profileChanged=contextProfileHash(before)!==contextProfileHash(next);
  const sourceChanged=profileChanged||dependencies.some(d=>dependencyHash(before,d)!==dependencyHash(next,d));
  if(changed||sourceChanged){detail.questionVersion=(detail.questionVersion||1)+1;invalidateQuestion(detail,changed?'Cambió la pregunta, su responsable o respuesta.':profileChanged?'Cambió el contexto de negocio del requerimiento.':'Cambió una fuente utilizada en la respuesta.',at);}
 }
 return next;
}

export const questionCoordination=(state,id)=>state.questionDetails?.[id]?.coordination||null;
export function questionDueStatus(state,question,{now=Date.now(),upcomingMs=86400000}={}){
 if(questionIsConfirmed(state,question))return 'completed';
 const due=Date.parse(questionCoordination(state,question.id)?.dueAt);if(!Number.isFinite(due))return 'undated';
 return due<=now?'overdue':due-now<=upcomingMs?'due-soon':'scheduled';
}
