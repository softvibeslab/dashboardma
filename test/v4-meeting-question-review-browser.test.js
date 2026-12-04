import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtemp,rm,writeFile,mkdir} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {createV4Server} from '../src/onboarding-v4/server.js';
import {users} from '../test-support/v4-fixture.js';

// UI protocol fixtures exercise navigation and form state; backend integration is covered separately.
test('reviewing proposals confirms local replacement and stale collaboration refreshes without losing edits',{timeout:120000},async t=>{
 const dir=await mkdtemp(path.join(tmpdir(),'v4-chat-browser-'));
 const server=createV4Server({authMode:'local-review',dataDir:path.join(dir,'data'),users:users.map(u=>({...u,token:`synthetic-v4-chat-${u.id}-token`}))});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${server.address().port}/dashboard/onboarding-v4`;
 const binary=[process.env.V4_BROWSER_PATH,process.env.CHROME_BIN,'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/usr/bin/chromium','/usr/bin/google-chrome'].find(p=>p&&existsSync(p));assert.ok(binary,'Chrome is required');
 const browser=spawn(binary,['--headless=new','--no-sandbox','--disable-gpu','--no-first-run',`--user-data-dir=${path.join(dir,'profile')}`,'--remote-debugging-pipe'],{stdio:['ignore','ignore','ignore','pipe','pipe']});
 let sequence=0,buffer='';const pending=new Map(),exceptions=[];
 const cdp=async(method,params={},sessionId)=>{const id=++sequence,promise=new Promise(resolve=>pending.set(id,resolve));browser.stdio[3].write(JSON.stringify({id,method,params,sessionId})+'\0');const result=await promise;if(result.error)throw Error(JSON.stringify(result.error));return result.result;};
 browser.stdio[4].on('data',chunk=>{buffer+=chunk;let end;while((end=buffer.indexOf('\0'))>=0){const r=JSON.parse(buffer.slice(0,end));buffer=buffer.slice(end+1);if(r.method==='Runtime.exceptionThrown')exceptions.push(r.params.exceptionDetails);pending.get(r.id)?.(r);pending.delete(r.id);}});
 try{
  const {targetId}=await cdp('Target.createTarget',{url:'about:blank'}),{sessionId}=await cdp('Target.attachToTarget',{targetId,flatten:true});
  const ev=async expression=>{const r=await cdp('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true},sessionId);if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result?.value;};
  const wait=async expression=>{for(let i=0;i<200;i++){if(await ev(expression))return;await new Promise(r=>setTimeout(r,30));}throw Error('Browser wait: '+expression+'\n'+await ev('JSON.stringify(window.questionFixture?.requests)')+'\n'+await ev('document.body.innerText'));};
  const fill=(selector,value)=>ev(`(()=>{const e=document.querySelector(${JSON.stringify(selector)});if(!e)throw Error('Missing '+${JSON.stringify(selector)});e.value=${JSON.stringify(value)};e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));})()`);
  const click=selector=>ev(`document.querySelector(${JSON.stringify(selector)}).click()`);
  const api=(suffix,body)=>ev(`fetch(${JSON.stringify(base+'/api')}+${JSON.stringify(suffix)},${body?JSON.stringify({method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)}):'{}'}).then(async r=>({status:r.status,data:await r.json()}))`);
  await cdp('Runtime.enable',{},sessionId);await cdp('Page.enable',{},sessionId);
  await cdp('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:1,mobile:false},sessionId);
  await cdp('Page.navigate',{url:base},sessionId);await wait('!!document.querySelector("#loginForm")');await fill('#token','synthetic-v4-chat-ba-token');await ev('document.querySelector("#loginForm").requestSubmit()');await wait('!!document.querySelector("[data-action=new-case]")');
  const create=async title=>(await api('/cases',{clientRequestId:crypto.randomUUID(),title})).data.case.id;
  const caseA=await create('Caso Alpha sintético'),caseB=await create('Caso Beta sintético');
  await click('[data-action=reload-queue]'.replace('[data-action=reload-queue]','[data-scope=team]'));
  await wait(`!!document.querySelector('[data-open="${caseA}"]')`);await click(`[data-open="${caseA}"]`);await wait('!!document.querySelector("[data-tab=functional]")');
  assert.ok(await ev('!!document.querySelector("[data-chat-launcher]")'),'authenticated case exposes the contextual Hermes launcher');
  await ev(String.raw`window.originalFetch=window.fetch;window.EventSource=undefined;window.confirm=()=>true;
   const response=(value,status=200)=>new Response(JSON.stringify(value),{status,headers:{'content-type':'application/json'}});
   window.questionFixture={requests:[],view:null,lastAnswer:null};
   window.fetch=async(input,options={})=>{const url=new URL(typeof input==='string'?input:input.url,location.href),route=url.pathname.split('/api')[1],body=options.body?JSON.parse(options.body):null,f=window.questionFixture;f.requests.push({route,method:options.method||'GET',body});
    if(route==='/cases/'+f.view?.case.id)return response(f.view);
    if(route?.endsWith('/review')&&body){const q=f.view.questionWorkspace.questions.find(q=>q.id==='Q-Q');q.draft={answer:'DOCUMENT-PROPOSAL',rationale:'DOCUMENT-RATIONALE'};q.responseProposals[0].status='copied-to-draft';f.view.case.revision++;return response(f.view);}
    if(route?.endsWith('/coordination')&&body){if(f.rejectNextCoordination){f.rejectNextCoordination=false;f.view.case.revision=Math.max(f.view.case.revision,body.expectedRevision+1);f.coordinationConflictRevision=f.view.case.revision;f.coordinationRejections=(f.coordinationRejections||0)+1;return response({error:{code:'stale-revision',message:'La ficha cambió; conserva tu borrador.'}},409);}if(body.expectedRevision!==f.view.case.revision)return response({error:{code:'stale-revision',message:'La ficha cambió; conserva tu borrador.'}},409);f.view.case.revision++;const q=f.view.questionWorkspace.questions.find(q=>q.id==='Q-Q');q.coordination={dueAt:body.dueAt,timeZone:body.timeZone,invitedPersonIds:body.invitedPersonIds};return response(f.view);}
    if(route?.endsWith('/diagnosis')&&body){f.view.questionWorkspace.jobs=[{id:'job-a',status:'in-progress'}];setTimeout(()=>{f.view.case.revision++;f.view.questionWorkspace.jobs=[{id:'job-a',status:'completed'}];f.view.questionWorkspace.analysis.summary='Diagnóstico actualizado sin perder el borrador.';},80);return response({job:{id:'job-a',status:'in-progress'},view:f.view});}
    if(route?.endsWith('/adopt')&&body){const q={id:'Q-ADOPTED',text:'¿Cuándo caduca un borrador?',blocking:false,ownerId:'',answer:'',rationale:''};f.view.case.functional.questions.push(q);f.view.questionWorkspace.questions.push({...q,managed:true,areaId:'qa',status:'pending-assignment',permissions:{canAssign:true}});f.view.case.revision++;f.view.questionWorkspace.analysis.current=false;return response(f.view);}
    if(/\/questions\/[^/]+\/(draft|confirm|assign|claim)$/.test(route||'')){if(body.expectedRevision!==f.view.case.revision)return response({error:{code:'stale-revision',message:'La ficha cambió; conserva tu borrador.'}},409);const id=route.split('/').at(-2),type=route.split('/').at(-1),q=f.view.questionWorkspace.questions.find(q=>q.id===id),saved=f.view.case.functional.questions.find(q=>q.id===id);f.view.case.revision++;
     if(type==='draft'){q.draft={answer:body.answer,rationale:body.rationale};q.status='draft';}
     if(type==='confirm'){saved.answer=body.answer;saved.rationale=body.rationale;q.answer=body.answer;q.rationale=body.rationale;q.draft=null;q.status='confirmed';q.confirmation={actorId:'ba',at:'2026-11-27T12:00:00Z'};f.lastAnswer=body.answer;}
     if(type==='assign'){q.areaId=body.areaId;q.ownerId=body.ownerId;saved.ownerId=body.ownerId;}
     return response(f.view);
    }
    if(route?.endsWith('/ai/preview'))return response({purpose:'enrich',contextCoverage:{partial:false,sources:[]}});
    if(route?.endsWith('/ai/generate')&&body){await new Promise(resolve=>setTimeout(resolve,150));if(body.expectedRevision!==f.view.case.revision)return response({error:{code:'stale-revision',message:'La versión del expediente cambió.'}},409);f.aiAccepted=(f.aiAccepted||0)+1;const execution={executionId:body.executionId,caseId:f.view.case.id,actor:'ba',purpose:body.purpose,status:'in-progress',at:new Date().toISOString()};f.view.case.aiExecutions=[...(f.view.case.aiExecutions||[]),execution];return response({execution},202);}
    if(route?.endsWith('/chat/capabilities'))return response({available:true,coverage:'project-unmapped'});
    if(route?.endsWith('/chat/sessions')&&!body)return response({items:[]});
    if(route?.endsWith('/chat/sessions')&&body){await new Promise(resolve=>setTimeout(resolve,150));return response({session:{id:'synthetic-session'}});}
    if(route?.endsWith('/messages')&&body){f.chatQuestion=body.questionId;f.chatCount=(f.chatCount||0)+1;const run={id:'run-'+f.chatCount,status:f.delayNext?'running':'completed',questionId:body.questionId},message={id:'assistant-'+f.chatCount,role:'assistant',text:f.delayNext?'Respuesta tardía para Q-Q.':'Alternativa sintética para revisar.',questionId:body.questionId,canCopyToQuestion:true};if(f.delayNext){f.delayNext=false;f.lateRun={run,message};return response({run});}return response({run:{...run,message}});}
    if(route?.includes('/runs/'))return response(f.releaseLate?{run:{...f.lateRun.run,status:'completed'},message:f.lateRun.message}:{run:f.lateRun.run});
    return originalFetch(input,options);
   };`);
  const existing=(await api(`/cases/${caseA}`)).data;
  existing.actor={id:'ba',roles:['editor','coordinator']};existing.integrations={ai:{enabled:true,profileId:'onboarding-v4'},azure:{enabled:false}};
  existing.team={areas:[{id:'product',name:'Producto'},{id:'qa',name:'QA'}],currentAreaId:'qa',actorAreaIds:['qa'],eligibleActors:[{id:'ba',displayName:'Persona QA',areaIds:['qa']},{id:'qa',displayName:'Persona Producto',areaIds:['product']}]};
  existing.case.functional.questions=[{id:'Q-P',text:'Regla comercial',blocking:true,ownerId:'qa',answer:'',rationale:''},{id:'Q-Q',text:'Comportamiento sin conexión',blocking:true,ownerId:'ba',answer:'',rationale:''}];
  existing.questionWorkspace={enabled:true,counts:{blocking:2},jobs:[],analysis:{id:'diagnosis-a',current:true,status:'partial',summary:'Falta leer un adjunto.',sourceCounts:{read:2,partial:0,unprocessed:1,total:3},findings:[],questions:[{id:'DQ-NEW',text:'¿Cuándo caduca un borrador?',reason:'Aclarar permanencia.',areaId:'qa',blocking:false,suggestedAnswer:{text:'',basis:'unknown',sourceRefs:[]}}]},questions:[{id:'Q-P',text:'Regla comercial',areaId:'product',ownerId:'qa',blocking:true,status:'pending-answer',permissions:{}},{id:'Q-Q',text:'Comportamiento sin conexión',areaId:'qa',ownerId:'ba',blocking:true,status:'pending-answer',suggestion:{text:'Conservar un borrador y reintentar.',basis:'hypothesis',sourceRefs:[]},permissions:{canDraft:true,canConfirm:true,canAssign:true}}]};
  Object.assign(existing.questionWorkspace.questions[1],{coordination:{invitedPersonIds:[],dueAt:null},responseProposals:[{id:'p-demo',kind:'document',status:'pending-review',current:true,answer:'DOCUMENT-PROPOSAL',rationale:'DOCUMENT-RATIONALE',citations:[]}]});existing.questionWorkspace.questions[1].permissions.canCoordinate=true;existing.questionWorkspace.externalPeople=[{id:'external:fixture',displayName:'Contacto Demo',enabled:true}];
  await ev(`window.questionFixture.view=${JSON.stringify(existing)}`);await click('[data-tab=functional]');await click('[data-action=reload-case]');await click('[data-tab=context]');
  await wait('!!document.querySelector("[data-question-card=Q-Q]")');
  await fill('[data-form=question-response][data-id=Q-Q] [name=answer]','LOCAL-UNSAVED');await fill('[data-form=question-response][data-id=Q-Q] [name=rationale]','LOCAL-RATIONALE');
  await click('[data-action=question-document-review][data-decision=use-draft]');await wait('document.querySelector("#modal").open');assert.equal(await ev('document.querySelector("#modal").open'),true,'local response must be reviewed before replacement');assert.equal(await ev('window.questionFixture.requests.filter(r=>r.route.endsWith("/review")&&r.body).length'),0);
  await click('#modal [data-action=close-modal]');assert.equal(await ev('document.querySelector("[data-form=question-response][data-id=Q-Q] [name=answer]").value'),'LOCAL-UNSAVED');
  await click('[data-action=question-document-review][data-decision=use-draft]');await wait('document.querySelector("#modal").open');await ev('document.querySelector("#modal form").requestSubmit()');await wait('document.querySelector("#message").textContent.includes("Propuesta copiada")');assert.equal(await ev('document.querySelector("[data-form=question-response][data-id=Q-Q] [name=answer]").value'),'DOCUMENT-PROPOSAL');assert.equal(await ev('document.querySelector("[data-form=question-response][data-id=Q-Q] [name=rationale]").value'),'DOCUMENT-RATIONALE');
  await fill('[data-form=question-coordination][data-id=Q-Q] [name=dueAt]','2026-12-10T10:00');await click('[data-form=question-coordination][data-id=Q-Q] [name=invitedPersonIds]');await ev('window.questionFixture.rejectNextCoordination=true');
  // An intervening GET must not consume the intentional server-side race. The
  // fixture changes the revision only when it receives the next coordination POST.
  await api(`/cases/${caseA}`);const beforeReads=await ev('window.questionFixture.requests.filter(r=>r.method==="GET"&&r.route==="/cases/"+window.questionFixture.view.case.id).length');
  await ev('document.querySelector("[data-form=question-coordination][data-id=Q-Q]").requestSubmit()');await wait('document.querySelector("#message").classList.contains("error")');assert.ok(await ev('window.questionFixture.requests.filter(r=>r.method==="GET"&&r.route==="/cases/"+window.questionFixture.view.case.id).length')>beforeReads,'stale coordination refreshes current revision');assert.equal(await ev('document.querySelector("[data-form=question-coordination][data-id=Q-Q] [name=dueAt]").value'),'2026-12-10T10:00');assert.equal(await ev('document.querySelector("[data-form=question-coordination][data-id=Q-Q] [name=invitedPersonIds]").checked'),true);
  await ev('document.querySelector("[data-form=question-coordination][data-id=Q-Q]").requestSubmit()');await wait('document.querySelector("#message").textContent.includes("Coordinación actualizada")');assert.deepEqual(await ev('window.questionFixture.requests.filter(r=>r.route.endsWith("/coordination")).at(-1).body.invitedPersonIds'),['external:fixture']);assert.equal(await ev('window.questionFixture.coordinationRejections'),1);assert.equal(await ev('window.questionFixture.requests.filter(r=>r.route.endsWith("/coordination")).length'),2,'only explicit retry submits another mutation');assert.equal(await ev('window.questionFixture.requests.filter(r=>r.route.endsWith("/coordination")).at(-1).body.expectedRevision===window.questionFixture.coordinationConflictRevision'),true,'retry uses the revision returned by recovery');assert.deepEqual(exceptions,[]);
 }finally{browser.kill('SIGTERM');await new Promise(r=>{if(browser.exitCode!==null)return r();browser.once('exit',r);});server.closeAllConnections();await new Promise(r=>server.close(r));await rm(dir,{recursive:true,force:true,maxRetries:5,retryDelay:100});}
});
