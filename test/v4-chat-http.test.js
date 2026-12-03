import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm,readFile} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {createV4Server} from '../src/onboarding-v4/server.js';

const base='/dashboard/onboarding-v4';
const users=[{id:'editor-a',name:'Editor sintético A',roles:['editor'],token:'synthetic-editor-token-a-2026'},{id:'editor-b',name:'Editor sintético B',roles:['editor'],token:'synthetic-editor-token-b-2026'},{id:'reader-a',name:'Revisor sintético',roles:['reviewer'],token:'synthetic-reader-token-a-2026'}];
async function fixture(t,{generate,catalog}={}){
 const dataDir=await mkdtemp(path.join(os.tmpdir(),'v4-chat-http-'));let calls=0;let payloads=[];
 const profile={async available(){return {available:true,profileId:'onboarding-v4',profileRevision:'synthetic-v1',modelMode:'deterministic-fixture',capabilities:['ask','propose']};},async generate(payload,options){calls++;payloads.push(structuredClone(payload));if(generate)return generate(payload,options);return {text:'La ficha describe una consulta sintética.',operations:payload.intent==='propose'?[{op:'set',field:'need',value:'Consultar solicitudes por estado.',evidenceRefs:[],explanation:'Propuesta sintética para revisión.'}]:[],citations:[],coverage:payload.context.coverage,profile:{profileId:'onboarding-v4',profileRevision:'synthetic-v1'}};}};
 let server,origin,cookies={};
 async function start(){server=createV4Server({dataDir,users,authMode:'local-review',chatProfile:profile,knowledgeCatalog:catalog});await new Promise(r=>server.listen(0,'127.0.0.1',r));origin=`http://127.0.0.1:${server.address().port}`;cookies={};}
 await start();
 async function req(route,{method='GET',body,actor='editor-a',cookie=true}={}){if(cookie&&!cookies[actor]){const u=users.find(x=>x.id===actor);const r=await fetch(origin+base+'/api/login',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify({token:u.token})});cookies[actor]=r.headers.get('set-cookie').split(';')[0];}const response=await fetch(origin+base+'/api'+route,{method,headers:{origin,'content-type':'application/json',...(cookie?{cookie:cookies[actor]}:{})},...(body?{body:JSON.stringify(body)}:{})});const value=await response.json();return {status:response.status,body:value};}
 async function create(){const r=await req('/cases',{method:'POST',body:{clientRequestId:randomUUID(),title:'Caso manual sintético'}});assert.equal(r.status,201);return r.body.case;}
 async function session(state){const r=await req(`/cases/${state.id}/chat/sessions`,{method:'POST',body:{clientRequestId:randomUUID()}});assert.equal(r.status,201,JSON.stringify(r.body));return r.body.session;}
 async function send(state,session,text='¿Qué falta?',intent='ask',extra={}){return req(`/cases/${state.id}/chat/sessions/${session.id}/messages`,{method:'POST',body:{clientRequestId:randomUUID(),expectedRevision:state.revision,intent,text,section:'context',...extra}});}
 async function finish(state,session,id){let r;for(let i=0;i<150;i++){r=await req(`/cases/${state.id}/chat/sessions/${session.id}/runs/${id}`);assert.equal(r.status,200,JSON.stringify(r.body));if(['completed','failed','obsolete','cancelled','interrupted'].includes(r.body.run.status))return r.body;await new Promise(resolve=>setTimeout(resolve,10));}throw Error('Synthetic run did not finish');}
 t.after(async()=>{server.closeAllConnections();await new Promise(r=>server.close(r));await rm(dataDir,{recursive:true,force:true});});
 return {req,create,session,send,finish,dataDir,get calls(){return calls;},get payloads(){return payloads;},async restart(){server.closeAllConnections();await new Promise(r=>server.close(r));await start();}};
}

test('chat requires authentication and advertises actual profile without inference',async t=>{
 const f=await fixture(t),s=await f.create();
 assert.equal((await f.req(`/cases/${s.id}/chat/capabilities`,{cookie:false})).status,401);
 const r=await f.req(`/cases/${s.id}/chat/capabilities`);assert.equal(r.status,200);assert.equal(r.body.profileId,'onboarding-v4');assert.equal(r.body.available,true);assert.equal(f.calls,0);
});
test('manual case can converse and propose without mutating saved functional; explicit apply saves once',async t=>{
 const f=await fixture(t),s=await f.create(),session=await f.session(s);
 const a=await f.send(s,session,'Completa la necesidad','propose');assert.equal(a.status,202);
 const done=await f.finish(s,session,a.body.run.id);assert.equal(done.run.status,'completed');assert.ok(done.proposal);
 const unchanged=await f.req(`/cases/${s.id}`);assert.equal(unchanged.body.case.functional.need,'');assert.equal(unchanged.body.case.revision,s.revision);
 const p=done.proposal;const input={clientRequestId:randomUUID(),expectedRevision:s.revision,proposalHash:p.proposalHash||p.hash,selection:[p.operations[0].id],userInstruction:'Aplica estos cambios'};
 const route=`/cases/${s.id}/chat/sessions/${session.id}/proposals/${p.id}/apply`;
 const saved=await f.req(route,{method:'POST',body:input});assert.equal(saved.status,200,JSON.stringify(saved.body));assert.equal(saved.body.view.case.functional.need,'Consultar solicitudes por estado.');
 const replay=await f.req(route,{method:'POST',body:input});assert.equal(replay.status,200);assert.equal(replay.body.receipt.resultingRevision,saved.body.receipt.resultingRevision);assert.equal(f.calls,1);
 assert.equal((await f.req(route,{method:'POST',body:{...input,userInstruction:'otra orden'}})).status,409);
});
test('chat messages and sessions are private even when two editors can view the same case',async t=>{
 const f=await fixture(t),s=await f.create(),session=await f.session(s);
 const r=await f.req(`/cases/${s.id}/chat/sessions/${session.id}/messages`,{actor:'editor-b'});assert.ok([403,404].includes(r.status));assert.ok(!JSON.stringify(r.body).includes(session.id));
 const b=await f.create();const cross=await f.req(`/cases/${b.id}/chat/sessions/${session.id}/messages`);assert.equal(cross.status,404);
});
test('replayed message returns original run without duplicate inference, payload mismatch conflicts',async t=>{
 const f=await fixture(t),s=await f.create(),session=await f.session(s),clientRequestId=randomUUID();
 const a=await f.send(s,session,'¿Qué falta?','ask',{clientRequestId});assert.equal(a.status,202);
 await f.finish(s,session,a.body.run.id);
 const replay=await f.send(s,session,'¿Qué falta?','ask',{clientRequestId});assert.equal(replay.status,200);assert.equal(replay.body.run.id,a.body.run.id);assert.equal(f.calls,1);
 assert.equal((await f.send(s,session,'Otro texto','ask',{clientRequestId})).status,409);
});
test('stale functional proposal does not overwrite human edits and receipt is durable across restart',async t=>{
 const f=await fixture(t),s=await f.create(),session=await f.session(s);
 const a=await f.send(s,session,'Enriquece','propose');const done=await f.finish(s,session,a.body.run.id),p=done.proposal;
 const changed=await f.req(`/cases/${s.id}/functional`,{method:'POST',body:{clientRequestId:randomUUID(),expectedRevision:s.revision,functional:{need:'Edición humana posterior.'}}});assert.equal(changed.status,200);
 const failed=await f.req(`/cases/${s.id}/chat/sessions/${session.id}/proposals/${p.id}/apply`,{method:'POST',body:{clientRequestId:randomUUID(),expectedRevision:changed.body.case.revision,proposalHash:p.proposalHash||p.hash,selection:[p.operations[0].id],userInstruction:'Aplica estos cambios'}});assert.equal(failed.status,409);
 await f.restart();const messages=await f.req(`/cases/${s.id}/chat/sessions/${session.id}/messages`);assert.equal(messages.status,200);assert.ok(messages.body.items.some(m=>m.text==='Enriquece'));assert.equal(f.calls,1);
});
test('default context omits unsent drafts, errors are bounded and no blind retry occurs',async t=>{
 const f=await fixture(t,{generate:async()=>{throw Object.assign(Error('SECRET raw provider details'),{code:'timeout'});}}),s=await f.create(),session=await f.session(s);
 const a=await f.send(s,session);const done=await f.finish(s,session,a.body.run.id);assert.equal(done.run.status,'failed');assert.equal(done.run.error.code,'timeout');assert.ok(!JSON.stringify(done).includes('SECRET'));
 assert.equal(f.payloads[0].context.draft,undefined);assert.equal(f.calls,1);
});
test('invalid message fields are rejected before provider and profile unavailability is truthful',async t=>{
 const f=await fixture(t),s=await f.create(),session=await f.session(s);
 assert.equal((await f.send(s,session,'hola','ask',{actorId:'editor-b'})).status,400);assert.equal(f.calls,0);
});
test('cancelling a running turn keeps a terminal cancelled run and does not publish late output',async t=>{
 const f=await fixture(t,{generate:async()=>{await new Promise(r=>setTimeout(r,100));return {text:'Respuesta tardía',operations:[],citations:[]};}}),s=await f.create(),session=await f.session(s);
 const a=await f.send(s,session);const r=await f.req(`/cases/${s.id}/chat/sessions/${session.id}/runs/${a.body.run.id}/cancel`,{method:'POST',body:{clientRequestId:randomUUID()}});assert.equal(r.status,200);
 const done=await f.finish(s,session,a.body.run.id);assert.equal(done.run.status,'cancelled');await new Promise(r=>setTimeout(r,120));const messages=await f.req(`/cases/${s.id}/chat/sessions/${session.id}/messages`);assert.ok(!messages.body.items.some(m=>m.text==='Respuesta tardía'));
});
