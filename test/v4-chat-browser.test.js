import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtemp,rm,writeFile,mkdir} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {createV4Server} from '../src/onboarding-v4/server.js';
import {users} from '../test-support/v4-fixture.js';

// HTTP chat responses below are explicit protocol fixtures, not real Hermes inference.
// Functional writes still go through the real V4 domain/server to exercise draft merging.
test('V4 contextual chat Chrome interactions and draft preservation',{timeout:120000},async t=>{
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
   window.fixtureChat={requests:[],sessions:{},next:0,hold:false,failApply:false};
   window.fetch=async(url,options={})=>{
    const match=String(url).match(/\/api\/cases\/([^/]+)\/chat(.*)$/);if(!match)return window.originalFetch(url,options);
    const f=window.fixtureChat,caseId=match[1],route=match[2],body=options.body?JSON.parse(options.body):{},method=options.method||'GET';
    f.requests.push({caseId,route,method,body:structuredClone(body)});const respond=(value,status=200)=>new Response(JSON.stringify(value),{status,headers:{'content-type':'application/json'}});
    let s=f.sessions[caseId];
    if(route==='/capabilities')return respond({available:true,profileId:'onboarding-v4',coverage:{status:'project-unmapped'},capabilities:{ask:true,propose:true,apply:true}});
    if(route==='/sessions'&&method==='GET')return respond({items:s?[{id:s.id}]:[]});
    if(route==='/sessions'&&method==='POST'){s=f.sessions[caseId]={id:'session-'+(++f.next),messages:[],runs:[],proposals:[]};return respond({session:{id:s.id}},201);}
    if(route.endsWith('/messages')&&method==='GET')return respond({items:s.messages,runs:s.runs,proposals:s.proposals});
    if(route.endsWith('/messages')&&method==='POST'){
     const id='run-'+(++f.next),message={id:'msg-'+f.next,role:'user',text:body.text,runId:id};s.messages.push(message);
     const run={id,status:'running',caseId,sessionId:s.id};s.runs.push(run);
     if(body.intent==='propose')run.proposal={id:'proposal-'+f.next,sessionId:s.id,caseId,hash:'fixture-hash-'+f.next,status:'pending-review',summary:'Propuesta sintética para revisar',operations:[{id:'op-need-'+f.next,op:'set',field:'need',value:'Necesidad sugerida',evidenceRefs:[],explanation:'Aclarar necesidad'},{id:'op-initiative-'+f.next,op:'set',field:'initiative',value:'Iniciativa sugerida',evidenceRefs:[],explanation:'Completar contexto'}]};
     return respond({run,message},202);
    }
    if(route.includes('/runs/')){
     const run=s.runs.find(r=>route.includes(r.id));if(route.endsWith('/cancel')){run.status='cancelled';return respond({run});}
     if(!f.hold&&run.status==='running'){run.status='completed';run.message={id:'answer-'+run.id,role:'assistant',text:'Respuesta de '+caseId+' con contexto guardado.',runId:run.id};s.messages.push(run.message);if(run.proposal)s.proposals.push(run.proposal);}
     return respond({run,message:run.message,proposal:run.proposal});
    }
    if(route.includes('/proposals/')){
     const proposal=s.proposals.find(p=>route.includes(p.id));if(!route.endsWith('/apply'))return respond({proposal});
     if(f.failApply)return respond({error:{code:'proposal-stale',message:'La propuesta cambió; conserva tu borrador y revisa la versión vigente.'}},409);
     const changes={};for(const op of proposal.operations)if(body.selection.includes(op.id))changes[op.field]=op.value;
     const response=await window.originalFetch(${JSON.stringify(base+'/api/cases/')}+caseId+'/functional',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({clientRequestId:body.clientRequestId,expectedRevision:body.expectedRevision,functional:changes})});const view=await response.json();if(!response.ok)return respond(view,response.status);
     proposal.status='applied';return respond({receipt:{proposalId:proposal.id,revision:view.case.revision,selection:body.selection},view});
    }
    return respond({error:{message:'Fixture route absent '+route}},404);
   };`);
  await t.test('opens accessible popup, preserves composer through main renders and fits mobile',async()=>{
   await click('[data-chat-launcher]');await wait('!document.querySelector("[data-chat-panel]").hidden');await wait('document.querySelector("[data-chat-context]").textContent.includes("Alpha")');
   assert.equal(await ev('document.activeElement.matches("[data-chat-composer]")'),true);
   await fill('[data-chat-composer]','Pregunta pendiente');await click('[data-tab=functional]');assert.equal(await ev('document.querySelector("[data-chat-composer]").value'),'Pregunta pendiente');
   await ev('document.querySelector("[data-chat-composer]").dispatchEvent(new KeyboardEvent("keydown",{key:"Escape",bubbles:true}))');assert.equal(await ev('document.querySelector("[data-chat-panel]").hidden'),true);assert.equal(await ev('document.activeElement.matches("[data-chat-launcher]")'),true);await click('[data-chat-launcher]');assert.equal(await ev('document.querySelector("[data-chat-composer]").value'),'Pregunta pendiente');
   for(const [width,height]of [[390,844],[1440,1000]]){await cdp('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width===390},sessionId);await ev('new Promise(resolve=>requestAnimationFrame(resolve))');assert.equal(await ev('document.documentElement.scrollWidth<=innerWidth'),true);assert.equal(await ev('document.querySelector("[data-chat-panel]").getBoundingClientRect().right<=innerWidth'),true);}
  });
  await t.test('asks with saved context by default and never submits an unsaved draft implicitly',async()=>{
   await fill('[data-field=need]','Mi borrador privado');await fill('[data-chat-composer]','¿Qué falta?');await ev('document.querySelector("[data-chat-form]").requestSubmit()');await wait('document.querySelector("[data-chat-messages]").textContent.includes("Respuesta de")');
   const body=await ev('window.fixtureChat.requests.find(r=>r.route.endsWith("/messages")&&r.method==="POST").body');assert.equal(body.intent,'ask');assert.equal(body.draft,undefined);assert.equal((await api(`/cases/${caseA}`)).data.case.functional.need,'');assert.equal(await ev('document.querySelector("[data-field=need]").value'),'Mi borrador privado');
  });
  await t.test('generates reviewable changes and applies only selected operations while preserving local edits',async()=>{
   await fill('[data-chat-composer]','Enriquece el funcional');await ev('document.querySelector("[data-chat-form]").requestSubmit()');await wait('!!document.querySelector("[data-chat-proposal]")');assert.equal((await api(`/cases/${caseA}`)).data.case.functional.initiative,'');
   await ev('document.querySelector("[data-chat-operation][data-chat-field=need]").click()');
   await fill('[data-chat-composer]','aplica estos cambios');await ev('document.querySelector("[data-chat-form]").requestSubmit()');await wait('document.querySelector("[data-chat-status]").textContent.includes("guardad")');
   assert.equal((await api(`/cases/${caseA}`)).data.case.functional.initiative,'Iniciativa sugerida');assert.equal((await api(`/cases/${caseA}`)).data.case.functional.need,'');assert.equal(await ev('document.querySelector("[data-field=need]").value'),'Mi borrador privado');
   assert.equal(await ev('window.fixtureChat.requests.filter(r=>r.route.endsWith("/apply")).length'),1);assert.equal(await ev('window.fixtureChat.requests.filter(r=>r.route.endsWith("/messages")&&r.method==="POST").length'),2);
  });
  await t.test('captures an explicitly included draft and keeps later edits out of that snapshot',async()=>{
   await click('[data-chat-include-draft]');await ev('window.fixtureChat.hold=true');await fill('[data-chat-composer]','Completa la sección');await ev('document.querySelector("[data-chat-form]").requestSubmit()');await wait('window.fixtureChat.requests.filter(r=>r.route.endsWith("/messages")&&r.method==="POST").length===3');
   await fill('[data-field=need]','Mi edición posterior');const draft=await ev('window.fixtureChat.requests.filter(r=>r.route.endsWith("/messages")&&r.method==="POST").at(-1).body.draft');assert.equal(draft.values.need,'Mi borrador privado');assert.equal(draft.draftHash.length,64);assert.equal(await ev('document.querySelector("[data-field=need]").value'),'Mi edición posterior');
   await click('[data-chat-close]');assert.equal(await ev('window.fixtureChat.requests.filter(r=>r.route.endsWith("/cancel")).length'),0);await click('[data-chat-launcher]');await click('[data-chat-cancel]');await wait('document.querySelector("[data-chat-status]").textContent.includes("cancelad")');await ev('window.fixtureChat.hold=false');
  });
  await t.test('late response remains in originating case and pending chat text survives navigation',async()=>{
   await ev('window.fixtureChat.hold=true');await fill('[data-chat-composer]','Pregunta tardía');await ev('document.querySelector("[data-chat-form]").requestSubmit()');await wait('window.fixtureChat.requests.filter(r=>r.route.endsWith("/messages")&&r.method==="POST").length===4');await fill('[data-chat-composer]','Texto pendiente de Alpha');
   await click('[data-action=back]');await wait(`!!document.querySelector('[data-open="${caseB}"]')`);await click(`[data-open="${caseB}"]`);await wait('document.querySelector("[data-chat-context]").textContent.includes("Beta")');await ev('window.fixtureChat.hold=false');await new Promise(r=>setTimeout(r,1200));
   assert.equal(await ev(`document.querySelector('[data-chat-messages]').textContent.includes(${JSON.stringify(caseA)})`),false);assert.equal(await ev('document.querySelector("[data-chat-composer]").value'),'');
   await click('[data-action=back]');await wait(`!!document.querySelector('[data-open="${caseA}"]')`);await click(`[data-open="${caseA}"]`);await wait('document.querySelector("[data-chat-context]").textContent.includes("Alpha")');assert.equal(await ev('document.querySelector("[data-chat-composer]").value'),'Texto pendiente de Alpha');await wait(`document.querySelector('[data-chat-messages]').textContent.includes(${JSON.stringify(caseA)})`);
  });
  await t.test('stale apply gives an explicit error without losing composer or functional changes',async()=>{
   await click('[data-tab=functional]');await fill('[data-field=need]','Borrador antes del conflicto');await fill('[data-chat-composer]','Completa la necesidad');await ev('document.querySelector("[data-chat-form]").requestSubmit()');await wait('document.querySelectorAll("[data-chat-proposal]").length>=2');await ev('window.fixtureChat.failApply=true');
   const before=(await api(`/cases/${caseA}`)).data.case.revision;await ev('document.querySelectorAll("[data-chat-apply]")[document.querySelectorAll("[data-chat-apply]").length-1].click()');await wait('document.querySelector("[data-chat-error]").textContent.includes("propuesta cambió")');
   assert.equal((await api(`/cases/${caseA}`)).data.case.revision,before);assert.equal(await ev('document.querySelector("[data-field=need]").value'),'Borrador antes del conflicto');
  });
  const screenshots=path.resolve('work/features/2026-11-27-onboarding-v4-knowledge-vault/evidence/screenshots');await mkdir(screenshots,{recursive:true});
  for(const [width,height,label]of [[1440,1000,'desktop'],[390,844,'mobile']]){await cdp('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width===390},sessionId);await ev('new Promise(resolve=>requestAnimationFrame(resolve))');const shot=await cdp('Page.captureScreenshot',{format:'png'},sessionId);await writeFile(path.join(screenshots,`chat-${label}-synthetic.png`),Buffer.from(shot.data,'base64'));}
  assert.deepEqual(exceptions,[],'no browser runtime errors');
 }finally{browser.kill('SIGTERM');await new Promise(r=>{if(browser.exitCode!==null)return r();browser.once('exit',r);});await new Promise(r=>server.close(r));await rm(dir,{recursive:true,force:true,maxRetries:5,retryDelay:100});}
});
