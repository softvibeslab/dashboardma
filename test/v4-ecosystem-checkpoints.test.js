import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {createCase,applyAction,caseView,functionalHash,criterionHash} from '../src/onboarding-v4/model.js';
import {applyCheckpointAction,projectCheckpoints,ecosystemArtifacts} from '../src/onboarding-v4/checkpoint-domain.js';
import {contextDependencyHash} from '../src/onboarding-v4/context-state.js';
import {metadata} from '../src/onboarding-v4/ecosystem-methodology.js';
import {users,actor,completeFunctional,completeDeclarations} from '../test-support/v4-fixture.js';

const act=(state,type,input={},who='ba')=>applyAction(state,{type,expectedRevision:state.revision,clientRequestId:randomUUID(),...input},actor(who),users);
const checkpoint=(state,action,input={},who='ba')=>applyCheckpointAction(state,{action,expectedRevision:state.revision,clientRequestId:randomUUID(),...input},actor(who),users);
const projection=(state,who='reviewer')=>({...caseView(state,actor(who),users),actor:actor(who)});
const cps=(state,who='reviewer')=>projectCheckpoints(state,projection(state,who));
const decision=(state,id,who='reviewer',kind='approve')=>checkpoint(state,'decide',{checkpointId:id,artifactHash:cps(state,who).find(c=>c.id===id).artifactHash,decision:kind,reason:'Revisión humana sintética.'},who);
function seed(){
 let state=createCase({id:randomUUID(),title:'Historia sintética',actor:actor('ba'),clientRequestId:randomUUID(),payloadHash:'synthetic'}),functional=completeFunctional();
 functional.questions=[];functional.scenarios.push({id:'SC-2',criterionId:'AC-2',preconditions:'Solicitud inexistente',steps:['Consultar SOL-404'],expectedResult:'Se informa ausencia',testData:'SIMULADO IA: SOL-404',status:'planned'});
 state=act(state,'functional',{functional,sectionDeclarations:completeDeclarations()});state=act(state,'assignments',{functionalApproverId:'reviewer'});
 state.ecosystem={schema:'onboarding.v4.ecosystem.v1',jobs:[],applyReceipts:[],acceptedDetails:['non-functional','security','risks','data-contracts','test-strategy'].map(id=>({id,title:id,text:'Detalle sintético adoptado.',basis:'supported',sourceRefs:['case.'+state.id+'.need'],acceptedBy:'ba',acceptedAt:new Date().toISOString(),methodology:metadata(),fieldDependencies:[],contextDependencyHash:contextDependencyHash(state)}))};
 return checkpoint(state,'review-context',{rationale:'Revisión humana de las fuentes sintéticas.'});
}
function accept(state){
 state=act(state,'submit-review');for(const c of state.functional.criteria)state=act(state,'criterion-review',{criterionId:c.id,criterionVersion:c.criterionVersion,subjectHash:criterionHash(state,c.id),decision:'accept',reason:'Revisión sintética.'},c.reviewerId);
 return act(state,'functional-decision',{functionalVersion:state.functionalVersion,functionalHash:functionalHash(state),decision:'accept',reason:'Aceptación funcional humana.'},'reviewer');
}
function plan(){
 let state=seed();state=decision(state,'cp0');state=decision(state,'cp1');state=accept(state);state=decision(state,'cp2');
 state=checkpoint(state,'save-technical',{repository:'https://example.test/product/repository',commit:'a'.repeat(40),paths:['src/search.js'],contracts:'Contrato verificado del producto.',tasks:'T01-test: caso sintético; T01-impl: implementación.',gates:'Suite y revisión humana.',rollback:'Revertir versión manteniendo datos.'});
 return decision(state,'cp3');
}
const evidence=(state,kind,who='qa',overrides={})=>checkpoint(state,'record-evidence',{kind,title:'Evidencia sintética '+kind,reference:'https://example.test/evidence/'+kind,result:'passed',executedAt:new Date(Date.now()-60000).toISOString(),notes:'Fixture de registro humano, no ejecución productiva.',...overrides},who);

test('checkpoint generation never approves and only the independent human can decide',()=>{
 let state=seed();assert.ok(cps(state).every(c=>c.status!=='approved'));assert.equal(cps(state)[0].status,'ready');
 assert.throws(()=>decision(state,'cp0','ba'),e=>e.status===403);assert.throws(()=>decision(state,'cp2'),e=>e.code==='checkpoint-blocked');
 state=decision(state,'cp0');assert.equal(cps(state)[0].status,'approved');assert.equal(cps(state)[0].decision.actorId,'reviewer');assert.notEqual(cps(state)[1].status,'approved');
});

test('a checkpoint decision binds the exact visible artifact including newly opened questions',()=>{
 let state=decision(seed(),'cp0');const before=cps(state)[0];
 state=act(state,'functional',{functional:{questions:[{id:'Q-new',text:'¿Qué comportamiento falta definir?',ownerId:'ba',blocking:true,answer:'',rationale:''}]}});
 const after=cps(state)[0];assert.notEqual(after.content,before.content);assert.notEqual(after.artifactHash,before.artifactHash,'different visible CP0 cannot reuse its old artifact hash');assert.equal(after.status,'stale');
 assert.throws(()=>checkpoint(state,'decide',{checkpointId:'cp0',artifactHash:before.artifactHash,decision:'approve',reason:'Documento previo.'},'reviewer'),e=>e.code==='checkpoint-stale');
});

test('CP1 traceability changes invalidate the artifact even when need and scope are identical',()=>{
 let state=seed();state=decision(state,'cp0');state=decision(state,'cp1');const before=cps(state)[1];
 const functional=structuredClone(state.functional);functional.criteria.push({id:'AC-3',text:'Borde sintético.',expectedOutcome:'Resultado de borde.',sourceRefs:[],reviewerId:'qa'});
 state=act(state,'functional',{functional});const after=cps(state)[1];assert.notEqual(after.content,before.content);assert.notEqual(after.artifactHash,before.artifactHash,'traceability is part of the reviewed document');assert.notEqual(after.status,'approved');
});

test('checkpoint approval cannot revive when a changed need returns to its previous text',()=>{
 let state=decision(seed(),'cp0'),original=state.functional.need;const originalHash=cps(state)[0].artifactHash;
 for(const need of ['Otra necesidad sintética',original]){state=act(state,'functional',{functional:{need}});assert.notEqual(cps(state)[0].status,'approved');assert.notEqual(cps(state)[0].artifactHash,originalHash);}
});

test('technical plan requires approved CP2, exact revision and real reference-shaped data',()=>{
 const state=seed();assert.throws(()=>decision(state,'cp3'),e=>e.code==='checkpoint-blocked');
 assert.throws(()=>checkpoint(state,'save-technical',{repository:'https://user:secret@example.test/repo',commit:'a'.repeat(40),paths:['src/a.js'],contracts:'Contrato',tasks:'Tareas',gates:'Pruebas',rollback:'Reversión'}),e=>e.status===400);
 assert.throws(()=>checkpoint(state,'save-technical',{repository:'https://example.test/repo',commit:'not-a-commit',paths:['../outside'],contracts:'Contrato',tasks:'Tareas',gates:'Pruebas',rollback:'Reversión'}),e=>e.status===400);
 const ready=plan();assert.equal(cps(ready)[3].status,'approved');assert.match(cps(ready)[3].content,/src\/search.js/);
});

test('CP4 requires actual registered categories and a reviewer independent of evidence registration',()=>{
 let state=plan();assert.throws(()=>decision(state,'cp4'),e=>e.code==='checkpoint-blocked');
 state=evidence(state,'test');assert.throws(()=>decision(state,'cp4'),e=>e.code==='checkpoint-blocked');state=evidence(state,'security');state=evidence(state,'trust5');
 assert.equal(cps(state)[4].status,'ready');state=decision(state,'cp4');assert.equal(cps(state)[4].status,'approved');assert.match(cps(state)[4].content,/registro humano no equivale a ejecución automática/);
 let own=plan();for(const kind of ['test','security','trust5'])own=evidence(own,kind,'reviewer');assert.equal(cps(own)[4].canApprove,false);assert.throws(()=>decision(own,'cp4'),e=>e.status===403);
});

test('future evidence timestamps are rejected even inside the next minute',()=>{
 const state=plan();assert.throws(()=>evidence(state,'test','qa',{executedAt:new Date(Date.now()+30000).toISOString()}),e=>e.status===400,'the contract forbids future results, not only far-future results');
});

test('evidence references cannot preserve embedded credentials',()=>{
 const state=plan();assert.throws(()=>evidence(state,'test','qa',{reference:'https://synthetic-user:synthetic-password@example.test/evidence'}),e=>e.status===400);
});

test('evidence URLs reject authentication query parameters but keep ordinary result identifiers',()=>{
 const state=plan();for(const parameter of ['access_token','sig','client_secret','Authorization'])assert.throws(()=>evidence(state,'test','qa',{reference:'https://example.test/evidence?'+parameter+'=synthetic-value'}),e=>e.status===400);
 const recorded=evidence(state,'test','qa',{reference:'https://example.test/evidence?run=synthetic-42'});assert.match(recorded.ecosystemCheckpoints.evidence.at(-1).reference,/run=synthetic-42/);
});

test('registered failed evidence blocks CP4 and source-relevant changes stale later checkpoints',()=>{
 let state=plan();for(const kind of ['test','security','trust5'])state=evidence(state,kind);
 state=evidence(state,'test','qa',{result:'failed'});assert.throws(()=>decision(state,'cp4'),e=>e.code==='checkpoint-blocked');
 state=act(state,'functional',{functional:{need:'Nueva necesidad confirmada'}});assert.notEqual(cps(state)[3].status,'approved');assert.notEqual(cps(state)[4].status,'approved');
});

test('story export includes all 24 sections and CP0 to CP5 without fabricating approval or test execution',()=>{
 const state=seed(),result=ecosystemArtifacts(state,projection(state));
 const headings=[...result.markdown.matchAll(/^## (\d+)\. /gm)].map(m=>Number(m[1]));assert.deepEqual(headings,Array.from({length:24},(_,i)=>i+1));
 assert.equal(result.checkpoints.length,6);for(let i=0;i<6;i++)assert.match(result.markdown,new RegExp('# CP'+i+' —'));
 assert.match(result.markdown,/Pendiente de aprobación del expediente/);assert.match(result.markdown,/planificado; no prueba ejecutada/);assert.match(result.markdown,/No hay pruebas ejecutadas registradas/);
});

test('checkpoint receipts are idempotent and reject reused request ids with changed payload',()=>{
 let state=seed();const input={action:'review-context',expectedRevision:state.revision,clientRequestId:randomUUID(),rationale:'Segunda revisión humana.'};
 state=applyCheckpointAction(state,input,actor('ba'),users);const replay=applyCheckpointAction(state,input,actor('ba'),users);assert.deepEqual(replay,state);
 assert.throws(()=>applyCheckpointAction(state,{...input,rationale:'Contenido distinto'},actor('ba'),users),e=>e.code==='request-conflict');
});

test('checkpoint receipts share the action namespace in both directions',()=>{
 let state=seed(),clientRequestId=randomUUID();state=act(state,'functional',{functional:{initiative:'Cambio sintético'},clientRequestId});
 assert.throws(()=>checkpoint(state,'review-context',{rationale:'Otro contenido',clientRequestId}),e=>e.code==='request-conflict');
 clientRequestId=randomUUID();state=checkpoint(state,'review-context',{rationale:'Revisión sintética',clientRequestId});
 assert.throws(()=>act(state,'functional',{functional:{initiative:'Otra acción'},clientRequestId}),e=>e.status===409);
});

test('CP0 through CP5 require their actual gates and preserve the complete human decision chain',()=>{
 let state=plan();for(const kind of ['test','security','trust5'])state=evidence(state,kind);state=decision(state,'cp4');
 assert.throws(()=>decision(state,'cp5'),e=>e.code==='checkpoint-blocked');
 state=checkpoint(state,'save-closure',{summary:'Entrega sintética validada.',handoff:'Equipo receptor y referencia sintéticos.',remaining:'Sin pendientes de este alcance.'});
 assert.throws(()=>decision(state,'cp5'),e=>e.code==='checkpoint-blocked');
 state=act(state,'handoff',{functionalVersion:state.functionalVersion,functionalHash:functionalHash(state)});
 assert.equal(cps(state)[5].status,'ready');state=decision(state,'cp5');
 assert.deepEqual(cps(state).map(cp=>cp.status),Array(6).fill('approved'));assert.equal(state.ecosystemCheckpoints.decisions.length,6);
 for(const cp of cps(state)){assert.equal(cp.decision.actorId,'reviewer');assert.equal(cp.decision.artifactHash,cp.artifactHash);assert.equal(cp.decision.artifact,cp.content);}
 const exported=ecosystemArtifacts(state,projection(state)).markdown;assert.match(exported,/Aprobación registrada: reviewer/);assert.match(exported,/AC-1 → SC-1/);assert.match(exported,/AC-2 → SC-2/);assert.match(exported,/Datos: SIMULADO IA: SOL-404/);
});

test('export identifies missing traceability instead of treating a criterion without scenarios as covered',()=>{
 const state=seed();state.functional.scenarios=state.functional.scenarios.filter(s=>s.criterionId!=='AC-2');
 const result=ecosystemArtifacts(state,projection(state));assert.match(result.markdown,/AC-2 → HUECO de escenarios/);assert.ok(result.checkpoints[2].blockers.some(r=>r.id==='functional.scenario.AC-2'));
});

test('export preserves a justified not-applicable declaration instead of showing a false pending field',()=>{
 const state=seed();state.functional.wireframes=[];state.sectionDeclarations.wireframes={status:'not-applicable',rationale:'Este alcance no incorpora pantallas nuevas.'};
 const markdown=ecosystemArtifacts(state,projection(state)).markdown,design=markdown.slice(markdown.indexOf('## 9. '),markdown.indexOf('## 10. '));
 assert.match(design,/No aplica/);assert.match(design,/Este alcance no incorpora pantallas nuevas\./);assert.doesNotMatch(design,/Pendiente/);
});
