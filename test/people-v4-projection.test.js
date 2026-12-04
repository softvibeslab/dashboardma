import test from 'node:test';
import assert from 'node:assert/strict';
import {createHmac} from 'node:crypto';
import {mkdtemp,writeFile,readFile,rm,mkdir} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {createPeopleServer} from '../src/people/server.js';
const actor={id:'fixture-coordinator',tid:'fixture-tenant',oid:'fixture-oid',roles:['coordinator'],name:'Coordinación ejemplo'};
const cookie=()=>{const p=Buffer.from(JSON.stringify({tid:actor.tid,oid:actor.oid,exp:Math.floor(Date.now()/1000)+600})).toString('base64url');return 'ma_ct_session='+p+'.'+createHmac('sha256','fixture-people-secret').update(p).digest('base64url');};
async function fixture(t,{blocked=false,orphan=false}={}){
 const dir=await mkdtemp(path.join(os.tmpdir(),'people-v4-projection-'));const dataFile=path.join(dir,'people.json'),directoryFile=path.join(dir,'source.json'),bindingsFile=path.join(dir,'bindings.json'),identitiesFile=path.join(dir,'roles.json'),directoryDir=path.join(dir,'derived');
 const source={source:'azure-devops-snapshot',syncedAt:'2026-11-01T12:00:00Z',users:[{id:'azure-a',name:'Ana ejemplo',email:'ana@example.invalid',projects:[]},{id:'azure-b',name:'Bruno ejemplo',email:'bruno@example.invalid',projects:[]}]};
 const bindings={schema:'people.v4-bindings.v1',bindings:[{personId:'azure-a',actorId:'v4-a',tid:'fixture-tenant',oid:'fixture-a'}]};
 await writeFile(directoryFile,JSON.stringify(source));await writeFile(bindingsFile,JSON.stringify(bindings));await writeFile(identitiesFile,JSON.stringify([{id:'v4-a',tid:'fixture-tenant',oid:orphan?'wrong-object':'fixture-a',roles:[]}])) ;
 await writeFile(dataFile,JSON.stringify({revision:4,areas:[{id:'qa',name:'QA',active:true},{id:'mobile',name:'Móvil',active:false}],people:[{id:'azure-a',areas:['qa'],primaryAreaId:'qa',responsibilities:['qa'],notes:'Preservar',enabled:true}],history:[]}));
 if(blocked)await writeFile(directoryDir,'not-a-directory');else {await mkdir(directoryDir);await writeFile(path.join(directoryDir,'team-directory.json'),JSON.stringify({schema:'onboarding.v4.team-directory.v1',revision:9,areas:[{id:'qa',name:'QA'},{id:'mobile',name:'Móvil',active:false}],memberships:[{actorId:'v4-a',primaryAreaId:'qa',areaIds:['qa']}]}));}
 const start=()=>createPeopleServer({directoryFile,dataFile,users:[actor,{id:'reader',tid:actor.tid,oid:'reader',roles:['reader']}],sessionSecret:'fixture-people-secret',v4Directory:{directoryDir,bindingsFile,identitiesFile}});
 const server=start();await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 t.after(async()=>{await new Promise(r=>server.close(r));await rm(dir,{recursive:true,force:true});});
 const request=(route,body)=>fetch(origin+route,{headers:{cookie:cookie(),...(body?{origin,'content-type':'application/json'}:{})},...(body?{method:'POST',body:JSON.stringify(body)}:{})});
 return {dir,dataFile,directoryFile,directoryDir,bindingsFile,identitiesFile,bindings,source,server,start,origin,request,state:async()=>{const r=await request('/dashboard/equipo/api/state');assert.equal(r.status,200);return r.json();}};
}
test('Equipo aliases preserve corporate auth and expose exact binding status without private IDs',async t=>{
 const f=await fixture(t);let r=await fetch(f.origin+'/dashboard/equipo/api/state');assert.equal(r.status,401);assert.match((await r.json()).loginUrl,/%2Fdashboard%2Fequipo%2F/);
 const s=await f.state();assert.equal(s.projection.status,'published');assert.equal(s.projection.revision,9);assert.match(s.projection.contentHash,/^[a-f0-9]{64}$/);assert.deepEqual(s.projection.linkedPersonIds,['azure-a']);assert.equal(s.projection.unlinkedCount,1);assert.ok(!JSON.stringify(s.projection).includes('fixture-tenant'));assert.ok(!JSON.stringify(s.projection).includes('fixture-a'));
 const old=await(await f.request('/dashboard/people/api/state')).json();assert.deepEqual(old.projection,s.projection);assert.equal(old.directory.users.length,2);
});
test('semantic changes advance projection once; notes and idempotent retries do not invalidate its revision',async t=>{
 const f=await fixture(t);await f.state();let r=await f.request('/dashboard/equipo/api/action',{type:'person.save',revision:4,confirm:true,id:'azure-a',data:{areas:['qa'],responsibilities:['qa'],enabled:true,notes:'Nueva nota'}});assert.equal(r.status,200);let s=await r.json();assert.equal(s.projection.revision,9);
 r=await f.request('/dashboard/equipo/api/action',{type:'area.save',revision:5,confirm:true,id:'qa',data:{name:'Quality Assurance',active:true}});assert.equal(r.status,200);s=await r.json();assert.equal(s.projection.revision,10);
 const before=await readFile(f.dataFile,'utf8');r=await f.request('/dashboard/equipo/api/v4/publish',{revision:6,confirm:true});assert.equal(r.status,200);assert.equal((await r.json()).projection.revision,10);assert.equal(await readFile(f.dataFile,'utf8'),before);
 assert.equal((await f.request('/dashboard/people/api/v4/publish',{revision:5,confirm:true})).status,409);
});
test('binding mismatch keeps last good projection and safe pending status; explicit repair recovers',async t=>{
 const f=await fixture(t,{orphan:true});const before=await readFile(path.join(f.directoryDir,'team-directory.json'),'utf8');let s=await f.state();assert.equal(s.projection.status,'pending');assert.equal(await readFile(path.join(f.directoryDir,'team-directory.json'),'utf8'),before);
 assert.ok(!JSON.stringify(s.projection).includes('wrong-object'));await writeFile(f.identitiesFile,JSON.stringify([{id:'v4-a',tid:'fixture-tenant',oid:'fixture-a',roles:[]}])) ;s=await f.state();assert.equal(s.projection.status,'published');assert.equal(s.projection.revision,9);
});
test('failed publication still saves People; GET retries without duplicating canonical history',async t=>{
 const f=await fixture(t,{blocked:true});const r=await f.request('/dashboard/equipo/api/action',{type:'person.areas',revision:4,confirm:true,id:'azure-a',data:{areas:[],primaryAreaId:null}});assert.equal(r.status,200);const saved=await r.json();assert.equal(saved.state.revision,5);assert.equal(saved.projection.status,'pending');assert.equal(saved.state.history.length,1);
 const before=await readFile(f.dataFile,'utf8');await rm(f.directoryDir);const repaired=await f.state();assert.equal(repaired.projection.status,'published');assert.equal(await readFile(f.dataFile,'utf8'),before);assert.deepEqual(JSON.parse(await readFile(path.join(f.directoryDir,'team-directory.json'),'utf8')).memberships,[]);
});
test('published areas cannot be deleted, archiving keeps memberships, and identity roles remain unchanged',async t=>{
 const f=await fixture(t);await f.state();const identities=await readFile(f.identitiesFile,'utf8');assert.equal((await f.request('/dashboard/equipo/api/action',{type:'area.delete',revision:4,confirm:true,id:'mobile'})).status,409);
 const r=await f.request('/dashboard/equipo/api/action',{type:'area.save',revision:4,confirm:true,id:'qa',data:{name:'QA',active:false}});assert.equal(r.status,200);const s=await r.json();assert.equal(s.projection.status,'published');const derived=JSON.parse(await readFile(path.join(f.directoryDir,'team-directory.json'),'utf8'));assert.equal(derived.areas.find(a=>a.id==='qa').active,false);assert.equal(derived.memberships[0].actorId,'v4-a');assert.equal(await readFile(f.identitiesFile,'utf8'),identities);
});
test('duplicate or orphan bindings fail closed without overwriting the published directory',async t=>{
 const f=await fixture(t);await f.state();const before=await readFile(path.join(f.directoryDir,'team-directory.json'),'utf8');
 for(const bindings of [[...f.bindings.bindings,...f.bindings.bindings],[{...f.bindings.bindings[0],personId:'missing-azure-person'}]]){await writeFile(f.bindingsFile,JSON.stringify({schema:'people.v4-bindings.v1',bindings}));assert.equal((await f.state()).projection.status,'pending');assert.equal(await readFile(path.join(f.directoryDir,'team-directory.json'),'utf8'),before);}
});
test('missing canonical state cannot replace a previously published directory with an empty projection',async t=>{
 const f=await fixture(t);await f.state();const before=await readFile(path.join(f.directoryDir,'team-directory.json'),'utf8');await rm(f.dataFile);
 const s=await f.state();assert.equal(s.projection.status,'pending');assert.equal(await readFile(path.join(f.directoryDir,'team-directory.json'),'utf8'),before);
});
test('unlinked people remain editable without auto-enrollment or a false per-person V4 link',async t=>{
 const f=await fixture(t);const r=await f.request('/dashboard/equipo/api/action',{type:'person.areas',revision:4,confirm:true,id:'azure-b',data:{areas:['qa'],primaryAreaId:'qa'}});assert.equal(r.status,200);const s=await r.json();assert.equal(s.state.people.length,2);assert.equal(s.projection.status,'published');assert.equal(s.projection.linkedPersonIds.includes('azure-b'),false);assert.equal(s.projection.unlinkedCount,1);
 const derived=JSON.parse(await readFile(path.join(f.directoryDir,'team-directory.json'),'utf8'));assert.equal(derived.memberships.length,1);assert.equal(derived.memberships[0].actorId,'v4-a');
});
test('publish retry requires coordinator, exact origin and explicit revision confirmation',async t=>{
 const f=await fixture(t),url=f.origin+'/dashboard/equipo/api/v4/publish';const p=Buffer.from(JSON.stringify({tid:actor.tid,oid:'reader',exp:Math.floor(Date.now()/1000)+600})).toString('base64url');const reader='ma_ct_session='+p+'.'+createHmac('sha256','fixture-people-secret').update(p).digest('base64url');
 const post=(origin,auth,body)=>fetch(url,{method:'POST',headers:{origin,cookie:auth,'content-type':'application/json'},body:JSON.stringify(body)});
 assert.equal((await post(f.origin,reader,{revision:4,confirm:true})).status,403);assert.equal((await post('https://evil.invalid',cookie(),{revision:4,confirm:true})).status,403);
 assert.equal((await post(f.origin,cookie(),{revision:4,confirm:false})).status,400);assert.equal((await post(f.origin,cookie(),{revision:4,confirm:true,roles:['coordinator']})).status,400);
});
test('restart recovers a persisted change before projection despite an orphan legacy lock, without duplicate history',async t=>{
 const f=await fixture(t);await f.server.ready;await new Promise(r=>f.server.close(r));
 const canonical=JSON.parse(await readFile(f.dataFile,'utf8'));canonical.revision=5;canonical.areas.find(a=>a.id==='qa').name='QA actualizada antes del reinicio';canonical.history.push({id:'synthetic-persisted-change',type:'area.save',recordId:'qa',revision:5});
 const canonicalBytes=JSON.stringify(canonical);await writeFile(f.dataFile,canonicalBytes);await writeFile(f.dataFile+'.lock','orphan-lock-from-stopped-writer');
 const restarted=f.start();await new Promise(r=>restarted.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+restarted.address().port;
 try{
  await restarted.ready;
  const response=await fetch(origin+'/dashboard/equipo/api/state',{headers:{cookie:cookie()}});assert.equal(response.status,200);
  const recovered=await response.json();assert.equal(recovered.projection.status,'published');assert.equal(recovered.projection.revision,10);assert.equal(recovered.state.revision,5);assert.equal(recovered.state.history.length,1);
  assert.equal(JSON.parse(await readFile(path.join(f.directoryDir,'team-directory.json'),'utf8')).areas.find(a=>a.id==='qa').name,'QA actualizada antes del reinicio');assert.equal(await readFile(f.dataFile,'utf8'),canonicalBytes);
  const retry=await fetch(origin+'/dashboard/equipo/api/v4/publish',{method:'POST',headers:{cookie:cookie(),origin,'content-type':'application/json'},body:JSON.stringify({revision:5,confirm:true})});assert.equal(retry.status,200);assert.equal((await retry.json()).projection.revision,10);assert.equal(await readFile(f.dataFile,'utf8'),canonicalBytes);
  assert.equal(await readFile(f.dataFile+'.lock','utf8'),'orphan-lock-from-stopped-writer');
 }finally{await new Promise(r=>restarted.close(r));}
});
