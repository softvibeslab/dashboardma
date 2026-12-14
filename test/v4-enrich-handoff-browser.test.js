import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {existsSync} from 'node:fs';
import {mkdtemp,rm,mkdir,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {createV4Server} from '../src/onboarding-v4/server.js';
import {CaseStore} from '../src/onboarding-v4/store.js';
import {functionalHash,createCase} from '../src/onboarding-v4/model.js';
import {contextDependencyHash} from '../src/onboarding-v4/context-state.js';
import {caseWithAzure} from '../test-support/v4-discovery-fixture.js';
import {users as identities,actor} from '../test-support/v4-fixture.js';

// Approved HU-2026-12-08-ENRICH-HANDOFF, ESC-01..04/07/08. No real inference:
// the first publication transitions in the real store; manual generation uses the
// server's documented fallback. Browser, authorization and case reads are real.
test('published enrich retains manual contextual guide alongside the operational onboarding',{timeout:120000},async t=>{
 const dir=await mkdtemp(path.join(tmpdir(),'v4-handoff-browser-'));
 const users=identities.map(u=>({...u,token:`synthetic-handoff-${u.id}-token`}));
 const store=new CaseStore({dataDir:path.join(dir,'data')});
 const original=caseWithAzure(),reportId=randomUUID();
 original.discoveryReports=[{schema:'onboarding.v4.discovery-report.v2',id:reportId,caseId:original.id,version:1,actorId:'ba',azureId:3675,status:'running',source:{functionalHash:functionalHash(original),contextDependencyHash:contextDependencyHash(original)},stages:[]}];
 await store.write(original);
 const manual=createCase({id:randomUUID(),title:'DEMO-02 · Publicación manual',actor:actor('ba'),clientRequestId:randomUUID(),payloadHash:'synthetic-manual'});
 await store.write(manual);
 const server=createV4Server({dataDir:path.join(dir,'data'),users,authMode:'local-review'});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const base=`http://127.0.0.1:${server.address().port}/dashboard/onboarding-v4`;
 const binary=[process.env.V4_BROWSER_PATH,process.env.CHROME_BIN,'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/usr/bin/chromium','/usr/bin/google-chrome'].find(p=>p&&existsSync(p));
 assert.ok(binary,'Chrome is required for browser validation');
 const browser=spawn(binary,['--headless=new','--no-sandbox','--disable-gpu','--no-first-run',`--user-data-dir=${path.join(dir,'profile')}`,'--remote-debugging-pipe'],{stdio:['ignore','ignore','ignore','pipe','pipe']});
 let sequence=0,buffer='';const pending=new Map(),exceptions=[];
 const cdp=async(method,params={},sessionId)=>{const id=++sequence,p=new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('CDP timeout '+method+' '+JSON.stringify(params))),12000);pending.set(id,value=>{clearTimeout(timer);resolve(value);});});browser.stdio[3].write(JSON.stringify({id,method,params,sessionId})+'\0');const r=await p;if(r.error)throw Error(JSON.stringify(r.error));return r.result;};
 browser.stdio[4].on('data',chunk=>{buffer+=chunk;let end;while((end=buffer.indexOf('\0'))>=0){const r=JSON.parse(buffer.slice(0,end));buffer=buffer.slice(end+1);if(r.method==='Page.javascriptDialogOpening')void cdp('Page.handleJavaScriptDialog',{accept:true},r.sessionId);if(r.method==='Runtime.exceptionThrown')exceptions.push(r.params.exceptionDetails);pending.get(r.id)?.(r);pending.delete(r.id);}});
 t.after(async()=>{const stopped=new Promise(resolve=>browser.once('exit',resolve));browser.kill();await stopped;server.closeAllConnections();await new Promise(r=>server.close(r));await rm(dir,{recursive:true,force:true,maxRetries:5,retryDelay:150});});
 const {targetId}=await cdp('Target.createTarget',{url:'about:blank'}),{sessionId}=await cdp('Target.attachToTarget',{targetId,flatten:true});
 await cdp('Runtime.enable',{},sessionId);await cdp('Page.enable',{},sessionId);
 const ev=async expression=>{const r=await cdp('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true},sessionId);if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result?.value;};
 const wait=async(expression,label=expression)=>{for(let i=0;i<240;i++){if(await ev(expression))return;await new Promise(r=>setTimeout(r,35));}assert.fail('Browser wait: '+label+'\n'+await ev('document.body.innerText')+'\n'+await ev('JSON.stringify(window.retryResponses||[])'));};
 const click=selector=>ev(`(()=>{const el=document.querySelector(${JSON.stringify(selector)});if(!el)throw Error('Missing selector '+${JSON.stringify(selector)});el.click();})()`);
 const visible=`!!document.querySelector('#enrich-handoff-panel') && !document.querySelector('#enrich-handoff-panel').hidden`;
 const mvpVisible="document.querySelector('#discovery-onboarding')?.open===true";
 const showManualGuide=async()=>{await wait(mvpVisible,'operational onboarding opens');await click('[data-discovery-action=close]');await click('[data-enrich-guide-open]');await wait(visible,'manual report guide remains available');};
 const go=async(caseId,query='')=>{await cdp('Page.navigate',{url:base+'/'+(query||'?testEntry='+Date.now())+'#case/'+caseId+'/context'},sessionId);await wait(`!!document.querySelector('[data-tab="context"]')`);};
 const screenshot=async(name,width,height)=>{await cdp('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width<600},sessionId);await ev('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');assert.equal(await ev('document.documentElement.scrollWidth'),width,'no horizontal overflow');const output=process.env.V4_HANDOFF_EVIDENCE_DIR;if(output){await mkdir(output,{recursive:true});const image=await cdp('Page.captureScreenshot',{format:'png'},sessionId);await writeFile(path.join(output,name),Buffer.from(image.data,'base64'));}};
 await cdp('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:1,mobile:false},sessionId);
 await cdp('Page.navigate',{url:base+'/'},sessionId);await wait('!!document.querySelector("#loginForm")');
 await ev(`sessionStorage.setItem('v4-guide-hidden','1');fetch(${JSON.stringify(base+'/api/login')},{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({token:'synthetic-handoff-ba-token'})})`);
 await go(original.id);
 await wait(mvpVisible,'team preparation opens during generation');await click('[data-discovery-action=close]');
 await wait(`!!document.querySelector('[data-action="analysis-progress"]')`);await click('[data-action="analysis-progress"]');await wait(`!!document.querySelector('[data-analysis-host]')`);
 assert.equal(await ev(visible),false,'running report must not present a completed guide');
 const published=await store.read(original.id);Object.assign(published.discoveryReports[0],{status:'published',stages:['recolectar','redactar','renderizar','publicar'].map(id=>({id,status:'completed'})),url:`/dashboard/enrich/cases/${original.id}/`,versionUrl:`/dashboard/enrich/cases/${original.id}/versions/${reportId}/`});await store.write(published);
 await showManualGuide();
 assert.equal(await ev(`document.querySelector('#modal').open`),false,'only the completed progress dialog yields to the guide');
 assert.equal(await ev(`document.querySelector('#guide-panel')?.hidden!==false`),true,'global guide does not overlap');
 await screenshot('handoff-desktop.png',1440,1000);
 await click('[data-handoff-action="close"]');
 await ev('new Promise(r=>setTimeout(r,1700))');
 assert.equal(await ev(visible),false,'polling does not reopen a dismissed version');
 await click('[data-enrich-guide-open]');await wait(visible,'explicit reopen');
 await screenshot('handoff-mobile.png',390,844);
 await cdp('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape'},sessionId);
 await wait(`!(${visible})`,'Escape closes guide');
 assert.equal(await ev(`document.activeElement?.hasAttribute('data-enrich-guide-open')`),true,'focus restored to opener');
 await go(original.id,`?guideReport=${reportId}`);await showManualGuide();
 assert.equal(await ev(`location.search.includes('guideReport')`),false,'entry parameter consumed after validation');
 // The explicit guide enters the existing chat without submitting a message.
 await ev(`window.handoffPosts=[];const originalFetch=window.fetch;window.fetch=(url,options={})=>{if(options.method==='POST')window.handoffPosts.push(String(url));return originalFetch(url,options);};`);
 await click('[data-handoff-action="start"]');
 await click('[data-handoff-action="guide"]');
 await wait(`!!document.querySelector('[data-chat-form] textarea') && document.querySelector('[data-chat-form] textarea').value.length>0`,'contextual message prepared');
 assert.deepEqual(await ev('window.handoffPosts'),[],'guidance must not post a message or create a session');
 // Same-case form drafts must survive opening and closing the guide.
 await click('[data-chat-close]');await click('[data-tab="functional"]');
 await ev(`const field=document.querySelector('[data-field="need"]');field.value='Borrador DEMO sin guardar';field.dispatchEvent(new Event('input',{bubbles:true}));`);
 await click('[data-enrich-guide-open]');
 assert.equal(await ev(`document.querySelector('[data-field="need"]').value`),'Borrador DEMO sin guardar');
 // Manual report generation, including leaving its tab while it finishes.
 await go(manual.id);await click('[data-tab="report"]');await wait(`!!document.querySelector('[data-report-history-generate]')`);
 await click('[data-report-history-generate]');
 await showManualGuide();
 assert.ok(await ev(`document.querySelector('#enrich-handoff-panel').innerText.includes('DEMO-02')`));
 // A retry from the progress dialog must also resume publication observation.
 const retry=await store.read(original.id);
 retry.discoveryReports.push({...retry.discoveryReports[0],id:randomUUID(),version:2,status:'failed',errorCode:'synthetic-failure'});
 await store.write(retry);
 await go(original.id);await wait(`!!document.querySelector('[data-action="analysis-progress"]')`);
 await click('[data-action="analysis-progress"]');await wait(`!!document.querySelector('[data-action="analysis-retry-report"]')`);
 await ev(`window.retryPosts=[];window.retryResponses=[];const retryFetch=window.fetch;window.fetch=(url,options={})=>{if(options.method==='POST')window.retryPosts.push(String(url));return retryFetch(url,options).then(async response=>{const data=await response.clone().json();window.retryResponses.push({url:String(url),method:options.method||'GET',status:response.status,data:options.method==='POST'?data:{progress:data.progress?.status,reports:data.reports?.map(r=>({id:r.id,current:r.current,status:r.status})),report:data.report?{id:data.report.id,status:data.report.status,current:data.report.current}:undefined}});return response;});};`);
 await click('[data-action="analysis-retry-report"]');
 await wait('window.retryPosts.length===1','retry issues one explicit publication request');
 await wait('window.retryResponses.some(r=>r.method==="POST")','retry response arrives');
 const response=await ev('window.retryResponses.find(r=>r.method==="POST")');assert.ok([200,202].includes(response.status),JSON.stringify(response));
 await server.discoveryReports.drain();assert.equal((await store.read(original.id)).discoveryReports.at(-1).status,'published');
 await showManualGuide();
 // A deep link for a different case cannot open a guide or silently generate.
 await go(manual.id,`?guideReport=${reportId}`);
 await wait(mvpVisible,'mismatched report opens isolated error surface');
 await wait("document.querySelector('#discovery-onboarding').innerText.includes('Versión no encontrada')",'mismatched report handled without substitution');
 assert.notEqual(await ev(`document.querySelector('#enrich-handoff-panel')?.dataset.handoffState`),'ready','mismatched report is not a ready handoff');
 assert.equal(exceptions.length,0,JSON.stringify(exceptions));
});
