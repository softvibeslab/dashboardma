import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {mkdtemp,rm} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {createCase,applyAction,hash,functionalHash} from '../src/onboarding-v4/model.js';
import {CaseStore} from '../src/onboarding-v4/store.js';
import {KnowledgeCatalog} from '../src/onboarding-v4/knowledge-catalog.js';
import {TeamDirectory} from '../src/onboarding-v4/team-directory.js';
import {questionStatus} from '../src/onboarding-v4/question-state.js';
import {users,actor} from '../test-support/v4-fixture.js';
import * as canonicalMethodology from '../src/onboarding-v4/ecosystem-methodology.js';

const module=await import('../src/onboarding-v4/ecosystem-service.js').catch(e=>{if(e.code==='ERR_MODULE_NOT_FOUND')return {};throw e;});
const stages=['functional-overview','scope','rules','acceptance','business-context','quality-security','implementation-handoff','questions'];
const detailStages={'business-context':['inputs','facts','risks','lane'],'quality-security':['non-functional','security'],'implementation-handoff':['data-contracts','test-strategy','documentation','estimate']};
const method={metadata:()=>({schema:'ecosystem.methodology.v1',version:1,repository:'https://example.test/method',revision:'a'.repeat(40),bundleHash:'b'.repeat(64),resourceHashes:{}}),stageInstructions:s=>'Metodología sintética para '+s,storySectionDefinitions:()=>Object.entries(detailStages).flatMap(([stage,ids])=>ids.map(id=>({id,title:id,stage,fields:[]})))};
const directory={schema:'onboarding.v4.team-directory.v1',revision:1,areas:[{id:'qa',name:'QA'},{id:'product',name:'Producto'}],memberships:[{actorId:'ba',areaIds:['product'],primaryAreaId:'product'},{actorId:'qa',areaIds:['qa'],primaryAreaId:'qa'}]};
const input=s=>({expectedRevision:s.revision,clientRequestId:randomUUID()});
function generated(payload){
 const prompt=JSON.parse(payload.documentary?.prompt||payload.diagnosis?.prompt||payload.text),stage=prompt.stage,ref=payload.context.sources[0].id,operations=[];
 const op=(field,value,extra={})=>operations.push({op:'set',field,value,evidenceRefs:[ref],explanation:'Propuesta sintética sustentada.',...extra});
 if(stage==='functional-overview'){op('title','Solicitud sintética enriquecida');op('initiative','Piloto sintético');op('need','Consultar solicitudes sintéticas con su estado.');}
 if(stage==='scope')for(const field of ['inScope','outOfScope','actors','processSteps'])op(field,['Dato sintético para '+field]);
 if(stage==='rules')for(const field of ['businessRules','preconditions','dependencies','wireframes'])op(field,['Referencia sintética para '+field]);
 if(stage==='acceptance'){
  op('criteria',{text:'Consultar solicitud existente.',expectedOutcome:'Se muestra el estado.',sourceRefs:[]},{key:'criterion-main',op:'append'});
  op('scenarios',{criterionRef:{operationId:'criterion-main'},preconditions:'Existe SIM-001.',steps:['Consultar SIM-001.'],expectedResult:'Muestra pendiente.',testData:'Simulado IA: SIM-001.'},{op:'append'});
 }
 const base={toolTrace:[{status:'executed',sourceIds:payload.context.sources.map(s=>s.id)}],profile:{profileId:'onboarding-v4',profileRevision:'synthetic-native'},coverage:payload.context.coverage};
 if(payload.intent==='documentary')return {...base,documentaryOutput:{sections:(detailStages[stage]||[]).map(id=>({id,title:id,text:'Detalle sintético '+id,sourceRefs:[ref],basis:'supported'}))}};
 if(payload.intent==='diagnose')return {...base,diagnosisOutput:{status:'needs-answers',summary:'Falta una decisión sintética.',findings:[{kind:'gap',text:'Confirmar tratamiento sin resultados.',sourceRefs:[]}],questions:[{text:'¿Qué ocurre sin resultados?',reason:'Define el escenario negativo.',areaId:'qa',blocking:true,suggestedAnswer:{text:'',basis:'unknown',sourceRefs:[]},sourceRefs:[ref]}]}};
 return {...base,text:'Propuesta sintética '+stage,operations,citations:[ref]};
}
async function fixture(t,{generate,available=true,methodology=method}={}){
 assert.equal(typeof module.EcosystemService,'function','Durable ecosystem service must exist');
 const dataDir=await mkdtemp(path.join(os.tmpdir(),'v4-ecosystem-')),store=new CaseStore({dataDir}),catalog=new KnowledgeCatalog(),calls=[];
 const state=createCase({id:randomUUID(),title:'Caso sintético',actor:actor('ba'),clientRequestId:randomUUID(),payloadHash:hash('create')});await store.write(state);
 const profile={available:async()=>({available,capabilities:{diagnose:true}}),generate:async payload=>{calls.push(structuredClone(payload));return generate?generate(payload,calls):generated(payload);}};
 const options={caseStore:store,catalog,profile,users,teamDirectory:new TeamDirectory({directory}),methodology,view:async(s,a)=>({case:s,actor:a})};
 const service=new module.EcosystemService(options);await service.ready;
 t.after(async()=>{await Promise.allSettled([...service.running.values()]);await rm(dataDir,{recursive:true,force:true});});
 const read=()=>store.read(state.id);
 const start=async(extra={})=>service.start(state.id,actor('ba'),{...input(await read()),allowPartial:true,...extra});
 const finish=async id=>{for(let i=0;i<300;i++){const s=await read(),job=s.ecosystem?.jobs.find(j=>j.id===id);if(job&&!['queued','running'].includes(job.status))return job;await new Promise(r=>setTimeout(r,5));}throw Error('Synthetic ecosystem job did not finish');};
 return {state,store,catalog,profile,service,options,calls,read,start,finish};
}

test('eight bounded stages produce a complete reviewable proposal without saving functional fields',async t=>{
 const f=await fixture(t),initial=await f.read(),admitted=await f.start(),job=await f.finish(admitted.job.id),state=await f.read();
 assert.equal(job.status,'completed',JSON.stringify(job.error));assert.equal(job.stages.length,8);assert.ok(job.stages.every(s=>s.status==='completed'&&s.attempts===1));
 assert.deepEqual(f.calls.map(p=>JSON.parse(p.documentary?.prompt||p.diagnosis?.prompt||p.text).stage),stages);
 assert.deepEqual(state.functional,initial.functional);assert.equal(state.functionalVersion,0);assert.ok(job.proposal.operations.some(op=>op.field==='scenarios'));
 assert.equal(job.proposal.sections.length,10);assert.equal(job.proposal.questions.length,1);assert.equal(job.methodology.revision,'a'.repeat(40));
 for(const p of f.calls){assert.equal(p.context.audience,'case');assert.equal(p.history.length,0);assert.ok(Buffer.byteLength(JSON.stringify(p.context))<=16000);assert.ok(Buffer.byteLength(JSON.stringify(p))<=40000);assert.equal(p.context.draft,undefined);}
 const projection=await f.service.project(state,actor('ba'));assert.equal(projection.jobs.length,1);assert.equal(projection.jobs[0].proposal.status,'pending-review');assert.equal(JSON.stringify(projection).includes('"context":{"scope"'),false);
});

test('exact human selection applies fields, details and area questions once and retains scenario dependency',async t=>{
 const f=await fixture(t),{job:admitted}=await f.start(),job=await f.finish(admitted.id),proposal=job.proposal,s=await f.read();
 const selection=[...proposal.operations.map(op=>op.id),...proposal.sections.map(section=>'section:'+section.id),...proposal.questions.map(q=>q.id)];
 const request={...input(s),proposalHash:proposal.proposalHash,selection,userInstruction:'Incorporar los cambios seleccionados.'};
 const result=await f.service.apply(s.id,actor('ba'),job.id,request);assert.equal(result.view.case.functional.need,'Consultar solicitudes sintéticas con su estado.');
 const saved=await f.read();assert.equal(saved.functional.criteria.length,1);assert.equal(saved.functional.scenarios[0].criterionId,saved.functional.criteria[0].id);assert.equal(saved.functional.scenarios[0].status,'planned');
 assert.equal(saved.ecosystem.acceptedDetails.length,10);assert.equal(saved.functional.questions.length,1);const q=saved.functional.questions[0];assert.equal(q.ownerId,'');assert.equal(saved.questionDetails[q.id].areaId,'qa');assert.equal(questionStatus(saved,q),'pending-assignment');
 assert.equal(saved.assignments.functionalApproverId,'');assert.equal(saved.workflowState,'draft');assert.equal(result.receipt.resultingRevision,saved.revision);
 const replay=await f.service.apply(saved.id,actor('ba'),job.id,request);assert.equal(replay.receipt.id,result.receipt.id);assert.equal((await f.read()).revision,saved.revision);assert.equal(f.calls.length,8);
 await assert.rejects(f.service.apply(saved.id,actor('ba'),job.id,{...request,userInstruction:'Otra orden'}),e=>e.status===409);
});

test('scenario selection requires its criterion and does not partially save on failure',async t=>{
 const f=await fixture(t),{job:a}=await f.start(),j=await f.finish(a.id),s=await f.read(),scenario=j.proposal.operations.find(op=>op.field==='scenarios');
 await assert.rejects(f.service.apply(s.id,actor('ba'),j.id,{...input(s),proposalHash:j.proposal.proposalHash,selection:[scenario.id],userInstruction:'Aplicar escenario.'}),e=>e.code==='selection-required');
 assert.equal((await f.read()).functional.scenarios.length,0);assert.equal((await f.read()).revision,s.revision);
});

test('failed stage requires explicit resume and never repeats completed stages',async t=>{
 let failed=false;const f=await fixture(t,{generate:async p=>{const stage=JSON.parse(p.documentary?.prompt||p.diagnosis?.prompt||p.text).stage;if(stage==='rules'&&!failed){failed=true;throw Object.assign(Error('PRIVATE provider details'),{code:'timeout'});}return generated(p);}});
 const request={...input(await f.read()),allowPartial:true},a=await f.service.start(f.state.id,actor('ba'),request),first=await f.finish(a.job.id);assert.equal(first.status,'failed');assert.equal(f.calls.length,3);assert.ok(!JSON.stringify(first.error).includes('PRIVATE'));
 const replay=await f.service.start(f.state.id,actor('ba'),request);assert.equal(replay.replay,true);assert.equal(f.calls.length,3);
 const resumed=await f.service.resume(f.state.id,actor('ba'),a.job.id,input(await f.read()));assert.equal(resumed.job.id,a.job.id);const done=await f.finish(a.job.id);assert.equal(done.status,'completed');assert.equal(f.calls.length,9);assert.equal(done.stages.find(s=>s.id==='rules').attempts,2);
 assert.equal(f.calls.filter(p=>JSON.parse(p.documentary?.prompt||p.diagnosis?.prompt||p.text).stage==='functional-overview').length,1);
});

test('changed human functional or selected source makes old proposal obsolete without overwriting',async t=>{
 const f=await fixture(t),a=await f.start(),j=await f.finish(a.job.id);let s=await f.read();s=applyAction(s,{type:'functional',...input(s),functional:{need:'Edición humana posterior.'}},actor('ba'),users);await f.store.write(s);
 await assert.rejects(f.service.apply(s.id,actor('ba'),j.id,{...input(s),proposalHash:j.proposal.proposalHash,selection:[j.proposal.operations[0].id],userInstruction:'Aplicar.'}),e=>e.code==='proposal-stale');
 assert.equal((await f.read()).functional.need,'Edición humana posterior.');const view=await f.service.project(await f.read(),actor('ba'));assert.equal(view.jobs[0].proposal.status,'obsolete');
});

test('unread citations and out-of-stage operations fail without admitting fabricated content',async t=>{
 for(const variant of ['unread','field']){
  const f=await fixture(t,{generate:async p=>{const result=generated(p);if(variant==='unread')result.toolTrace=[];else result.operations[0].field='businessRules';return result;}});
  const a=await f.start(),j=await f.finish(a.job.id);assert.equal(j.status,'failed');assert.equal(j.error.code,'invalid-output');assert.equal((await f.read()).functional.need,'');assert.equal(f.calls.length,1);
 }
});

test('shared readers cannot access private jobs or apply another actors proposal',async t=>{
 const f=await fixture(t),a=await f.start(),j=await f.finish(a.job.id),s=await f.read();s.assignments.functionalApproverId='reviewer';await f.store.write(s);
 const p=await f.service.project(s,actor('reviewer'));assert.equal(p.jobs.length,0);assert.equal(p.canEnrich,false);
 await assert.rejects(f.service.apply(s.id,actor('reviewer'),j.id,{...input(s),proposalHash:j.proposal.proposalHash,selection:[j.proposal.operations[0].id],userInstruction:'Aplicar.'}),e=>e.status===403);
 await assert.rejects(f.service.getArtifact(s.id,actor('reviewer'),j.id),e=>[403,404].includes(e.status));
 await assert.rejects(f.service.start(s.id,actor('dev'),{...input(s),allowPartial:true}),e=>e.status===403);
});

test('restart interrupts jobs durably and explicit resume retains completed results',async t=>{
 const f=await fixture(t),s=await f.read();s.ecosystem={schema:'onboarding.v4.ecosystem.v1',jobs:[{id:randomUUID(),actorId:'ba',status:'running',baseFunctionalHash:functionalHash(s),contextDependencyHash:'test',methodology:method.metadata(),stages:[{id:'functional-overview',status:'running',attempts:1}],createdAt:new Date().toISOString()}],acceptedDetails:[],applyReceipts:[]};await f.store.write(s);
 const service=new module.EcosystemService(f.options);await service.ready;const job=(await f.read()).ecosystem.jobs[0];assert.equal(job.status,'interrupted');assert.equal(job.stages[0].status,'failed');assert.equal(f.calls.length,0);
});

test('profile failure and invalid input do not reserve a job or perform inference',async t=>{
 const f=await fixture(t,{available:false}),s=await f.read();await assert.rejects(f.start(),e=>e.code==='profile-unavailable');
 await assert.rejects(f.service.start(s.id,actor('ba'),{...input(s),allowPartial:true,actorId:'someone'}),e=>e.status===400);assert.equal((await f.read()).ecosystem,undefined);assert.equal(f.calls.length,0);
});

test('details-only incorporation invalidates existing functional acceptance and discloses hypotheses',async t=>{
 const f=await fixture(t),a=await f.start(),j=await f.finish(a.job.id),s=await f.read();
 const section=j.proposal.sections[0],result=await f.service.apply(s.id,actor('ba'),j.id,{...input(s),proposalHash:j.proposal.proposalHash,selection:['section:'+section.id],userInstruction:'Incorporar únicamente este detalle.'});
 assert.equal(result.view.case.functionalVersion,s.functionalVersion+1);assert.equal(result.view.case.workflowState,'draft');assert.equal(result.view.case.ecosystem.acceptedDetails[0].acceptedBy,'ba');assert.equal((await f.read()).functional.need,'');
});

test('private artifact is literal reviewable markdown with versioned methodology and no context bodies',async t=>{
 const f=await fixture(t),a=await f.start(),j=await f.finish(a.job.id),artifact=await f.service.getArtifact(f.state.id,actor('ba'),j.id);
 assert.match(artifact.filename,/\.md$/);assert.ok(artifact.markdown.includes('a'.repeat(40)));assert.ok(artifact.markdown.includes('Propuesta'));assert.ok(artifact.markdown.includes('Consultar solicitudes'));assert.equal(artifact.job.id,j.id);assert.equal(artifact.job.stages[0].context,undefined);
});

test('canonical method bundle fits all eight native input budgets',async t=>{
 const f=await fixture(t,{methodology:canonicalMethodology}),a=await f.start(),j=await f.finish(a.job.id);
 assert.equal(j.status,'completed',JSON.stringify(j.error));assert.equal(f.calls.length,8);
 for(const p of f.calls){assert.ok(Buffer.byteLength(JSON.stringify(p))<=34000);const prompt=JSON.parse(p.documentary?.prompt||p.diagnosis?.prompt||p.text);assert.equal(prompt.methodology.revision,canonicalMethodology.metadata().revision);assert.ok(prompt.instructions.includes('Fuente metodológica'));if(p.intent==='propose')assert.ok(p.text.length<=6000);}
 assert.equal(j.proposal.sections[0].title,'Insumos recibidos');
});

test('details with an already managed question still invalidate functional approval',async t=>{
 const f=await fixture(t),first=await f.start(),j1=await f.finish(first.job.id),s1=await f.read();
 await f.service.apply(s1.id,actor('ba'),j1.id,{...input(s1),proposalHash:j1.proposal.proposalHash,selection:[j1.proposal.questions[0].id],userInstruction:'Registrar pregunta.'});
 const second=await f.start(),j2=await f.finish(second.job.id),s2=await f.read();
 const result=await f.service.apply(s2.id,actor('ba'),j2.id,{...input(s2),proposalHash:j2.proposal.proposalHash,selection:[j2.proposal.questions[0].id,'section:'+j2.proposal.sections[0].id],userInstruction:'Incorporar detalle conservando la pregunta.'});
 assert.equal(result.view.case.functional.questions.length,1);assert.equal(result.view.case.functionalVersion,s2.functionalVersion+1);assert.equal(result.view.case.ecosystem.acceptedDetails.length,1);
});

test('three failed attempts stop resuming and keep successful stages',async t=>{
 const f=await fixture(t,{generate:async p=>{if(JSON.parse(p.text).stage==='scope')throw Object.assign(Error('timeout'),{code:'timeout'});return generated(p);}}),a=await f.start();
 await f.finish(a.job.id);for(let attempt=1;attempt<3;attempt++){await f.service.resume(f.state.id,actor('ba'),a.job.id,input(await f.read()));await f.finish(a.job.id);}
 const s=await f.read(),view=await f.service.project(s,actor('ba'));assert.equal(view.jobs[0].canResume,false);assert.equal(f.calls.length,4);assert.equal(view.jobs[0].stages[0].attempts,1);assert.equal(view.jobs[0].stages[1].attempts,3);
 await assert.rejects(f.service.resume(f.state.id,actor('ba'),a.job.id,input(s)),e=>e.code==='attempt-limit');assert.equal(f.calls.length,4);
});

test('edits during inference reject the captured result and stop remaining stages',async t=>{
 let release,entered;const enteredPromise=new Promise(r=>entered=r),wait=new Promise(r=>release=r);
 const f=await fixture(t,{generate:async p=>{entered();await wait;return generated(p);}}),a=await f.start();await enteredPromise;
 const s=await f.read(),edited=applyAction(s,{type:'functional',...input(s),functional:{need:'Decisión humana durante inferencia.'}},actor('ba'),users);await f.store.write(edited);release();
 const j=await f.finish(a.job.id);assert.equal(j.status,'obsolete');assert.equal(f.calls.length,1);assert.equal(j.proposal,undefined);assert.equal((await f.read()).functional.need,'Decisión humana durante inferencia.');
});

test('stage-local operation keys cannot collide while assembling scenario references',async t=>{
 const f=await fixture(t,{generate:async p=>{const result=generated(p);if(result.operations?.length)result.operations[0].key='criterion-main';return result;}}),a=await f.start(),j=await f.finish(a.job.id);
 assert.equal(j.status,'completed',JSON.stringify(j.error));const scenario=j.proposal.operations.find(op=>op.field==='scenarios'),criterion=j.proposal.operations.find(op=>op.field==='criteria');assert.equal(scenario.value.criterionRef.operationId,criterion.id);
});

test('missing diagnosis capability blocks admission before spending earlier stage calls',async t=>{
 const f=await fixture(t);f.profile.available=async()=>({available:true,capabilities:{diagnose:false}});
 await assert.rejects(f.start(),e=>e.code==='profile-unavailable');assert.equal(f.calls.length,0);assert.equal((await f.read()).ecosystem,undefined);
});
