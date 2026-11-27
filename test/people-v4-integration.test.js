import test from 'node:test';
import assert from 'node:assert/strict';
import {createHmac} from 'node:crypto';
import {mkdtemp,writeFile,readFile,rm,mkdir} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {createPeopleServer} from '../src/people/server.js';
import {createV4Server} from '../src/onboarding-v4/server.js';
import {TeamDirectory} from '../src/onboarding-v4/team-directory.js';

test('same canonical edits reach the running V4 loader while legacy metadata and identity permissions remain intact',async()=>{
 const dir=await mkdtemp(path.join(os.tmpdir(),'people-v4-integration-')),dataFile=path.join(dir,'people.json'),directoryFile=path.join(dir,'azure.json'),bindingsFile=path.join(dir,'bindings.json'),identitiesFile=path.join(dir,'identities.json'),directoryDir=path.join(dir,'projection');
 const actor={id:'synthetic-actor',tid:'synthetic-tenant',oid:'synthetic-oid',name:'Coordinación ejemplo',roles:['coordinator','editor']};
 const secret='synthetic-integration-secret',claims=Buffer.from(JSON.stringify({tid:actor.tid,oid:actor.oid,exp:Math.floor(Date.now()/1000)+600})).toString('base64url'),cookie='ma_ct_session='+claims+'.'+createHmac('sha256',secret).update(claims).digest('base64url');
 await writeFile(directoryFile,JSON.stringify({source:'azure-devops-snapshot',syncedAt:'2026-11-01T00:00:00Z',users:[{id:'azure-a',name:'Persona ejemplo',email:'persona@example.invalid',projects:[]}]}));
 await writeFile(bindingsFile,JSON.stringify({schema:'people.v4-bindings.v1',bindings:[{personId:'azure-a',actorId:actor.id,tid:actor.tid,oid:actor.oid}]}));
 await writeFile(identitiesFile,JSON.stringify([actor]));const rolesBefore=await readFile(identitiesFile,'utf8');
 await writeFile(dataFile,JSON.stringify({revision:1,areas:[{id:'product',name:'Producto',active:true},{id:'qa',name:'QA',active:true}],people:[{id:'azure-a',areas:['product'],primaryAreaId:'product',responsibilities:['product'],notes:'Nota original',enabled:true}],history:[]}));
 await mkdir(directoryDir);const projectedFile=path.join(directoryDir,'team-directory.json');await writeFile(projectedFile,JSON.stringify({schema:'onboarding.v4.team-directory.v1',revision:1,areas:[{id:'product',name:'Producto'},{id:'qa',name:'QA'}],memberships:[{actorId:actor.id,primaryAreaId:'product',areaIds:['product']}]}));
 const people=createPeopleServer({dataFile,directoryFile,users:[actor],sessionSecret:secret,v4Directory:{directoryDir,bindingsFile,identitiesFile}}),v4=createV4Server({dataDir:path.join(dir,'v4-data'),users:[actor],sessionSecret:secret,teamDirectory:new TeamDirectory({filePath:projectedFile})});
 await new Promise(r=>people.listen(0,'127.0.0.1',r));await new Promise(r=>v4.listen(0,'127.0.0.1',r));
 const origin='http://127.0.0.1:'+people.address().port,v4Origin='http://127.0.0.1:'+v4.address().port;
 const request=(route,body)=>fetch(origin+route,{headers:{cookie,...(body?{origin,'content-type':'application/json'}:{})},...(body?{method:'POST',body:JSON.stringify(body)}:{})});
 const status=async()=>{const response=await fetch(v4Origin+'/dashboard/onboarding-v4/api/team-directory-status',{headers:{cookie}});assert.equal(response.status,200);return response.json();};
 try{
  await people.ready;const initial=await status();assert.equal(initial.revision,1);assert.deepEqual(Object.keys(initial).sort(),['contentHash','revision']);
  let response=await request('/dashboard/equipo/api/action',{type:'person.areas',revision:1,confirm:true,id:'azure-a',data:{areas:['product','qa'],primaryAreaId:'qa'}});assert.equal(response.status,200);let edited=await response.json();assert.equal(edited.projection.status,'published');assert.deepEqual(await status(),{revision:edited.projection.revision,contentHash:edited.projection.contentHash});
  let projected=JSON.parse(await readFile(projectedFile,'utf8'));assert.equal(projected.memberships[0].primaryAreaId,'qa');assert.deepEqual(projected.memberships[0].areaIds,['product','qa']);
  const old=await(await request('/dashboard/people/api/state')).json();assert.equal(old.state.people[0].notes,'Nota original');assert.deepEqual(old.state.people[0].responsibilities,['product']);
  response=await request('/dashboard/people/api/action',{type:'person.save',revision:2,confirm:true,id:'azure-a',data:{areas:['product','qa'],responsibilities:['product'],notes:'Nota actualizada desde la vista completa',enabled:true}});assert.equal(response.status,200);const legacy=await response.json();assert.equal(legacy.state.people[0].primaryAreaId,'qa');assert.equal(legacy.projection.revision,edited.projection.revision);
  response=await request('/dashboard/equipo/api/action',{type:'area.save',revision:3,confirm:true,id:'qa',data:{name:'QA',active:false}});assert.equal(response.status,200);edited=await response.json();assert.deepEqual(await status(),{revision:edited.projection.revision,contentHash:edited.projection.contentHash});
  projected=JSON.parse(await readFile(projectedFile,'utf8'));assert.equal(projected.areas.find(a=>a.id==='qa').active,false);assert.equal(projected.memberships[0].primaryAreaId,'qa');assert.equal(await readFile(identitiesFile,'utf8'),rolesBefore);
 }finally{await Promise.all([new Promise(r=>people.close(r)),new Promise(r=>v4.close(r))]);await rm(dir,{recursive:true,force:true});}
});
