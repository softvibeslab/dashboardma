import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {createCase,hash} from '../src/onboarding-v4/model.js';
import {KnowledgeCatalog} from '../src/onboarding-v4/knowledge-catalog.js';
const contract=await import('../src/onboarding-v4/diagnosis-contract.js').catch(e=>{if(e.code==='ERR_MODULE_NOT_FOUND')return {};throw e;});
const serviceModule=await import('../src/onboarding-v4/diagnosis-service.js').catch(e=>{if(e.code==='ERR_MODULE_NOT_FOUND')return {};throw e;});
const actor={id:'synthetic-editor',roles:['editor'],authenticated:true},reviewer={id:'synthetic-reviewer',roles:['reviewer'],authenticated:true};
const directory={schema:'onboarding.v4.team-directory.v1',revision:1,areas:[{id:'qa',name:'QA'},{id:'product',name:'Producto'}],memberships:[]};
function fresh(){const state=createCase({id:randomUUID(),title:'Consulta sintética por estado',actor,clientRequestId:randomUUID(),payloadHash:'synthetic'});state.assignments.functionalApproverId=reviewer.id;return state;}
function candidate(ref,{status='enrichable',basis='hypothesis',refs=[ref]}={}){return {status,summary:'Hay contexto para aclarar el comportamiento.',findings:[{kind:'known',text:'La ficha describe una consulta.',sourceRefs:[ref]}],questions:[{text:'¿Qué ocurre si no hay conexión?',reason:'Falta definir el comportamiento.',areaId:'qa',blocking:true,suggestedAnswer:{text:basis==='unknown'?'':'Conservar la consulta como borrador.',basis,sourceRefs:refs},sourceRefs:[ref]}]};}
async function setup({reply,partial=false}={}){
 assert.equal(typeof serviceModule.createDiagnosisService,'function','A scoped native diagnosis service must exist');
 const state=fresh(),catalog=new KnowledgeCatalog();let captureOptions=[],payloads=[];
 const wrapped={resolve:(...a)=>catalog.resolve(...a),capture:async(...args)=>{captureOptions.push(args[2]);const c=await catalog.capture(...args);if(partial)c.coverage.partial=true;return c;}};
 const profile={available:async()=>({available:true}),generate:async payload=>{payloads.push(payload);const ref=payload.context.sources[0].id;return {diagnosisOutput:reply?reply(ref):candidate(ref),toolTrace:[{name:'authorized_context',status:'executed',sourceIds:payload.context.sources.map(s=>s.id)}],profile:{profileId:'onboarding-v4',profileRevision:'synthetic-revision'}};}};
 const service=serviceModule.createDiagnosisService({profile,catalog:wrapped,teamDirectory:{load:async()=>structuredClone(directory)}});
 return {state,service,catalog,captureOptions,payloads};
}
test('diagnosis validates evidence, hypotheses, unknown answers and exact output shape',async()=>{
 assert.equal(typeof contract.validateDiagnosisOutput,'function','Hermes diagnosis must validate typed findings and suggested answers');
 const state=fresh(),context=await new KnowledgeCatalog().capture(state,actor),ref=context.sources[0].id,opts={context,areas:directory.areas,readSourceIds:context.sources.map(s=>s.id),unconfirmedBlockingCount:0};
 const out=contract.validateDiagnosisOutput(candidate(ref),opts);assert.equal(out.status,'needs-answers');assert.equal(out.questions[0].suggestedAnswer.basis,'hypothesis');
 for(const value of [candidate(ref,{basis:'supported',refs:[]}),candidate(ref,{basis:'unknown',refs:[ref]}),{...candidate(ref),approved:true},{...candidate(ref),questions:[{...candidate(ref).questions[0],areaId:'unlisted'}]},candidate('unread-source')])assert.throws(()=>contract.validateDiagnosisOutput(value,opts),e=>e.code==='invalid-output');
 assert.throws(()=>contract.validateDiagnosisOutput(candidate(ref),{...opts,readSourceIds:[]}),e=>e.code==='invalid-output');
 const unknown=contract.validateDiagnosisOutput(candidate(ref,{basis:'unknown',refs:[]}),opts);assert.equal(unknown.questions[0].suggestedAnswer.text,'');
});
test('native diagnosis captures only shareable context, omits answer drafts and never mutates questions',async()=>{
 const f=await setup();f.state.questionDetails={unused:{draft:{answer:'DRAFT-PRIVATE-NEVER-SEND',rationale:'Unconfirmed'}}};const before=hash(f.state);
 const record=await f.service.generate(f.state,actor,{executionId:randomUUID()});
 assert.equal(f.captureOptions[0].caseOnly,true);assert.equal(f.captureOptions[0].includeRelated,false);assert.equal(f.payloads[0].intent,'diagnose');assert.ok(f.payloads[0].diagnosis.prompt);
 assert.ok(!JSON.stringify(f.payloads[0]).includes('DRAFT-PRIVATE-NEVER-SEND'));assert.equal(hash(f.state),before);assert.equal(f.state.functional.questions.length,0);
 assert.match(record.output.questions[0].id,/^DQ-/);assert.equal(record.caseId,f.state.id);assert.equal(record.actorId,actor.id);assert.ok(record.outputHash);
 const projected=f.service.project(record,f.state);assert.equal(projected.current,true);assert.equal(projected.context,undefined);assert.equal(projected.questions[0].id,record.output.questions[0].id);
});
test('partial coverage and pending human questions cannot be called sufficient',async()=>{
 const f=await setup({partial:true,reply:ref=>({...candidate(ref),status:'sufficient',questions:[]})});const record=await f.service.generate(f.state,actor,{executionId:randomUUID()});assert.equal(record.output.status,'partial');
 const g=await setup({reply:ref=>({...candidate(ref),status:'sufficient',questions:[]})});g.state.functional.questions.push({id:'Q-legacy',text:'¿Qué política aplica?',ownerId:actor.id,blocking:true,answer:'Respuesta previa',rationale:'Decisión anterior'});const pending=await g.service.generate(g.state,actor,{executionId:randomUUID()});assert.equal(pending.output.status,'needs-answers');assert.match(g.payloads[0].diagnosis.prompt,/legacy-answer/);
});
test('diagnosis IDs are stable, changes invalidate, and another authorized actor can review',async()=>{
 const f=await setup(),record=await f.service.generate(f.state,actor,{executionId:randomUUID()}),again=await f.service.generate(f.state,actor,{executionId:randomUUID()});assert.equal(record.output.questions[0].id,again.output.questions[0].id);
 await f.service.assertCurrent(f.state,reviewer,record);
 f.state.questionDetails={unused:{draft:{answer:'Private draft'}}};assert.equal(f.service.project(record,f.state).current,true);
 f.state.functional.need='Nueva decisión humana';assert.equal(f.service.project(record,f.state).current,false);await assert.rejects(()=>f.service.assertCurrent(f.state,actor,record),e=>e.code==='diagnosis-stale');
});
test('diagnosis results are rejected when profile cites a source without executed read evidence',async()=>{
 assert.equal(typeof serviceModule.createDiagnosisService,'function');const state=fresh(),catalog=new KnowledgeCatalog();const service=serviceModule.createDiagnosisService({catalog,teamDirectory:{load:async()=>directory},profile:{generate:async p=>({diagnosisOutput:candidate(p.context.sources[0].id),toolTrace:[]})}});
 await assert.rejects(()=>service.generate(state,actor,{executionId:randomUUID()}),e=>e.code==='invalid-output');
});
test('diagnosis binds the snapshot captured before inference even if caller state changes meanwhile',async()=>{
 const state=fresh(),before=contract.diagnosisInputHash(state),catalog=new KnowledgeCatalog();
 const service=serviceModule.createDiagnosisService({catalog,teamDirectory:{load:async()=>directory},profile:{generate:async p=>{state.functional.need='Edición posterior a la captura';return {diagnosisOutput:candidate(p.context.sources[0].id),toolTrace:[{status:'executed',sourceIds:p.context.sources.map(s=>s.id)}]};}}});
 const record=await service.generate(state,actor,{executionId:randomUUID()});assert.equal(record.inputHash,before);assert.equal(service.project(record,state).current,false);
});
test('technical distinctions in question text are not collapsed into one candidate ID',()=>{
 assert.notEqual(contract.diagnosisQuestionId('synthetic-case','¿Usaremos C++?'),contract.diagnosisQuestionId('synthetic-case','¿Usaremos C#?'));
});
test('a diagnosis without any authorized executed read is invalid even without citations',async()=>{
 const state=fresh(),context=await new KnowledgeCatalog().capture(state,actor),empty={status:'sufficient',summary:'Supuestamente suficiente.',findings:[],questions:[]};
 for(const readSourceIds of [[],['foreign-source']])assert.throws(()=>contract.validateDiagnosisOutput(empty,{context,areas:directory.areas,readSourceIds}),e=>e.code==='invalid-output');
 const unavailable=structuredClone(context);unavailable.manifest.sources[0].coverage='not-read';assert.throws(()=>contract.validateDiagnosisOutput(empty,{context:unavailable,readSourceIds:[unavailable.manifest.sources[0].id]}),e=>e.code==='invalid-output');
});
test('diagnosis preserves executed read coverage and never counts merely captured sources as read',async()=>{
 const state=fresh(),catalog=new KnowledgeCatalog();let context;
 const service=serviceModule.createDiagnosisService({catalog,teamDirectory:{load:async()=>directory},profile:{generate:async p=>{context=p.context;const ref=p.context.sources[0].id;return {diagnosisOutput:candidate(ref),toolTrace:[{status:'executed',sourceIds:[ref,'foreign-source'],partialSourceIds:[ref,'foreign-source']},{status:'failed',sourceIds:[p.context.sources[1].id]}]};}}});
 const record=await service.generate(state,actor,{executionId:randomUUID()}),view=service.project(record,state),ref=context.sources[0].id;
 assert.deepEqual(record.readSourceIds,[ref]);assert.deepEqual(record.readPartialSourceIds,[ref]);assert.equal(view.sourceCounts.read,1);assert.equal(view.sourceCounts.partial,1);assert.equal(view.sourceCounts.unread,context.manifest.sources.length-1);assert.equal(view.sourceCounts.unprocessed,0);assert.equal(view.sources.find(s=>s.id===ref).read,true);assert.equal(view.sources.find(s=>s.id===ref).coverage,'partial');assert.ok(view.sources.filter(s=>s.id!==ref).every(s=>s.read===false));
});
test('available but unread context cannot produce a sufficient diagnosis',async()=>{
 const state=fresh(),catalog=new KnowledgeCatalog();
 const service=serviceModule.createDiagnosisService({catalog,teamDirectory:{load:async()=>directory},profile:{generate:async p=>({diagnosisOutput:{status:'sufficient',summary:'Contexto aparentemente suficiente.',findings:[],questions:[]},toolTrace:[{status:'executed',sourceIds:[p.context.sources[0].id]}]})}});
 const record=await service.generate(state,actor,{executionId:randomUUID()});assert.ok(record.context.manifest.sources.length>1);assert.equal(record.context.coverage.partial,true);assert.equal(record.output.status,'partial');assert.ok(service.project(record,state).sourceCounts.unread>0);
});
