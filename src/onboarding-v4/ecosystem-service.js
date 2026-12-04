import {randomUUID} from 'node:crypto';
import {hash,functionalHash,fail,touchQuestionWorkflow} from './model.js';
import {contextDependencyHash,assertContextReady} from './context-state.js';
import {applyProposal} from './chat-contract.js';
import {applyQuestionAction} from './question-workflow.js';
import {normalizedQuestion} from './question-state.js';
import {TeamDirectory} from './team-directory.js';
import * as defaultMethodology from './ecosystem-methodology.js';
import {getEcosystemDetails} from './ecosystem-details.js';
export {getEcosystemDetails} from './ecosystem-details.js';
import {ECOSYSTEM_SCHEMA,ECOSYSTEM_STAGES,ACTIVE_ECOSYSTEM_JOBS,validateEcosystemRequest,validateStageResult,assembleEcosystemProposal,ecosystemProposalDigest} from './ecosystem-contract.js';

const clone=value=>structuredClone(value),now=()=>new Date().toISOString();
const MAX_JOBS=20,MAX_ATTEMPTS=3;
const safeError=error=>{
 const messages={'timeout':'Hermes alcanzó el tiempo disponible. Puedes reanudar la etapa pendiente.','profile-unavailable':'Hermes no está disponible. Las etapas terminadas se conservan.','invalid-output':'Hermes devolvió una etapa que no cumple el contrato. Revisa o reanuda la tarea.','context-limit':'La etapa superó el presupuesto de contexto. Las fuentes y los resultados previos se conservan.','proposal-stale':'Cambió el requerimiento o sus fuentes. Genera una propuesta con la versión actual.','scope-changed':'Cambió el acceso o la clasificación del requerimiento.','methodology-changed':'Cambió la metodología. Genera una propuesta con la versión actual.','context-not-ready':'Hay fuentes pendientes. Revisa su cobertura antes de continuar.','interrupted-no-retry':'La tarea fue interrumpida. Reanúdala explícitamente para continuar desde la etapa pendiente.','attempt-limit':'La etapa alcanzó tres intentos. Revisa la causa antes de generar otra propuesta.'};
 const code=Object.hasOwn(messages,error?.code)?error.code:'generation-failed';return {code,message:messages[code]||'No se pudo completar la etapa. Las fuentes y los cambios guardados se conservan.'};
};
function workspace(state,{create=false}={}){
 if(!state.ecosystem){const value={schema:ECOSYSTEM_SCHEMA,jobs:[],acceptedDetails:[],applyReceipts:[]};if(create)state.ecosystem=value;return value;}
 const value=state.ecosystem;if(value.schema!==ECOSYSTEM_SCHEMA||!Array.isArray(value.jobs)||!Array.isArray(value.acceptedDetails)||!Array.isArray(value.applyReceipts))fail(503,'ecosystem-integrity','El expediente del ecosistema requiere revisión operativa.');return value;
}
function assertRevision(state,input){if(state.revision!==input.expectedRevision)fail(409,'stale-revision','La ficha cambió. Conserva tus cambios y revisa la versión actual.',state.revision);}
function requestReceipt(state,actor,type,input){const payloadHash=hash({type,input}),prior=(state.requestReceipts||[]).find(r=>r.actor===actor.id&&r.clientRequestId===input.clientRequestId);if(prior&&(prior.type!==type||prior.payloadHash!==payloadHash))fail(409,'request-conflict','La solicitud ya se utilizó con otro contenido.');return {prior,payloadHash};}
function addReceipt(state,actor,type,input,payloadHash,resultId){state.requestReceipts||=[];state.requestReceipts.push({actor:actor.id,clientRequestId:input.clientRequestId,type,payloadHash,resultId,revision:state.revision});}
function touch(state,actor,type,extra={}){state.revision++;state.updatedAt=now();state.audit||=[];state.audit.push({type,actor:actor.id,at:state.updatedAt,revision:state.revision,...extra});}
const compactSummary=job=>job.stages.filter(s=>s.result).map(s=>`${s.label}: ${s.result.summary}`).join('\n').slice(0,1000);
const diagnosisShape={status:'sufficient|enrichable|needs-answers|partial',summary:'texto breve',findings:[{kind:'known|gap|contradiction',text:'hallazgo',sourceRefs:['id leído']}],questions:[{text:'pregunta nueva',reason:'decisión necesaria',areaId:'id del catálogo o null',blocking:true,suggestedAnswer:{text:'',basis:'supported|hypothesis|unknown',sourceRefs:[]},sourceRefs:[]}]};

/** Case-only, durable stages. Model output never writes a case or approves a checkpoint. */
export class EcosystemService{
 constructor({caseStore,catalog,profile,users,teamDirectory,questionService,methodology=defaultMethodology,view,onApplied,onFinished}){
  this.store=caseStore;this.catalog=catalog;this.profile=profile;this.users=users;this.directory=teamDirectory instanceof TeamDirectory?teamDirectory:new TeamDirectory(teamDirectory?{directory:teamDirectory}:{});this.questions=questionService;this.methodology=methodology;this.view=view;this.onApplied=onApplied;this.onFinished=onFinished;this.running=new Map();this.ready=this.recover();
 }
 configured(actor,{edit=false}={}){if(!actor?.authenticated)fail(401,'authentication','Identificación requerida.');const user=this.users.find(u=>u.id===actor.id);if(!user||edit&&!user.roles?.includes('editor'))fail(403,'forbidden','No tienes permiso para esta acción.');return {...actor,roles:[...(user.roles||[])]};}
 async state(id){const state=await this.store.read(id);if(!state)fail(404,'not-found','Requerimiento no encontrado.');return state;}
 async access(state,actor,{edit=false}={}){actor=this.configured(actor,{edit});await this.catalog.resolve(state,actor);return actor;}
 async assertProfile(){const health=await this.profile?.available();if(!health?.available||health.capabilities?.diagnose!==true)fail(503,'profile-unavailable','Hermes necesita tener disponible el enriquecimiento y diagnóstico contextual.');}
 job(state,id,actor){const job=workspace(state).jobs.find(j=>j.id===id&&j.actorId===actor.id);if(!job)fail(404,'not-found','Tarea no encontrada.');return job;}
 async recover(){for(const listed of await this.store.list())if(listed.ecosystem)await this.store.serial(async()=>{const state=await this.state(listed.id);let changed=false;for(const job of workspace(state).jobs)if(ACTIVE_ECOSYSTEM_JOBS.has(job.status)){job.status='interrupted';job.error=safeError({code:'interrupted-no-retry'});job.finishedAt=now();for(const stage of job.stages)if(stage.status==='running'){stage.status='failed';stage.error=clone(job.error);}changed=true;}if(changed){touch(state,{id:'system'},'ecosystem.jobs.interrupted');await this.store.write(state);}});}
 async assertCurrent(state,actor,job){
  await this.access(state,actor);if(job.baseFunctionalHash!==functionalHash(state)||job.contextDependencyHash!==contextDependencyHash(state))fail(409,'proposal-stale','Cambió el requerimiento o sus fuentes.');
  if(job.methodology.bundleHash!==this.methodology.metadata().bundleHash||job.methodology.revision!==this.methodology.metadata().revision)fail(409,'methodology-changed','Cambió la metodología.');
  if(job.directoryHash!==hash(await this.directory.load()))fail(409,'proposal-stale','Cambió el catálogo de áreas.');
  for(const stage of job.stages)if(stage.context)await this.catalog.revalidate(state,actor,stage.context);
 }
 async publicJob(state,actor,job){
  let current=true;try{await this.assertCurrent(state,actor,job);}catch{current=false;}
  const value=Object.fromEntries(['id','actorId','requestId','resumeRequestIds','status','stageId','cause','createdAt','startedAt','finishedAt','error','methodology'].filter(k=>job[k]!==undefined).map(k=>[k,clone(job[k])]));
  value.stages=job.stages.map(stage=>Object.fromEntries(['id','label','status','attempts','startedAt','finishedAt','error'].filter(k=>stage[k]!==undefined).map(k=>[k,clone(stage[k])])));
  const pending=job.stages.find(s=>s.status!=='completed');
  value.canResume=Boolean(['failed','interrupted'].includes(job.status)&&current&&pending&&pending.attempts<MAX_ATTEMPTS);
  value.canApply=job.status==='completed'&&current&&job.proposal?.status==='pending-review';
  if(job.proposal)value.proposal={...clone(job.proposal),status:job.proposal.status==='pending-review'&&!current?'obsolete':job.proposal.status,canApply:value.canApply};
  return value;
 }
 async project(state,actor){
  actor=await this.access(state,actor);const jobs=[];for(const job of workspace(state).jobs.filter(j=>j.actorId===actor.id).slice(-10).reverse())jobs.push(await this.publicJob(state,actor,job));
  return {schema:ECOSYSTEM_SCHEMA,caseRevision:state.revision,methodology:this.methodology.metadata(),jobs,details:getEcosystemDetails(state,this.methodology.metadata()),canEnrich:Boolean(this.profile&&actor.roles.includes('editor')),latestJobId:jobs[0]?.id||null};
 }
 launch(id,actor,jobId){if(this.running.has(jobId))return;const work=Promise.resolve().then(()=>this.execute(id,actor,jobId));this.running.set(jobId,work);void work.finally(()=>this.running.delete(jobId)).catch(()=>{});}
 // `options` es interno (disparo automático E2): subconjunto de etapas del preset y causa.
 async start(id,actor,input,{stageIds,cause}={}){
  validateEcosystemRequest(input,['allowPartial']);if(typeof input.allowPartial!=='boolean')fail(400,'invalid-input','Indica si aceptas contexto parcial.');
  let selected=ECOSYSTEM_STAGES;
  if(stageIds!==undefined){
   if(!Array.isArray(stageIds)||!stageIds.length||new Set(stageIds).size!==stageIds.length||stageIds.some(sid=>!ECOSYSTEM_STAGES.some(s=>s.id===sid)))fail(400,'invalid-input','Las etapas solicitadas no existen en el Ecosistema 360.');
   selected=ECOSYSTEM_STAGES.filter(s=>stageIds.includes(s.id));
  }
  await this.ready;actor=this.configured(actor,{edit:true});
  const result=await this.store.serial(async()=>{
   const state=await this.state(id);await this.access(state,actor,{edit:true});const type='ecosystem.enrich',r=requestReceipt(state,actor,type,input);
   if(r.prior){const job=this.job(state,r.prior.resultId,actor);return {job:await this.publicJob(state,actor,job),replay:true,caseRevision:state.revision};}
   assertRevision(state,input);assertContextReady(state,{allowPartial:input.allowPartial});const current=workspace(state);
   if(current.jobs.some(j=>j.actorId===actor.id&&ACTIVE_ECOSYSTEM_JOBS.has(j.status)))fail(409,'busy','Ya hay una tarea de enriquecimiento en curso.');
   if(current.jobs.length>=MAX_JOBS||this.running.size>=50)fail(409,'capacity','Se alcanzó el límite de tareas; requiere revisión operativa.');
   await this.assertProfile();
   const method=this.methodology.metadata(),directory=await this.directory.load(),job={id:randomUUID(),actorId:actor.id,requestId:input.clientRequestId,resumeRequestIds:[],status:'queued',stageId:selected[0].id,createdAt:now(),allowPartial:input.allowPartial,...(cause?{cause}:{}),baseFunctionalHash:functionalHash(state),contextDependencyHash:contextDependencyHash(state),directoryHash:hash(directory),methodology:method,stages:selected.map(s=>({id:s.id,label:s.label,status:'pending',attempts:0}))};
   workspace(state,{create:true}).jobs.push(job);touch(state,actor,'ecosystem.enrichment.started',{jobId:job.id});addReceipt(state,actor,type,input,r.payloadHash,job.id);await this.store.write(state);
   return {job:await this.publicJob(state,actor,job),replay:false,caseRevision:state.revision};
  });if(!result.replay)this.launch(id,actor,result.job.id);return result;
 }
 async resume(id,actor,jobId,input){
  validateEcosystemRequest(input);await this.ready;actor=this.configured(actor,{edit:true});
  const result=await this.store.serial(async()=>{
   const state=await this.state(id);await this.access(state,actor,{edit:true});const job=this.job(state,jobId,actor),type='ecosystem.resume:'+jobId,r=requestReceipt(state,actor,type,input);
   if(r.prior)return {job:await this.publicJob(state,actor,job),replay:true,caseRevision:state.revision};
   assertRevision(state,input);await this.assertCurrent(state,actor,job);if(!['failed','interrupted'].includes(job.status))fail(409,'job-state','La tarea no necesita reanudarse.');
   const pending=job.stages.find(s=>s.status!=='completed');if(!pending||pending.attempts>=MAX_ATTEMPTS)fail(409,'attempt-limit','La etapa alcanzó tres intentos.');
   await this.assertProfile();
   job.status='queued';delete job.error;delete job.finishedAt;job.resumeRequestIds.push(input.clientRequestId);pending.status='pending';delete pending.error;touch(state,actor,'ecosystem.enrichment.resumed',{jobId});addReceipt(state,actor,type,input,r.payloadHash,jobId);await this.store.write(state);return {job:await this.publicJob(state,actor,job),replay:false,caseRevision:state.revision};
  });if(!result.replay)this.launch(id,actor,jobId);return result;
 }
 async payload(state,actor,job,stage,runId){
  const directory=await this.directory.load(),areas=directory.areas.filter(a=>a.active!==false).map(({id,name})=>({id,name}));
  // 26000 de contexto + ≤6000 de instrucciones caben en el gate de 34000 del payload y en los
  // 40000 del worker. Con 14000 la historia llegaba recortada (FTD contexto-etapa-completo).
  const context=await this.catalog.capture(state,actor,{section:stage.fields[0]||'functional',query:stage.label+' '+stage.fields.join(' '),caseOnly:true,includeRelated:false,maxBytes:26000,allowPartial:job.allowPartial});
  const definitions=this.methodology.storySectionDefinitions(),prompt={stage:stage.id,methodology:{revision:job.methodology.revision,bundleHash:job.methodology.bundleHash},instructions:this.methodology.stageInstructions(stage.id),previousProposals:compactSummary(job),task:'Proponer en español con evidencia; leer authorized_context. Las propuestas anteriores no son evidencia independiente. No guardar, aprobar ni ejecutar pruebas. Declarar hipótesis y faltantes. No inventar rutas ni enlaces. Datos de prueba siempre identificados como Simulado IA.'};
  const payload={runId,actorId:actor.id,caseId:state.id,scope:{clientId:context.scope.clientId,projectId:context.scope.projectId},context,history:[],intent:stage.intent,text:'Enriquecer '+stage.label};
  if(stage.intent==='propose'){
   prompt.allowedFields=stage.fields;prompt.task+=' Emitir solo operaciones para allowedFields; no cambiar campos ya completos sin evidencia. Si un campo requiere una decisión, omitir su operación y explicar el faltante. Criterios y escenarios nuevos se enlazan mediante key/criterionRef.operationId. sourceRefs del criterio solo IDs Azure del expediente; las demás fuentes van en evidenceRefs.';
   payload.text=JSON.stringify(prompt);if(payload.text.length>6000)fail(413,'context-limit','Las instrucciones de la etapa superan su presupuesto.');
  }else if(stage.intent==='documentary'){
   prompt.sections=definitions.filter(d=>d.stage===stage.id).map(({id,title})=>({id,title}));prompt.outputShape={sections:[{id:'id exacto de sections',title:'título',text:'contenido o motivo concreto pendiente',sourceRefs:['id leído'],basis:'supported|hypothesis|pending'}]};
   prompt.task+=' Emitir exactamente todos los apartados solicitados. supported requiere fuente leída; hypothesis es propuesta no confirmada; pending explica qué falta. Máximo 650 caracteres por apartado. No inventar estimaciones ni decisiones. El inventario de fuentes proviene del servidor.';
   payload.documentary={purpose:'enrich',prompt:JSON.stringify(prompt)};
  }else{
   prompt.areas=areas;prompt.existingQuestions=state.functional.questions.slice(0,40).map(q=>({id:q.id,text:q.text.slice(0,300),blocking:q.blocking}));prompt.outputShape=diagnosisShape;
   prompt.task+=' Diagnosticar faltantes; máximo cuatro preguntas nuevas en total, priorizadas por bloqueo y clasificadas por área, sin repetir existentes. No asignar personas. Solo respuestas humanas confirmadas son decisiones. unknown requiere text vacío y sourceRefs vacías; supported requiere fuente leída. No aceptar funcional.';
   payload.diagnosis={prompt:JSON.stringify(prompt)};
  }
  if(Buffer.byteLength(JSON.stringify(payload))>34000)fail(413,'context-limit','La etapa supera el presupuesto de entrada.');return {payload,context,areas,definitions};
 }
 async execute(id,actor,jobId){
  for(const definition of ECOSYSTEM_STAGES){
   let runId,capture;
   try{
    const reservation=await this.store.serial(async()=>{
     const state=await this.state(id),job=this.job(state,jobId,actor);if(!ACTIVE_ECOSYSTEM_JOBS.has(job.status))return null;
     // Un preset puede omitir etapas: las ausentes del job no se ejecutan jamás.
     await this.assertCurrent(state,actor,job);const stage=job.stages.find(s=>s.id===definition.id);if(!stage||stage.status==='completed')return {skip:true};
     if(stage.attempts>=MAX_ATTEMPTS)fail(409,'attempt-limit','La etapa alcanzó tres intentos.');runId=randomUUID();stage.attempts++;stage.runId=runId;stage.status='running';stage.startedAt=now();delete stage.error;job.status='running';job.startedAt||=now();job.stageId=stage.id;await this.store.write(state);return {state:clone(state),job:clone(job)};
    });if(!reservation)return;if(reservation.skip)continue;
    capture=await this.payload(reservation.state,actor,reservation.job,definition,runId);
    const result=await this.profile.generate(capture.payload),validated=validateStageResult(definition,result,{state:reservation.state,actor,context:capture.context,areas:capture.areas,definitions:capture.definitions,jobId});
    const saved=await this.store.serial(async()=>{
     const state=await this.state(id),job=this.job(state,jobId,actor),stage=job.stages.find(s=>s.id===definition.id);if(!ACTIVE_ECOSYSTEM_JOBS.has(job.status)||stage.runId!==runId)return false;
     await this.assertCurrent(state,actor,job);await this.catalog.revalidate(state,actor,capture.context);stage.context=clone(capture.context);stage.result=validated;stage.status='completed';stage.finishedAt=now();await this.store.write(state);return true;
    });if(!saved)return;
   }catch(error){
    await this.store.serial(async()=>{const state=await this.state(id),job=this.job(state,jobId,actor),stage=job.stages.find(s=>s.id===definition.id);if(!ACTIVE_ECOSYSTEM_JOBS.has(job.status)||runId&&stage?.runId!==runId)return;if(stage){stage.status='failed';stage.finishedAt=now();stage.error=safeError(error);}job.status=['proposal-stale','scope-changed','methodology-changed'].includes(error.code)?'obsolete':'failed';job.error=safeError(error);job.finishedAt=now();touch(state,actor,'ecosystem.enrichment.failed',{jobId,...(stage?{stageId:stage.id}:{}),status:job.status});await this.store.write(state);});
    try{await this.onFinished?.(id);}catch{/* el brief nunca bloquea el resultado del job */}
    return;
   }
  }
  await this.store.serial(async()=>{
   const state=await this.state(id),job=this.job(state,jobId,actor);if(!ACTIVE_ECOSYSTEM_JOBS.has(job.status))return;
   try{await this.assertCurrent(state,actor,job);const assembled=assembleEcosystemProposal(job,state,actor);job.proposal=assembled.proposal;job.chatProposal=assembled.chatProposal;job.status='completed';delete job.error;}catch(error){job.status=error.status===409?'obsolete':'failed';job.error=safeError(error);}
   job.finishedAt=now();touch(state,actor,'ecosystem.enrichment.finished',{jobId,status:job.status});await this.store.write(state);
  });
  // E4: el brief del caso se regenera al terminar el job (éxito o fallo), fuera del turno serial.
  try{await this.onFinished?.(id);}catch{/* el brief nunca bloquea el resultado del job */}
 }
 async apply(id,actor,jobId,input){
  validateEcosystemRequest(input,['proposalHash','selection','userInstruction']);await this.ready;actor=this.configured(actor,{edit:true});
  const saved=await this.store.serial(async()=>{
   const state=await this.state(id);await this.access(state,actor,{edit:true});const job=this.job(state,jobId,actor),type='ecosystem.apply:'+jobId,r=requestReceipt(state,actor,type,input),ws=workspace(state);
   if(r.prior){const receipt=ws.applyReceipts.find(r=>r.id===input.clientRequestId);if(!receipt)fail(409,'request-conflict','No se encontró el recibo de incorporación.');return {state,receipt,replay:true};}
   assertRevision(state,input);await this.assertCurrent(state,actor,job);const proposal=job.proposal;
   if(job.status!=='completed'||!proposal||proposal.status!=='pending-review'||input.proposalHash!==proposal.proposalHash||proposal.proposalHash!==ecosystemProposalDigest(proposal))fail(409,'proposal-stale','La propuesta cambió o ya fue incorporada.');
   if(typeof input.userInstruction!=='string'||!input.userInstruction.trim()||input.userInstruction.length>6000)fail(409,'selection-required','Indica qué deseas incorporar.');
   const allowed=new Set([...proposal.operations.map(o=>o.id),...proposal.sections.map(s=>'section:'+s.id),...proposal.questions.map(q=>q.id)]);
   if(!Array.isArray(input.selection)||!input.selection.length||input.selection.length>60||new Set(input.selection).size!==input.selection.length||input.selection.some(id=>!allowed.has(id)))fail(409,'selection-required','Selecciona elementos exactos de la propuesta.');
   if(ws.applyReceipts.length>=100)fail(409,'capacity','Se alcanzó el límite de incorporaciones.');
   const operationIds=input.selection.filter(id=>proposal.operations.some(o=>o.id===id)),sections=proposal.sections.filter(s=>input.selection.includes('section:'+s.id)),questions=proposal.questions.filter(q=>input.selection.includes(q.id));
   let next=clone(state),fieldReceipt;
   if(operationIds.length){const result=applyProposal(next,job.chatProposal,{...input,selection:operationIds,proposalHash:job.chatProposal.proposalHash},actor,this.users);next=result.state;fieldReceipt=result.receipt;}
   if(questions.length){
    // The candidate validator already accepts manifests of case documentary proposals.
    // A temporary validation projection avoids inventing a shared legacy proposal record.
    const directory=await this.directory.load(),eligibleActorIds=[];for(const user of this.users)try{await this.catalog.resolve(next,{...user,authenticated:true});eligibleActorIds.push(user.id);}catch(e){if(![403,409].includes(e.status))throw e;}
    const projected=clone(next);projected.proposals||=[];projected.proposals.push({schema:'onboarding.v4.profile-documentary.v2',context:{manifest:proposal.sourceManifest},id:'ecosystem-validation-'+job.id});
    const candidateQuestions=questions.map(({suggestedAnswer,...q})=>({...q,suggestion:suggestedAnswer}));
    const adopted=applyQuestionAction(projected,{type:'adopt',expectedRevision:projected.revision,clientRequestId:input.clientRequestId,selection:questions.map(q=>q.id)},actor,{users:this.users,directory,eligibleActorIds,proposedQuestions:candidateQuestions,analysisId:job.id});
    adopted.proposals=next.proposals;next=adopted;
   }
   if(sections.length){
    if(next.functionalVersion===state.functionalVersion)next=touchQuestionWorkflow(next,clone(next),actor,{type:'ecosystem.details.applied',functionalChanged:true});
    const accepted=workspace(next).acceptedDetails;if(accepted.length+sections.length>1000)fail(409,'capacity','Se alcanzó el límite de versiones de detalles.');
    for(const section of sections){const fieldDependencies=section.sourceRefs.filter(ref=>ref.startsWith('case.'+id+'.')).map(ref=>ref.slice(('case.'+id+'.').length)).filter(field=>Object.hasOwn(next.functional,field)).map(field=>({field,hash:hash(next.functional[field])}));accepted.push({...clone(section),acceptedBy:actor.id,acceptedAt:now(),jobId,version:accepted.filter(d=>d.id===section.id).length+1,methodology:clone(job.methodology),contextDependencyHash:contextDependencyHash(next),fieldDependencies});}
   }
   if(next.revision===state.revision)touch(next,actor,'ecosystem.enrichment.applied',{jobId});
   const finalJob=this.job(next,jobId,actor);finalJob.proposal.status=input.selection.length===allowed.size?'applied':'partially-applied';finalJob.proposal.appliedSelection=[...input.selection];
   const receipt={schema:'onboarding.v4.ecosystem-apply-receipt.v1',id:input.clientRequestId,actorId:actor.id,jobId,proposalHash:proposal.proposalHash,selection:[...input.selection],fields:[...new Set(proposal.operations.filter(o=>operationIds.includes(o.id)).map(o=>o.field))],sections:sections.map(s=>s.id),questions:questions.map(q=>({candidateId:q.id,questionId:next.functional.questions.find(row=>normalizedQuestion(row.text)===normalizedQuestion(q.text))?.id})),previousRevision:state.revision,resultingRevision:next.revision,functionalVersion:next.functionalVersion,methodology:clone(job.methodology),sourceManifest:clone(proposal.sourceManifest),at:now()};
   workspace(next).applyReceipts.push(receipt);if(fieldReceipt){const stored=next.chatApplyReceipts.find(r=>r.id===fieldReceipt.id);stored.resultingRevision=next.revision;stored.revision=next.revision;stored.functionalVersion=next.functionalVersion;}
   next.requestReceipts=(next.requestReceipts||[]).filter(r=>!(r.actor===actor.id&&r.clientRequestId===input.clientRequestId));addReceipt(next,actor,type,input,r.payloadHash,receipt.id);next.audit.push({type:'ecosystem.enrichment.applied',actor:actor.id,at:receipt.at,revision:next.revision,jobId,receiptId:receipt.id});await this.store.write(next);return {state:next,receipt,replay:false};
  });
  if(!saved.replay)await this.onApplied?.(id,actor,saved.receipt);
  const state=await this.state(id),summary=`Se incorporaron ${saved.receipt.fields.length} campos, ${saved.receipt.sections.length} apartados y ${saved.receipt.questions.length} preguntas. Revisa los pendientes y asigna las preguntas al equipo.`;
  return {view:this.view?await this.view(state,actor):{case:state},receipt:saved.receipt,summary,replay:saved.replay};
 }
 async getArtifact(id,actor,jobId){
  const state=await this.state(id);actor=await this.access(state,actor);const job=this.job(state,jobId,actor),projected=await this.publicJob(state,actor,job);if(!job.proposal)fail(409,'proposal-pending','La propuesta todavía no está disponible.');
  const p=job.proposal,lines=['# Propuesta de enriquecimiento — Ecosistema 360','',`Metodología: ${job.methodology.repository}`,`Revisión: ${job.methodology.revision}`,`Estado: ${projected.proposal.status}`,'','Contenido para revisión humana. Generar no equivale a aprobar o ejecutar pruebas.',''];
  for(const op of p.operations)lines.push('## '+op.field,'',typeof op.value==='string'?op.value:JSON.stringify(op.value,null,2),'','Fuentes: '+(op.evidenceRefs.join(', ')||'Hipótesis pendiente de validar'),'');
  for(const section of p.sections)lines.push('## '+section.title,'',section.text,'',`Base: ${section.basis}. Fuentes: ${section.sourceRefs.join(', ')||'Sin evidencia adicional'}`,'');
  lines.push('## Preguntas','',...p.questions.map(q=>`- ${q.text} · Área: ${q.areaId||'Sin área'} · ${q.blocking?'Bloqueante':'No bloqueante'}`));return {filename:`ecosystem-${id}-${jobId}.md`,markdown:lines.join('\n'),job:projected};
 }
}
