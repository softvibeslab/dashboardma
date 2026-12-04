import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {createCase,hash} from '../src/onboarding-v4/model.js';
import {KnowledgeCatalog} from '../src/onboarding-v4/knowledge-catalog.js';
import {diagnosisInputHash} from '../src/onboarding-v4/diagnosis-contract.js';
import {questionContentHash,questionAnswerHash} from '../src/onboarding-v4/question-state.js';
import {ContextGraphService} from '../src/onboarding-v4/context-graph.js';
const mod=await import('../src/onboarding-v4/context-findings.js').catch(e=>{if(e.code==='ERR_MODULE_NOT_FOUND')return {};throw e;});
const owner={id:'synthetic-owner',roles:['editor','coordinator'],authenticated:true},reviewer={id:'synthetic-reviewer',roles:['reviewer'],authenticated:true};
async function fixture(){
 let state=createCase({id:randomUUID(),title:'Caso sintético',actor:owner,clientRequestId:randomUUID(),payloadHash:'create'});state.assignments.functionalApproverId=reviewer.id;
 state.functional.criteria=[{id:'AC-1',text:'Condición sintética',expectedOutcome:'Resultado',sourceRefs:[],criterionVersion:1}];state.functional.scenarios=[{id:'SC-1',criterionId:'AC-1',given:'Un caso',when:'Se revisa',then:'Se confirma'}];
 state.functional.questions=[{id:'Q-1',text:'¿Qué regla aplica?',blocking:true,ownerId:owner.id,answer:'',rationale:''}];state.questionDetails={'Q-1':{questionVersion:1,decisionVersion:0,sourceRefs:[`case.${state.id}.need`],dependencies:[],history:[]}};
 const catalog=new KnowledgeCatalog(),context=await catalog.capture(state,owner,{caseOnly:true}),id=randomUUID(),record={schema:'onboarding.v4.diagnosis.v2',caseId:state.id,id,inputHash:diagnosisInputHash(state),context,readSourceIds:context.sources.map(s=>s.id),output:{status:'needs-answers',summary:'Revisar reglas',findings:[{kind:'contradiction',text:'Las reglas declaradas difieren.',sourceRefs:[`case.${state.id}.need`]}],questions:[]}};record.outputHash=hash(record.output);state.contextAnalyses=[record];
 const store={read:async()=>state,write:async s=>{state=s;},serial:async fn=>fn(),isDeleted:async()=>false};
 assert.equal(typeof mod.ContextFindingsService,'function','review existing diagnosis findings without another inference');const service=new mod.ContextFindingsService({store,catalog,users:[owner,reviewer]});
 return {service,catalog,record,store,get state(){return state;},input(extra={}){return {expectedRevision:state.revision,clientRequestId:randomUUID(),findingId:`finding:${id}:0`,action:'link-question',questionId:'Q-1',targets:[{kind:'criterion',id:'AC-1'},{kind:'scenario',id:'SC-1'}],reason:'Necesitamos decisión del responsable.',...extra};}};
}
test('CTX findings links an existing managed question, replays safely, and resolves only a confirmed answer',async()=>{
 const f=await fixture(),input=f.input(),before=f.state.functionalVersion;assert.equal((await f.service.project(f.state.id,owner)).findings[0].status,'unreviewed');
 const linked=await f.service.review(f.state.id,owner,input);assert.equal(linked.finding.status,'awaiting-answer');assert.equal(f.state.functionalVersion,before);assert.equal(f.state.functional.questions.length,1);
 const revision=f.state.revision;await f.service.review(f.state.id,owner,input);assert.equal(f.state.revision,revision);
 f.state.functional.questions[0].answer='Regla confirmada';f.state.functional.questions[0].rationale='Acordado en el ejemplo';assert.equal((await f.service.project(f.state.id,owner)).findings[0].status,'awaiting-answer');
 const q=f.state.functional.questions[0],d=f.state.questionDetails[q.id];d.decisionVersion=1;d.confirmation={actorId:owner.id,questionVersion:1,decisionVersion:1,questionHash:questionContentHash(q),answerHash:questionAnswerHash(q),dependencies:[]};
 assert.equal((await f.service.project(f.state.id,owner)).findings[0].status,'resolved');f.state.functional.criteria[0].text='Condición modificada';assert.equal((await f.service.project(f.state.id,owner)).findings[0].status,'stale');
});
test('CTX finding reviews enforce role, targets, fresh diagnosis and reference integrity',async()=>{
 const f=await fixture();await assert.rejects(f.service.review(f.state.id,reviewer,f.input()),{status:403});await assert.rejects(f.service.review(f.state.id,owner,f.input({targets:[{kind:'criterion',id:'OTHER'}]})),{status:400});
 await assert.rejects(f.service.review(f.state.id,owner,f.input({targets:[{kind:'criterion',id:'AC-1',subjectHash:'injected'}]})),{status:400});
 const dismissed=await f.service.review(f.state.id,reviewer,f.input({action:'dismiss',questionId:null}));assert.equal(dismissed.finding.status,'dismissed');
 await assert.rejects(f.service.project(f.state.id,{...owner,id:'outsider'}),{status:403});f.state.functional.need='Cambio de necesidad';await assert.rejects(f.service.review(f.state.id,owner,f.input()),e=>e.status===409&&e.code==='context-finding-stale');
});
test('CTX graph contains only explicit criterion scenario and finding relations',async()=>{
 const f=await fixture();await f.service.review(f.state.id,owner,f.input());const graphs=new ContextGraphService({caseStore:f.store,catalog:f.catalog,users:[owner,reviewer]});const graph=await graphs.build(f.state,owner,f.record);
 assert.ok(graph.nodes.some(n=>n.id==='criterion:AC-1'));assert.ok(graph.edges.some(e=>e.from==='scenario:SC-1'&&e.to==='criterion:AC-1'&&e.kind==='covers'));
 assert.ok(graph.edges.some(e=>e.from===f.input().findingId&&e.to==='criterion:AC-1'&&e.kind==='affects'&&e.basis==='human-confirmed'));assert.ok(graph.edges.some(e=>e.to==='question:Q-1'&&e.kind==='resolved-by'));
});
