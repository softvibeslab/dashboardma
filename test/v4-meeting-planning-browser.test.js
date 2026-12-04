import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {existsSync} from 'node:fs';
import {mkdtemp,mkdir,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {createV4Server} from '../src/onboarding-v4/server.js';
import {CaseStore} from '../src/onboarding-v4/store.js';
import {createCase} from '../src/onboarding-v4/model.js';
import {users as fixtures,actor} from '../test-support/v4-fixture.js';

// AC R1/P1/P2: actual server, auth, app mounts and persistence; synthetic data and isolated Chrome.
test('integrated planning and immutable report versions preserve drafts and fit 1440/390 viewports',{timeout:90000},async()=>{
 const dir=await mkdtemp(path.join(tmpdir(),'v4-meeting-app-')),dataDir=path.join(dir,'data');
 const evidence=process.env.V4_MEETING_EVIDENCE_DIR||path.join(dir,'evidence');
 const users=fixtures.map(u=>({...u,token:'synthetic-meeting-app-'+u.id}));
 const store=new CaseStore({dataDir}),state=createCase({id:randomUUID(),title:'Prospecto sintético · catálogo de ejemplo',actor:actor('ba'),clientRequestId:randomUUID(),payloadHash:'synthetic'});
 state.functional.need='Consultar un catálogo de ejemplo y validar el alcance antes de vincular Azure.';
 await store.write(state);
 const teamDirectory={schema:'onboarding.v4.team-directory.v1',revision:1,areas:[{id:'frontend',name:'Frontend'}],memberships:[{actorId:'ba',primaryAreaId:'frontend',areaIds:['frontend']}]};
 const server=createV4Server({dataDir,users,teamDirectory,authMode:'local-review'});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const origin=`http://127.0.0.1:${server.address().port}`,base=origin+'/dashboard/onboarding-v4/';
 const binary=[process.env.V4_BROWSER_PATH,process.env.CHROME_BIN,'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/usr/bin/chromium','/usr/bin/google-chrome'].find(p=>p&&existsSync(p));
 assert.ok(binary,'Chrome is required; configure V4_BROWSER_PATH');
 const browser=spawn(binary,['--headless=new','--no-sandbox','--disable-gpu','--no-first-run',`--user-data-dir=${path.join(dir,'chrome')}`,'--remote-debugging-pipe'],{stdio:['ignore','ignore','ignore','pipe','pipe']});
 let sequence=0,buffer='';const pending=new Map(),exceptions=[],consoleErrors=[],externalRequests=[],viewports=[];
 browser.stdio[4].on('data',chunk=>{buffer+=chunk;let end;while((end=buffer.indexOf('\0'))>=0){const m=JSON.parse(buffer.slice(0,end));buffer=buffer.slice(end+1);if(m.method==='Runtime.exceptionThrown')exceptions.push(m.params.exceptionDetails);if(m.method==='Runtime.consoleAPICalled'&&m.params.type==='error')consoleErrors.push(m.params.args.map(a=>a.value||a.description));if(m.method==='Network.requestWillBeSent'&&/^https?:/.test(m.params.request.url)&&!m.params.request.url.startsWith(origin+'/'))externalRequests.push(m.params.request.url);pending.get(m.id)?.(m);pending.delete(m.id);}});
 const cdp=async(method,params={},sessionId)=>{const id=++sequence,p=new Promise(r=>pending.set(id,r));browser.stdio[3].write(JSON.stringify({id,method,params,sessionId})+'\0');const m=await p;if(m.error)throw Error(JSON.stringify(m.error));return m.result;};
 try{
  const {targetId}=await cdp('Target.createTarget',{url:'about:blank'}),{sessionId}=await cdp('Target.attachToTarget',{targetId,flatten:true});
  for(const domain of ['Runtime','Page','Network'])await cdp(domain+'.enable',{},sessionId);
  const ev=async expression=>{const r=await cdp('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true},sessionId);if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result?.value;};
  const wait=async expression=>{for(let i=0;i<240;i++){if(await ev(expression))return;await new Promise(r=>setTimeout(r,30));}throw Error('Browser wait: '+expression+'\n'+await ev('document.body.innerText'));};
  const idle=()=>wait('document.querySelector("[data-planning-mount] > section")?.getAttribute("aria-busy")==="false"');
  const click=s=>ev(`document.querySelector(${JSON.stringify(s)}).click()`);
  const fill=(s,value)=>ev(`(()=>{const e=document.querySelector(${JSON.stringify(s)});e.value=${JSON.stringify(value)};e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));})()`);
  const screenshot=async(name,width)=>{
   await cdp('Emulation.setDeviceMetricsOverride',{width,height:1000,deviceScaleFactor:1,mobile:width===390},sessionId);
   await ev(`document.querySelector(${JSON.stringify(name.startsWith('planning')?'[data-planning-mount]':'[data-report-versions-mount]')}).scrollIntoView({block:'start'});scrollBy(0,-80);new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))`);
   const measurement=await ev(`({innerWidth,scrollY,documentWidth:document.documentElement.scrollWidth,bodyWidth:document.body.scrollWidth,overflow:[...document.querySelectorAll('body *')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&(r.right>innerWidth+1||r.left< -1)&&!e.closest('.planning-scroll')}).slice(0,12).map(e=>({tag:e.tagName,className:e.className,right:e.getBoundingClientRect().right}))})`);
   viewports.push({name,width,...measurement});
   await mkdir(evidence,{recursive:true});const image=await cdp('Page.captureScreenshot',{format:'png'},sessionId);await writeFile(path.join(evidence,name+'.png'),Buffer.from(image.data,'base64'));
   assert.equal(measurement.innerWidth,width,name+' actual CSS viewport');assert.equal(measurement.documentWidth,width,name+' no document overflow');
  };
  await cdp('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:1,mobile:false},sessionId);
  await cdp('Page.navigate',{url:base},sessionId);await wait('!!document.querySelector("#loginForm")');
  await fill('#token',users.find(u=>u.id==='ba').token);await ev('document.querySelector("#loginForm").requestSubmit()');await wait('!!document.querySelector(".identity-toggle")');
  await cdp('Page.navigate',{url:base+`?open=planning#case/${state.id}/delivery`},sessionId);await wait('!!document.querySelector("[data-planning-mount] [data-plan-action=add-task]")');await ev('document.querySelector("[data-guide=hide]")?.click()');
  await click('[data-plan-action=add-task]');await fill('[data-task] [name=title]','Revisar catálogo de ejemplo');await fill('[data-task] [name=areaId]','frontend');await fill('[data-task] [name=ownerId]','ba');await ev('document.querySelector("[data-plan-form=wbs]").requestSubmit()');await wait('document.querySelector("[data-plan-status]")?.dataset.planStatus==="needs-review"');
  await idle();await fill('[data-plan-form=review] [name=reason]','Revisión humana del alcance y responsables');await click('[data-plan-form=review] button[value=accept]');await wait('document.querySelector("[data-plan-status]")?.dataset.planStatus==="reviewed"');
  await idle();await fill('[data-plan-form=estimates] [name=hours]','4');await fill('[data-plan-form=estimates] [name=note]','Estimación manual revisada');await ev('document.querySelector("[data-plan-form=estimates]").requestSubmit()');await wait('document.querySelector("[data-plan-metrics]")?.textContent.includes("4 h")');
  await idle();await fill('[data-plan-form=calculator] [name=optimistic]','1');await fill('[data-plan-form=calculator] [name=likely]','2');await fill('[data-plan-form=calculator] [name=pessimistic]','4');await ev('document.querySelector("[data-plan-form=calculator]").requestSubmit()');await wait('document.querySelector("[data-calculator-results]")?.textContent.includes("2.38")');
  await idle();await fill('[data-plan-form=calendar] [name=startDate]','2026-12-10');await fill('[data-plan-form=calendar] [name=endDate]','2026-12-11');await fill('[data-plan-form=calendar] [name=sprintLabel]','Sprint de ejemplo');await ev('document.querySelector("[data-plan-form=calendar]").requestSubmit()');await wait('document.querySelector("[data-plan-message]")?.textContent.includes("Guardado")');
  // Parent rerender onChanged must retain the editor and unrelated unsaved WBS.
  await idle();await fill('[data-task] [name=title]','Título pendiente de guardar');await fill('[data-plan-form=estimates] [name=hours]','5');await ev('document.querySelector("[data-plan-form=estimates]").requestSubmit()');await wait('document.querySelector("[data-plan-metrics]")?.textContent.includes("5 h")');
  assert.equal(await ev('document.querySelector("[data-task] [name=title]").value'),'Título pendiente de guardar');
  await idle();await click('[data-plan-action=discard]');await wait('document.querySelector("[data-task] [name=title]")?.value==="Revisar catálogo de ejemplo"');
  await idle();await screenshot('planning-app-desktop',1440);await screenshot('planning-app-mobile',390);
  assert.equal((await store.read(state.id)).planning.tasks[0].estimatedHours,5);
  await click('[data-tab=report]');await wait('!!document.querySelector("[data-report-versions-mount] [data-report-history-generate]")');
  for(const count of [1,2]){await click('[data-report-history-generate]');await wait(`document.querySelectorAll('[data-report-version] option').length===${count} && !document.querySelector('[data-report-history-generate]').disabled`);}
  const stored=await store.read(state.id);assert.equal(stored.discoveryReports.filter(r=>r.status==='published').length,2);assert.equal(stored.sourceSnapshots.length,0,'manual prospect still has no Azure');
  const versions=await ev('[...document.querySelector("[data-report-version]").options].map(o=>o.value)');await fill('[data-report-version]',versions[1]);const oldUrl=await ev('document.querySelector("[data-report-open]").getAttribute("href")');assert.ok(oldUrl.includes(versions[1]));
  const historical=await ev(`fetch(${JSON.stringify(oldUrl)}).then(async r=>({status:r.status,text:await r.text()}))`);assert.equal(historical.status,200);assert.match(historical.text,/Descubrimiento · sin Azure/);
  await screenshot('reports-app-desktop',1440);await screenshot('reports-app-mobile',390);
  assert.equal(await ev(`fetch(${JSON.stringify(base+'api/logout')},{method:'POST'}).then(r=>r.status)`),200);assert.equal(await ev(`fetch(${JSON.stringify(oldUrl)}).then(r=>r.status)`),401,'logout revokes the report session');
  assert.deepEqual(exceptions,[]);assert.deepEqual(consoleErrors,[]);assert.deepEqual(externalRequests,[]);
  await writeFile(path.join(evidence,'reports-planning-browser.json'),JSON.stringify({test:'actual createV4Server + app.js mounts',syntheticData:true,isolatedChromeProfile:true,interactions:['save WBS','accept WBS','save manual hours','calculate DEV PERT + 10%','save manual dates','preserve unrelated dirty WBS after callback rerender','discard local changes','publish two reports without Azure','select and read historical immutable report','logout then report returns 401'],viewports,exceptions,consoleErrors,externalRequests},null,2)+'\n');
 }finally{
  await mkdir(evidence,{recursive:true});await writeFile(path.join(evidence,'browser-diagnostics.json'),JSON.stringify({viewports,exceptions,consoleErrors,externalRequests},null,2)+'\n');
  browser.kill('SIGTERM');await new Promise(r=>browser.exitCode!==null?r():browser.once('exit',r));await server.discoveryReports?.drain();server.closeAllConnections();await new Promise(r=>server.close(r));await rm(dir,{recursive:true,force:true,maxRetries:5,retryDelay:100});
 }
});
