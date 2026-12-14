import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {createV4Server} from '../src/onboarding-v4/server.js';
import {CaseStore} from '../src/onboarding-v4/store.js';
import {createCase,hash} from '../src/onboarding-v4/model.js';
import {KnowledgeCatalog,emptyKnowledgeCatalog} from '../src/onboarding-v4/knowledge-catalog.js';
import {AzureConnections} from '../src/onboarding-v4/azure-connections.js';

async function fixture(t){
 const dir=await mkdtemp(path.join(tmpdir(),'v4-discovery-onboarding-http-'));
 const users=[{id:'owner',name:'Coordinador sintético',roles:['editor','coordinator'],token:'synthetic-onboarding-http-owner'},{id:'peer',name:'Editor sintético',roles:['editor'],token:'synthetic-onboarding-http-peer'}];
 const actor={...users[0],authenticated:true},state=createCase({id:randomUUID(),title:'Caso Azure sintético',actor,clientRequestId:randomUUID(),payloadHash:'synthetic'});
 const snapshot={organization:'https://dev.azure.com/synthetic',project:'Demo',root:{id:42,fields:{'System.Title':'Caso sintético','System.TeamProject':'Demo'}}};
 state.sourceSnapshots=[{id:'azure-synthetic',kind:'azure',version:1,sourceHash:hash(snapshot),sourceRefs:[],azureConnectionId:'synthetic',retrievedAt:new Date().toISOString(),snapshot}];
 const store=new CaseStore({dataDir:dir});await store.write(state);
 const catalogData=emptyKnowledgeCatalog();catalogData.caseReaders=[{caseId:state.id,actorIds:['peer']}];const catalog=new KnowledgeCatalog({catalog:catalogData});
 const connection={id:'synthetic',enabled:true,organization:snapshot.organization,projects:[{project:'Demo',readerActorIds:['owner','peer'],writerActorIds:[]}],readerActorIds:['owner','peer'],writerActorIds:[]};
 const azureConnections=new AzureConnections({registry:{schema:'onboarding.v4.azure-connections.v1',revision:1,connections:[connection]}});
 const server=createV4Server({dataDir:dir,users,authMode:'local-review',knowledgeCatalog:catalog,azureConnections});await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const origin=`http://127.0.0.1:${server.address().port}`,base=origin+'/dashboard/onboarding-v4/api',cookies={};
 const request=async(suffix,{body,who='owner',requestOrigin=origin,anonymous=false}={})=>{
  if(!anonymous&&!cookies[who]){const r=await fetch(base+'/login',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify({token:users.find(u=>u.id===who).token})});cookies[who]=r.headers.get('set-cookie').split(';')[0];}
  const response=await fetch(base+'/cases/'+state.id+suffix,{method:body?'POST':'GET',headers:{origin:requestOrigin,'content-type':'application/json',...(!anonymous?{cookie:cookies[who]}:{})},...(body?{body:JSON.stringify(body)}:{})});return {status:response.status,body:await response.json()};
 };
 t.after(async()=>{await server.discoveryReports.drain();server.closeAllConnections();await new Promise(r=>server.close(r));await rm(dir,{recursive:true,force:true});});
 return {server,state,store,actor,users,catalog,connection,request};
}

test('discovery onboarding HTTP requires session, same origin and configured roles',async t=>{
 const f=await fixture(t),body={clientRequestId:randomUUID(),expectedParticipationRevision:0,entries:[{areaId:'backend',ownerId:'peer'}]};
 for(const suffix of ['/participation','/discovery-onboarding'])assert.equal((await f.request(suffix,{anonymous:true})).status,401);
 assert.equal((await f.request('/participation',{body,requestOrigin:'https://other.example.test'})).status,403);
 assert.equal((await f.request('/participation',{body,who:'peer'})).status,403);
 await assert.rejects(f.server.discoveryOnboarding.saveParticipation(f.state.id,{...f.users[1],authenticated:true,roles:['editor','coordinator']},body),e=>e.status===403);
 assert.equal((await f.request('/participation',{body:{...body,unexpected:true}})).status,400);
 assert.equal((await f.request('/discovery-onboarding?reportId='+randomUUID()+'&reportId='+randomUUID())).status,400);
 assert.equal((await f.store.read(f.state.id)).participation,undefined);
});

test('participation eligibility and exact replays revalidate current Azure and catalog grants',async t=>{
 const f=await fixture(t);let dto=await f.request('/participation');assert.equal(dto.status,200);assert.deepEqual(dto.body.people.map(p=>p.id),['owner','peer']);
 f.connection.projects[0].readerActorIds=['owner'];dto=await f.request('/participation');assert.deepEqual(dto.body.people.map(p=>p.id),['owner']);
 const body={clientRequestId:randomUUID(),expectedParticipationRevision:0,entries:[{areaId:'backend',ownerId:'peer'}]};assert.equal((await f.request('/participation',{body})).status,403);
 f.connection.projects[0].readerActorIds=['owner','peer'];assert.equal((await f.request('/participation',{body})).status,200);
 f.connection.readerActorIds=['peer'];assert.equal((await f.request('/participation',{body})).status,403);assert.equal((await f.request('/discovery-onboarding')).status,403);
 f.connection.readerActorIds=['owner','peer'];f.catalog.catalog.caseReaders=[];f.catalog.catalog.revision++;assert.deepEqual((await f.request('/participation')).body.people.map(p=>p.id),['owner']);
 assert.equal((await f.request('/participation',{body:{clientRequestId:randomUUID(),expectedParticipationRevision:1,entries:[{areaId:'backend',ownerId:'peer'}]}})).status,403);
 assert.equal((await f.request('/participation', {who:'peer'})).status,403);
});
