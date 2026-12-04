import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';
import {createCase,hash} from '../src/onboarding-v4/model.js';
import {CaseStore} from '../src/onboarding-v4/store.js';
import {ChatService} from '../src/onboarding-v4/chat-service.js';
import {KnowledgeCatalog} from '../src/onboarding-v4/knowledge-catalog.js';
import {validateMessageInput} from '../src/onboarding-v4/chat-contract.js';
import {users,actor} from '../test-support/v4-fixture.js';

const input=(revision,extra={})=>({clientRequestId:randomUUID(),expectedRevision:revision,intent:'ask',text:'Ayúdame a resolverla.',section:'questions',...extra});
async function fixture(t,{generate}={}){
 const dataDir=await mkdtemp(join(tmpdir(),'v4-question-chat-')),caseStore=new CaseStore({dataDir});
 const state=createCase({id:randomUUID(),title:'Consulta sintética',actor:actor('ba'),clientRequestId:randomUUID(),payloadHash:hash('synthetic')});
 state.functional.questions=[{id:'Q-one',text:'¿Qué ocurre sin conexión?',ownerId:'ba',blocking:true,answer:'',rationale:''},{id:'Q-two',text:'¿Qué estado se muestra?',ownerId:'ba',blocking:false,answer:'',rationale:''}];
 state.questionDetails={'Q-one':{areaId:'qa',questionVersion:2,decisionVersion:0,draft:{answer:'NEVER-SEND-PRIVATE-DRAFT',rationale:'Sin confirmar'}}};
 await caseStore.write(state);
 const calls=[],captures=[],realCatalog=new KnowledgeCatalog();
 const catalog={resolve:(...a)=>realCatalog.resolve(...a),revalidate:(...a)=>realCatalog.revalidate(...a),capture:async(...a)=>{captures.push(a[2]);return realCatalog.capture(...a);}};
 const profile={available:async()=>({available:true,profileRevision:'synthetic'}),generate:async p=>{calls.push(structuredClone(p));if(generate)return generate(p);const ref=p.context.sources[0].id;return {text:`Sugerencia sintética ${calls.length}.`,citations:[ref],operations:[],toolTrace:[{name:'authorized_context',status:'executed',sourceIds:[ref]}]};}};
 const service=new ChatService({caseStore,catalog,profile,users,view:async s=>s});await service.ready;
 const session=(await service.createSession(state.id,actor('ba'),{clientRequestId:randomUUID()})).session;
 const send=async extra=>service.send(state.id,actor('ba'),session.id,input((await caseStore.read(state.id)).revision,extra));
 const read=async id=>service.run(state.id,actor('ba'),session.id,id);
 const finish=async id=>{for(let i=0;i<150;i++){const r=await read(id);if(['completed','failed','obsolete','cancelled'].includes(r.run.status))return r;await new Promise(r=>setTimeout(r,5));}throw Error('Synthetic chat did not finish');};
 t.after(async()=>{await rm(dataDir,{recursive:true,force:true});});
 return {state,caseStore,service,session,calls,captures,send,read,finish};
}

test('message contract accepts scoped ask or propose without a functional draft',()=>{
 assert.equal(validateMessageInput(input(0,{questionId:'Q-one'})).questionId,'Q-one');
 assert.equal(validateMessageInput(input(0,{questionId:'Q-one',intent:'propose'})).intent,'propose');
 for(const extra of [{questionId:'Q-one',intent:'propose',section:'need'},{questionId:'Q-one',draft:{}},{questionId:'Q-one',draft:null},{questionId:''},{questionId:22},{questionId:'../other'}])assert.throws(()=>validateMessageInput(input(0,extra)),e=>e.code==='invalid-input');
});

test('question chat validates the target before inference and rejects other sections or unsaved drafts',async t=>{
 const f=await fixture(t);
 for(const extra of [{questionId:'Q-missing'},{questionId:'Q-one',intent:'propose',section:'need'},{questionId:'Q-one',draft:{}},{questionId:'Q-one',draft:null}])await assert.rejects(()=>f.send(extra),e=>['question-not-found','invalid-input'].includes(e.code));
 assert.equal(f.calls.length,0);assert.equal((await f.service.store.list('runs')).length,0);
});

test('question chat uses only the same shared question history and never writes an answer',async t=>{
 const f=await fixture(t),before=hash(await f.caseStore.read(f.state.id));
 const general=await f.send({text:'PRIVATE-GENERAL-HISTORY'});await f.finish(general.run.id);
 const one=await f.send({questionId:'Q-one',text:'QUESTION-ONE-HISTORY'});assert.equal(one.run.questionId,'Q-one');assert.equal(one.message.questionId,'Q-one');assert.equal(one.message.canCopyToQuestion,false);const first=await f.finish(one.run.id);assert.equal(first.message.canCopyToQuestion,true);
 const two=await f.send({questionId:'Q-two',text:'QUESTION-TWO-HISTORY'});await f.finish(two.run.id);
 const next=await f.send({questionId:'Q-one'}),done=await f.finish(next.run.id);assert.equal(done.run.status,'completed');assert.equal(done.message.questionId,'Q-one');assert.equal(done.message.canCopyToQuestion,true);
 const p=f.calls.at(-1);assert.deepEqual(p.history,[{role:'user',content:'QUESTION-ONE-HISTORY'},{role:'assistant',content:first.message.text}]);assert.equal(p.context.audience,'case');assert.equal(p.context.activeQuestion.id,'Q-one');assert.equal(p.context.activeQuestion.text,'¿Qué ocurre sin conexión?');assert.equal(p.context.activeQuestion.questionVersion,2);assert.match(p.context.activeQuestion.questionHash,/^[a-f0-9]{64}$/);assert.ok(!JSON.stringify(p).includes('NEVER-SEND-PRIVATE-DRAFT'));assert.equal(f.captures.at(-1).caseOnly,true);assert.equal(f.captures.at(-1).includeRelated,false);
 assert.equal(hash(await f.caseStore.read(f.state.id)),before);
 const list=await f.service.messages(f.state.id,actor('ba'),f.session.id);assert.equal(list.items.find(m=>m.runId===general.run.id&&m.role==='assistant').canCopyToQuestion,false);assert.equal(list.items.find(m=>m.id===done.message.id).canCopyToQuestion,true);
});

test('copy availability is recalculated after reassignment or source edits without hiding history',async t=>{
 const f=await fixture(t),r=await f.send({questionId:'Q-one'}),done=await f.finish(r.run.id);assert.equal(done.message.canCopyToQuestion,true);
 let state=await f.caseStore.read(f.state.id);state.functional.questions[0].ownerId='dev';state.revision++;await f.caseStore.write(state);
 assert.equal((await f.read(r.run.id)).message.canCopyToQuestion,false);assert.equal((await f.service.messages(f.state.id,actor('ba'),f.session.id)).items.find(m=>m.id===done.message.id).canCopyToQuestion,false);
 state.functional.questions[0].ownerId='ba';state.functional.need='Una decisión humana posterior.';state.revision++;await f.caseStore.write(state);assert.equal((await f.read(r.run.id)).message.canCopyToQuestion,false);
});

test('old private or stale question context is excluded even if the questionId matches',async t=>{
 const f=await fixture(t),a=await f.send({questionId:'Q-one',text:'EXCLUDE-PRIVATE-QUESTION'});await f.finish(a.run.id);
 const stored=await f.service.store.read('runs',a.run.id);stored.context.audience='private';await f.service.store.write('runs',stored);
 const b=await f.send({questionId:'Q-one'});await f.finish(b.run.id);assert.deepEqual(f.calls.at(-1).history,[]);
 const state=await f.caseStore.read(f.state.id);state.functional.need='Nuevo contenido';state.revision++;await f.caseStore.write(state);
 const c=await f.send({questionId:'Q-one'});await f.finish(c.run.id);assert.deepEqual(f.calls.at(-1).history,[]);
});

test('question citations require executed reads and invalid traces never create a copyable answer',async t=>{
 const f=await fixture(t,{generate:async p=>({text:'Sin lectura verificada.',citations:[p.context.sources[0].id],toolTrace:[]})});
 const a=await f.send({questionId:'Q-one'}),done=await f.finish(a.run.id);assert.equal(done.run.status,'failed');assert.equal(done.run.error.code,'invalid-output');assert.equal(done.message,undefined);
});

test('a late answer is obsolete after its question changes and cannot update the case',async t=>{
 let release,started;const didStart=new Promise(r=>{started=r;});
 const f=await fixture(t,{generate:async()=>{started();await new Promise(r=>{release=r;});return {text:'Respuesta tardía.',citations:[],toolTrace:[]};}});
 const a=await f.send({questionId:'Q-one'});await didStart;
 const state=await f.caseStore.read(f.state.id);state.functional.questions[0].text='¿Cuál es la nueva decisión?';state.revision++;await f.caseStore.write(state);release();
 const done=await f.finish(a.run.id);assert.equal(done.run.status,'obsolete');assert.equal(done.message,undefined);assert.equal((await f.caseStore.read(f.state.id)).functional.questions[0].answer,'');
});
