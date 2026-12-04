import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm,readFile,writeFile,mkdir,lstat,symlink} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {CaseStore} from '../src/onboarding-v4/store.js';
import {createCase} from '../src/onboarding-v4/model.js';
import {KnowledgeCatalog} from '../src/onboarding-v4/knowledge-catalog.js';
import {ContextFileService} from '../src/onboarding-v4/context-files.js';
import {contextDependencyHash,getContextSelection} from '../src/onboarding-v4/context-state.js';

const actor={id:'synthetic-owner',authenticated:true,roles:['editor','coordinator']};
const coverage={unit:'character',discoveredUnits:12,processedUnits:12,omittedUnits:0,limitations:[],ocr:{engineId:null,engineVersion:null,configuredLanguages:[],processedUnits:0,failedUnits:0,omittedUnits:0,units:[]}};
const extracted=()=>({status:'ready',mediaType:'text/plain',extractor:{id:'fixture',version:'1',configHash:'1'.repeat(64)},coverage,fragments:[{text:'hello source',ocrUnitOrdinal:null,locator:{kind:'lines',label:'L1',start:0,end:12,box:null}}]});
async function fixture(t,options={}){
 const dataDir=await mkdtemp(path.join(tmpdir(),'v4-context-')),store=new CaseStore({dataDir}),catalog=new KnowledgeCatalog();
 const state=createCase({id:randomUUID(),title:'Synthetic context',actor,clientRequestId:randomUUID(),payloadHash:'synthetic'});await store.write(state);
 const service=new ContextFileService({store,catalog,users:[actor],...options,extractor:{available:async()=>({available:true,extractor:extracted().extractor}),extract:async()=>extracted(),...options.extractor}});
 t.after(async()=>{await service.drain();await rm(dataDir,{recursive:true,force:true});});
 const input=async(extra={})=>({expectedRevision:(await store.read(state.id)).revision,clientRequestId:randomUUID(),...extra});
 return {service,store,catalog,id:state.id,dataDir,input};
}

test('upload stores immutable original, extracts asynchronously, exposes version and fragments',async t=>{
 const f=await fixture(t),result=await f.service.upload(f.id,actor,await f.input({name:'guide.sql'}),{name:'guide.sql',bytes:Buffer.from('hello source')});
 assert.equal(result.file.versions[0].status,'queued');assert.equal(result.file.activeVersion,1);assert.equal(result.job.status,'queued');
 await f.service.drain();const p=await f.service.project(f.id,actor);
 assert.equal(p.files[0].versions[0].status,'ready');assert.equal(p.sources.find(s=>s.kind==='file').selected,false);
 const bytes=await f.service.content(f.id,actor,{kind:'file',id:result.file.id,version:1,mode:'download'});assert.equal(bytes.body.toString(),'hello source');
 const fragments=await f.service.readSource({caseId:f.id,sourceId:result.file.versions[0].sourceId});assert.equal(fragments.fragments[0].text,'hello source');
});

test('upload replay is stable; changed bytes with same request id conflict',async t=>{
 const f=await fixture(t),input=await f.input({name:'a.txt'}),file={name:'a.txt',bytes:Buffer.from('first')};
 const a=await f.service.upload(f.id,actor,input,file);await f.service.drain();
 const b=await f.service.upload(f.id,actor,input,file);assert.equal(b.file.id,a.file.id);assert.equal((await f.service.project(f.id,actor)).files.length,1);
 await assert.rejects(f.service.upload(f.id,actor,input,{...file,bytes:Buffer.from('second')}),{status:409,code:'request-conflict'});
});

test('file versions preserve prior originals and selected replacement; exclusion is reversible',async t=>{
 const f=await fixture(t),a=await f.service.upload(f.id,actor,await f.input({name:'a.txt'}),{name:'a.txt',bytes:Buffer.from('first')});await f.service.drain();
 await f.service.select(f.id,actor,await f.input({selectedSourceIds:[a.file.versions[0].sourceId]}));
 const b=await f.service.upload(f.id,actor,await f.input({name:'a.txt'}),{name:'a.txt',bytes:Buffer.from('second')},a.file.id);await f.service.drain();
 assert.equal(b.file.activeVersion,1);assert.equal(b.file.pendingVersion,2);const p=await f.service.project(f.id,actor);assert.equal(p.files[0].activeVersion,2);assert.equal(p.files[0].versions.length,2);
 assert(p.selection.selectedSourceIds.includes(b.file.versions[1].sourceId));assert(!p.selection.selectedSourceIds.includes(a.file.versions[0].sourceId));
 await f.service.select(f.id,actor,await f.input({selectedSourceIds:[]}));assert.equal((await f.service.project(f.id,actor)).sources.find(s=>s.id===b.file.versions[1].sourceId).selected,false);
 const old=await f.service.content(f.id,actor,{kind:'file',id:a.file.id,version:1,mode:'download'});assert.equal(old.body.toString(),'first');
});

test('mutations require case access, editor role, revision and known fields before storing',async t=>{
 const f=await fixture(t),input=await f.input({name:'a.txt'}),file={name:'a.txt',bytes:Buffer.from('abc')};
 await assert.rejects(f.service.upload(f.id,{...actor,id:'other'},input,file),{status:403});
 await assert.rejects(f.service.upload(f.id,{...actor,roles:['qa']},input,file),{status:403});
 await assert.rejects(f.service.upload(f.id,actor,{...input,expectedRevision:999},file),{status:409});
 await assert.rejects(f.service.upload(f.id,actor,{...input,url:'http://evil.invalid'},file),{status:400});
 assert.equal((await f.service.project(f.id,actor)).files.length,0);
});

test('oversized, empty and unsupported uploads reject without reserving a source',async t=>{
 const f=await fixture(t);for(const [name,bytes,status]of [['a.txt',Buffer.alloc(20*1024*1024+1),413],['empty.txt',Buffer.alloc(0),400],['a.exe',Buffer.from('MZ'),415]])await assert.rejects(f.service.upload(f.id,actor,await f.input({name}),{name,bytes}),{status});
 assert.equal((await f.service.project(f.id,actor)).files.length,0);
});

test('URL registration never fetches; explicit capture creates version and requires-access is truthful',async t=>{
 let calls=0;const f=await fixture(t,{urlCapture:{capture:async()=>{calls++;return {status:'requires-access',httpStatus:403,originalUrl:'https://example.org/private',finalUrl:'https://example.org/private',redirectChain:[],errorCode:'url-access-required'};}}});
 const result=await f.service.registerUrl(f.id,actor,await f.input({name:'Source',url:'https://example.org/private'}));assert.equal(calls,0);assert.equal(result.url.activeVersion,0);
 await f.service.captureUrl(f.id,actor,result.url.id,await f.input());await f.service.drain();const p=await f.service.project(f.id,actor);
 assert.equal(calls,1);assert.equal(p.urls[0].captures[0].status,'requires-access');assert.equal(p.urls[0].captures[0].originalHash,null);assert.equal(p.urls[0].captures[0].fragmentCount,0);
});

test('capture stores content and refresh is versioned without network on reads',async t=>{
 let calls=0;const f=await fixture(t,{urlCapture:{capture:async originalUrl=>({status:'captured',bytes:Buffer.from('version '+(++calls)),name:'source.txt',mediaType:'text/plain',originalUrl,finalUrl:originalUrl,redirectChain:[],httpStatus:200,capturedAt:new Date().toISOString()})}});
 const r=await f.service.registerUrl(f.id,actor,await f.input({name:'Source',url:'https://example.org/source.txt'}));
 for(let i=0;i<2;i++){await f.service.captureUrl(f.id,actor,r.url.id,await f.input());await f.service.drain();}
 const p=await f.service.project(f.id,actor);assert.equal(p.urls[0].captures.length,2);assert.notEqual(p.urls[0].captures[0].originalHash,p.urls[0].captures[1].originalHash);
 const c=await f.service.content(f.id,actor,{kind:'url',id:r.url.id,version:1,mode:'download'});assert.equal(c.body.toString(),'version 1');assert.equal(calls,2);
});

test('grant revoked during extraction prevents publication and unauthorized readers see nothing',async t=>{
 let finish;const f=await fixture(t,{extractor:{extract:()=>new Promise(resolve=>{finish=resolve;})}});
 const r=await f.service.upload(f.id,actor,await f.input({name:'a.txt'}),{name:'a.txt',bytes:Buffer.from('abc')});
 while(!finish)await new Promise(resolve=>setTimeout(resolve,5));
 await f.store.serial(async()=>{const state=await f.store.read(f.id);state.createdBy='other';state.assignments.functionalOwnerId='other';await f.store.write(state);});finish(extracted());await f.service.drain();
 await assert.rejects(f.service.project(f.id,actor),{status:403});assert.notEqual((await f.store.read(f.id)).contextFiles[0].versions[0].status,'ready');
});

test('original corruption is rejected before bytes are served',async t=>{
 const f=await fixture(t),r=await f.service.upload(f.id,actor,await f.input({name:'a.txt'}),{name:'a.txt',bytes:Buffer.from('abc')});await f.service.drain();
 await writeFile(path.join(f.dataDir,'context-files',f.id,r.file.id,'1','original'),'tampered');
 await assert.rejects(f.service.content(f.id,actor,{kind:'file',id:r.file.id,version:1,mode:'download'}),{code:'context-integrity'});
});
test('restart marks reserved jobs interrupted and only an explicit retry runs extraction',async t=>{
 const f=await fixture(t),r=await f.service.upload(f.id,actor,await f.input({name:'a.txt'}),{name:'a.txt',bytes:Buffer.from('abc')});await f.service.drain();
 await f.store.serial(async()=>{const s=await f.store.read(f.id);s.contextFileJobs[0].status='running';s.contextFiles[0].versions[0].status='extracting';await f.store.write(s);});
 let calls=0;const recovered=new ContextFileService({store:f.store,catalog:f.catalog,users:[actor],extractor:{available:async()=>({available:true,extractor:extracted().extractor}),extract:async()=>{calls++;return extracted();}}});await recovered.ready;
 const p=await recovered.project(f.id,actor);assert.equal(p.jobs[0].status,'interrupted');assert.equal(p.files[0].versions[0].status,'interrupted');assert.equal(calls,0);
 await recovered.retry(f.id,actor,r.file.id,1,await f.input());await recovered.drain();assert.equal(calls,1);assert.equal((await recovered.project(f.id,actor)).files[0].versions[0].status,'ready');
});
test('source quota includes registered URLs and rejected upload does not leave a manifest',async t=>{
 const f=await fixture(t);for(let i=0;i<20;i++)await f.service.registerUrl(f.id,actor,await f.input({name:'Source '+i,url:`https://example.org/${i}.txt`}));
 await assert.rejects(f.service.upload(f.id,actor,await f.input({name:'a.txt'}),{name:'a.txt',bytes:Buffer.from('abc')}),{status:409,code:'context-capacity'});assert.equal((await f.service.project(f.id,actor)).files.length,0);
});
test('capture replay never refetches and prior capture can be selected explicitly',async t=>{
 let calls=0;const f=await fixture(t,{urlCapture:{capture:async originalUrl=>({status:'captured',bytes:Buffer.from('result'+(++calls)),name:'a.txt',originalUrl,finalUrl:originalUrl,httpStatus:200,redirectChain:[],capturedAt:new Date().toISOString()})}});
 const r=await f.service.registerUrl(f.id,actor,await f.input({name:'Source',url:'https://example.org/a.txt'}));const input=await f.input();
 await f.service.captureUrl(f.id,actor,r.url.id,input);await f.service.drain();await f.service.captureUrl(f.id,actor,r.url.id,input);assert.equal(calls,1);
 await f.service.captureUrl(f.id,actor,r.url.id,await f.input());await f.service.drain();const p=await f.service.project(f.id,actor),old=p.urls[0].captures[0];
 await f.service.select(f.id,actor,await f.input({selectedSourceIds:[old.sourceId]}));assert.deepEqual((await f.service.project(f.id,actor)).selection.selectedSourceIds,[old.sourceId]);assert.equal(calls,2);
});
test('omitted extractor units cannot be announced as complete reading',async t=>{
 const f=await fixture(t,{extractor:{extract:async()=>({...extracted(),coverage:{...coverage,discoveredUnits:20,processedUnits:10,omittedUnits:10,limitations:['Synthetic omitted units']}})}});
 await f.service.upload(f.id,actor,await f.input({name:'a.txt'}),{name:'a.txt',bytes:Buffer.from('abc')});await f.service.drain();assert.equal((await f.service.project(f.id,actor)).files[0].versions[0].status,'partial');
});
test('recovery removes only unreferenced own version folders and preserves originals and symlinks',async t=>{
 const f=await fixture(t),r=await f.service.upload(f.id,actor,await f.input({name:'a.txt'}),{name:'a.txt',bytes:Buffer.from('abc')});await f.service.drain();
 const orphan=path.join(f.dataDir,'context-files',f.id,randomUUID(),'1');await mkdir(orphan,{recursive:true});await writeFile(path.join(orphan,'original'),'orphan');
 const outside=path.join(f.dataDir,'keep');await mkdir(outside);await writeFile(path.join(outside,'original'),'preserve');const link=path.join(f.dataDir,'context-files',f.id,randomUUID());await symlink(outside,link);
 const recovered=new ContextFileService({store:f.store,catalog:f.catalog,users:[actor],extractor:{extract:async()=>extracted()}});await recovered.ready;
 await assert.rejects(lstat(orphan),{code:'ENOENT'});assert((await lstat(link)).isSymbolicLink());assert.equal(await readFile(path.join(outside,'original'),'utf8'),'preserve');
 assert.equal((await recovered.content(f.id,actor,{kind:'file',id:r.file.id,version:1,mode:'download'})).body.toString(),'abc');
});
test('failed extraction pins worker identity and retry rejects a different configuration without touching originals',async t=>{
 const original=extracted().extractor;let current=original,calls=0;
 const f=await fixture(t,{extractor:{available:async()=>({available:true,extractor:current}),extract:async()=>{calls++;throw Object.assign(Error('Synthetic failure'),{code:'extractor-interrupted',status:503});}}});
 const r=await f.service.upload(f.id,actor,await f.input({name:'a.txt'}),{name:'a.txt',bytes:Buffer.from('abc')});await f.service.drain();
 const state=await f.store.read(f.id);assert.deepEqual(state.contextFiles[0].versions[0].extractor,original);assert.deepEqual(state.contextFileJobs[0].extractorIdentity,original);assert.equal(state.contextFiles[0].versions[0].status,'failed');
 current={...original,configHash:'2'.repeat(64)};
 await assert.rejects(f.service.retry(f.id,actor,r.file.id,1,await f.input()),{status:409,code:'extractor-changed'});assert.equal(calls,1);
 assert.equal((await f.service.content(f.id,actor,{kind:'file',id:r.file.id,version:1,mode:'download'})).body.toString(),'abc');await assert.rejects(lstat(path.join(f.dataDir,'context-files',f.id,r.file.id,'1','fragments.json')),{code:'ENOENT'});
});
test('unavailable worker has no reservation; first available retry reserves and validates output identity',async t=>{
 const identity=extracted().extractor;let available=false,calls=0,changed=false;
 const f=await fixture(t,{extractor:{available:async()=>({available,extractor:identity}),extract:async()=>{calls++;return {...extracted(),extractor:changed?{...identity,version:'2'}:identity};}}});
 const r=await f.service.upload(f.id,actor,await f.input({name:'a.txt'}),{name:'a.txt',bytes:Buffer.from('abc')});await f.service.drain();assert.equal(calls,0);assert.equal((await f.store.read(f.id)).contextFiles[0].versions[0].extractor,null);
 available=true;changed=true;await f.service.retry(f.id,actor,r.file.id,1,await f.input());await f.service.drain();const state=await f.store.read(f.id);assert.equal(calls,1);assert.deepEqual(state.contextFiles[0].versions[0].extractor,identity);assert.equal(state.contextFiles[0].versions[0].errorCode,'extractor-changed');assert.equal(state.contextFiles[0].versions[0].fragmentCount,0);
 changed=false;await f.service.retry(f.id,actor,r.file.id,1,await f.input());await f.service.drain();assert.equal((await f.store.read(f.id)).contextFiles[0].versions[0].status,'ready');
});

test('new excluded upload preserves effective context until explicit selection and is not retrieved',async t=>{
 const f=await fixture(t),before=await f.store.read(f.id),selection=getContextSelection(before),binding=contextDependencyHash(before);let reads=0;
 f.catalog.setContextReader(async(state,source)=>{reads++;return f.service.readFragments(state,source);});
 const initial=await f.catalog.capture(before,actor,{caseOnly:true,maxBytes:16000});
 const uploaded=await f.service.upload(f.id,actor,await f.input({name:'new.txt'}),{name:'new.txt',bytes:Buffer.from('hello source')});
 assert.deepEqual(uploaded.selection,selection);assert.equal(contextDependencyHash(await f.store.read(f.id)),binding);
 await f.service.drain();const ready=await f.store.read(f.id);assert.deepEqual(getContextSelection(ready),selection);assert.equal(contextDependencyHash(ready),binding);
 const excluded=await f.catalog.capture(ready,actor,{caseOnly:true,maxBytes:16000});assert.equal(reads,0);assert.deepEqual(excluded.binding.sources,initial.binding.sources);assert.equal(excluded.contextDependencyHash,initial.contextDependencyHash);assert(!excluded.sources.some(s=>s.kind==='file'));
 await f.service.select(f.id,actor,await f.input({selectedSourceIds:[uploaded.file.versions[0].sourceId]}));
 const included=await f.catalog.capture(await f.store.read(f.id),actor,{caseOnly:true,maxBytes:16000});assert.equal(reads,1);assert(included.sources.some(s=>s.kind==='file'&&s.text==='hello source'));assert.notEqual(included.contextDependencyHash,binding);
});

test('new URL registration and repeated excluded captures preserve selection and effective hash',async t=>{
 let calls=0;const f=await fixture(t,{urlCapture:{capture:async originalUrl=>({status:'captured',bytes:Buffer.from('capture '+(++calls)),name:'url.txt',originalUrl,finalUrl:originalUrl,httpStatus:200,redirectChain:[],capturedAt:new Date().toISOString()})}});
 const before=await f.store.read(f.id),selection=getContextSelection(before),binding=contextDependencyHash(before);
 const registered=await f.service.registerUrl(f.id,actor,await f.input({name:'URL',url:'https://example.org/source.txt'}));assert.deepEqual(registered.selection,selection);assert.equal(calls,0);assert.equal(contextDependencyHash(await f.store.read(f.id)),binding);
 for(let i=0;i<2;i++){
  const capture=await f.service.captureUrl(f.id,actor,registered.url.id,await f.input());assert.deepEqual(capture.selection,selection);assert.equal(contextDependencyHash(await f.store.read(f.id)),binding);
  await f.service.drain();assert.deepEqual(getContextSelection(await f.store.read(f.id)),selection);assert.equal(contextDependencyHash(await f.store.read(f.id)),binding);
 }
 assert.equal(calls,2);assert((await f.service.project(f.id,actor)).sources.filter(s=>s.kind==='url').every(s=>s.selected===false));
});

test('versions of excluded files stay excluded without changing another saved selection',async t=>{
 const f=await fixture(t),chosen=await f.service.upload(f.id,actor,await f.input({name:'chosen.txt'}),{name:'chosen.txt',bytes:Buffer.from('chosen')});await f.service.drain();
 await f.service.select(f.id,actor,await f.input({selectedSourceIds:[chosen.file.versions[0].sourceId]}));
 const before=await f.store.read(f.id),selection=getContextSelection(before),binding=contextDependencyHash(before);
 const excluded=await f.service.upload(f.id,actor,await f.input({name:'excluded.txt'}),{name:'excluded.txt',bytes:Buffer.from('excluded one')});await f.service.drain();
 await f.service.upload(f.id,actor,await f.input({name:'excluded.txt'}),{name:'excluded.txt',bytes:Buffer.from('excluded two')},excluded.file.id);await f.service.drain();
 const after=await f.store.read(f.id);assert.deepEqual(getContextSelection(after),selection);assert.equal(contextDependencyHash(after),binding);assert.equal(after.contextFiles.find(f=>f.id===excluded.file.id).activeVersion,2);
});

test('selected URL refresh replaces only its source id and retains other saved choices in order',async t=>{
 const f=await fixture(t,{urlCapture:{capture:async originalUrl=>({status:'captured',bytes:Buffer.from('source'),name:'url.txt',originalUrl,finalUrl:originalUrl,httpStatus:200,redirectChain:[],capturedAt:new Date().toISOString()})}});
 const registered=await f.service.registerUrl(f.id,actor,await f.input({name:'URL',url:'https://example.org/source.txt'}));
 await f.service.captureUrl(f.id,actor,registered.url.id,await f.input());await f.service.drain();const first=(await f.service.project(f.id,actor)).urls[0].captures[0].sourceId;
 const file=await f.service.upload(f.id,actor,await f.input({name:'other.txt'}),{name:'other.txt',bytes:Buffer.from('other')});await f.service.drain();const other=file.file.versions[0].sourceId;
 await f.service.select(f.id,actor,await f.input({selectedSourceIds:[first,other]}));const before=getContextSelection(await f.store.read(f.id));
 const refreshed=await f.service.captureUrl(f.id,actor,registered.url.id,await f.input());const next=refreshed.capture.sourceId;assert.deepEqual(refreshed.selection.selectedSourceIds,[first,other]);assert.equal(refreshed.selection.revision,before.revision);
 await f.service.drain();const promoted=getContextSelection(await f.store.read(f.id));assert.deepEqual(promoted.selectedSourceIds,[next,other]);assert.equal(promoted.revision,before.revision+1);
});

test('legacy absent selection is frozen before introducing a source while existing choices remain unchanged',async t=>{
 const f=await fixture(t),old=await f.service.upload(f.id,actor,await f.input({name:'legacy.txt'}),{name:'legacy.txt',bytes:Buffer.from('legacy')});await f.service.drain();
 await f.store.serial(async()=>{const state=await f.store.read(f.id);delete state.contextSelection;state.sourceSnapshots=[{id:'synthetic-azure',version:1,snapshot:{root:{id:8101,rev:1,fields:{'System.Title':'Synthetic Azure context'},comments:{items:[]},attachments:[]},children:[]}}];await f.store.write(state);});
 const before=await f.store.read(f.id),selection=getContextSelection(before),binding=contextDependencyHash(before);assert(selection.selectedSourceIds.includes(old.file.versions[0].sourceId));assert(selection.selectedSourceIds.includes('AZ-8101-r1:title'));
 const added=await f.service.upload(f.id,actor,await f.input({name:'new.txt'}),{name:'new.txt',bytes:Buffer.from('new')});await f.service.drain();
 const after=await f.store.read(f.id);assert.deepEqual(after.contextSelection,selection);assert.equal(contextDependencyHash(after),binding);assert(!after.contextSelection.selectedSourceIds.includes(added.file.versions[0].sourceId));
});
