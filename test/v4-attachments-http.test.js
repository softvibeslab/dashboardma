import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {createV4Server} from '../src/onboarding-v4/server.js';
import {createCase,hash} from '../src/onboarding-v4/model.js';
import {CaseStore} from '../src/onboarding-v4/store.js';
import {KnowledgeCatalog,emptyKnowledgeCatalog} from '../src/onboarding-v4/knowledge-catalog.js';
import {AzureIntake} from '../src/onboarding-v2/azure-intake.js';

const originAzure='https://dev.azure.com/MobileappsAmerica';
const attachmentId='11111111-2222-4333-8444-555555555555';
const attachmentUrl=originAzure+'/_apis/wit/attachments/'+attachmentId;
const users=[{id:'owner',roles:['editor','coordinator'],name:'Editor de prueba',token:'synthetic-attachment-owner-token'},{id:'reader',roles:['qa'],name:'Lector de prueba',token:'synthetic-attachment-reader-token'}];
const actor={...users[0],authenticated:true};
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=','base64');
const pdf=Buffer.from('%PDF-1.4\n1 0 obj<</Type/Catalog>>endobj\n%%EOF\n');
function source(name='guide.sql',url=attachmentUrl){
 const attachment={name,url,sourceRevision:1,fetchedAt:'2026-11-27T10:00:00Z',status:'metadata-only'};
 const item=id=>({id,rev:1,fields:{'System.Title':'Documento sintético','System.TeamProject':'agileNestCorp'},attachments:[structuredClone(attachment)],relations:[{rel:'AttachedFile',url,attributes:{name}}],comments:{items:[]}});
 return {organization:originAzure,project:'agileNestCorp',root:item(8101),children:[item(8102)]};
}
async function fixture(t,{name='guide.sql',snapshot=source(name),fetcher,configured=true,catalogData=emptyKnowledgeCatalog()}={}){
 const dir=await mkdtemp(path.join(tmpdir(),'v4-attachments-')),requests=[];
 const catalog=new KnowledgeCatalog({catalog:catalogData});
 let payload=Buffer.from('SELECT 1 WHERE 2 < 3;\n'),headers={'content-type':'application/octet-stream'};
 const connector=new AzureIntake({token:configured?'synthetic-server-only-token':'',allowedIds:[8101],fetcher:async(url,options)=>{requests.push({url:String(url),options});return fetcher?fetcher(url,options):new Response(payload,{headers});}});
 const state=createCase({id:randomUUID(),title:'Adjuntos sintéticos',actor,clientRequestId:randomUUID(),payloadHash:'synthetic'});
 const sourceId='AZ-8101-r1-'+hash(snapshot).slice(0,12);
 state.sourceSnapshots=[{id:sourceId,kind:'azure',version:1,retrievedAt:'2026-11-27T10:00:00Z',sourceHash:hash(snapshot),snapshot}];
 const store=new CaseStore({dataDir:dir});await store.write(state);
 const server=createV4Server({dataDir:dir,users,authMode:'local-review',azureIntake:connector,knowledgeCatalog:catalog});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const base=`http://127.0.0.1:${server.address().port}/dashboard/onboarding-v4`,origin=new URL(base).origin,cookies={};
 for(const user of users){const r=await fetch(base+'/api/login',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify({token:user.token})});assert.equal(r.status,200);cookies[user.id]=r.headers.get('set-cookie').split(';')[0];}
 const route=({id=state.id,source=sourceId,item=8101,index=0,mode='preview'}={})=>`/api/cases/${id}/sources/${encodeURIComponent(source)}/items/${item}/attachments/${index}?mode=${mode}`;
 const get=(options={},user='owner',suffix='')=>fetch(base+route(options)+suffix,{headers: user?{cookie:cookies[user]}:{}});
 t.after(async()=>{server.closeAllConnections();await new Promise(resolve=>server.close(resolve));await rm(dir,{recursive:true,force:true});});
 return {get,route,base,state,store,catalog,requests,connector,setPayload:(bytes,type='application/octet-stream')=>{payload=Buffer.from(bytes);headers={'content-type':type};},saved:()=>readFile(store.file(state.id),'utf8')};
}

test('attachment endpoint serves literal UTF-8 from root and child without changing source or case',async t=>{
 const f=await fixture(t),before=await f.saved();
 for(const item of [8101,8102]){const r=await f.get({item});assert.equal(r.status,200,await r.clone().text());assert.equal(await r.text(),'SELECT 1 WHERE 2 < 3;\n');assert.equal(r.headers.get('content-type'),'text/plain; charset=utf-8');assert.equal(r.headers.get('cache-control'),'private, no-store');assert.equal(r.headers.get('x-content-type-options'),'nosniff');assert.match(r.headers.get('content-disposition'),/^inline;/);}
 assert.equal(await f.saved(),before);assert.equal(f.requests.length,2);
 assert.equal(f.requests[0].url,attachmentUrl+'?api-version=7.1');
 assert.equal(f.requests[0].options.redirect,'error');assert.match(f.requests[0].options.headers.authorization,/^Basic /);
});

test('attachment previews verify supported binary types and Office downloads preserve original bytes',async t=>{
 const fixtures=[['image.png',png,'image/png'],['guide.pdf',pdf,'application/pdf'],['image.jpg',Buffer.from([255,216,255,224,0,16,74,70,73,70,0,255,217]),'image/jpeg'],['image.webp',Buffer.from('RIFF\x04\x00\x00\x00WEBP','binary'),'image/webp']];
 for(const [name,bytes,type] of fixtures){const f=await fixture(t,{name});f.setPayload(bytes,type);const r=await f.get();assert.equal(r.status,200,name+': '+await r.clone().text());assert.equal(r.headers.get('content-type'),type);assert.deepEqual(Buffer.from(await r.arrayBuffer()),bytes);}
 const f=await fixture(t,{name:'casos de prueba.xlsx'}),bytes=Buffer.from([80,75,3,4,0,255,128]);f.setPayload(bytes,'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
 assert.equal((await f.get()).status,415);assert.equal(f.requests.length,0,'Unsupported preview must not download');
 const r=await f.get({mode:'download'});assert.equal(r.status,200);assert.equal(r.headers.get('content-type'),'application/octet-stream');assert.match(r.headers.get('content-disposition'),/^attachment;/);assert.deepEqual(Buffer.from(await r.arrayBuffer()),bytes);
});

test('attachment endpoint denies unauthenticated and unauthorized users and rechecks grants',async t=>{
 const f=await fixture(t),anonymous=await f.get({},null);assert.equal(anonymous.status,401);assert.match(anonymous.headers.get('content-security-policy'),/frame-ancestors 'self'/);assert.equal((await f.get({},'reader')).status,403);assert.equal(f.requests.length,0);
 f.catalog.catalog.caseReaders=[{caseId:f.state.id,actorIds:['reader']}];f.catalog.catalog.revision++;
 assert.equal((await f.get({},'reader')).status,200);
 f.catalog.catalog.caseReaders=[];f.catalog.catalog.revision++;
 assert.equal((await f.get({},'reader')).status,403);assert.equal(f.requests.length,1);
});

test('attachment endpoint rechecks access after fetching and does not expose bytes after revocation',async t=>{
 let f;f=await fixture(t,{fetcher:async()=>{f.catalog.catalog.caseReaders=[];f.catalog.catalog.revision++;return new Response('private synthetic text');}});
 f.catalog.catalog.caseReaders=[{caseId:f.state.id,actorIds:['reader']}];f.catalog.catalog.revision++;
 const r=await f.get({},'reader');assert.equal(r.status,403);assert.doesNotMatch(await r.text(),/private synthetic text/);
});

test('attachment endpoint requires exact source, work item, attachment and immutable snapshot integrity',async t=>{
 const f=await fixture(t);
 for(const options of [{source:'AZ-absent'},{item:9999},{index:1},{source:'../other'},{id:randomUUID()}])assert.equal((await f.get(options)).status,404,JSON.stringify(options));
 assert.equal(f.requests.length,0);
 const state=await f.store.read(f.state.id);state.sourceSnapshots[0].snapshot.root.attachments[0].name='tampered.txt';await f.store.write(state);
 assert.equal((await f.get()).status,409);assert.equal(f.requests.length,0);
});

test('attachment retrieval rejects absent relation, external origin and unsafe path before fetching',async t=>{
 for(const mutate of [s=>{s.root.relations=[];},s=>{s.root.relations[0].rel='Hyperlink';},s=>{s.root.attachments[0].url='https://example.test/file.txt';s.root.relations[0].url='https://example.test/file.txt';},s=>{s.root.attachments[0].url=originAzure+'/_apis/wit/workitems/8101';s.root.relations[0].url=s.root.attachments[0].url;},s=>{s.root.fields['System.TeamProject']='other-project';}]){
  const s=source();mutate(s);const f=await fixture(t,{snapshot:s});const r=await f.get();assert.ok([403,404,409].includes(r.status),await r.text());assert.equal(f.requests.length,0);
 }
 const s=source('guide.sql',attachmentUrl+'?evil=one&download=true');const f=await fixture(t,{snapshot:s});assert.equal((await f.get()).status,200);assert.equal(f.requests[0].url,attachmentUrl+'?api-version=7.1');
});

test('attachment route rejects unsupported query parameters and invalid modes',async t=>{
 const f=await fixture(t);
 for(const [options,suffix] of [[{mode:'html'},''],[{},'&mode=download'],[{},'&url=https://example.test/a'],[{index:'-1'},''],[{index:'00'},'']])assert.ok([400,404].includes((await f.get(options,'owner',suffix)).status));
 assert.equal(f.requests.length,0);
});

test('attachment preview rejects invalid UTF-8 and binary/type masquerading without altering originals',async t=>{
 const f=await fixture(t);for(const bytes of [Buffer.from([0xff,0xfe,0x00]),Buffer.from('text\0binary')]){f.setPayload(bytes);assert.equal((await f.get()).status,415);const r=await f.get({mode:'download'});assert.deepEqual(Buffer.from(await r.arrayBuffer()),bytes);}
 const g=await fixture(t,{name:'fake.pdf'});g.setPayload('<html><script>alert(1)</script></html>','application/pdf');assert.equal((await g.get()).status,415);
 const h=await fixture(t,{name:'fake.png'});h.setPayload(png,'text/html');assert.equal((await h.get()).status,415);
});

test('attachment text limits apply independently to UTF-8 bytes and character count',async t=>{
 const f=await fixture(t);
 for(const [text,status] of [['€'.repeat(349525)+'a',200],['€'.repeat(349525)+'aa',413],['a'.repeat(500000),200],['a'.repeat(500001),413],['',200]]){f.setPayload(text);const r=await f.get();assert.equal(r.status,status,'bytes='+Buffer.byteLength(text)+' chars='+text.length);await r.arrayBuffer();}
});

test('attachment byte limits are enforced with and without Content-Length, preserving exact 20 MiB download',async t=>{
 const bytes=Buffer.alloc(20*1024*1024,42),f=await fixture(t,{name:'fixture.zip'});f.setPayload(bytes);
 let r=await f.get({mode:'download'});assert.equal(r.status,200);assert.deepEqual(Buffer.from(await r.arrayBuffer()),bytes);
 f.setPayload(Buffer.concat([bytes,Buffer.from([42])]));r=await f.get({mode:'download'});assert.equal(r.status,413);await r.arrayBuffer();
 const g=await fixture(t,{fetcher:async()=>new Response('short',{headers:{'content-length':String(20*1024*1024+1)}})});assert.equal((await g.get({mode:'download'})).status,413);
});

test('attachment transport exposes actionable errors without raw upstream details',async t=>{
 for(const [upstream,expected] of [[404,404],[410,410],[403,404],[401,502],[500,502]]){const f=await fixture(t,{fetcher:async()=>new Response('PRIVATE_UPSTREAM_DETAIL',{status:upstream})});const r=await f.get();assert.equal(r.status,expected);assert.doesNotMatch(await r.text(),/PRIVATE_UPSTREAM_DETAIL|synthetic-server-only-token/);}
 const f=await fixture(t,{fetcher:async()=>{throw Error('PRIVATE_NETWORK_DETAIL');}});const r=await f.get();assert.equal(r.status,502);assert.doesNotMatch(await r.text(),/PRIVATE_NETWORK_DETAIL/);
 const g=await fixture(t,{configured:false});assert.equal((await g.get()).status,503);assert.equal(g.requests.length,0);
});

test('attachment filenames cannot inject headers or paths and active downloads cannot render inline',async t=>{
 const f=await fixture(t,{name:'../../peligro\r\nInjected: true.html'}),payload=Buffer.from('<html>file download</html>');f.setPayload(payload,'text/html');assert.equal((await f.get()).status,415);
 const r=await f.get({mode:'download'});assert.equal(r.status,200);assert.equal(r.headers.get('injected'),null);assert.equal(r.headers.get('content-type'),'application/octet-stream');assert.doesNotMatch(r.headers.get('content-disposition'),/\.\.\/|\r|\n/);assert.deepEqual(Buffer.from(await r.arrayBuffer()),payload);
});
