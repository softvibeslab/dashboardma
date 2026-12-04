import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {createV4Server} from '../src/onboarding-v4/server.js';

test('enrichment never bypasses required diagnosis when a configured native profile lacks that capability',async t=>{
 const dataDir=await mkdtemp(path.join(tmpdir(),'v4-diagnosis-required-')),token='synthetic-diagnosis-required-2026',calls=[];
 const profile={available:async()=>({available:true,profileId:'onboarding-v4',capabilities:{documentary:true,ask:true,propose:true}}),generate:async p=>{calls.push(p.intent);return {documentaryOutput:{context:'No debe generarse sin diagnóstico.',constraints:'Sintético',criteria:[],questions:[],limitations:[]}};}};
 const server=createV4Server({dataDir,authMode:'local-review',users:[{id:'synthetic-editor',name:'Persona sintética',roles:['editor'],token}],chatProfile:profile});await new Promise(r=>server.listen(0,'127.0.0.1',r));
 t.after(async()=>{await Promise.all(server.questions.running.values());server.closeAllConnections();await new Promise(r=>server.close(r));await rm(dataDir,{recursive:true,force:true});});
 const origin=`http://127.0.0.1:${server.address().port}`,base=origin+'/dashboard/onboarding-v4/api';let cookie;
 const req=async(route,body)=>{const r=await fetch(base+route,{method:body?'POST':'GET',headers:{origin,'content-type':'application/json',...(cookie?{cookie}:{})},...(body?{body:JSON.stringify(body)}:{})});if(route==='/login')cookie=r.headers.get('set-cookie').split(';')[0];assert.ok(r.ok);return r.json();};
 await req('/login',{token});const state=(await req('/cases',{clientRequestId:randomUUID(),title:'Consulta sintética'})).case,executionId=randomUUID();
 await req('/cases/'+state.id+'/ai/generate',{executionId,expectedRevision:state.revision,purpose:'enrich',includeSummary:false});let done;
 for(let i=0;i<150;i++){done=await req('/cases/'+state.id);if(['completed','failed','obsolete'].includes(done.case.aiExecutions.find(j=>j.executionId===executionId).status))break;await new Promise(r=>setTimeout(r,5));}
 assert.equal(done.case.aiExecutions.find(j=>j.executionId===executionId).status,'failed');assert.deepEqual(calls,[]);assert.equal(done.case.proposals.length,0);
});
