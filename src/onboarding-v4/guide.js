// Guía «Tu siguiente paso» (historia work/stories/2026-12-02-onboarding-v4-guia-inicio.md).
// Reglas puras y deterministas: el modelo de IA no decide ni ejecuta acciones (F1/F2).
import {questionStatus,questionCoordination,questionDueStatus} from './question-state.js';

const PRIORITY=['areas','question','criterion','decision','owned','proposal'];
const COUNT_KEY={areas:'areas',question:'blockingQuestions',criterion:'criteriaToReview',decision:'decisions',owned:'ownedWithBlockers',proposal:'proposals'};
export const MAX_SUGGESTIONS=5;

/** BR-01: prioridad fija por tipo y, dentro de cada tipo, lo más reciente primero. */
export function buildGuide({needsAreas=false,items=[]}={}){
 const all=[...(needsAreas?[{type:'areas',caseId:null,caseTitle:null,tab:null,text:'Configura tus áreas para ver primero lo que te toca.',at:''}]:[]),...items];
 for(const entry of all)if(!PRIORITY.includes(entry.type))throw Error('Tipo de pendiente desconocido: '+entry.type);
 const counts=Object.fromEntries(Object.values(COUNT_KEY).map(key=>[key,0]));
 for(const entry of all)counts[COUNT_KEY[entry.type]]++;
 counts.total=all.length;
 const dueRank=x=>({'overdue':0,'due-soon':1,undated:2,scheduled:3}[x.dueStatus]??2);
 const suggestions=[...all].sort((a,b)=>PRIORITY.indexOf(a.type)-PRIORITY.indexOf(b.type)||(a.type==='question'&&b.type==='question'?(dueRank(a)-dueRank(b)):0)||String(b.at).localeCompare(String(a.at))||String(a.caseId).localeCompare(String(b.caseId))).slice(0,MAX_SUGGESTIONS);
 return {counts,suggestions,idle:all.length===0};
}

/** Hechos de un expediente para el actor (BR-02: el llamador ya filtró por rol). */
export function caseFacts(view,actor,{now=Date.now()}={}){
 const c=view.case,items=[],at=c.updatedAt||'',base={caseId:c.id,caseTitle:c.functional?.title||'Sin título',at};
 // Pendiente = sin respuesta, borrador o reconfirmación; «legacy-answer» V4 la acepta como respondida.
 const needsReview=q=>(c.questionDetails?.[q.id]?.responseProposals||[]).some(p=>p.status==='pending-review');
 const blocking=c.functional.questions.filter(q=>q.ownerId===actor.id&&(needsReview(q)||(q.blocking||questionCoordination(c,q.id)?.dueAt)&&['pending-answer','draft','reconfirmation'].includes(questionStatus(c,q))));
 for(const q of blocking)items.push({...base,type:'question',tab:'questions',questionId:q.id,ownerId:q.ownerId,dueAt:questionCoordination(c,q.id)?.dueAt||null,dueStatus:questionDueStatus(c,q,{now}),notifications:Object.fromEntries(['email','teams'].map(channel=>{const row=(c.questionNotificationOutbox||[]).findLast(r=>r.questionId===q.id&&r.channel===channel);return [channel,{status:row?.status||'pending-config',lastAttemptAt:row?.attemptedAt||null}];})),reviewPending:needsReview(q),text:needsReview(q)?'Aportación por revisar':q.blocking?'1 pregunta bloqueante por responder':'Pregunta por responder'});
 const reviewable=new Set(view.permissions?.reviewCriteria||[]);
 const pending=c.functional.criteria.filter(cr=>reviewable.has(cr.id)&&c.workflowState==='in-review'&&!(c.criterionReviews||[]).some(r=>r.criterionId===cr.id&&r.criterionVersion===cr.criterionVersion&&r.subjectHash===view.criterionHashes?.[cr.id]));
 if(pending.length)items.push({...base,type:'criterion',tab:'review',text:pending.length===1?`Revisa el criterio ${pending[0].id}`:`Revisa ${pending.length} criterios`});
 if(view.permissions?.canDecideFunctional&&c.workflowState==='in-review')items.push({...base,type:'decision',tab:'review',text:'Acepta o devuelve la versión funcional'});
 if(c.assignments?.functionalOwnerId===actor.id&&(view.blockers?.length||0)>0&&c.workflowState!=='accepted')items.push({...base,type:'owned',tab:'functional',text:view.nextActions?.[0]||'Completa lo pendiente para avanzar'});
 return items;
}

/** BR-03: id numérico, link de work item del proyecto configurado, o título (2–120). */
export function parseAzureInput(input,{organization='',project=''}={}){
 if(typeof input!=='string')return {kind:'invalid'};
 const value=input.trim();
 if(!value||value.length>120)return {kind:'invalid'};
 if(/^[0-9]+$/.test(value)){const id=Number(value);return Number.isSafeInteger(id)&&id>0?{kind:'id',id}:{kind:'invalid'};}
 let url=null;try{if(/^https?:\/\//i.test(value))url=new URL(value);}catch{}
 if(url){
  const parts=url.pathname.split('/').filter(Boolean).map(p=>{try{return decodeURIComponent(p);}catch{return p;}});
  const host=url.hostname.toLowerCase(),same=(a,b)=>String(a).toLowerCase()===String(b).toLowerCase();
  let org=null,rest=null;
  if(host==='dev.azure.com'){org=parts[0];rest=parts.slice(1);}
  else if(host.endsWith('.visualstudio.com')){org=host.slice(0,-'.visualstudio.com'.length);rest=parts;}
  if(org!==null&&rest.length>=4&&rest[1]==='_workitems'&&rest[2]==='edit'&&/^[0-9]+$/.test(rest[3])){
   if(!same(org,organization)||!same(rest[0],project))return {kind:'foreign'};
   const id=Number(rest[3]);return Number.isSafeInteger(id)&&id>0?{kind:'link',id}:{kind:'invalid'};
  }
 }
 return value.length>=2?{kind:'title',query:value}:{kind:'invalid'};
}

/** BR-04: solo confirmaciones explícitas y completas. */
export function isImportCommand(text){
 if(typeof text!=='string')return false;
 const value=text.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[.!¡]+/g,'').trim();
 return ['importar','importa','si'].includes(value);
}

/** BR-07: ventana deslizante por actor. */
export function createRateLimiter({limit=10,windowMs=60000,now=()=>Date.now()}={}){
 const hits=new Map();
 return {allow(actorId){const t=now(),recent=(hits.get(actorId)||[]).filter(x=>t-x<windowMs);if(recent.length>=limit){hits.set(actorId,recent);return false;}recent.push(t);hits.set(actorId,recent);return true;}};
}
