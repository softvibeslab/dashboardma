import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {mkdtemp,rm} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {createV4Server} from '../src/onboarding-v4/server.js';
import {CaseStore} from '../src/onboarding-v4/store.js';
import {createCase,applyAction} from '../src/onboarding-v4/model.js';
import {users as originalUsers,actor} from '../test-support/v4-fixture.js';

const base='/dashboard/onboarding-v4';
async function fixture(t,{failScope=false}={}){
 const dataDir=await mkdtemp(path.join(os.tmpdir(),'v4-e360-jobs-http-')),store=new CaseStore({dataDir}),users=originalUsers.map(u=>({...u,token:'synthetic-http-ecosystem-'+u.id})),calls=[];
 let state=createCase({id:randomUUID(),title:'Caso sintético de API',actor:actor('ba'),clientRequestId:randomUUID(),payloadHash:'synthetic'});
 state=applyAction(state,{type:'assignments',functionalApproverId:'reviewer',expectedRevision:state.revision,clientRequestId:randomUUID()},actor('ba'),users);await store.write(state);
 const profile={available:async()=>({available:true,capabilities:{diagnose:true}}),generate:async p=>{
  const prompt=JSON.parse(p.documentary?.prompt||p.diagnosis?.prompt||p.text),ref=p.context.sources[0].id;calls.push(prompt.stage);
  if(failScope&&prompt.stage==='scope'){failScope=false;throw Object.assign(Error('Synthetic timeout'),{code:'timeout'});}
  const common={toolTrace:[{status:'executed',sourceIds:p.context.sources.map(s=>s.id)}],profile:{profileId:'onboarding-v4',profileRevision:'synthetic-http'}};
  if(p.intent==='documentary')return {...common,documentaryOutput:{sections:prompt.sections.map(s=>({...s,text:'Contenido de prueba sintético para '+s.id,sourceRefs:[ref],basis:'supported'}))}};
  if(p.intent==='diagnose')return {...common,diagnosisOutput:{status:'enrichable',summary:'Revisar el alcance propuesto.',findings:[],questions:[]}};
  return {...common,text:'Propuesta sintética '+prompt.stage,operations:prompt.stage==='functional-overview'?[{op:'set',field:'need',value:'Consultar el estado sintético de una solicitud.',evidenceRefs:[ref],explanation:'Revisar necesidad.'}]:[],citations:[ref]};
 }};
 const server=createV4Server({dataDir,users,authMode:'local-review',chatProfile:profile});await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin=`http://127.0.0.1:${server.address().port}`,cookies={};
 const request=async(tail='',{body,who='ba',originHeader=origin}={})=>{
  if(!cookies[who]){const r=await fetch(origin+base+'/api/login',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify({token:users.find(u=>u.id===who).token})});cookies[who]=r.headers.get('set-cookie').split(';')[0];}
  const r=await fetch(origin+base+'/api/cases/'+state.id+tail,{method:body?'POST':'GET',headers:{origin:originHeader,cookie:cookies[who],'content-type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});return {status:r.status,body:await r.json()};
 };
 const finish=async()=>{for(let i=0;i<200;i++){const r=await request('/ecosystem');assert.equal(r.status,200,JSON.stringify(r.body));if(r.body.jobs[0]&&!['queued','running'].includes(r.body.jobs[0].status))return r.body;await new Promise(r=>setTimeout(r,5));}throw Error('Synthetic API job did not finish');};
 t.after(async()=>{server.closeAllConnections();await new Promise(r=>server.close(r));await rm(dataDir,{recursive:true,force:true});});return {request,finish,calls,store,id:state.id};
}
const input=revision=>({expectedRevision:revision,clientRequestId:randomUUID()});

test('HTTP enrichment projects private jobs, applies once and returns progress and checkpoint views',async t=>{
 const f=await fixture(t),initial=(await f.request()).body,startInput={...input(initial.case.revision),allowPartial:true};
 assert.equal((await f.request('/ecosystem/enrich',{body:startInput,originHeader:'https://untrusted.example'})).status,403);
 const admitted=await f.request('/ecosystem/enrich',{body:startInput});assert.equal(admitted.status,202,JSON.stringify(admitted.body));assert.equal(admitted.body.job.requestId,startInput.clientRequestId);
 const view=await f.finish(),job=view.jobs[0];assert.equal(job.status,'completed',JSON.stringify(job.error));assert.equal(job.canApply,true);assert.equal(view.stageProgress.stages.length,5);assert.equal(view.checkpoints.length,6);assert.equal(f.calls.length,8);
 const replay=await f.request('/ecosystem/enrich',{body:startInput});assert.equal(replay.status,200);assert.equal(replay.body.replay,true);assert.equal(f.calls.length,8);
 assert.equal((await f.request()).body.case.ecosystem,undefined);const other=await f.request('/ecosystem',{who:'reviewer'});assert.deepEqual(other.body.jobs,[]);assert.equal(other.body.canEnrich,false);
 assert.equal((await f.request('/ecosystem/jobs/'+job.id+'/artifact',{who:'reviewer'})).status,404);
 const selection=[job.proposal.operations[0].id,'section:'+job.proposal.sections[0].id],applyInput={...input(view.caseRevision),proposalHash:job.proposal.proposalHash,selection,userInstruction:'Incorporar la selección revisada.'};
 const applied=await f.request('/ecosystem/jobs/'+job.id+'/apply',{body:applyInput});assert.equal(applied.status,200,JSON.stringify(applied.body));assert.equal(applied.body.view.case.functional.need,'Consultar el estado sintético de una solicitud.');assert.equal(applied.body.view.case.ecosystem,undefined);assert.equal(applied.body.view.ecosystem.details.length,1);assert.equal(applied.body.view.stageProgress.stages.length,5);assert.ok(applied.body.view.ecosystem.checkpoints.every(cp=>cp.status!=='approved'));
 const replayApply=await f.request('/ecosystem/jobs/'+job.id+'/apply',{body:applyInput});assert.equal(replayApply.status,200);assert.equal(replayApply.body.receipt.id,applied.body.receipt.id);assert.equal(replayApply.body.view.case.revision,applied.body.view.case.revision);
 const artifact=await f.request('/ecosystem/jobs/'+job.id+'/artifact');assert.equal(artifact.status,200);assert.match(artifact.body.markdown,/Consultar el estado sintético/);assert.equal(artifact.body.job.stages[0].context,undefined);
});

test('HTTP resume records the exact request and does not infer completed stages again',async t=>{
 const f=await fixture(t,{failScope:true}),initial=(await f.request()).body;
 await f.request('/ecosystem/enrich',{body:{...input(initial.case.revision),allowPartial:true}});let view=await f.finish();const job=view.jobs[0];assert.equal(job.status,'failed');assert.equal(job.canResume,true);assert.equal(f.calls.length,2);
 const resumeInput=input(view.caseRevision),resumed=await f.request('/ecosystem/jobs/'+job.id+'/resume',{body:resumeInput});assert.equal(resumed.status,202);view=await f.finish();assert.equal(view.jobs[0].status,'completed');assert.ok(view.jobs[0].resumeRequestIds.includes(resumeInput.clientRequestId));assert.equal(f.calls.length,9);
 const replay=await f.request('/ecosystem/jobs/'+job.id+'/resume',{body:resumeInput});assert.equal(replay.status,200);assert.equal(replay.body.replay,true);assert.equal(f.calls.filter(stage=>stage==='functional-overview').length,1);
});
