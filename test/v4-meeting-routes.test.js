import test from 'node:test';import assert from 'node:assert/strict';import {mkdtemp,rm} from 'node:fs/promises';import {tmpdir} from 'node:os';import path from 'node:path';import {randomUUID} from 'node:crypto';
import {createV4Server} from '../src/onboarding-v4/server.js';import {CaseStore} from '../src/onboarding-v4/store.js';import {createCase} from '../src/onboarding-v4/model.js';import {users as fixtures,actor} from '../test-support/v4-fixture.js';
test('approved meeting routes expose planning and report versions with authenticated HTML',async t=>{
 const dataDir=await mkdtemp(path.join(tmpdir(),'v4-meeting-routes-')),users=fixtures.map(u=>({...u,token:'synthetic-meeting-routes-'+u.id}));const state=createCase({id:randomUUID(),title:'Synthetic manual discovery',actor:actor('ba'),clientRequestId:randomUUID(),payloadHash:'synthetic'});await new CaseStore({dataDir}).write(state);
 const server=createV4Server({dataDir,users,authMode:'local-review'});await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin=`http://127.0.0.1:${server.address().port}`,base='/dashboard/onboarding-v4/api';const login=await fetch(origin+base+'/login',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify({token:users.find(u=>u.id==='ba').token})});const cookie=login.headers.get('set-cookie').split(';')[0];
 const req=async(url,body)=>fetch(origin+url,{method:body?'POST':'GET',headers:{origin,cookie,'content-type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});
 t.after(async()=>{await server.discoveryReports?.drain();server.closeAllConnections();await new Promise(r=>server.close(r));await rm(dataDir,{recursive:true,force:true});});
 const connection=await req(base+'/document-connections/microsoft');assert.equal(connection.status,200);assert.equal((await connection.json()).status,'disabled');
 let r=await req(`${base}/cases/${state.id}/planning`);assert.equal(r.status,200,await r.text());
 r=await req(`${base}/cases/${state.id}/discovery-reports`);assert.equal(r.status,200);assert.deepEqual((await r.json()).reports,[]);
 r=await req(`${base}/cases/${state.id}/discovery-report`,{clientRequestId:randomUUID()});assert.equal(r.status,202);await server.discoveryReports.drain();
 r=await req(`${base}/cases/${state.id}/discovery-reports`);const body=await r.json();assert.equal(body.reports.length,1);assert.equal(body.reports[0].status,'published');
 r=await req(`/dashboard/enrich/cases/${state.id}/versions/${body.reports[0].id}/`);assert.equal(r.status,200);assert.match(await r.text(),/Synthetic manual discovery/);
 assert.equal((await fetch(origin+`/dashboard/enrich/cases/${state.id}/`)).status,401);
});
