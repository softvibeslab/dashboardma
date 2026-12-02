import {hash,functionalHash} from './model.js';
import {contextSourceRecords,getContextSelection,contextDependencyHash} from './context-state.js';
import {questionIsConfirmed,questionDetail,normalizedQuestion} from './question-state.js';
import {metadata} from './ecosystem-methodology.js';
const list=value=>Array.isArray(value)?value:[];
const filled=value=>typeof value==='string'&&Boolean(value.trim());
const hasValues=value=>list(value).some(filled);
export function contextReviewHash(state){
 const manual=!state.sourceSnapshots?.length;
 const sequence=[...list(state.history).map(h=>h.functional).filter(Boolean),state.functional].map(f=>hash({title:f.title,need:f.need}));
 const changes=sequence.filter((value,i)=>i===0||value!==sequence[i-1]).length;
 return hash({context:contextDependencyHash(state),...(manual?{manual:{title:state.functional.title,need:state.functional.need,changes}}:{})});
}
export function currentContextReview(state){const r=state.ecosystemCheckpoints?.contextReview;return Boolean(r?.actorId&&filled(r.rationale)&&r.contextHash===contextReviewHash(state));}
export function detailCurrent(state,detail,method=metadata()){
 if(!detail)return false;
 return detail.contextDependencyHash===contextDependencyHash(state)&&detail.methodology?.bundleHash===method.bundleHash&&list(detail.fieldDependencies).every(binding=>Object.hasOwn(state.functional,binding.field)&&hash(state.functional[binding.field])===binding.hash)&&['supported','hypothesis'].includes(detail.basis)&&filled(detail.text);
}
export function functionalRequirements(state,method=metadata()){
 const f=state.functional,items=[];
 const add=(id,label,done,target,extra={})=>items.push({id,label,status:done?'complete':'pending',blocking:true,reason:done?'Registrado en la ficha.':'Completa este requisito.',dependsOn:[],target,ownerId:state.assignments?.functionalOwnerId||null,areaId:null,...extra});
 for(const [field,label]of [['title','Título'],['initiative','Iniciativa o contexto'],['need','Necesidad y resultado esperado'],['inScope','Qué incluye'],['outOfScope','Fuera de alcance'],['actors','Personas y actores'],['processSteps','Proceso de negocio']])add('functional.'+field,label,Array.isArray(f[field])?hasValues(f[field]):filled(f[field]),{tab:'functional',field});
 for(const [field,label]of [['businessRules','Reglas de negocio'],['preconditions','Precondiciones'],['dependencies','Dependencias'],['wireframes','Maquetas y referencias']]){
  const declaration=state.sectionDeclarations?.[field],na=!hasValues(f[field])&&declaration?.status==='not-applicable'&&filled(declaration.rationale);
  add('functional.'+field,label,hasValues(f[field]),{tab:'functional',field},na?{status:'not-applicable',blocking:false,reason:declaration.rationale}:{});
 }
 add('functional.criteria','Criterios verificables',f.criteria.length>0&&f.criteria.every(c=>filled(c.text)&&filled(c.expectedOutcome)),{tab:'functional',field:'criteria'});
 const validScenario=s=>filled(s.preconditions)&&hasValues(s.steps)&&filled(s.expectedResult)&&filled(s.testData)&&s.status==='planned';
 if(!f.criteria.length)add('functional.scenarios','Escenarios vinculados y datos de prueba',false,{tab:'functional',field:'scenarios'},{dependsOn:['functional.criteria']});
 for(const c of f.criteria)add('functional.scenario.'+c.id,'Escenario y datos para '+c.id,f.scenarios.some(s=>s.criterionId===c.id&&validScenario(s)),{tab:'functional',field:'scenarios'},{dependsOn:['functional.criteria']});
 for(const [id,label]of [['non-functional','Requisitos no funcionales'],['security','Seguridad y privacidad'],['risks','Riesgos y dependencias']]){
  const d=list(state.ecosystem?.acceptedDetails).findLast(d=>d.id===id);
  const current=detailCurrent(state,d,method);
  add('functional.detail.'+id,label,current,{tab:'functional',action:'enrich'},{reason:d&&!current?'El detalle necesita información o revisar sus fuentes.':d?'Detalle incorporado por una persona.':'Incorpora el detalle del ecosistema o completa las decisiones que lo sustentan.'});
 }
 return items;
}
export function buildStageProgress(state,view={}){
 const requirements=[],f=state.functional,owner=state.assignments?.functionalOwnerId||null;
 const add=(stage,id,label,complete,target,extra={})=>{const item={id,label,status:complete?'complete':'pending',blocking:true,reason:complete?'Verificado en datos guardados.':'Pendiente de completar.',dependsOn:[],target,ownerId:owner,areaId:null,...extra};requirements.push({stage,...item});return item;};
 const reviewed=currentContextReview(state),selected=getContextSelection(state).selectedSourceIds,sources=contextSourceRecords(state),chosen=sources.filter(s=>selected.includes(s.id));
 const manual=!state.sourceSnapshots?.length;
 add('context','context.origin',manual?'Necesidad inicial registrada':'Fuente de Azure identificada',manual?filled(f.title)&&filled(f.need):Boolean(state.sourceSnapshots.at(-1)?.snapshot?.root),{tab:'context'});
 add('context','context.selection','Fuentes seleccionadas',manual&&selected.length===0||selected.length>0&&chosen.length===selected.length,{tab:'context'});
 const unavailable=chosen.filter(s=>s.status!=='ready'||s.coverage?.partial||s.coverage==='not-read');
 add('context','context.sources','Lectura y límites de las fuentes',chosen.length===selected.length&&(unavailable.length===0||reviewed),{tab:'context',action:'context-review'},{reason:unavailable.length?`${unavailable.length} fuentes con lectura parcial o no disponible${reviewed?'; límite revisado explícitamente.':'; revisa los límites antes de continuar.'}`:'Las fuentes seleccionadas están procesadas.'});
 add('context','context.review','Contexto revisado',reviewed,{tab:'context',action:'context-review'},{reason:reviewed?'Revisión humana vigente.':'Revisa las fuentes y registra sus límites.'});
 for(const item of functionalRequirements(state))requirements.push({stage:'functional',...item});
 const questions=f.questions,analysis=view.questionWorkspace?.analysis;
 if(questions.length){
  for(const q of questions){const d=questionDetail(state,q.id);add('questions','question.'+q.id,q.text,questionIsConfirmed(state,q),{tab:'questions',questionId:q.id},{blocking:q.blocking,ownerId:q.ownerId||null,areaId:d?.areaId||null,reason:questionIsConfirmed(state,q)?'Respuesta humana confirmada vigente.':!q.ownerId?'Asigna una persona del área.':'Falta respuesta y fundamento confirmados.'});}
 }
 if(analysis){if(!questions.length||!analysis.current)add('questions','questions.analysis','Análisis de preguntas vigente',analysis.current===true,{tab:'questions',action:'analyze'},{reason:analysis.current?'Análisis vigente.':'Las fuentes cambiaron; vuelve a analizar las preguntas.'});if(analysis.current)for(const q of analysis.questions||[])if(!questions.some(saved=>normalizedQuestion(saved.text)===normalizedQuestion(q.text)))add('questions','questions.proposed.'+q.id,q.text,false,{tab:'questions',action:'analyze'},{blocking:q.blocking,areaId:q.areaId||null,reason:'Revisa e incorpora o resuelve la pregunta propuesta.'});}
 const identities=list(view.identities),configured=(id,roles)=>identities.some(p=>p.id===id&&(!roles||roles.some(r=>p.roles?.includes(r))));
 const independent=Boolean(state.assignments?.functionalApproverId&&![owner,state.functionalAuthorId].includes(state.assignments.functionalApproverId)&&configured(state.assignments.functionalApproverId,['reviewer']));
 add('review','review.assignments','Responsables y aprobación independiente',configured(owner,['editor'])&&independent,{tab:'review',action:'assign'});
 const pendingFunctional=requirements.filter(r=>r.stage==='functional'&&r.status==='pending').map(r=>r.id),pendingQuestions=requirements.filter(r=>r.stage==='questions'&&r.blocking&&r.status!=='complete').map(r=>r.id);
 add('review','review.submitted','Ficha enviada a revisión',['in-review','accepted'].includes(state.workflowState),{tab:'review',action:'review'},{dependsOn:[...pendingQuestions,...pendingFunctional,'review.assignments']});
 add('review','review.criteria','Criterios revisados favorablemente',f.criteria.length>0&&Array.isArray(view.reviewBlockers)&&view.reviewBlockers.length===0,{tab:'review',action:'review'},{dependsOn:['review.submitted']});
 const unresolved=list(state.comments).filter(c=>!c.resolvedAt&&!c.resolution&&!(list(state.commentResolutions).some(r=>r.commentId===c.id)));
 add('review','review.comments','Observaciones de revisión resueltas',unresolved.length===0,{tab:'review',action:'review'},{reason:unresolved.length?`${unresolved.length} observaciones pendientes.`:'No hay observaciones pendientes.'});
 const domainAccepted=state.workflowState==='accepted'&&view.permissions?.canHandoff===true || state.workflowState==='accepted'&&independent&&view.blockers?.length===0&&view.reviewBlockers?.length===0&&state.functionalDecisions?.some(d=>d.actor===state.assignments.functionalApproverId&&d.decision==='accept'&&d.functionalHash===functionalHash(state));
 const accepted=Boolean(domainAccepted&&!pendingFunctional.length&&!pendingQuestions.length);
 add('review','review.acceptance','Aceptación funcional vigente',Boolean(accepted),{tab:'review',action:'review'},{ownerId:state.assignments?.functionalApproverId||null,dependsOn:['review.criteria','review.comments',...pendingQuestions,...pendingFunctional]});
 add('delivery','delivery.accepted','Funcional aceptado para el relevo',Boolean(accepted),{tab:'review',action:'review'},{dependsOn:['review.acceptance']});
 const handoff=list(state.handoffs).findLast(h=>h.functionalRevision===state.functionalVersion&&h.functionalHash===functionalHash(state));
 add('delivery','delivery.handoff','Paquete de entrega vigente',Boolean(accepted&&handoff),{tab:'delivery',action:'handoff'},{dependsOn:['delivery.accepted']});
 const closure=state.ecosystemCheckpoints?.closure;
 add('delivery','delivery.relay','Responsable y pendientes del relevo',Boolean(closure&&filled(closure.handoff)&&filled(closure.remaining)&&closure.functionalHash===functionalHash(state)),{tab:'delivery',action:'checkpoints',checkpointId:'cp5'},{dependsOn:['delivery.accepted'],reason:'Registra quién recibe y los pendientes del relevo; el cierre CP5 conserva su validación independiente.'});
 const map=new Map(requirements.map(r=>[r.id,r]));
 for(const r of requirements)if(r.status==='pending'&&r.dependsOn.some(id=>map.has(id)&&!['complete','not-applicable'].includes(map.get(id).status)))r.status='blocked';
 const stages=[['context','Contexto'],['functional','Funcional'],['questions','Preguntas'],['review','Revisión'],['delivery','Entrega']].map(([id,label])=>{
  const items=requirements.filter(r=>r.stage===id).map(({stage,...r})=>r),applicable=items.filter(r=>r.status!=='not-applicable'),completed=applicable.filter(r=>r.status==='complete').length,total=applicable.length;
  const blockers=applicable.filter(r=>r.blocking&&r.status!=='complete');return {id,label,percent:total?Math.floor(100*completed/total):null,completed,total,status:!total?'pending':completed===total?'complete':blockers.some(r=>r.status==='blocked')?'blocked':'in-progress',requirements:items,blockers,nextAction:items.find(r=>r.status==='pending')||blockers[0]||(id==='questions'&&!total?{id:'questions.analysis',label:'Analizar preguntas y decisiones pendientes',status:'pending',blocking:false,reason:'Aún no se ha evaluado esta etapa.',dependsOn:[],target:{tab:'questions',action:'analyze'},ownerId:owner,areaId:null}:null)};
 });
 const pending=r=>r&&!['complete','not-applicable'].includes(r.status);
 const pathFor=(id,seen=new Set())=>{const node=map.get(id);if(!pending(node)||seen.has(id))return [];seen.add(id);for(const dep of node.dependsOn){const path=pathFor(dep,seen);if(path.length)return [...path,node];}return [node];};
 const contextPending=stages[0].requirements.find(pending),sink=contextPending?.id||'delivery.handoff';
 const criticalPath=pathFor(sink).map(({stage,...r})=>r),first=criticalPath[0]||stages.map(s=>s.nextAction).find(Boolean)||null;
 return {schema:'onboarding.v4.stage-progress.v1',stages,criticalPath,nextAction:first};
}
