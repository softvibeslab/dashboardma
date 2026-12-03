import {randomUUID} from 'node:crypto';
import {hash,functionalHash,caseView,fail} from './model.js';
import {contextSourceRecords,getContextSelection,contextDependencyHash} from './context-state.js';
import {questionIsConfirmed} from './question-state.js';
import {contextReviewHash,currentContextReview,functionalRequirements,detailCurrent} from './stage-progress.js';
import {metadata,storySectionDefinitions} from './ecosystem-methodology.js';
const array=v=>Array.isArray(v)?v:[];
const present=v=>typeof v==='string'&&Boolean(v.trim());
const clone=v=>structuredClone(v);
const forbidden=()=>fail(403,'forbidden','Esta acción requiere el responsable autorizado e independiente.');
const bad=message=>fail(400,'invalid-input',message);
const ids=['cp0','cp1','cp2','cp3','cp4','cp5'];
const titles=['Intake · Contexto inicial','SRS · Problema y necesidades','SPEC · Especificación','Plan de implementación','Validación y TRUST 5','Cierre y entrega'];
const listText=value=>array(value).map(x=>'- '+(typeof x==='string'?x:JSON.stringify(x))).join('\n')||'Pendiente';
function fieldText(state,field){
 const value=state.functional[field];if(!Array.isArray(value))return value||'Pendiente';
 const declaration=state.sectionDeclarations?.[field];
 if(!value.some(present)&&declaration?.status==='not-applicable'&&present(declaration.rationale))return `No aplica: ${declaration.rationale}`;
 return listText(value);
}
const credentialParameters=new Set(['access_token','id_token','refresh_token','token','auth','authorization','api_key','apikey','password','secret','client_secret','signature','sig','code']);
function hasCredentialParameters(url){return [...url.searchParams.keys(),...new URLSearchParams(url.hash.slice(1)).keys()].some(key=>credentialParameters.has(key.toLowerCase()));}
const item=(id,label,done,target,reason='')=>({id,label,status:done?'complete':'pending',blocking:true,reason:reason||(done?'Registrado y vigente.':'Pendiente de completar.'),dependsOn:[],target,ownerId:null,areaId:null});
function detail(state,id){return array(state.ecosystem?.acceptedDetails).findLast(d=>d.id===id);}
function detailText(state,id,method){const d=detail(state,id);return d?`${d.text}\n\nBase: ${d.basis}. ${detailCurrent(state,d,method)?'Incorporado por una persona.':'Pendiente de información o actualización.'}\nFuentes: ${array(d.sourceRefs).join(', ')||'Sin referencia adicional'}`:'Pendiente de enriquecer y revisar.';}
function relevantEpoch(state,fields){const values=[...array(state.history).map(h=>h.functional).filter(Boolean),state.functional].map(f=>hash(Object.fromEntries(fields.map(k=>[k,f[k]]))));return values.filter((v,i)=>i===0||v!==values[i-1]).length;}
function normalizedTechnical(s){const t=s.ecosystemCheckpoints?.technical;return t&&t.functionalHash===functionalHash(s)&&t.contextHash===contextDependencyHash(s)?t:null;}
function independent(s,actor){return actor?.authenticated&&actor.id===s.assignments.functionalApproverId&&actor.roles?.includes('reviewer')&&![s.assignments.functionalOwnerId,s.functionalAuthorId].includes(actor.id);}
function sources(s){const selection=getContextSelection(s);return contextSourceRecords(s).filter(x=>selection.selectedSourceIds.includes(x.id)).map(({id,version,name,status,coverage,contentHash})=>({id,version,name,status,coverage,contentHash}));}
function currentEvidence(s,cp3Hash){const values=array(s.ecosystemCheckpoints?.evidence).filter(e=>e.cp3Hash===cp3Hash&&e.functionalHash===functionalHash(s));return [...new Map(values.map(e=>[e.kind+':'+e.reference,e])).values()];}
export function projectCheckpoints(state,view={},method=metadata()){
 const f=state.functional,data=state.ecosystemCheckpoints||{},result=[],functional=functionalRequirements(state,method),contextOk=currentContextReview(state);
 const detailKeys=['non-functional','security','risks','data-contracts','test-strategy'];
 for(const [index,id]of ids.entries()){
  const previous=result[index-1],requirements=[],fields=index===0?['title','need','inScope','outOfScope']:index===1?['title','initiative','need','inScope','outOfScope','actors','processSteps']:Object.keys(f);
  const basis={schema:'onboarding.v4.checkpoint.v1',id,methodology:method.bundleHash,contextHash:contextDependencyHash(state),functional: Object.fromEntries(fields.map(k=>[k,f[k]])),epoch:relevantEpoch(state,fields)};
  if(previous){basis.previousArtifactHash=previous.artifactHash;basis.previousDecision=previous.status==='approved'?previous.decision?.id||null:null;requirements.push(item(id+'.previous',`${previous.id.toUpperCase()} aprobado`,previous.status==='approved',{tab:'review',action:'checkpoints',checkpointId:previous.id}));}
  let body='';
  if(id==='cp0'){
   basis.contextReview=data.contextReview||null;basis.sources=sources(state);
   requirements.push(item('cp0.context','Fuentes y límites revisados',contextOk,{tab:'context',action:'context-review'}),item('cp0.owner','Responsable del requerimiento',Boolean(state.assignments?.functionalOwnerId),{tab:'context',action:'assign'}),item('cp0.need','Solicitud y necesidad inicial',present(f.title)&&present(f.need),{tab:'functional',field:'need'}));
   body=`## Solicitud\n${f.title}\n\n${f.need||'Pendiente'}\n\n## Fuentes y versiones\n${listText(basis.sources)}\n\n## Límites y revisión\n${contextOk?data.contextReview.rationale:'Pendiente de revisión humana'}\n\n## Alcance inicial\n${listText(f.inScope)}\n\n## Exclusiones\n${listText(f.outOfScope)}\n\n## Preguntas abiertas\n${listText(f.questions.filter(q=>!questionIsConfirmed(state,q)).map(q=>q.text))}`;
  }else if(id==='cp1'){
   basis.details=['facts','risks','summary'].map(k=>detail(state,k)||null);
   for(const field of ['need','actors','inScope','outOfScope','processSteps'])requirements.push(...functional.filter(r=>r.id==='functional.'+field));
   body=`## Problema y necesidades\n${f.need||'Pendiente'}\n\n## Usuarios\n${listText(f.actors)}\n\n## Alcance\n${listText(f.inScope)}\n\n## Fuera de alcance\n${listText(f.outOfScope)}\n\n## Flujo\n${listText(f.processSteps)}\n\n## Hechos y supuestos\n${detailText(state,'facts',method)}\n\n## Riesgos\n${detailText(state,'risks',method)}\n\n## Trazabilidad\n${traceability(state)}`;
  }else if(id==='cp2'){
   basis.functionalHash=functionalHash(state);basis.details=detailKeys.map(k=>detail(state,k)||null);basis.functionalDecision=state.functionalDecisions?.findLast(d=>d.functionalHash===functionalHash(state))||null;
   requirements.push(...functional);
   for(const key of ['data-contracts','test-strategy'])requirements.push(item('cp2.'+key,key==='data-contracts'?'Datos y contratos revisados':'Estrategia de pruebas',detailCurrent(state,detail(state,key),method),{tab:'functional',action:'enrich'}));
   requirements.push(item('cp2.questions','Decisiones bloqueantes confirmadas',f.questions.filter(q=>q.blocking).every(q=>questionIsConfirmed(state,q)),{tab:'questions'}));
   const accepted=view.case?.workflowState==='accepted'&&view.blockers?.length===0&&view.reviewBlockers?.length===0&&state.functionalDecisions?.some(d=>d.actor===state.assignments.functionalApproverId&&d.decision==='accept'&&d.functionalHash===functionalHash(state));
   requirements.push(item('cp2.acceptance','Aceptación funcional independiente vigente',Boolean(accepted),{tab:'review',action:'review'}));
   body=`## Requisitos y alcance\n${listText(f.inScope)}\n\n## Reglas\n${fieldText(state,'businessRules')}\n\n## Criterios verificables\n${listText(f.criteria.map(c=>`${c.id}: ${c.text}; resultado: ${c.expectedOutcome}`))}\n\n## Plan de pruebas y datos\n${scenarioText(state)}\n\n## Requisitos no funcionales\n${detailText(state,'non-functional',method)}\n\n## Seguridad\n${detailText(state,'security',method)}\n\n## Datos y contratos\n${detailText(state,'data-contracts',method)}\n\n## RACI y responsabilidades\nResponsable funcional: ${state.assignments.functionalOwnerId||'Pendiente'}\nAprobador: ${state.assignments.functionalApproverId||'Pendiente'}\nRevisores de criterios: ${listText(f.criteria.map(c=>`${c.id}: ${c.reviewerId||'Pendiente'}`))}\n\n## Trazabilidad\n${traceability(state)}`;
  }else if(id==='cp3'){
   const t=normalizedTechnical(state);basis.technical=t;basis.functionalHash=functionalHash(state);
   requirements.push(item('cp3.technical','Repositorio, commit, rutas, contratos y plan técnico verificados',Boolean(t),{tab:'delivery',action:'checkpoints',checkpointId:id},'Registra referencias reales. El aprobador confirma su revisión antes de aprobar CP3.'));
   body=t?`## Repo Paths\nRepositorio: ${t.repository}\nCommit: ${t.commit}\n${listText(t.paths)}\n\n## Contratos\n${t.contracts}\n\n## Tareas por capa (prueba → implementación)\n${t.tasks}\n\n## Gates y evidencia esperada\n${t.gates}\n\n## Reversión\n${t.rollback}\n\nRegistrado por: ${t.actorId}. La revisión independiente se registra al aprobar.`:`## Plan propuesto\n${detailText(state,'data-contracts',method)}\n\n${detailText(state,'test-strategy',method)}\n\n## Repo Paths\nPendiente: repositorio, commit y rutas reales verificados por el equipo.\n\n## Tareas, gates y reversión\nPendientes de registro técnico.`;
  }else if(id==='cp4'){
   const evidence=currentEvidence(state,previous.artifactHash);basis.evidence=evidence;basis.functionalHash=functionalHash(state);
   for(const [kind,label]of [['test','Pruebas ejecutadas'],['security','Validación de seguridad'],['trust5','TRUST 5 con evidencia']])requirements.push(item('cp4.'+kind,label,evidence.some(e=>e.kind===kind&&e.result==='passed')&&!evidence.some(e=>e.kind===kind&&e.result==='failed'),{tab:'delivery',action:'checkpoints',checkpointId:id}));
   body=`## Evidencias registradas por el equipo\n${evidence.length?evidence.map(e=>`### ${e.title}\nTipo: ${e.kind}\nResultado: ${e.result}\nEjecutada: ${e.executedAt}\nReferencia: ${e.reference}\nRegistrada por: ${e.actorId}\n${e.notes}`).join('\n\n'):'Pendiente. No hay pruebas ejecutadas registradas para esta versión del plan.'}\n\n## Validación\nV4 comprueba versión, referencias y aprobación independiente. El registro humano no equivale a ejecución automática del software por Hermes.`;
  }else{
   const c=data.closure,current=c?.functionalHash===functionalHash(state);basis.closure=current?c:null;basis.functionalHash=functionalHash(state);
   const handoff=array(state.handoffs).findLast(h=>h.functionalHash===functionalHash(state));basis.handoffId=handoff?.id||null;
   requirements.push(item('cp5.closure','Resumen, relevo y pendientes registrados',Boolean(current&&present(c.summary)&&present(c.handoff)&&present(c.remaining)),{tab:'delivery',action:'checkpoints',checkpointId:id}),item('cp5.handoff','Paquete funcional vigente',Boolean(handoff),{tab:'delivery',action:'handoff'}));
   body=current?`## Entregado\n${c.summary}\n\n## Relevo\n${c.handoff}\n\n## Pendientes y aprendizaje\n${c.remaining}\n\n## Evidencia\nValidación: CP4. Paquete: ${handoff?.id||'Pendiente'}.`:'## Cierre\nPendiente de validación real, registro de relevo y cierre humano.';
  }
  const artifactHash=hash({...basis,body}),records=array(data.decisions).filter(d=>d.checkpointId===id),last=records.at(-1),decision=last?.artifactHash===artifactHash?last:null;
  const blockers=requirements.filter(r=>!['complete','not-applicable'].includes(r.status)),status=decision?.decision==='return'?'returned':decision?.decision==='approve'&&!blockers.length?'approved':last&&last.artifactHash!==artifactHash?'stale':!blockers.length?'ready':index===0?'draft':'pending';
  const content=`# ${id.toUpperCase()} — ${titles[index]}\n\nMetodología: ${method.revision}\nPlantilla: ${['intake','srs','spec','implementation-plan','validation-report','closure'][index]}-template.md\nHuella: ${artifactHash}\n\n${body}`;
  result.push({id,title:titles[index],status,artifactHash,content,requirements,blockers,decision:decision||null,canApprove:independent(state,view.actor)&&!blockers.length&&!(id==='cp4'&&currentEvidence(state,previous.artifactHash).some(e=>e.actorId===view.actor.id)),canEdit:Boolean(view.actor?.roles?.some(r=>['editor','coordinator','reviewer','qa'].includes(r))),dependencies:previous?[previous.id]:[],history:records.map(({artifact,...d})=>d)});
 }
 return result;
}
function scenarioText(state){return array(state.functional.scenarios).map(s=>`### ${s.id} → ${s.criterionId}\nPrecondiciones: ${s.preconditions}\n${listText(s.steps)}\nEsperado: ${s.expectedResult}\nDatos: ${s.testData}\nEstado: planificado; no prueba ejecutada.`).join('\n\n')||'Pendiente';}
function traceability(state){return state.functional.criteria.map(c=>`${c.id} → ${state.functional.scenarios.filter(s=>s.criterionId===c.id).map(s=>s.id).join(', ')||'HUECO de escenarios'} → ${array(c.sourceRefs).join(', ')||'Ver referencias de incorporación'}`).join('\n')||'Pendiente de criterios';}
export function ecosystemArtifacts(state,view,method=metadata()){
 const f=state.functional,cp=projectCheckpoints(state,view,method),selection=sources(state),sections=storySectionDefinitions().map(s=>{
  let text;
  if(s.id==='inputs')text=`${listText(selection)}\n\n${detailText(state,s.id,method)}`;
  else if(s.id==='approval')text=cp[2].status==='approved'?`Aprobación registrada: ${cp[2].decision.actorId} · ${cp[2].decision.at}`:'Pendiente de aprobación del expediente. Generar contenido no aprueba.';
  else if(s.id==='revisions')text=listText(array(state.history).map(h=>`Versión ${h.functionalVersion} · ${h.at} · ${h.actor}`));
  else if(s.id==='coverage')text=traceability(state);
  else if(s.id==='test-data')text=listText(f.scenarios.map(x=>`${x.id}: ${x.testData}`));
  else if(s.id==='scenarios')text=scenarioText(state);
  else if(s.id==='criteria')text=listText(f.criteria.map(c=>`${c.id}: ${c.text}; esperado: ${c.expectedOutcome}`));
  else if(s.id==='open-questions')text=listText(f.questions.map(q=>`${q.text}\n  Estado: ${questionIsConfirmed(state,q)?'confirmada':'pendiente'}; responsable: ${q.ownerId||'sin asignar'}\n  ${questionIsConfirmed(state,q)?q.answer:'Respuesta no confirmada'}`));
  else if(s.fields.length)text=s.fields.map(field=>`### ${field}\n${fieldText(state,field)}`).join('\n\n');
  else text=detailText(state,s.id,method);
  return `## ${s.number}. ${s.title}\n\n${text}`;
 });
 const markdown=`# Historia enriquecida — ${f.title}\n\nVersión funcional: ${state.functionalVersion}\nMetodología: ${method.revision}\nEstado: ${cp[2].status==='approved'?'Aprobación CP2 registrada':'Pendiente de revisión y decisiones'}\n\n${sections.join('\n\n')}\n\n${cp.map(c=>`${c.content}\n\nEstado: ${c.status}\nPendientes:\n${listText(c.blockers.map(b=>b.label))}`).join('\n\n---\n\n')}`;
 return {filename:`expediente-${state.id}-v${state.functionalVersion}.md`,markdown,checkpoints:cp,methodology:method};
}
const actionFields={
 'review-context':['rationale'],
 'save-technical':['repository','commit','paths','contracts','tasks','gates','rollback'],
 'record-evidence':['kind','title','reference','result','executedAt','notes'],
 'save-closure':['summary','handoff','remaining'],
 decide:['checkpointId','artifactHash','decision','reason']
};
function text(value,label,max=12000){if(!present(value)||value.length>max)bad(`${label}: escribe texto entre 1 y ${max} caracteres.`);return value.trim();}
export function applyCheckpointAction(state,input,actor,users,{methodology=metadata()}={}){
 const user=users.find(u=>u.id===actor?.id);if(!actor?.authenticated||!user)forbidden();actor={...actor,roles:user.roles};
 const keys=actionFields[input?.action];if(!keys||Object.keys(input).some(k=>!['action','expectedRevision','clientRequestId',...keys].includes(k)))bad('Acción o campos de checkpoint inválidos.');
 if(!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(input.clientRequestId||''))bad('Identificador de solicitud inválido.');
 const digest=hash(input),prior=array(state.ecosystemCheckpoints?.receipts).find(r=>r.actorId===actor.id&&r.id===input.clientRequestId);
 if(prior){if(prior.hash!==digest)fail(409,'request-conflict','La solicitud ya se usó con otro contenido.');return clone(state);}
 if(array(state.requestReceipts).some(r=>r.actor===actor.id&&r.clientRequestId===input.clientRequestId))fail(409,'request-conflict','La solicitud ya se utilizó en otra acción.');
 if(input.expectedRevision!==state.revision)fail(409,'stale-revision','La ficha cambió; conserva el borrador y revisa la versión actual.',state.revision);
 const at=new Date().toISOString(),next=clone(state),data=next.ecosystemCheckpoints||={schema:'onboarding.v4.checkpoints.v1',decisions:[],evidence:[],receipts:[],history:[]};data.receipts||=[];data.history||=[];
 if(data.receipts.length>=1000||data.history.length>=500)fail(409,'capacity','Se alcanzó el límite de registros de checkpoints.');
 const role=roles=>{if(!roles.some(r=>actor.roles.includes(r)))forbidden();};
 const remember=key=>{if(data[key])data.history.push({type:key,record:clone(data[key]),at,actorId:actor.id});};
 if(input.action==='review-context'){
  role(['editor','coordinator']);remember('contextReview');data.contextReview={contextHash:contextReviewHash(state),rationale:text(input.rationale,'Revisión',2000),actorId:actor.id,at};
 }else if(input.action==='save-technical'){
  role(['editor','coordinator']);const repository=text(input.repository,'Repositorio',1500);let url;try{url=new URL(repository);}catch{bad('Repositorio HTTPS inválido.');}if(url.protocol!=='https:'||url.username||url.password||url.hash||url.search)bad('Usa URL HTTPS del repositorio sin credenciales ni parámetros.');
  if(!/^[a-f0-9]{40}$/i.test(input.commit||''))bad('Registra el commit de 40 caracteres.');if(!Array.isArray(input.paths)||!input.paths.length||input.paths.length>100||input.paths.some(p=>!present(p)||p.length>500||p.startsWith('/')||p.includes('\\')||p.split('/').includes('..')))bad('Registra rutas relativas válidas del producto.');
  remember('technical');data.technical={repository,commit:input.commit.toLowerCase(),paths:[...new Set(input.paths)],...Object.fromEntries(['contracts','tasks','gates','rollback'].map(k=>[k,text(input[k],k)])),functionalHash:functionalHash(state),contextHash:contextDependencyHash(state),actorId:actor.id,at};
 }else if(input.action==='record-evidence'){
  role(['qa','reviewer']);if(!['test','security','trust5'].includes(input.kind)||!['passed','failed'].includes(input.result))bad('Tipo o resultado de evidencia inválido.');
  const time=Date.parse(input.executedAt);if(!Number.isFinite(time)||time>Date.now()||typeof input.executedAt!=='string'||!/^\d{4}-\d{2}-\d{2}T/.test(input.executedAt))bad('Registra la fecha real de ejecución, no futura.');
  const reference=text(input.reference,'Referencia de evidencia',1500);if(!/^EVID-[A-Za-z0-9._:-]+$/.test(reference)){let url;try{url=new URL(reference);}catch{bad('Usa una referencia HTTPS o identificador EVID- del equipo.');}if(url.protocol!=='https:'||url.username||url.password||hasCredentialParameters(url))bad('Usa una referencia HTTPS sin credenciales ni parámetros de autenticación.');}
  const cp3=projectCheckpoints(state,{...caseView(state,actor,users),actor},methodology)[3];if(cp3.status!=='approved')fail(409,'checkpoint-blocked','Aprueba el plan CP3 antes de registrar sus resultados.');
  data.evidence||=[];if(data.evidence.length>=200)fail(409,'capacity','Límite de evidencias alcanzado.');
  data.evidence.push({id:randomUUID(),kind:input.kind,title:text(input.title,'Título',500),reference,result:input.result,executedAt:new Date(time).toISOString(),notes:text(input.notes,'Notas'),cp3Hash:cp3.artifactHash,functionalHash:functionalHash(state),actorId:actor.id,at});
 }else if(input.action==='save-closure'){
  role(['editor','coordinator']);remember('closure');data.closure={summary:text(input.summary,'Resumen'),handoff:text(input.handoff,'Relevo'),remaining:text(input.remaining,'Pendientes'),functionalHash:functionalHash(state),actorId:actor.id,at};
 }else{
  if(!independent(state,actor))forbidden();if(!ids.includes(input.checkpointId)||!['approve','return'].includes(input.decision))bad('Checkpoint o decisión inválida.');
  const cp=projectCheckpoints(state,{...caseView(state,actor,users),actor},methodology).find(c=>c.id===input.checkpointId);if(cp.artifactHash!==input.artifactHash)fail(409,'checkpoint-stale','El documento cambió; vuelve a revisarlo.');
  if(input.decision==='approve'&&cp.blockers.length)fail(409,'checkpoint-blocked',cp.blockers.map(b=>b.label).join(' · '));
  if(input.checkpointId==='cp4'&&input.decision==='approve'&&currentEvidence(state,projectCheckpoints(state,{...caseView(state,actor,users),actor},methodology)[3].artifactHash).some(e=>e.actorId===actor.id))forbidden();
  data.decisions||=[];if(data.decisions.length>=200)fail(409,'capacity','Límite de decisiones alcanzado.');data.decisions.push({id:randomUUID(),checkpointId:cp.id,artifactHash:cp.artifactHash,decision:input.decision,reason:text(input.reason,'Fundamento'),actorId:actor.id,at,artifact:cp.content,methodologyRevision:methodology.revision});
 }
 next.revision++;next.updatedAt=at;next.requestReceipts||=[];next.requestReceipts.push({actor:actor.id,clientRequestId:input.clientRequestId,type:'ecosystem.checkpoint.'+input.action,payloadHash:digest,revision:next.revision});data.receipts.push({id:input.clientRequestId,actorId:actor.id,hash:digest,revision:next.revision});next.audit||=[];next.audit.push({type:'ecosystem.'+input.action,actor:actor.id,at,revision:next.revision});return next;
}
