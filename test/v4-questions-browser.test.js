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
test('V4 question workspace browser flow with explicit protocol fixtures',{timeout:120000},async t=>{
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
  const wait=async expression=>{for(let i=0;i<200;i++){if(await ev(expression))return;await new Promise(r=>setTimeout(r,30));}throw Error('Browser wait: '+expression+'\n'+await ev('JSON.stringify(window.fixtureChat?.requests)')+'\n'+await ev('document.body.innerText'));};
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
  await ev(`window.questionFixture.view=${JSON.stringify(existing)}`);await click('[data-tab=functional]');await click('[data-action=reload-case]');await click('[data-tab=context]');
  await wait('!!document.querySelector("[data-question-card=Q-Q]")');
  assert.equal(await ev('document.querySelector(".question-area-tabs button").textContent.includes("Mi área")'),true);
  assert.equal(await ev('!!document.querySelector("[data-question-card=Q-P]")'),false);
  assert.match(await ev('document.querySelector(".question-workspace").textContent'),/2 preguntas bloqueantes en todo el requerimiento/);
  await click('[data-action=question-all-blocking]');assert.equal(await ev('!!document.querySelector("[data-question-card=Q-P]")'),true,'all blocking questions are reachable outside my area');
  await click('[data-action=question-area][data-area=qa]');
  await click('[data-action=question-workspace-tab][data-value=diagnosis]');
  assert.equal(await ev('document.querySelector("[data-form=diagnosis-adopt] [name=selection]").checked'),false,'analysis candidates are not adopted by default');
  await click('[data-form=diagnosis-adopt] [name=selection]');await ev('document.querySelector("[data-form=diagnosis-adopt]").requestSubmit()');await wait('document.querySelector("#message").textContent.includes("Preguntas incorporadas")');
  assert.deepEqual(await ev('window.questionFixture.requests.find(r=>r.route.endsWith("/adopt")).body.selection'),['DQ-NEW']);
  await wait('!document.querySelector("[data-chat-panel]").hidden');
  assert.match(await ev('document.querySelector("[data-hermes-activity]").textContent'),/1 pregunta/,'Real application API reports the adopted question');
  await click('[data-chat-close]');

  await click('[data-action=question-workspace-tab][data-value=questions]');assert.equal(await ev('!!document.querySelector("[data-question-card=Q-ADOPTED]")'),false,'the active blocking filter is preserved');
  await click('[data-question-filter=blocking]');assert.equal(await ev('!!document.querySelector("[data-question-card=Q-ADOPTED]")'),true,'adopted question uses the same workspace');
  await click('[data-action=question-workspace-tab][data-value=enrichment]');await fill('#ai-purpose','enrich');
  const readsBeforeGeneration=await ev('window.questionFixture.requests.filter(r=>r.route==="/cases/"+window.questionFixture.view.case.id&&r.method==="GET").length');
  await ev('window.questionFixture.view.case.revision++');await click('[data-action=ai-generate]');await wait('window.questionFixture.requests.some(r=>r.route.endsWith("/ai/generate"))');
  await fill('[data-form=ai-seed] [name=text]','Guía local escrita durante la solicitud.');await wait('document.querySelector("#message").classList.contains("error")');
  assert.ok(await ev('window.questionFixture.requests.filter(r=>r.route==="/cases/"+window.questionFixture.view.case.id&&r.method==="GET").length')>readsBeforeGeneration,'AI 409 refreshes the operative revision');
  assert.match(await ev('document.querySelector("#message").textContent'),/revisión vigente/);
  assert.equal(await ev('document.querySelector("[data-form=ai-seed] [name=text]").value'),'Guía local escrita durante la solicitud.');
  assert.equal(await ev('document.querySelector("#ai-purpose").value'),'enrich','stale recovery preserves the requested kind of AI help');
  assert.equal(await ev('window.questionFixture.requests.filter(r=>r.route.endsWith("/ai/generate")).length'),1,'no generation or new execution is retried automatically');
  assert.equal(await ev('window.questionFixture.aiAccepted||0'),0);
  await click('[data-form=ai-seed] [data-action=discard-form-draft]');await fill('#ai-purpose','enrich');await click('[data-action=ai-generate]');await wait('document.querySelector("#message").textContent.includes("Solicitud registrada")');
  assert.equal(await ev('window.questionFixture.aiAccepted'),1);
  if(await ev('document.querySelector(".proposal-review-dialog")?.open'))await click('[data-review-close]');
  assert.equal(await ev('(()=>{const calls=window.questionFixture.requests.filter(r=>r.route.endsWith("/ai/generate"));return calls.length===2&&calls[0].body.executionId!==calls[1].body.executionId&&calls[1].body.purpose==="enrich";})()'),true,'only explicit retry creates a new execution');
  await click('[data-action=question-workspace-tab][data-value=questions]');
  await click('[data-action=question-copy-suggestion][data-question-id=Q-Q]');
  assert.equal(await ev('document.querySelector("[data-form=question-response][data-id=Q-Q] [name=answer]").value'),'Conservar un borrador y reintentar.');
  assert.equal(await ev('window.questionFixture.requests.filter(r=>r.method==="POST"&&(r.route.endsWith("/draft")||r.route.endsWith("/confirm"))).length'),0,'copy does not save');
  await fill('[data-form=question-response][data-id=Q-Q] [name=rationale]','Decisión sintética del responsable.');
  await ev('window.questionFixture.view.permissions.canEdit=false;window.questionFixture.view.questionWorkspace.canEditQuestions=false;window.questionFixture.view.questionWorkspace.canAnalyze=true');
  await click('[data-action=diagnosis-generate]');await wait('document.querySelector("#message").textContent.includes("Diagnóstico solicitado")');
  await ev('(()=>{const input=document.querySelector("[data-form=question-response][data-id=Q-Q] [name=answer]");input.focus();input.setSelectionRange(4,9);})()');
  await wait('document.querySelector(".diagnosis-status").textContent.includes("Diagnóstico actualizado")');
  assert.equal(await ev('document.activeElement.name'), 'answer', 'diagnosis polling preserves the field being edited');
  assert.deepEqual(await ev('[document.activeElement.selectionStart,document.activeElement.selectionEnd]'),[4,9]);

  await click('[data-tab=questions]');assert.equal(await ev('document.querySelector("[data-form=question-response][data-id=Q-Q] [name=answer]").value'),'Conservar un borrador y reintentar.');
  assert.equal(await ev('!!document.querySelector("[data-action=reload-case]")'),false,'QA has no editor reload control in questions');
  const readsBeforeStale=await ev('window.questionFixture.requests.filter(r=>r.route==="/cases/"+window.questionFixture.view.case.id&&r.method==="GET").length');
  await ev('window.questionFixture.view.case.revision++');
  await click('[data-form=question-response][data-id=Q-Q] [value=draft]');await wait('document.querySelector("#message").classList.contains("error")');
  assert.ok(await ev('window.questionFixture.requests.filter(r=>r.route==="/cases/"+window.questionFixture.view.case.id&&r.method==="GET").length')>readsBeforeStale,'409 must refresh the current view without discarding the response draft');
  assert.match(await ev('document.querySelector("#message").textContent'),/revisión vigente/);
  assert.equal(await ev('document.querySelector("[data-form=question-response][data-id=Q-Q] [name=answer]").value'),'Conservar un borrador y reintentar.');
  assert.equal(await ev('document.querySelector("[data-form=question-response][data-id=Q-Q] [name=rationale]").value'),'Decisión sintética del responsable.');
  assert.equal(await ev('window.questionFixture.requests.filter(r=>r.route.endsWith("/draft")).length'),1,'stale save is not retried automatically');
  assert.equal(await ev('window.questionFixture.requests.filter(r=>r.route.endsWith("/confirm")).length'),0,'stale save never confirms automatically');
  assert.equal(await ev('!!window.questionFixture.view.questionWorkspace.questions.find(q=>q.id==="Q-Q").draft'),false);
  const revisionToRetry=await ev('window.questionFixture.view.case.revision');
  await click('[data-form=question-response][data-id=Q-Q] [value=draft]');await wait('document.querySelector("#message").textContent.includes("Borrador guardado")');
  assert.equal(await ev('window.questionFixture.requests.filter(r=>r.route.endsWith("/draft")).at(-1).body.expectedRevision'),revisionToRetry,'explicit retry sends the refreshed revision');
  assert.equal(await ev('window.questionFixture.view.case.functional.questions.find(q=>q.id==="Q-Q").answer'),'');
  await click('[data-form=question-response][data-id=Q-Q] [value=confirm]');await wait('document.querySelector("#message").textContent.includes("confirmada")');
  assert.equal(await ev('window.questionFixture.lastAnswer'),'Conservar un borrador y reintentar.');
  await click('[data-action=question-ask][data-question-id=Q-Q]');await wait('!document.querySelector("[data-chat-panel]").hidden');
  assert.match(await ev('document.querySelector("[data-chat-revision]").textContent'),/Q-Q/);
  await fill('[data-chat-composer]','¿Qué alternativa recomiendas?');await ev('document.querySelector("[data-chat-form]").requestSubmit()');await wait('window.questionFixture.requests.some(r=>r.route.endsWith("/chat/sessions")&&r.method==="POST")');
  await click('[data-action=question-area][data-area=all]');await click('[data-action=question-ask][data-question-id=Q-P]');await wait('!!window.questionFixture.chatQuestion');
  assert.equal(await ev('window.questionFixture.chatQuestion'),'Q-Q','session creation captures the original question before awaiting');
  await click('[data-action=question-ask][data-question-id=Q-Q]');await wait('!!document.querySelector("[data-chat-copy-question]")');
  assert.equal(await ev('window.questionFixture.chatQuestion'),'Q-Q');await click('[data-chat-copy-question]');
  assert.equal(await ev('document.querySelector("[data-form=question-response][data-id=Q-Q] [name=answer]").value'),'Alternativa sintética para revisar.');
  assert.equal(await ev('window.questionFixture.requests.filter(r=>r.route.endsWith("/confirm")).length'),1,'chat copy does not confirm');
  await ev('window.questionFixture.delayNext=true');await fill('[data-chat-composer]','Consulta que terminará al cambiar de pregunta.');await ev('document.querySelector("[data-chat-form]").requestSubmit()');await wait('!!window.questionFixture.lateRun');
  await click('[data-action=question-area][data-area=all]');await click('[data-action=question-ask][data-question-id=Q-P]');
  await ev('window.questionFixture.releaseLate=true');await wait('document.querySelector("[data-chat-status]").textContent.includes("Respuesta disponible")');
  assert.equal(await ev('document.querySelector("[data-chat-messages]").textContent.includes("Respuesta tardía")'),false,'late response is not displayed under another question');
  await click('[data-action=question-ask][data-question-id=Q-Q]');await wait('document.querySelector("[data-chat-messages]").textContent.includes("Respuesta tardía")');
  await click('[data-chat-copy-question="assistant-2"]');await wait('document.querySelector("[data-form=question-response][data-id=Q-Q] [name=answer]").value==="Respuesta tardía para Q-Q."');
  assert.equal(await ev('window.questionFixture.view.case.functional.questions.find(q=>q.id==="Q-P").answer'),'');
  await fill('[data-chat-composer]','Borrador de consulta Q-Q');await click('[data-chat-question-back]');await fill('[data-chat-composer]','Borrador general');await click('[data-action=question-ask][data-question-id=Q-Q]');assert.equal(await ev('document.querySelector("[data-chat-composer]").value'),'Borrador de consulta Q-Q');
  assert.equal(await ev('window.questionFixture.requests.filter(r=>r.route.endsWith("/messages")&&r.body).every(r=>r.body.intent==="ask"&&!r.body.draft)'),true,'question assistance never proposes functional writes or sends response drafts');
  await click('[data-chat-close]');await click('[data-tab=context]');
  const screenshots=path.resolve('work/features/2026-11-27-onboarding-v4-context-questions/evidence/screenshots');await mkdir(screenshots,{recursive:true});
  for(const [width,height,label]of [[1440,1100,'desktop'],[390,844,'mobile']]){await cdp('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width===390},sessionId);await ev('new Promise(resolve=>requestAnimationFrame(resolve))');assert.equal(await ev('document.documentElement.scrollWidth<=innerWidth'),true,'question workspace fits viewport');await ev('document.querySelector(".context-diagnosis").scrollIntoView({block:"start"})');const contextShot=await cdp('Page.captureScreenshot',{format:'png'},sessionId);await writeFile(path.join(screenshots,`context-${label}-synthetic.png`),Buffer.from(contextShot.data,'base64'));await click('[data-action=question-ask][data-question-id=Q-Q]');const shot=await cdp('Page.captureScreenshot',{format:'png'},sessionId);await writeFile(path.join(screenshots,`questions-${label}-synthetic.png`),Buffer.from(shot.data,'base64'));await click('[data-chat-close]');}
  assert.deepEqual(exceptions,[]);
 }finally{browser.kill('SIGTERM');await new Promise(r=>{if(browser.exitCode!==null)return r();browser.once('exit',r);});server.closeAllConnections();await new Promise(r=>server.close(r));await rm(dir,{recursive:true,force:true,maxRetries:5,retryDelay:100});}
});
