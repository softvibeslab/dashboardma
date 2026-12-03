import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {createV4Server} from '../src/onboarding-v4/server.js';

test('a snapshot read just before generation finishes does not become a false interrupted response',async t=>{
 const dataDir=await mkdtemp(path.join(tmpdir(),'v4-generation-race-')),token='synthetic-generation-race-2026';let release,started;
 const began=new Promise(r=>{started=r;}),gate=new Promise(r=>{release=r;});
 const profile={available:async()=>({available:true,profileId:'onboarding-v4',capabilities:{documentary:true,ask:true,propose:true,diagnose:true}}),generate:async p=>{started();await gate;const ref=p.context.sources[0].id;return {documentaryOutput:{businessNeed:{text:'Consulta sintética revisable.',sourceRefs:[ref]},scope:[],criteria:[],ambiguities:[],questions:[],attachments:[],instruction:'Revisar.',reviewPoints:[]},toolTrace:[{name:'authorized_context',status:'executed',sourceIds:[ref]}]};}};
 const server=createV4Server({dataDir,authMode:'local-review',users:[{id:'synthetic-editor',name:'Persona sintética',roles:['editor'],token}],chatProfile:profile});await new Promise(r=>server.listen(0,'127.0.0.1',r));
 t.after(async()=>{release();server.closeAllConnections();await new Promise(r=>server.close(r));await rm(dataDir,{recursive:true,force:true});});
 const origin=`http://127.0.0.1:${server.address().port}`,base=origin+'/dashboard/onboarding-v4/api';let cookie;
 const req=async(route,body)=>{const r=await fetch(base+route,{method:body?'POST':'GET',headers:{origin,'content-type':'application/json',...(cookie?{cookie}:{})},...(body?{body:JSON.stringify(body)}:{})});if(route==='/login')cookie=r.headers.get('set-cookie').split(';')[0];assert.ok(r.ok);return r.json();};
 await req('/login',{token});const state=(await req('/cases',{clientRequestId:randomUUID(),title:'Consulta sintética'})).case,executionId=randomUUID();
 await req('/cases/'+state.id+'/ai/generate',{executionId,expectedRevision:state.revision,purpose:'summary',includeSummary:false});await began;
 const store=server.questions.store,read=store.read.bind(store),stale=await read(state.id);assert.equal(stale.aiExecutions[0].status,'in-progress');release();
 let finished;for(let i=0;i<150;i++){finished=await read(state.id);if(finished.aiExecutions[0].status==='completed')break;await new Promise(r=>setTimeout(r,5));}assert.equal(finished.aiExecutions[0].status,'completed');assert.equal((await req('/cases/'+state.id)).case.aiExecutions[0].status,'completed');
 let reads=0;store.read=async id=>{if(id===state.id&&++reads===1)return structuredClone(stale);return read(id);};
 try{const result=await req('/cases/'+state.id);assert.equal(result.case.aiExecutions[0].status,'completed');assert.ok(result.case.proposals.some(p=>p.id===executionId));assert.ok(reads>=2);}finally{store.read=read;}
});
