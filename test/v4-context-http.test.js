import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {createV4Server} from '../src/onboarding-v4/server.js';
import {createCase} from '../src/onboarding-v4/model.js';
import {CaseStore} from '../src/onboarding-v4/store.js';

const users=[{id:'owner',roles:['editor','coordinator'],name:'Owner synthetic',token:'synthetic-context-owner-token'},
 {id:'outsider',roles:['editor'],name:'Outside synthetic',token:'synthetic-context-outside-token'}];
async function fixture(t,options={}){
 const dataDir=await mkdtemp(path.join(tmpdir(),'v4-context-http-'));
 const store=new CaseStore({dataDir}),actor={...users[0],authenticated:true};
 const state=createCase({id:randomUUID(),title:'Context source integration',actor,clientRequestId:randomUUID(),payloadHash:'synthetic'});await store.write(state);
 const extractor={async available(){return {available:true,extractor:{id:'synthetic',version:'1',configHash:'a'.repeat(64)}};},async extract(){return {mediaType:'text/plain',status:'ready',fragments:[{text:'La reserva dura diez minutos.',locator:{kind:'lines',label:'Líneas 1–1',start:1,end:1}}],coverage:{unit:'character',discoveredUnits:27,processedUnits:27,omittedUnits:0,limitations:[]},extractor:{id:'synthetic',version:'1',configHash:'a'.repeat(64)}};}};
 const server=createV4Server({dataDir,users,authMode:'local-review',contextExtractor:extractor,...options});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const origin=`http://127.0.0.1:${server.address().port}`,base=origin+'/dashboard/onboarding-v4/api',cookies={};
 for(const user of users){const r=await fetch(base+'/login',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify({token:user.token})});assert.equal(r.status,200);cookies[user.id]=r.headers.get('set-cookie').split(';')[0];}
 const request=(tail,{method='GET',body,user='owner',multipart=false,originHeader=origin}={})=>fetch(base+'/cases/'+state.id+tail,{method,headers:{...(user?{cookie:cookies[user]}:{}),...(method==='POST'?{origin:originHeader}:{}),...(body&&!multipart?{'content-type':'application/json'}:{})},body:body?(multipart?body:JSON.stringify(body)):undefined});
 t.after(async()=>{await server.contextFiles?.drain?.();await Promise.allSettled([...server.questions.automatic.values(),...server.questions.running.values()]);server.closeAllConnections();await new Promise(resolve=>server.close(resolve));await rm(dataDir,{recursive:true,force:true});});
 return {request,state,store,server};
}

test('context HTTP exposes selected sources and denies access before any file retrieval',async t=>{
 const f=await fixture(t),r=await f.request('/context');assert.equal(r.status,200,await r.clone().text());
 const value=await r.json();assert.ok(Array.isArray(value.files));assert.ok(Array.isArray(value.sources));assert.ok(value.selection);
 assert.equal((await f.request('/context',{user:null})).status,401);
 assert.equal((await f.request('/context',{user:'outsider'})).status,403);
});

test('context HTTP keeps an upload outside Hermes until explicit selection and serves its original under existing permissions',async t=>{
 const f=await fixture(t),body=new FormData(),id=randomUUID(),bytes='La reserva dura diez minutos.';
 body.append('metadata',JSON.stringify({expectedRevision:f.state.revision,clientRequestId:id,name:'reglas.txt'}));body.append('file',new Blob([bytes],{type:'text/plain'}),'reglas.txt');
 const r=await f.request('/context/files',{method:'POST',body,multipart:true});assert.equal(r.status,202,await r.clone().text());
 const created=await r.json();assert.ok(created.file.id);assert.ok(created.job.id);
 await f.server.contextFiles.drain();
 const context=await (await f.request('/context')).json();assert.equal(context.files.length,1);
 const file=context.files[0],version=file.activeVersion,sourceId=file.versions[0].sourceId;
 assert.ok(!context.selection.selectedSourceIds.includes(sourceId),'upload must wait for Add to context');
 const actor={...users[0],authenticated:true},catalog=f.server.contextFiles.catalog;
 const excluded=await catalog.capture(await f.store.read(f.state.id),actor,{caseOnly:true});assert.ok(!excluded.sources.some(s=>s.id.startsWith(sourceId)),'Hermes must not receive the uploaded text before selection');
 const selected=await f.request('/context/selection',{method:'POST',body:{expectedRevision:context.caseRevision,clientRequestId:randomUUID(),selectedSourceIds:[...context.selection.selectedSourceIds,sourceId]}});assert.equal(selected.status,200,await selected.clone().text());
 const included=await catalog.capture(await f.store.read(f.state.id),actor,{caseOnly:true});assert.ok(included.sources.some(s=>s.id.startsWith(sourceId)&&s.text.includes('diez minutos')),'explicit selection makes the actual extracted evidence available');
 const content='/context/files/'+file.id+'/versions/'+version+'/content?mode=preview';
 const read=await f.request(content);assert.equal(read.status,200,await read.clone().text());assert.equal(await read.text(),bytes);assert.match(read.headers.get('cache-control'),/no-store/);
 assert.equal((await f.request(content,{user:'outsider'})).status,403);
 assert.equal((await f.request('/context/selection',{method:'POST',body:{expectedRevision:context.caseRevision,clientRequestId:randomUUID(),selectedSourceIds:[]},originHeader:'https://untrusted.example'})).status,403);
});


test('HTTP context file and URL flow yields cited graph, proposal review points and one assigned question',async t=>{
 const calls=[],captures=[];
 const profile={available:async()=>({available:true,profileId:'onboarding-v4',capabilities:{diagnose:true,documentary:true}}),generate:async input=>{
  calls.push(input);const refs=input.context.sources.filter(s=>/^(FILE|URL)-/.test(s.id)).map(s=>s.id);assert.ok(refs.length>=2,'both uploaded and captured original fragments reach Hermes');
  const toolTrace=[{name:'authorized_context',status:'executed',sourceIds:input.context.sources.map(s=>s.id)}];
  return input.intent==='diagnose'?{diagnosisOutput:{status:'sufficient',summary:'Hay evidencia sobre reserva.',findings:[{kind:'known',text:'La reserva tiene un plazo.',sourceRefs:refs}],questions:[]},toolTrace}:{documentaryOutput:{context:'La reserva dura diez minutos.',constraints:'Validar el vencimiento.',criteria:[{text:'La reserva expira al cumplir diez minutos.',sourceRefs:refs}],questions:[],limitations:[],reviewPoints:[{target:'criterion:0',areaId:'qa',reason:'Comprobar el vencimiento.',blocking:true}]},toolTrace};
 }};
 const f=await fixture(t,{chatProfile:profile,contextUrlCapture:{capture:async url=>{captures.push(url);return {status:'captured',bytes:Buffer.from('La reserva dura diez minutos.'),name:'reference.txt',finalUrl:url,httpStatus:200,redirectChain:[],capturedAt:new Date().toISOString()};}},teamDirectory:{schema:'onboarding.v4.team-directory.v1',revision:1,areas:[{id:'qa',name:'QA',active:true}],memberships:[{actorId:'owner',primaryAreaId:'qa',areaIds:['qa']}]} });
 const json=async (tail,body)=>{const r=await f.request(tail,body?{method:'POST',body}:{});assert.ok(r.ok,await r.clone().text());return r.json();};
 const input=async extra=>({expectedRevision:(await f.store.read(f.state.id)).revision,clientRequestId:randomUUID(),...extra});
 const body=new FormData();body.append('metadata',JSON.stringify(await input({name:'rules.txt'})));body.append('file',new Blob(['La reserva dura diez minutos.']),'rules.txt');
 assert.equal((await f.request('/context/files',{method:'POST',body,multipart:true})).status,202);await f.server.contextFiles.drain();
 const registered=await json('/context/urls',await input({name:'Referencia',url:'https://example.org/reference.txt'}));assert.equal(captures.length,0);
 await json('/context/urls/'+registered.url.id+'/captures',await input({}));await f.server.contextFiles.drain();assert.equal(captures.length,1);
 const ready=await json('/context'),ownIds=ready.sources.filter(s=>['file','url'].includes(s.kind)).map(s=>s.id);assert.equal(ownIds.length,2);assert.ok(ownIds.every(id=>!ready.selection.selectedSourceIds.includes(id)),'both new sources stay excluded before Add to context');
 await json('/context/selection',await input({selectedSourceIds:[...ready.selection.selectedSourceIds,...ownIds]}));
 const analyzed=await json('/context/analyze',await input({allowPartial:false}));await Promise.allSettled([...f.server.questions.running.values()]);
 const job=await json('/context/jobs/'+analyzed.job.id);assert.equal(job.job.status,'completed');
 const graph=await json('/context/graphs/'+job.job.graphId);assert.ok(graph.nodes.some(n=>n.kind==='finding'));
 const source=graph.nodes.find(n=>n.kind==='source'&&n.id.startsWith('FILE-'));const expanded=await json('/context/graphs/'+graph.id+'?sourceId='+encodeURIComponent(source.id));assert.ok(expanded.nodes.some(n=>n.kind==='fragment'&&n.excerpt.includes('diez minutos')));assert.ok(expanded.edges.some(e=>e.kind==='cites'));
 const context=await json('/context'),executionId=randomUUID();const admitted=await json('/ai/generate',{expectedRevision:context.caseRevision,executionId,purpose:'enrich',includeSummary:false,contextSelectionRevision:context.selection.revision,allowPartial:false});assert.equal(admitted.execution.status,'in-progress');
 let view;for(let i=0;i<100;i++){view=await json('');if(view.case.aiExecutions.find(x=>x.executionId===executionId).status!=='in-progress')break;await new Promise(r=>setTimeout(r,10));}
 assert.equal(view.case.aiExecutions.find(x=>x.executionId===executionId).status,'completed');const proposal=view.case.proposals.find(p=>p.id===executionId);assert.equal(proposal.schema,'onboarding.v4.profile-documentary.v2');assert.equal(proposal.reviewPoints.length,1);assert.equal(proposal.canAdopt,true);
 assert.equal(proposal.context,undefined);assert.equal(view.case.contextGraphs,undefined);
 const adoption=await input({proposalId:proposal.id,outputHash:proposal.outputHash,selection:[proposal.reviewPoints[0].id]});const adopted=await json('/ai/review-points/adopt',adoption);const mapping=adopted.case.proposalReviewAdoptions[0].mapping[0];assert.equal(mapping.status,'created');
 await Promise.allSettled([...f.server.questions.automatic.values(),...f.server.questions.running.values()]);
 const replay=await json('/ai/review-points/adopt',adoption);assert.equal(replay.case.functional.questions.length,1);
 const assigned=await json('/questions/'+mapping.questionId+'/assign',await input({areaId:'qa',ownerId:'owner'}));assert.equal(assigned.questionWorkspace.questions.find(q=>q.id===mapping.questionId).ownerId,'owner');assert.equal(assigned.case.functional.questions[0].answer,'');
 assert.equal(calls.filter(c=>c.intent==='documentary').length,1);assert.equal(captures.length,1);
 const fresh=await json('/context'),assignedGraph=await json('/context/graphs/'+fresh.currentGraphId);assert.ok(assignedGraph.edges.some(e=>e.kind==='assigned-person'));
});
