import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {createCase,applyAction,hash,functionalHash} from '../src/onboarding-v4/model.js';
import {users,actor} from '../test-support/v4-fixture.js';
let mod={};try{mod=await import('../src/onboarding-v4/chat-contract.js');}catch(e){if(e.code!=='ERR_MODULE_NOT_FOUND')throw e;}
const api=()=>{assert.equal(typeof mod.validateProposal,'function','Typed proposals must be implemented');return mod;};
const state=()=>createCase({id:randomUUID(),title:'Synthetic case',actor:actor('ba'),clientRequestId:randomUUID(),payloadHash:hash('create')});
const context=s=>({scope:{actorId:'ba',caseId:s.id,projectId:null,clientId:null,catalogRevision:1},manifest:{hash:hash('context'),sources:[{id:'human-need',kind:'case-field',scope:'case',version:0,contentHash:hash(s.functional.need),locator:'functional.need',coverage:'complete'}]},functionalVersion:s.functionalVersion,functionalHash:functionalHash(s)});
const make=(s,operations)=>api().validateProposal({summary:'Propuesta sintética',operations,citations:['human-need']},{state:s,actor:actor('ba'),context:context(s),sessionId:randomUUID()});
const need=()=>({op:'set',field:'need',value:'Need completed from a synthetic request',evidenceRefs:['human-need'],explanation:'Completar necesidad'});
const input=(s,p,selection=p.operations.map(x=>x.id))=>({clientRequestId:randomUUID(),expectedRevision:s.revision,proposalHash:p.proposalHash,selection,userInstruction:'Aplica estos cambios'});

test('completion produces a proposal without mutating the case, with server IDs and captured evidence',()=>{
 const s=state(),before=structuredClone(s),p=make(s,[need()]);assert.deepEqual(s,before);assert.equal(p.status,'pending-review');assert.equal(p.caseId,s.id);assert.equal(p.actorId,'ba');assert.equal(p.baseFunctionalHash,functionalHash(s));assert.match(p.id,/^[0-9a-f-]{36}$/);assert.equal(p.operations[0].field,'need');assert.equal(p.contextHash,context(s).manifest.hash);
});

test('explicit selected apply persists once and replay rejects payload changes',()=>{
 const s=state(),p=make(s,[need()]),i=input(s,p);const applied=api().applyProposal(s,p,i,actor('ba'),users);
 assert.equal(applied.state.functional.need,need().value);assert.equal(applied.state.functionalVersion,1);assert.equal(applied.receipt.proposalId,p.id);assert.equal(applied.receipt.resultingRevision,applied.state.revision);assert.equal(applied.proposal.status,'applied');
 const replay=api().applyProposal(applied.state,p,i,actor('ba'),users);assert.deepEqual(replay.state,applied.state);assert.deepEqual(replay.receipt,applied.receipt);
 assert.throws(()=>api().applyProposal(applied.state,p,{...i,userInstruction:'different'},actor('ba'),users),e=>e.code==='request-conflict');
});

test('missing explicit instruction, empty selection, foreign actor and stale proposal cannot write',()=>{
 const s=state(),p=make(s,[need()]),i=input(s,p);
 assert.throws(()=>api().applyProposal(s,p,{...i,userInstruction:''},actor('ba'),users),e=>e.code==='selection-required');
 assert.throws(()=>api().applyProposal(s,p,{...i,selection:[]},actor('ba'),users),e=>e.code==='selection-required');
 assert.throws(()=>api().applyProposal(s,p,i,actor('dev'),users),e=>e.code==='forbidden');
 const changed=applyAction(s,{type:'functional',clientRequestId:randomUUID(),expectedRevision:s.revision,functional:{need:'Concurrent change'}},actor('ba'),users);
 assert.throws(()=>api().applyProposal(changed,p,{...i,expectedRevision:changed.revision},actor('ba'),users),e=>e.code==='proposal-stale');
});

test('typed operations reject arbitrary paths, protected metadata and unverified references',()=>{
 const s=state();for(const op of [{...need(),field:'roles'}, {...need(),targetId:'intruder'}, {...need(),path:'functional.need'}, {...need(),evidenceRefs:['foreign-source']}, {op:'append',field:'criteria',value:{text:'t',expectedOutcome:'o',sourceRefs:['common-doc'],reviewerId:'qa'},evidenceRefs:[],explanation:''}])assert.throws(()=>make(s,[op]),e=>e.code==='invalid-output');
});

test('Azure references must be captured as read evidence and proposed collections must fit final domain limits',()=>{
 const s=state();s.sourceSnapshots=[{id:'azure-current',kind:'azure',version:1,sourceHash:hash('source'),sourceRefs:['azure-ref-unread'],snapshot:{}}];const ctx=context(s);
 ctx.manifest.sources.push({id:'azure-ref-unread',kind:'azure',scope:'project',version:1,contentHash:hash('source'),locator:'synthetic',coverage:'not-read'});
 assert.throws(()=>api().validateProposal({summary:'Synthetic',operations:[{op:'append',field:'criteria',value:{text:'Criterion',expectedOutcome:'Expected',sourceRefs:['azure-ref-unread']},evidenceRefs:[],explanation:''}]},{state:s,actor:actor('ba'),context:ctx,sessionId:randomUUID()}),e=>e.code==='invalid-output');
 s.functional.actors=Array.from({length:200},(_,i)=>'Actor '+i);assert.throws(()=>make(s,[{op:'append',field:'actors',value:['Overflow'],evidenceRefs:[],explanation:''}]),e=>e.code==='invalid-output');
});

test('scenario dependencies must be selected and server-generated criterion IDs remain stable',()=>{
 const s=state(),p=make(s,[{key:'criterion-a',op:'append',field:'criteria',value:{text:'Criterion',expectedOutcome:'Expected',sourceRefs:[]},evidenceRefs:['human-need'],explanation:''},{op:'append',field:'scenarios',value:{criterionRef:{operationId:'criterion-a'},preconditions:'Ready',steps:['Do it'],expectedResult:'Expected',testData:'SIMULADO IA'},evidenceRefs:['human-need'],explanation:''}]);
 assert.throws(()=>api().applyProposal(s,p,input(s,p,[p.operations[1].id]),actor('ba'),users),e=>e.code==='selection-required');
 const applied=api().applyProposal(s,p,input(s,p),actor('ba'),users);assert.equal(applied.state.functional.scenarios[0].criterionId,applied.state.functional.criteria[0].id);assert.equal(applied.state.functional.criteria[0].reviewerId,'');assert.equal(applied.state.functional.scenarios[0].status,'planned');assert.ok(applied.receipt.fieldBindings.every(x=>x.rowId));
});

test('editing existing rows preserves assignments and answers and reserves IDs for new questions',()=>{
 let s=state();s=applyAction(s,{type:'functional',expectedRevision:s.revision,clientRequestId:randomUUID(),functional:{questions:[{id:'Q-existing',text:'Before',ownerId:'qa',blocking:true,answer:'',rationale:''}]}},actor('ba'),users);s=applyAction(s,{type:'answer',expectedRevision:s.revision,clientRequestId:randomUUID(),questionId:'Q-existing',answer:'Human answer',rationale:'Human rationale'},actor('qa'),users);const old=structuredClone(s.functional.questions[0]);const p=make(s,[{op:'set',field:'questions',targetId:'Q-existing',value:{text:'Clearer question',blocking:false},evidenceRefs:['human-need'],explanation:''},{op:'append',field:'questions',value:{text:'New question?',blocking:true},evidenceRefs:['human-need'],explanation:''}]);const result=api().applyProposal(s,p,input(s,p),actor('ba'),users);const q=result.state.functional.questions[0];for(const key of ['ownerId','answer','rationale','answeredBy','answeredAt'])assert.equal(q[key],old[key]);assert.equal(result.state.functional.questions[1].ownerId,'ba');assert.equal(result.state.functional.questions[1].answer,'');
});

test('partial application consumes selection and external evidence remains outside Azure snapshots',()=>{
 const s=state(),ctx=context(s);ctx.manifest.sources.push({id:'common-doc',kind:'document',scope:'common',version:1,contentHash:hash('document'),locator:'section-2',coverage:'complete'});
 const p=api().validateProposal({summary:'Synthetic',operations:[{...need(),evidenceRefs:['common-doc']},{op:'append',field:'questions',value:{text:'Clarify scope?',blocking:true},evidenceRefs:['human-need'],explanation:''}]},{state:s,actor:actor('ba'),context:ctx,sessionId:randomUUID()});
 const applied=api().applyProposal(s,p,input(s,p,[p.operations[0].id]),actor('ba'),users);assert.equal(applied.proposal.status,'partially-applied');assert.deepEqual(applied.state.sourceSnapshots,[]);assert.equal(applied.receipt.sourceManifest.sources.find(x=>x.id==='common-doc').kind,'document');
 assert.throws(()=>api().applyProposal(applied.state,p,input(applied.state,p,[p.operations[1].id]),actor('ba'),users),e=>e.code==='proposal-stale');
});
