import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {mkdtemp,rm} from 'node:fs/promises';
import path from 'node:path';
import {tmpdir} from 'node:os';
import {applyAction,createCase,functionalHash,criterionHash,hash} from '../src/onboarding-v4/model.js';
import {CaseStore} from '../src/onboarding-v4/store.js';
import {KnowledgeCatalog} from '../src/onboarding-v4/knowledge-catalog.js';
import {ContextFileService} from '../src/onboarding-v4/context-files.js';
import {contextDependencyHash,getContextSelection} from '../src/onboarding-v4/context-state.js';
import {composeBrief} from '../src/onboarding-v4/case-brief.js';

const owner={id:'synthetic-owner',name:'Analista simulado',authenticated:true,roles:['editor','coordinator']};
const reviewer={id:'synthetic-reviewer',authenticated:true,roles:['reviewer']};
const users=[owner,reviewer];
const profile=()=>({relationship:'prospect',engagement:'presales',purpose:'adaptation',organizationLabel:'Organización simulada',productLabel:'Producto simulado',productVersion:'',businessObjective:'Adaptar el proceso existente.',currentOperation:'',productBaselineSourceIds:[],requirementSourceIds:[]});
const create=()=>createCase({id:randomUUID(),title:'Caso sintético',actor:owner,clientRequestId:randomUUID(),payloadHash:'fixture'});
const action=(state,value=profile(),requestId=randomUUID())=>({type:'context-profile',expectedRevision:state.revision,clientRequestId:requestId,profile:value});
const extractorIdentity={id:'synthetic',version:'1',configHash:'a'.repeat(64)};
const extracted=(status='ready')=>({status,mediaType:'text/plain',extractor:extractorIdentity,fragments:[{text:'Regla sintética.',locator:{kind:'lines',label:'L1',start:1,end:1}}],coverage:{unit:'character',discoveredUnits:15,processedUnits:15,omittedUnits:0,limitations:status==='partial'?['Lectura parcial simulada']:[]}});
async function fixture(t,options={}){
 const dir=await mkdtemp(path.join(tmpdir(),'meeting-context-')),store=new CaseStore({dataDir:dir}),catalog=new KnowledgeCatalog();
 const state=create();await store.write(state);
 const files=new ContextFileService({store,catalog,users,extractor:{available:async()=>({available:true,extractor:extractorIdentity}),extract:async()=>extracted(),...options.extractor},...options});
 t.after(async()=>{await files.drain();await rm(dir,{recursive:true,force:true});});
 return {store,catalog,files,state,input:async(extra={})=>({expectedRevision:(await store.read(state.id)).revision,clientRequestId:randomUUID(),...extra})};
}

test('CTX profile supports a prospect without Azure and invalidates accepted content without changing its ACL',()=>{
 const state=create();state.workflowState='accepted';state.functional.criteria=[{id:'AC-1',text:'Una condición',expectedOutcome:'Un resultado',sourceRefs:[],reviewerId:reviewer.id,authorId:owner.id,criterionVersion:1}];
 const oldHash=functionalHash(state),oldCriterion=criterionHash(state,'AC-1'),oldContext=contextDependencyHash(state);
 let next;assert.doesNotThrow(()=>{next=applyAction(state,action(state),owner,users);},'approved profile must be saved on a manual case');
 assert.equal(next.contextProfile.purpose,'adaptation');assert.equal(next.contextProfile.version,1);assert.equal(next.workflowState,'draft');assert.equal(next.functionalVersion,1);
 assert.notEqual(functionalHash(next),oldHash);assert.notEqual(criterionHash(next,'AC-1'),oldCriterion);assert.notEqual(contextDependencyHash(next),oldContext);
 assert.deepEqual(next.assignments,state.assignments);assert.deepEqual(next.sourceSnapshots,[]);assert.equal(next.history[0].contextProfile,undefined);
 const updated=applyAction(next,action(next,{...profile(),purpose:'configuration'}),owner,users);
 assert.equal(updated.history.at(-1).contextProfile.purpose,'adaptation');assert.equal(updated.contextProfile.version,2);
});

test('CTX profile preserves hashes of legacy cases, idempotent requests, and semantic no-op saves',()=>{
 const state=create();
 const expected=hash({functionalVersion:state.functionalVersion,functionalAuthorId:state.functionalAuthorId,functional:state.functional,sectionDeclarations:state.sectionDeclarations,assignments:state.assignments,sources:[],sourceReconciliationRequired:false});
 assert.equal(functionalHash(state),expected);
 const request=action(state);let saved;assert.doesNotThrow(()=>{saved=applyAction(state,request,owner,users);});
 assert.deepEqual(applyAction(saved,request,owner,users),saved);
 const noop=applyAction(saved,action(saved),owner,users);assert.equal(noop.contextProfile.version,1);assert.equal(noop.functionalVersion,saved.functionalVersion);assert.equal(noop.revision,saved.revision);
 assert.throws(()=>applyAction(saved,{...request,profile:{...profile(),purpose:'new-development'}},owner,users),{status:409});
 assert.throws(()=>applyAction(saved,action(state),owner,users),{status:409});
});

test('CTX profile rejects injected authority, unavailable references, and unconfigured editors',()=>{
 const state=create();
 assert.throws(()=>applyAction(state,action(state,{...profile(),clientId:'another-client'}),owner,users),{status:400});
 assert.throws(()=>applyAction(state,action(state,{...profile(),productBaselineSourceIds:['FILE-other-v1']}),owner,users),e=>e.status===400&&e.code==='context-profile-source');
 assert.throws(()=>applyAction(state,action(state),reviewer,users),{status:403});
 assert.throws(()=>applyAction(state,action(state),{...owner,id:'unknown'},users),{status:403});
});

test('CTX catalog includes declared product context as citable evidence without granting another project',async()=>{
 const state=create();let next;assert.doesNotThrow(()=>{next=applyAction(state,action(state),owner,users);});
 const catalog=new KnowledgeCatalog(),captured=await catalog.capture(next,owner,{caseOnly:true});
 assert.equal(captured.scope.coverage,'project-unmapped');assert.equal(captured.scope.projectId,null);
 const source=captured.sources.find(s=>s.id===`case.${state.id}.context-profile`);assert.ok(source,'context declaration must reach the authorized catalog');
 assert.match(source.text,/adaptation/);assert.match(source.text,/declarado/i);assert.match(composeBrief(next).text,/adaptation/);
 await assert.rejects(catalog.resolve(next,{...owner,id:'outsider'}),{status:403});
});

test('CTX coverage and brief do not count a queued upload as extracted or read by Hermes',async t=>{
 let finish;const f=await fixture(t,{extractor:{available:async()=>({available:true,extractor:extractorIdentity}),extract:()=>new Promise(r=>{finish=r;})}});
 const uploaded=await f.files.upload(f.state.id,owner,await f.input({name:'reglas.txt'}),{name:'reglas.txt',bytes:Buffer.from('Regla sintética.')});
 while(!finish)await new Promise(r=>setTimeout(r,1));
 const pending=await f.files.project(f.state.id,owner),pendingBrief=composeBrief(await f.store.read(f.state.id));
 finish(extracted());await f.files.drain();
 assert.equal(pending.coverageSummary?.extractedComplete,0,'queued file is not readable evidence');
 assert.equal(pendingBrief.sources.readable,0);
 await f.files.select(f.state.id,owner,await f.input({selectedSourceIds:[uploaded.file.versions[0].sourceId]}));
 const ready=await f.files.project(f.state.id,owner);assert.equal(ready.coverageSummary.extractedComplete,1);assert.equal(ready.coverageSummary.analyzedComplete,0);assert.equal(ready.coverageSummary.selectedNotAnalyzed,1);
});

test('CTX failed replacement preserves effective source, and a partial replacement needs explicit promotion',async t=>{
 let outcome='ready';const f=await fixture(t,{extractor:{available:async()=>({available:true,extractor:extractorIdentity}),extract:async()=>{if(outcome==='fail')throw Object.assign(Error('synthetic'),{code:'synthetic-failure'});return extracted(outcome);}}});
 const first=await f.files.upload(f.state.id,owner,await f.input({name:'reglas.txt'}),{name:'reglas.txt',bytes:Buffer.from('v1')});await f.files.drain();
 const original=first.file.versions[0].sourceId;
 await f.files.select(f.state.id,owner,await f.input({selectedSourceIds:[original]}));
 outcome='fail';await f.files.upload(f.state.id,owner,await f.input({name:'reglas.txt'}),{name:'reglas.txt',bytes:Buffer.from('v2')},first.file.id);await f.files.drain();
 let stored=await f.store.read(f.state.id);assert.equal(stored.contextFiles[0].activeVersion,1,'failed replacement must not replace usable v1');assert.deepEqual(getContextSelection(stored).selectedSourceIds,[original]);
 outcome='partial';await f.files.upload(f.state.id,owner,await f.input({name:'reglas.txt'}),{name:'reglas.txt',bytes:Buffer.from('v3')},first.file.id);await f.files.drain();
 stored=await f.store.read(f.state.id);assert.equal(stored.contextFiles[0].activeVersion,1);assert.equal(stored.contextFiles[0].pendingVersion,3);
 assert.equal(typeof f.files.promote,'function');
 await f.files.promote(f.state.id,owner,'file',first.file.id,await f.input({version:3,acceptPartial:true}));
 stored=await f.store.read(f.state.id);assert.equal(stored.contextFiles[0].activeVersion,3);assert.equal(stored.contextFiles[0].pendingVersion,null);assert.equal(getContextSelection(stored).selectedSourceIds[0],stored.contextFiles[0].versions[2].sourceId);
});

test('CTX superseded candidate cannot be selected before its verified promotion',async t=>{
 const f=await fixture(t),first=await f.files.upload(f.state.id,owner,await f.input({name:'reglas.txt'}),{name:'reglas.txt',bytes:Buffer.from('v1')});await f.files.drain();let finish;f.files.extractor.extract=()=>new Promise(r=>{finish=r;});const second=await f.files.upload(f.state.id,owner,await f.input({name:'reglas.txt'}),{name:'reglas.txt',bytes:Buffer.from('v2')},first.file.id);while(!finish)await new Promise(r=>setTimeout(r,1));await f.files.upload(f.state.id,owner,await f.input({name:'reglas.txt'}),{name:'reglas.txt',bytes:Buffer.from('v3')},first.file.id);let caught;try{await f.files.select(f.state.id,owner,await f.input({selectedSourceIds:[second.file.versions[1].sourceId]}));}catch(e){caught=e;}f.files.extractor.extract=async()=>extracted();finish(extracted());await f.files.drain();assert.equal(caught?.status,400,'an older queued candidate must stay outside inference');
});
