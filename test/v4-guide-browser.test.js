import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn,spawnSync} from 'node:child_process';
import {mkdtemp,rm,mkdir,writeFile} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {createV4Server} from '../src/onboarding-v4/server.js';
import {CaseStore} from '../src/onboarding-v4/store.js';
import {createCase,applyAction} from '../src/onboarding-v4/model.js';
import {users as baseUsers,actor,caseId,completeFunctional,completeDeclarations} from '../test-support/v4-fixture.js';

function chromePath(){
 const choices=[process.env.V4_BROWSER_PATH,process.env.CHROME_BIN,'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/usr/bin/chromium','/usr/bin/chromium-browser','/usr/bin/google-chrome'].filter(Boolean);
 for(const candidate of choices)if(existsSync(candidate))return candidate;
 const found=spawnSync('which',['chromium'],{encoding:'utf8'});if(found.status===0)return found.stdout.trim();
 throw Error('Chrome/Chromium is required for the V4 browser gate; set V4_BROWSER_PATH.');
}
// Historia: work/stories/2026-12-02-onboarding-v4-guia-inicio.md — ESC-01, 03, 05, 06, 07, 08, 09, 10 en navegador real.
const users=baseUsers.map(u=>({...u,token:`synthetic-guide-${u.id}-token-2026`}));
const act=(s,type,data={},who='ba')=>applyAction(s,{type,expectedRevision:s.revision,clientRequestId:randomUUID(),...data},actor(who),baseUsers);
const make=(n,title)=>createCase({id:caseId(n),title,actor:actor('ba'),clientRequestId:randomUUID(),payloadHash:'synthetic-'+n});
const prepared=n=>{let s=act(make(n,'Caso con pregunta bloqueante'),'functional',{functional:completeFunctional(),sectionDeclarations:completeDeclarations()});return act(s,'assignments',{functionalOwnerId:'ba',functionalApproverId:'reviewer',criterionReviewers:{'AC-1':'reviewer','AC-2':'qa'}});};
const inReview=n=>{let s=act(prepared(n),'answer',{questionId:'Q-1',answer:'Pendiente o finalizada.',rationale:'Decisión sintética.'},'qa');return act(s,'submit-review');};
const tickets={901:'Fuente sintética Azure',902:'Detalle sintético importado',903:'Fuente sintética secundaria'};
const azureIntake={configured:()=>true,
 async search(q){const t=q.trim();const item=id=>({id,title:tickets[id],type:'User Story',state:'New',project:'agileNestCorp',importAllowed:true});if(/^[0-9]+$/.test(t))return {items:tickets[t]?[item(Number(t))]:[]};return {items:Object.keys(tickets).map(Number).filter(id=>tickets[id].toLowerCase().includes(t.toLowerCase())).map(item)};},
 async read(id){return {schema:'azure-intake.v1',organization:'https://dev.azure.com/MobileappsAmerica',project:'agileNestCorp',fetchedAt:'2026-12-02T00:00:00Z',root:{id,rev:1,fetchedAt:'2026-12-02T00:00:00Z',fields:{'System.TeamProject':'agileNestCorp','System.Title':tickets[id],'System.Description':'<p>Descripción sintética.</p>'},comments:{items:[]},attachments:[]},children:[],warnings:[]};}};

test('guide browser flow: login panel, priority, go-to, hide, Azure assistant with link, importar, ambiguity, existing, foreign, non-editor, mobile',{timeout:180000},async()=>{
 const dir=await mkdtemp(path.join(tmpdir(),'v4-guide-browser-'));
 const store=new CaseStore({dataDir:path.join(dir,'data')});
 await store.write(prepared(11));await store.write(inReview(12));await store.write(make(13,'Borrador de ba'));
 const server=createV4Server({authMode:'local-review',dataDir:path.join(dir,'data'),users,azureIntake});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const base=`http://127.0.0.1:${server.address().port}/dashboard/onboarding-v4`;
 const browser=spawn(chromePath(),['--headless=new','--no-sandbox','--disable-gpu','--disable-dev-shm-usage','--no-first-run',`--user-data-dir=${path.join(dir,'profile')}`,'--remote-debugging-pipe'],{stdio:['ignore','ignore','ignore','pipe','pipe']});
 let sequence=0,buffer='';const pending=new Map(),exceptions=[];
 browser.stdio[4].on('data',chunk=>{buffer+=chunk;let end;while((end=buffer.indexOf('\0'))>=0){const response=JSON.parse(buffer.slice(0,end));buffer=buffer.slice(end+1);if(response.method==='Runtime.exceptionThrown')exceptions.push(response.params.exceptionDetails);pending.get(response.id)?.(response);pending.delete(response.id);}});
 const cdp=async(method,params={},sessionId)=>{const id=++sequence,promise=new Promise(resolve=>pending.set(id,resolve));browser.stdio[3].write(JSON.stringify({id,method,params,sessionId})+'\0');const response=await promise;if(response.error)throw Error(JSON.stringify(response.error));return response.result;};
 const evidence=process.env.V4_GUIDE_EVIDENCE_DIR||path.join(dir,'evidence');
 try{
  const {targetId}=await cdp('Target.createTarget',{url:'about:blank'}),{sessionId}=await cdp('Target.attachToTarget',{targetId,flatten:true});
  await cdp('Runtime.enable',{},sessionId);await cdp('Page.enable',{},sessionId);
  const ev=async expression=>{const r=await cdp('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true},sessionId);if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result?.value;};
  const wait=async(expression,message=expression)=>{for(let i=0;i<200;i++){if(await ev(expression))return;await new Promise(r=>setTimeout(r,40));}throw Error(`Browser wait: ${message}\n`+await ev('document.body.innerText'));};
  const click=selector=>ev(`(()=>{const el=document.querySelector(${JSON.stringify(selector)});if(!el)throw Error('Missing '+${JSON.stringify(selector)});el.click();})()`);
  const say=async text=>{await ev(`(()=>{const i=document.querySelector('[data-guide-input]');i.value=${JSON.stringify(text)};i.dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('[data-guide-form]').requestSubmit();})()`);};
  const shot=async(name,width,height,mobile=false)=>{await cdp('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile},sessionId);await ev('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');assert.equal(await ev('document.documentElement.scrollWidth'),width,name+' no horizontal overflow');await mkdir(evidence,{recursive:true});const r=await cdp('Page.captureScreenshot',{format:'png'},sessionId);await writeFile(path.join(evidence,name),Buffer.from(r.data,'base64'));};
  const login=async id=>{await ev(`sessionStorage.clear()`).catch(()=>{});await ev(`fetch(${JSON.stringify(base+'/api/login')},{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({token:${JSON.stringify(users.find(u=>u.id===id).token)}})})`);await cdp('Page.navigate',{url:base+'/'},sessionId);await wait(`!!document.querySelector('.identity-toggle')`,'logged in '+id);};
  await cdp('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:1,mobile:false},sessionId);
  await cdp('Page.navigate',{url:base+'/'},sessionId);await wait('!!document.querySelector("#loginForm")','login form');
  // --- qa: panel automático con prioridad (ESC-01) ---
  await login('qa');
  await wait(`!document.querySelector('#guide-panel')?.hidden && document.querySelectorAll('[data-guide-suggestion]').length===3`,'guide opens with 3 suggestions');
  assert.deepEqual(await ev(`[...document.querySelectorAll('[data-guide-suggestion]')].map(s=>s.dataset.guideSuggestion)`),['areas','question','criterion']);
  assert.equal(await ev(`document.querySelector('[data-guide-count]').textContent.trim()`),'3');
  assert.equal(await ev(`!!document.querySelector('#guide-panel [data-guide="azure"]')`),false,'non-editor: no Azure import (ESC-10)');
  await shot('guide-pending-desktop.png',1440,1000);
  // «Ir» abre la pestaña correcta (ESC-03).
  await click('[data-guide-suggestion="question"] [data-guide-go]');
  await wait(`location.hash.includes(${JSON.stringify(caseId(11))}) && document.querySelector('.journey-step.active')?.dataset.tab==='questions'`,'opens questions tab');
  // Bug reportado por el PO: «Ir» desde la bandeja mostraba «Cannot read properties of null (reading 'case')».
  assert.equal(await ev(`(()=>{const m=document.querySelector('#message');return m&&!m.hidden&&m.classList.contains('error')?m.textContent:''})()`),'','no error notice after «Ir» from the queue');
  // «Ir» desde dentro de un expediente abre el destino correcto sin error.
  await click('[data-guide-open]');await wait(`!document.querySelector('#guide-panel').hidden && !!document.querySelector('[data-guide-suggestion="criterion"]')`,'guide over a case');
  await click('[data-guide-suggestion="criterion"] [data-guide-go]');
  await wait(`location.hash.includes(${JSON.stringify(caseId(12))}) && document.querySelector('.journey-step.active')?.dataset.tab==='review'`,'opens review tab of another case');
  assert.equal(await ev(`(()=>{const m=document.querySelector('#message');return m&&!m.hidden&&m.classList.contains('error')?m.textContent:''})()`),'','no error notice after «Ir» from a case');
  // Ocultar por ahora (ESC-05): no reaparece al recargar en la sesión; el botón lo abre.
  await click('[data-guide-open]');await wait(`!document.querySelector('#guide-panel').hidden`,'reopen by button');
  await click('[data-guide="hide"]');await wait(`document.querySelector('#guide-panel').hidden`,'hidden');
  await cdp('Page.navigate',{url:base+'/'},sessionId);await wait(`!!document.querySelector('.identity-toggle')`,'reloaded');
  await ev('new Promise(r=>setTimeout(r,600))');
  assert.equal(await ev(`document.querySelector('#guide-panel')?.hidden!==false`),true,'stays hidden in session');
  await click('[data-guide-open]');await wait(`!document.querySelector('#guide-panel').hidden`,'button still works');
  // --- dev: sin pendientes de expedientes → «Traer de Azure» (ESC-06..09) ---
  await login('dev');
  // dev solo tiene el pendiente «Configura tus áreas» (fixture sin membresías): la guía ofrece «Traer de Azure».
  await wait(`!document.querySelector('#guide-panel')?.hidden && !!document.querySelector('#guide-panel [data-guide="azure"]') && !!document.querySelector('#guide-panel [data-guide="create"]')`,'editor sees Azure and create');
  await click('#guide-panel [data-guide="azure"]');
  await wait(`!!document.querySelector('[data-guide-input]') && document.querySelector('#guide-panel').innerText.includes('número del ticket')`,'azure assistant');
  await say('https://dev.azure.com/MobileappsAmerica/agileNestCorp/_workitems/edit/901');
  await wait(`document.querySelectorAll('[data-guide-ticket]').length===1 && document.querySelector('[data-guide-ticket]').innerText.includes('#901')`,'ticket card from link');
  assert.ok(await ev(`document.querySelector('[data-guide-ticket]').innerText.includes('Fuente sintética Azure')`));
  await shot('guide-azure-desktop.png',1440,1000);
  await say('importar');
  await wait(`location.hash.startsWith('#case/') && document.querySelector('#guide-panel').innerText.includes('Listo')`,'imported via «importar»');
  const imported=await ev(`location.hash.split('/')[1]`);
  assert.ok(await ev(`document.querySelector('#guide-panel').innerText.includes('Siguiente paso')`),'next step shown');
  // Varios resultados + «importar» → pide elegir, no importa (ESC-08).
  const countBefore=(await store.list()).length;
  await say('sintética');
  await wait(`document.querySelectorAll('[data-guide-ticket]').length===2`,'two results');
  await say('importar');
  await wait(`document.querySelector('#guide-panel').innerText.includes('¿Cuál?')`,'asks which one');
  assert.equal((await store.list()).length,countBefore,'no import on ambiguity');
  // Ya importado (ESC-07/09).
  await say('901');
  await wait(`!!document.querySelector('[data-guide-ticket] [data-guide-open-case]')`,'already imported card');
  await click('[data-guide-ticket] [data-guide-open-case]');
  await wait(`location.hash.includes(${JSON.stringify(imported)})`,'opens existing case');
  // Link ajeno (ESC-10).
  await say('https://dev.azure.com/OtraOrg/OtroProyecto/_workitems/edit/5');
  await wait(`document.querySelector('#guide-panel').innerText.includes('no pertenece al proyecto configurado')`,'foreign link message');
  // Móvil 390px.
  await shot('guide-azure-mobile.png',390,844,true);
  assert.equal(await ev(`(()=>{const r=document.querySelector('#guide-panel').getBoundingClientRect();return r.left>=0&&r.right<=innerWidth;})()`),true,'panel fits 390px');
  assert.deepEqual(exceptions.map(x=>x.text),[]);
 }finally{
  browser.kill('SIGTERM');await new Promise(r=>browser.exitCode!==null?r():browser.once('exit',r));
  server.closeAllConnections();await new Promise(r=>server.close(r));
  await rm(dir,{recursive:true,force:true,maxRetries:5,retryDelay:100});
 }
});
