import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm,writeFile} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {createV4Server} from '../src/onboarding-v4/server.js';
import {TeamDirectory} from '../src/onboarding-v4/team-directory.js';

// Historia: work/stories/2026-12-01-onboarding-v4-mis-areas.md (AC-07, AC-08).
// El agente solo puede proponer las áreas del PROPIO interlocutor (teamAreas, sin campo de
// persona); la validación rechaza áreas archivadas/inexistentes, estructuras con destinatario
// y mezclas con cambios de la ficha. `ask` nunca produce propuesta.
const base='/dashboard/onboarding-v4';
const users=[{id:'editor-a',name:'Editor sintético A',roles:['editor'],token:'synthetic-editor-token-a-2026'}];
async function fixture(t,{generate}={}){
 const dataDir=await mkdtemp(path.join(os.tmpdir(),'v4-chat-my-areas-'));
 const directoryFile=path.join(dataDir,'team-directory.json');
 await writeFile(directoryFile,JSON.stringify({schema:'onboarding.v4.team-directory.v1',revision:4,areas:[{id:'backend',name:'Backend'},{id:'product',name:'Producto'},{id:'qa',name:'QA'},{id:'legacy',name:'Legado',active:false}],memberships:[{actorId:'editor-a',primaryAreaId:'product',areaIds:['product','qa']}]}));
 let payloads=[];
 const profile={async available(){return {available:true,profileId:'onboarding-v4',profileRevision:'synthetic-v1',capabilities:['ask','propose']};},async generate(payload){payloads.push(structuredClone(payload));return generate(payload);}};
 const server=createV4Server({dataDir,users,authMode:'local-review',chatProfile:profile,teamDirectory:new TeamDirectory({filePath:directoryFile})});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const origin=`http://127.0.0.1:${server.address().port}`;let cookie;
 async function req(route,{method='GET',body}={}){
  if(!cookie){const r=await fetch(origin+base+'/api/login',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify({token:users[0].token})});cookie=r.headers.get('set-cookie').split(';')[0];}
  const response=await fetch(origin+base+'/api'+route,{method,headers:{origin,'content-type':'application/json',cookie},...(body?{body:JSON.stringify(body)}:{})});
  return {status:response.status,body:await response.json()};
 }
 const create=async()=>{const r=await req('/cases',{method:'POST',body:{clientRequestId:randomUUID(),title:'Caso sintético de áreas'}});assert.equal(r.status,201);return r.body.case;};
 const session=async s=>{const r=await req(`/cases/${s.id}/chat/sessions`,{method:'POST',body:{clientRequestId:randomUUID()}});assert.equal(r.status,201);return r.body.session;};
 const send=async(s,ses,text,intent='propose')=>req(`/cases/${s.id}/chat/sessions/${ses.id}/messages`,{method:'POST',body:{clientRequestId:randomUUID(),expectedRevision:s.revision,intent,text,section:'context'}});
 const finish=async(s,ses,id)=>{let r;for(let i=0;i<200;i++){r=await req(`/cases/${s.id}/chat/sessions/${ses.id}/runs/${id}`);if(['completed','failed','obsolete','cancelled','interrupted'].includes(r.body.run.status))return r.body;await new Promise(x=>setTimeout(x,10));}throw Error('run did not finish');};
 t.after(async()=>{server.closeAllConnections();await new Promise(r=>server.close(r));await rm(dataDir,{recursive:true,force:true});});
 return {req,create,session,send,finish,get payloads(){return payloads;}};
}

test('a valid team.my-areas proposal is validated against the directory and exposed to the chat',async t=>{
 const f=await fixture(t,{generate:payload=>({text:'Propongo dejarte en Producto y QA con QA como principal.',operations:[],citations:[],teamAreas:{areas:['product','qa'],primaryAreaId:'qa'}})});
 const s=await f.create(),ses=await f.session(s);
 const sent=await f.send(s,ses,'cámbiame a QA como principal');assert.equal(sent.status,202);
 const done=await f.finish(s,ses,sent.body.run.id);
 assert.equal(done.run.status,'completed',JSON.stringify(done.run.error||{}));
 assert.ok(done.proposal,'proposal exposed');
 assert.deepEqual(done.proposal.teamAreas,{areas:['product','qa'],primaryAreaId:'qa',areaNames:{product:'Producto',qa:'QA'}});
 assert.deepEqual(done.proposal.operations,[]);
 assert.equal(done.proposal.status,'pending-review');
 // El payload hacia Hermes incluye catálogo activo y la membresía propia (solo lectura).
 const payload=f.payloads.at(-1);
 // Plan a: Hermes solo ve como catálogo las áreas que la persona ya tiene (no Backend).
 assert.deepEqual(payload.team.areas,[{id:'product',name:'Producto'},{id:'qa',name:'QA'}]);
 assert.deepEqual(payload.team.membership,{actorId:'editor-a',primaryAreaId:'product',areaIds:['product','qa']});
 // TRUST 5 (obs. 1): editar la ficha no vuelve obsoleta una propuesta de áreas (no depende de la ficha).
 const current=(await f.req(`/cases/${s.id}`)).body.case;
 const edit=await f.req(`/cases/${s.id}/functional`,{method:'POST',body:{clientRequestId:randomUUID(),expectedRevision:current.revision,functional:{...current.functional,need:'Necesidad editada después de la propuesta.'},sectionDeclarations:current.sectionDeclarations||{}}});
 assert.equal(edit.status,200,JSON.stringify(edit.body));
 const again=await f.req(`/cases/${s.id}/chat/sessions/${ses.id}/proposals/${done.proposal.id}`);
 assert.equal(again.status,200,JSON.stringify(again.body));
 assert.equal(again.body.proposal.status,'pending-review');
});

test('invalid team.my-areas outputs fail closed: archived area, third-party shape, mixed operations, several without primary',async t=>{
 const variants=[
  {teamAreas:{areas:['product','legacy'],primaryAreaId:'product'}},
  {teamAreas:{areas:['product','backend'],primaryAreaId:'product'}},
  {teamAreas:{areas:['product'],primaryAreaId:'product',personId:'otro-actor'}},
  {teamAreas:{areas:['ghost'],primaryAreaId:'ghost'}},
  {teamAreas:{areas:['product','qa'],primaryAreaId:null}},
  {teamAreas:{areas:[],primaryAreaId:null}},
  {teamAreas:{areas:['product'],primaryAreaId:'product'},operations:[{op:'set',field:'need',value:'x',evidenceRefs:[],explanation:''}]}
 ];
 let index=0;
 const f=await fixture(t,{generate:()=>({text:'Propuesta de áreas sintética.',operations:variants[index].operations||[],citations:[],teamAreas:variants[index].teamAreas})});
 const s=await f.create(),ses=await f.session(s);
 for(index=0;index<variants.length;index++){
  const sent=await f.send(s,ses,`variante ${index}`);assert.equal(sent.status,202,JSON.stringify(sent.body));
  const done=await f.finish(s,ses,sent.body.run.id);
  assert.equal(done.run.status,'failed',`variant ${index} must fail: ${JSON.stringify(done.run)}`);
  assert.equal(done.run.error.code,'invalid-output',`variant ${index}`);
  assert.equal(done.proposal,undefined,`variant ${index} must not store a proposal`);
 }
});

test('ask intent never produces a team areas proposal even if the model returns one',async t=>{
 const f=await fixture(t,{generate:()=>({text:'Puedo proponerlo si usas el modo proponer.',operations:[],citations:[],teamAreas:{areas:['qa'],primaryAreaId:'qa'}})});
 const s=await f.create(),ses=await f.session(s);
 const sent=await f.send(s,ses,'cámbiame de área','ask');assert.equal(sent.status,202);
 const done=await f.finish(s,ses,sent.body.run.id);
 assert.equal(done.run.status,'completed');
 assert.equal(done.run.proposalId,undefined);
 assert.equal(done.proposal,undefined);
});
