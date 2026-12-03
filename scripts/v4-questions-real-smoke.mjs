// Operator-only release validation: temporary case store, synthetic user, real native profile.
import {mkdtemp,rm,readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';import path from 'node:path';import {randomUUID} from 'node:crypto';import assert from 'node:assert/strict';
import {createV4Server} from '../src/onboarding-v4/server.js';
import {HermesProfileClient} from '../src/onboarding-v4/hermes-profile-client.js';
const profile=new HermesProfileClient({socketPath:process.env.V4_SMOKE_SOCKET,key:(await readFile(process.env.V4_SMOKE_KEY_FILE,'utf8')).trim()});
const originalGenerate=profile.generate.bind(profile);profile.generate=async(...args)=>{try{return await originalGenerate(...args);}catch(error){console.error(JSON.stringify({nativeFailure:error.code,intent:args[0]?.intent}));throw error;}};
const health=await profile.available();assert.equal(health.available,true);assert.equal(health.modelMode,'real-provider');assert.equal(health.capabilities.diagnose,true);
const dir=await mkdtemp(path.join(tmpdir(),'v4-questions-real-')),token=randomUUID()+randomUUID(),actorId='synthetic-question-owner';
const server=createV4Server({dataDir:dir,authMode:'local-review',users:[{id:actorId,name:'Responsable sintético',roles:['editor','coordinator','qa'],token}],chatProfile:profile,teamDirectory:{schema:'onboarding.v4.team-directory.v1',revision:1,areas:[{id:'qa',name:'QA'}],memberships:[{actorId,primaryAreaId:'qa',areaIds:['qa']}]}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin=`http://127.0.0.1:${server.address().port}`,base=origin+'/dashboard/onboarding-v4/api';let cookie,id;
const req=async(route,body)=>{const r=await fetch(base+route,{method:body?'POST':'GET',headers:{origin,'content-type':'application/json',...(cookie?{cookie}:{})},...(body?{body:JSON.stringify(body)}:{})});if(route==='/login')cookie=r.headers.get('set-cookie')?.split(';')[0];const value=await r.json();assert.ok(r.ok,JSON.stringify({route,status:r.status,error:value.error}));return value;};
const view=()=>req('/cases/'+id),act=async(route,body={})=>{const v=await view();return req('/cases/'+id+route,{expectedRevision:v.case.revision,clientRequestId:randomUUID(),...body});};
const wait=async predicate=>{for(let i=0;i<160;i++){const v=await view();if(predicate(v))return v;await new Promise(r=>setTimeout(r,500));}throw Error('Synthetic release validation exceeded its bounded wait');};
const results=[];
try{
 await req('/login',{token});id=(await req('/cases',{clientRequestId:randomUUID(),title:'Consulta sintética de solicitudes por estado'})).case.id;
 await act('/functional',{functional:{need:'Consultar solicitudes por estado. Si falla la red se conserva el filtro. La política de reintento aún requiere decisión humana.',questions:[{id:'Q-retry',text:'¿El reintento tras perder conexión es manual o automático?',ownerId:actorId,blocking:true,answer:'',rationale:''}]}});
 await act('/questions/Q-retry/assign',{areaId:'qa',ownerId:actorId});
 const started=await act('/diagnosis'),diagnosed=await wait(v=>['completed','failed','obsolete'].includes(v.questionWorkspace.jobs.find(j=>j.id===started.job.id)?.status));
 assert.equal(diagnosed.questionWorkspace.jobs.find(j=>j.id===started.job.id).status,'completed',JSON.stringify(diagnosed.questionWorkspace.jobs.find(j=>j.id===started.job.id).error));assert.ok(diagnosed.questionWorkspace.analysis.current);assert.notEqual(diagnosed.questionWorkspace.analysis.status,'sufficient');assert.equal(diagnosed.case.functional.questions[0].answer,'');results.push({intent:'diagnose',status:'completed',readSources:diagnosed.questionWorkspace.analysis.sourceCounts.read,questions:diagnosed.questionWorkspace.analysis.questions.length});
 const session=(await req('/cases/'+id+'/chat/sessions',{clientRequestId:randomUUID()})).session,chat='/cases/'+id+'/chat/sessions/'+session.id;
 const sent=await req(chat+'/messages',{clientRequestId:randomUUID(),expectedRevision:(await view()).case.revision,section:'questions',questionId:'Q-retry',intent:'ask',text:'Lee el contexto autorizado. Explica en dos frases una opción de respuesta a esta pregunta y qué debe confirmar una persona. No la guardes.'});
 let run;for(let i=0;i<160;i++){run=await req(chat+'/runs/'+sent.run.id);if(['completed','failed','obsolete','interrupted'].includes(run.run.status))break;await new Promise(r=>setTimeout(r,500));}
 assert.equal(run.run.status,'completed',JSON.stringify(run.run.error));assert.equal(run.message.questionId,'Q-retry');assert.equal(run.message.canCopyToQuestion,true);assert.equal((await view()).case.functional.questions[0].answer,'');results.push({intent:'question-chat',status:'completed',copyToDraft:true,noAutomaticWrite:true});
 const confirmed=await act('/questions/Q-retry/confirm',{answer:'Reintento manual conservando el filtro.',rationale:'Decisión humana sintética para validar el flujo.'});assert.equal(confirmed.questionWorkspace.questions[0].status,'confirmed');
 const after=await wait(v=>v.questionWorkspace.jobs.some(j=>j.cause==='answer-confirmed'&&['completed','failed','obsolete'].includes(j.status)));
 assert.ok(after.questionWorkspace.analysis.current);assert.equal(after.questionWorkspace.questions[0].status,'confirmed');results.push({intent:'confirm-and-reanalyze',status:'completed'});
 const executionId=randomUUID();await req('/cases/'+id+'/ai/generate',{executionId,expectedRevision:after.case.revision,purpose:'enrich',includeSummary:false});
 const enriched=await wait(v=>v.case.aiExecutions.find(j=>j.executionId===executionId)?.status!=='in-progress'),job=enriched.case.aiExecutions.find(j=>j.executionId===executionId);assert.equal(job.status,'completed',JSON.stringify({code:job.code}));results.push({intent:'enrich',status:'completed',reviewRequired:true});
 console.log(JSON.stringify({result:'PASS',identity:'synthetic',productionCaseWrites:0,profileId:health.profileId,profileRevision:health.profileRevision,hermesCommit:health.hermesCommit,modelMode:health.modelMode,results}));
}finally{await Promise.all(server.questions.running.values());server.closeAllConnections();await new Promise(r=>server.close(r));await rm(dir,{recursive:true,force:true});}
