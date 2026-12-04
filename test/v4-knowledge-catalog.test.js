import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {createCase,hash,functionalHash} from '../src/onboarding-v4/model.js';
let mod={};try{mod=await import('../src/onboarding-v4/knowledge-catalog.js');}catch(e){if(e.code!=='ERR_MODULE_NOT_FOUND')throw e;}
const make=opts=>{assert.equal(typeof mod.KnowledgeCatalog,'function','Authorized project knowledge must be implemented');return new mod.KnowledgeCatalog(opts);};
const actor={id:'editor-a',roles:['editor'],authenticated:true};
const state=()=>createCase({id:randomUUID(),title:'Synthetic request',actor,clientRequestId:randomUUID(),payloadHash:hash('create')});
const catalog=s=>({schema:'onboarding.v4.knowledge-catalog.v1',revision:1,clients:[{id:'client-a',name:'A'},{id:'client-b',name:'B'}],projects:[
 {id:'project-a',clientId:'client-a',name:'A',readerActorIds:['editor-a'],azureBindings:[{organization:'synthetic',project:'alpha'}]},
 {id:'project-b',clientId:'client-a',name:'B',readerActorIds:['editor-a'],azureBindings:[]},
 {id:'project-c',clientId:'client-a',name:'C',readerActorIds:[],azureBindings:[]},
 {id:'project-d',clientId:'client-b',name:'D',readerActorIds:['editor-a'],azureBindings:[]}],caseBindings:[{caseId:s.id,projectId:'project-a'}],caseReaders:[],sources:[
 ...['a','b','c','d'].map(x=>({id:'source-'+x,scope:'project',projectId:'project-'+x,readerActorIds:['editor-a'],kind:'document',version:1,contentHash:hash('source '+x),status:'ready',locatorRoot:'source-'+x,approvedForReuse:false})),
 {id:'common-approved',scope:'common',readerActorIds:['editor-a'],kind:'document',version:1,contentHash:hash('common'),status:'ready',locatorRoot:'common',approvedForReuse:true,approvalRef:'synthetic-review'},
 {id:'common-draft',scope:'common',readerActorIds:['editor-a'],kind:'document',version:1,contentHash:hash('draft'),status:'ready',locatorRoot:'draft',approvedForReuse:false}],repositories:[]});

test('searches current project before authorized complementary sources and excludes foreign graphs',async()=>{
 const s=state(),calls=[];const k=make({catalog:catalog(s),readSource:async source=>{calls.push(source.id);return {text:source.id.startsWith('source-')?'source '+source.id.at(-1):'common',locator:'section-1'};}});
 const ctx=await k.capture(s,actor,{query:'source'});
 assert.deepEqual(calls,['source-a','source-b','common-approved']);
 assert.deepEqual(ctx.sources.filter(x=>x.kind==='document').map(x=>x.id),calls);
 assert.equal(ctx.primarySearchCompleted,true);assert.equal(ctx.scope.projectId,'project-a');
 assert.ok(ctx.manifest.sources.every(x=>x.contentHash&&x.locator));
});

test('editor role does not bypass missing project grants or contradictory bindings',async()=>{
 const s=state(),c=catalog(s);c.projects[0].readerActorIds=[];
 await assert.rejects(make({catalog:c}).resolve(s,actor),e=>e.code==='forbidden');
 const d=catalog(s);d.projects[1].azureBindings=[{organization:'synthetic',project:'beta'}];s.sourceSnapshots=[{id:'azure-1',snapshot:{organization:'synthetic',project:'beta'}}];
 await assert.rejects(make({catalog:d}).resolve(s,actor),e=>e.code==='scope-changed');
});

test('unmapped manual cases use authorized human fields and do not widen to all projects',async()=>{
 const s=state(),calls=[];s.functional.need='Need from human';const c=catalog(s);c.caseBindings=[];
 const k=make({catalog:c,readSource:async x=>{calls.push(x);return {text:'unused'};}});const ctx=await k.capture(s,actor);
 assert.equal(ctx.scope.coverage,'project-unmapped');assert.deepEqual(calls,[]);assert.ok(ctx.sources.some(x=>x.kind==='case-field'&&x.text.includes('Need from human')));
 await assert.rejects(k.resolve(s,{id:'outsider',roles:['editor'],authenticated:true}),e=>e.code==='forbidden');
});

test('draft inclusion is explicit, hash bound, never persists and rejects authority fields',async()=>{
 const s=state(),k=make({catalog:catalog(s)}),before=structuredClone(s),values={need:'Unsaved synthetic need'};
 const ctx=await k.capture(s,actor);assert.ok(!JSON.stringify(ctx).includes('Unsaved synthetic need'));
 const draft={baseFunctionalVersion:s.functionalVersion,baseFunctionalHash:functionalHash(s),draftHash:hash(values),values};
 const captured=await k.capture(s,actor,{draft});assert.equal(captured.draft.draftHash,draft.draftHash);assert.deepEqual(s,before);
 await assert.rejects(k.capture(s,actor,{draft:{...draft,values:{roles:['editor']}}}),e=>e.status===400);
 await assert.rejects(k.capture(s,actor,{draft:{...draft,draftHash:hash('wrong')}}),e=>e.code==='invalid-input');
});

test('source version or revoked grant invalidates captured context while irrelevant catalog changes do not',async()=>{
 const s=state(),dir=await mkdtemp(path.join(os.tmpdir(),'v4-knowledge-')),file=path.join(dir,'catalog.json');let c=catalog(s);await writeFile(file,JSON.stringify(c));
 try{const k=make({filePath:file,readSource:async src=>({text:src.id.startsWith('source-')?'source '+src.id.at(-1):'common'})});const ctx=await k.capture(s,actor);
 c.revision++;c.clients[1].name='Renamed other client';await writeFile(file,JSON.stringify(c));await k.revalidate(s,actor,ctx);
 c.revision++;c.sources[0].version++;c.sources[0].contentHash=hash('changed');await writeFile(file,JSON.stringify(c));await assert.rejects(k.revalidate(s,actor,ctx),e=>e.code==='proposal-stale');await k.revalidate(s,actor,ctx,{allowStaleContent:true});
 c.revision++;c.projects[0].readerActorIds=[];await writeFile(file,JSON.stringify(c));await assert.rejects(k.revalidate(s,actor,ctx),e=>['forbidden','scope-changed'].includes(e.code));await assert.rejects(k.revalidate(s,actor,ctx,{allowStaleContent:true}),e=>e.code==='forbidden');
 }finally{await rm(dir,{recursive:true,force:true});}
});

test('missing extractors and unread attachments are coverage rather than invented source text',async()=>{
 const s=state(),k=make({catalog:catalog(s)}),ctx=await k.capture(s,actor);
 assert.ok(ctx.coverage.unavailableSourceIds.includes('source-a'));assert.ok(!ctx.sources.some(x=>x.id==='source-a'));
 assert.ok(ctx.manifest.sources.find(x=>x.id==='source-a').coverage==='not-read');
});

test('catalog validates duplicate bindings, source grants and approval metadata',async()=>{
 const s=state(),c=catalog(s);c.projects[1].azureBindings=[{organization:'synthetic',project:'alpha'}];await assert.rejects(make({catalog:c}).resolve(s,actor),e=>e.code==='catalog-invalid');
 const d=catalog(s);delete d.sources.find(x=>x.id==='common-approved').approvalRef;await assert.rejects(make({catalog:d}).resolve(s,actor),e=>e.code==='catalog-invalid');
});

test('bounded selection declares partial coverage and retains relevant late information',async()=>{
 const s=state(),c=catalog(s),long='irrelevant '.repeat(12000)+' IMPORTANT synthetic late condition';c.sources=[{...c.sources[0],contentHash:hash(long)}];
 const ctx=await make({catalog:c,readSource:async()=>({text:long,locator:'lines-1'})}).capture(s,actor,{query:'IMPORTANT',maxBytes:12000});
 assert.ok(Buffer.byteLength(JSON.stringify(ctx))<=12000);assert.ok(ctx.sources.some(x=>x.text.includes('IMPORTANT')));assert.ok(ctx.coverage.partial);
});
