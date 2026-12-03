// Operator-only bounded test: synthetic identities/data, local HTTP, real native profile.
// Never opens the production case store or accepts a user's corporate session.
import {mkdtemp,rm,readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';import path from 'node:path';import {randomUUID} from 'node:crypto';import assert from 'node:assert/strict';
import {createV4Server} from '../src/onboarding-v4/server.js';
import {HermesProfileClient} from '../src/onboarding-v4/hermes-profile-client.js';
const profile=new HermesProfileClient({socketPath:process.env.V4_SMOKE_SOCKET,key:(await readFile(process.env.V4_SMOKE_KEY_FILE,'utf8')).trim()});
const nativeGenerate=profile.generate.bind(profile);profile.generate=async(...args)=>{try{return await nativeGenerate(...args);}catch(error){console.error(JSON.stringify({nativeFailure:error.code,intent:args[0]?.intent}));throw error;}};
let health;for(let i=0;i<20;i++){health=await profile.available();if(health.available)break;await new Promise(r=>setTimeout(r,500));}assert.equal(health.available,true,'Dedicated real profile must be ready');assert.equal(health.modelMode,'real-provider');
const dir=await mkdtemp(path.join(tmpdir(),'v4-real-synthetic-'));const token=randomUUID()+randomUUID();
const server=createV4Server({dataDir:dir,authMode:'local-review',users:[{id:'synthetic-smoke-editor',name:'Editor sintético',roles:['editor'],token}],chatProfile:profile});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin=`http://127.0.0.1:${server.address().port}`,base=origin+'/dashboard/onboarding-v4/api';let cookie;
const req=async(route,body)=>{const r=await fetch(base+route,{method:body?'POST':'GET',headers:{origin,'content-type':'application/json',...(cookie?{cookie}:{})},...(body?{body:JSON.stringify(body)}:{})});if(route==='/login')cookie=r.headers.get('set-cookie')?.split(';')[0];const value=await r.json();assert.ok(r.ok,JSON.stringify({route,status:r.status,error:value.error}));return value;};
const results=[];
try{
 await req('/login',{token});let state=(await req('/cases',{clientRequestId:randomUUID(),title:'Solicitud sintética de consulta de solicitudes por estado'})).case;
 state=(await req(`/cases/${state.id}/functional`,{clientRequestId:randomUUID(),expectedRevision:state.revision,functional:{need:'Consultar solicitudes por estado. Las propuestas requieren revisión humana antes de guardarse.'}})).case;
 if(process.env.V4_SMOKE_DOCUMENTARY_ONLY!=='true'){
 const session=(await req(`/cases/${state.id}/chat/sessions`,{clientRequestId:randomUUID()})).session,root=`/cases/${state.id}/chat/sessions/${session.id}`;
 const sent=await req(root+'/messages',{clientRequestId:randomUUID(),expectedRevision:state.revision,section:'functional',intent:'propose',text:'Lee el contexto. Propón exactamente una operación set en need para aclarar brevemente la necesidad de consultar solicitudes por estado y su revisión humana. Conserva esos hechos. No agregues campos. No guardes.'});
 let done;for(let i=0;i<150;i++){done=await req(root+'/runs/'+sent.run.id);if(['completed','failed','obsolete','interrupted','cancelled'].includes(done.run.status))break;await new Promise(r=>setTimeout(r,500));}
 assert.equal(done.run.status,'completed',JSON.stringify(done.run.error));assert.ok(done.proposal?.operations.length);
 assert.equal((await req('/cases/'+state.id)).case.revision,state.revision,'Inference must not mutate the case');
 const proposal=done.proposal,input={clientRequestId:randomUUID(),expectedRevision:state.revision,proposalHash:proposal.proposalHash,selection:proposal.operations.map(op=>op.id),userInstruction:'Aplica estos cambios'};
 const saved=await req(root+'/proposals/'+proposal.id+'/apply',input),replay=await req(root+'/proposals/'+proposal.id+'/apply',input);
 assert.equal(saved.receipt.resultingRevision,replay.receipt.resultingRevision);assert.ok(saved.view.case.functional.need);results.push({intent:'propose',status:'completed',explicitApply:true,idempotentReplay:true,operations:proposal.operations.length});state=saved.view.case;
 }
 for(const purpose of ['summary','enrich']){
  const executionId=randomUUID();await req(`/cases/${state.id}/ai/generate`,{executionId,expectedRevision:state.revision,purpose,includeSummary:false});
  let job;for(let i=0;i<150;i++){state=(await req('/cases/'+state.id)).case;job=state.aiExecutions.find(j=>j.executionId===executionId);if(job.status!=='in-progress')break;await new Promise(r=>setTimeout(r,500));}
  assert.equal(job.status,'completed',JSON.stringify({purpose,code:job.code}));assert.ok(state.proposals.some(p=>p.id===executionId));results.push({intent:purpose,status:'completed',profileId:'onboarding-v4'});
 }
 console.log(JSON.stringify({result:'PASS',identity:'synthetic',productionCaseWrites:0,profileId:health.profileId,profileRevision:health.profileRevision,hermesCommit:health.hermesCommit,modelMode:health.modelMode,isolation:health.isolation,results}));
}finally{server.closeAllConnections();await new Promise(r=>server.close(r));await rm(dir,{recursive:true,force:true});}
