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
import {createCase,applyAction,criterionHash,functionalHash} from '../src/onboarding-v4/model.js';
import {users as baseUsers,actor,caseId,completeFunctional,completeDeclarations} from '../test-support/v4-fixture.js';

function chromePath(){
 const choices=[process.env.V4_BROWSER_PATH,process.env.CHROME_BIN,'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/usr/bin/chromium','/usr/bin/chromium-browser','/usr/bin/google-chrome'].filter(Boolean);
 for(const candidate of choices)if(existsSync(candidate))return candidate;
 const found=spawnSync('which',['chromium'],{encoding:'utf8'});if(found.status===0)return found.stdout.trim();
 throw Error('Chrome/Chromium is required for the V4 browser gate; set V4_BROWSER_PATH.');
}
// Historia: work/stories/2026-12-02-onboarding-v4-descubrimiento-antes-de-azure.md — ESC-01, 03, 04, 06, 07, 08, 09, 15, 16 en navegador real.
// CP2: REQ-001, REQ-002 (interfaz), REQ-005..REQ-008, NFR-01, NFR-04. Datos simulados (DS-01..DS-03, DS-05).
const users=baseUsers.map(u=>({...u,token:`synthetic-discovery-${u.id}-token-2026`}));
const QUOTE='apruebo el análisis para pasarlo a Azure';
const act=(s,type,data={},who='ba')=>applyAction(s,{type,expectedRevision:s.revision,clientRequestId:randomUUID(),...data},actor(who),baseUsers);
const make=(n,title)=>createCase({id:caseId(n),title,actor:actor('ba'),clientRequestId:randomUUID(),payloadHash:'synthetic-'+n});
const review=(s,id,who)=>act(s,'criterion-review',{criterionId:id,criterionVersion:s.functional.criteria.find(c=>c.id===id).criterionVersion,subjectHash:criterionHash(s,id),decision:'accept',reason:'Criterio verificable.'},who);
const inReview=(n,title,functional=completeFunctional(),reviewers={'AC-1':'reviewer','AC-2':'qa'})=>{
 let s=act(make(n,title),'functional',{functional:{...functional,title},sectionDeclarations:completeDeclarations()});
 s=act(s,'assignments',{functionalOwnerId:'ba',functionalApproverId:'reviewer',criterionReviewers:reviewers});
 for(const q of s.functional.questions)s=act(s,'answer',{questionId:q.id,answer:'Respuesta sintética.',rationale:'Decisión sintética.'},q.ownerId);
 return act(s,'submit-review');
};
const accept=s=>act(s,'functional-decision',{functionalVersion:s.functionalVersion,functionalHash:functionalHash(s),decision:'accept',reason:QUOTE},'reviewer');
const accepted=(n,title)=>accept(review(review(inReview(n,title),'AC-1','reviewer'),'AC-2','qa'));
// NFR-01: 50 criterios, 50 escenarios, 30 preguntas.
const big=()=>{const f=completeFunctional();
 f.criteria=Array.from({length:50},(_,i)=>({id:`AC-${i+1}`,text:`Criterio sintético ${i+1}.`,expectedOutcome:`Resultado ${i+1}.`,sourceRefs:[],reviewerId:'reviewer'}));
 f.scenarios=Array.from({length:50},(_,i)=>({id:`SC-${i+1}`,criterionId:`AC-${i+1}`,preconditions:'Dato sintético',steps:['Abrir','Consultar'],expectedResult:`Resultado ${i+1}`,testData:'SIMULADO IA',status:'planned'}));
 f.questions=Array.from({length:30},(_,i)=>({id:`Q-${i+1}`,text:`¿Pregunta sintética ${i+1}?`,ownerId:'qa',blocking:i<3,answer:'',rationale:''}));
 return f;};
const TICKETS={12345:['Portal de autoservicio','agileNestCorp'],777:['Integración de pagos','agileNestCorp']};
const azureIntake={configured:()=>true,
 async search(q){const id=Number(String(q).trim());return {items:TICKETS[id]?[{id,title:TICKETS[id][0],type:'Epic',state:'New',project:TICKETS[id][1],importAllowed:true}]:[]};},
 async read(id){if(!TICKETS[id])throw Object.assign(Error('no'),{status:404});return {schema:'azure-intake.v1',organization:'https://dev.azure.com/MobileappsAmerica',project:'agileNestCorp',fetchedAt:'2026-12-02T00:00:00Z',root:{id,rev:1,fetchedAt:'2026-12-02T00:00:00Z',fields:{'System.TeamProject':TICKETS[id][1],'System.Title':TICKETS[id][0],'System.Description':'<p>Descripción sintética.</p>'},comments:{items:[]},attachments:[]},children:[],warnings:[]};}};

test('discovery browser flow: badge and filter, pass to Azure, link, guide, quote, report, print by audience, permissions',{timeout:240000},async()=>{
 const dir=await mkdtemp(path.join(tmpdir(),'v4-discovery-browser-'));
 const store=new CaseStore({dataDir:path.join(dir,'data')});
 await store.write(accepted(51,'Portal de autoservicio'));        // CASE-A
 await store.write(review(review(inReview(52,'Alertas de inventario'),'AC-1','reviewer'),'AC-2','qa')); // CASE-C: en revisión, lista para decidir
 await store.write(make(53,'Borrador vacío'));                    // Reporte con secciones vacías
 await store.write(accepted(54,'Panel de cartera'));              // permisos qa / reporte
 await store.write(inReview(55,'Expediente grande',big(),Object.fromEntries(Array.from({length:50},(_,i)=>[`AC-${i+1}`,'reviewer']))));
 const server=createV4Server({authMode:'local-review',dataDir:path.join(dir,'data'),users,azureIntake});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const base=`http://127.0.0.1:${server.address().port}/dashboard/onboarding-v4`;
 const browser=spawn(chromePath(),['--headless=new','--no-sandbox','--disable-gpu','--disable-dev-shm-usage','--no-first-run',`--user-data-dir=${path.join(dir,'profile')}`,'--remote-debugging-pipe'],{stdio:['ignore','ignore','ignore','pipe','pipe']});
 let sequence=0,buffer='';const pending=new Map(),exceptions=[];
 browser.stdio[4].on('data',chunk=>{buffer+=chunk;let end;while((end=buffer.indexOf('\0'))>=0){const response=JSON.parse(buffer.slice(0,end));buffer=buffer.slice(end+1);if(response.method==='Runtime.exceptionThrown')exceptions.push(response.params.exceptionDetails);pending.get(response.id)?.(response);pending.delete(response.id);}});
 const cdp=async(method,params={},sessionId)=>{const id=++sequence,promise=new Promise(resolve=>pending.set(id,resolve));browser.stdio[3].write(JSON.stringify({id,method,params,sessionId})+'\0');const response=await promise;if(response.error)throw Error(JSON.stringify(response.error));return response.result;};
 const evidence=process.env.V4_DISCOVERY_EVIDENCE_DIR||path.join(dir,'evidence');
 try{
  const {targetId}=await cdp('Target.createTarget',{url:'about:blank'}),{sessionId}=await cdp('Target.attachToTarget',{targetId,flatten:true});
  await cdp('Runtime.enable',{},sessionId);await cdp('Page.enable',{},sessionId);
  const ev=async expression=>{const r=await cdp('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true},sessionId);if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result?.value;};
  const wait=async(expression,message=expression)=>{for(let i=0;i<200;i++){if(await ev(expression))return;await new Promise(r=>setTimeout(r,40));}throw Error(`Browser wait: ${message}\n`+await ev('document.body.innerText'));};
  const click=selector=>ev(`(()=>{const el=document.querySelector(${JSON.stringify(selector)});if(!el)throw Error('Missing '+${JSON.stringify(selector)});el.click();})()`);
  const shot=async(name,width,height,mobile=false)=>{await cdp('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile},sessionId);await ev('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');assert.equal(await ev('document.documentElement.scrollWidth'),width,name+' no horizontal overflow');await mkdir(evidence,{recursive:true});const r=await cdp('Page.captureScreenshot',{format:'png'},sessionId);await writeFile(path.join(evidence,name),Buffer.from(r.data,'base64'));};
  const login=async id=>{await ev(`sessionStorage.clear()`).catch(()=>{});await ev(`fetch(${JSON.stringify(base+'/api/login')},{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({token:${JSON.stringify(users.find(u=>u.id===id).token)}})})`);await cdp('Page.navigate',{url:base+'/'},sessionId);await wait(`!!document.querySelector('.identity-toggle')`,'logged in '+id);await ev(`document.querySelector('[data-guide="hide"]')?.click()`);};
  let opened=0;const open=async(n,tab)=>{await cdp('Page.navigate',{url:`${base}/?open=${++opened}#case/${caseId(n)}/${tab}`},sessionId);await wait(`location.search==='?open=${opened}' && !!document.querySelector('.detail-heading') && document.querySelector('.detail-heading .detail-meta')?.innerText.includes(${JSON.stringify(caseId(n).slice(0,8))}) && !!document.querySelector('.journey-step.active, .history-link.active')`,'opened '+n);await ev(`document.querySelector('[data-guide="hide"]')?.click()`);};
  const errorNotice=()=>ev(`(()=>{const m=document.querySelector('#message');return m&&!m.hidden&&m.classList.contains('error')?m.textContent:''})()`);
  await cdp('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:1,mobile:false},sessionId);
  await cdp('Page.navigate',{url:base+'/'},sessionId);await wait('!!document.querySelector("#loginForm")','login form');
  await login('ba');
  // Caso con ticket importado (CASE-B, #777).
  const importedRes=await ev(`fetch(${JSON.stringify(base+'/api/cases/import-azure')},{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({clientRequestId:crypto.randomUUID(),workItemId:777})}).then(async r=>({status:r.status,body:await r.json()}))`);
  assert.equal(importedRes.status,200,'import #777: '+JSON.stringify(importedRes.body));const imported=importedRes.body.case.id;
  await cdp('Page.navigate',{url:base+'/?reload=queue#team'},sessionId);await wait(`document.querySelectorAll('.case-row').length>=6`,'queue with six cases');
  // ESC-01 · AC-01: etiqueta y filtro «Sin Azure».
  const badgeFor=id=>ev(`!!document.querySelector('[data-open=${JSON.stringify(id)}]')?.closest('.case-row')?.querySelector('[data-discovery-badge]')`);
  assert.equal(await badgeFor(caseId(51)),true,'discovery case shows badge');
  assert.equal(await badgeFor(imported),false,'imported case has no badge');
  assert.match(await ev(`document.querySelector('[data-discovery-badge]').textContent`),/Descubrimiento · sin Azure/);
  await ev(`(()=>{const f=document.querySelector('[data-form="filters"]');f.elements.discovery.checked=true;f.requestSubmit();})()`);
  await wait(`document.querySelectorAll('.case-row').length===5`,'filter shows only discovery cases');
  assert.equal(await ev(`!!document.querySelector('[data-open=${JSON.stringify(imported)}]')`),false);
  await shot('discovery-queue-desktop.png',1440,1000);
  // ESC-07 · AC-07: en revisión, sin panel «Pasar a Azure».
  await open(52,'review');
  assert.equal(await ev(`!!document.querySelector('[data-discovery-panel]')`),false,'no pass-to-Azure before acceptance');
  assert.match(await ev(`document.querySelector('.detail-meta').innerText`),/Descubrimiento · sin Azure/);
  // ESC-08 · AC-08 · REQ-005: enlace precargado, tipo Epic por defecto.
  await open(51,'review');
  await wait(`!!document.querySelector('[data-discovery-panel]')`,'pass-to-Azure panel');
  assert.equal(await ev(`document.querySelector('[data-discovery-type]').value`),'Epic');
  let href=await ev(`document.querySelector('[data-discovery-create]').href`);
  const url=new URL(href);
  assert.equal(url.origin+url.pathname,'https://dev.azure.com/MobileappsAmerica/agileNestCorp/_workitems/create/Epic');
  assert.equal(url.searchParams.get('[System.Title]'),'Portal de autoservicio');
  assert.match(url.searchParams.get('[System.Description]'),/Consultar el estado de una solicitud ficticia/);
  assert.ok(url.searchParams.get('[System.Description]').includes(`/dashboard/onboarding-v4/#case/${caseId(51)}`),'description links back to the case');
  assert.equal(url.searchParams.get('[System.Tags]'),'Descubrimiento V4');
  assert.ok(href.length<=2000,'URL within 2000 chars');
  assert.equal(await ev(`document.querySelector('[data-discovery-create]').target`),'_blank');
  assert.match(await ev(`document.querySelector('[data-discovery-create]').rel`),/noopener/);
  await ev(`(()=>{const s=document.querySelector('[data-discovery-type]');s.value='Feature';s.dispatchEvent(new Event('change',{bubbles:true}));})()`);
  assert.match(await ev(`document.querySelector('[data-discovery-create]').href`),/\/_workitems\/create\/Feature\?/);
  // NFR-04: controles nativos con etiqueta.
  assert.equal(await ev(`[...document.querySelectorAll('[data-discovery-type],[data-discovery-input]')].every(el=>el.labels?.length===1)`),true,'labelled controls');
  await shot('discovery-pass-to-azure-desktop.png',1440,1000);
  // ESC-09 · AC-09: vincular por ID, ver tarjeta y confirmar.
  await ev(`(()=>{const i=document.querySelector('[data-discovery-input]');i.value='12345';i.closest('form').requestSubmit();})()`);
  await wait(`!!document.querySelector('[data-discovery-ticket]')`,'ticket card');
  assert.match(await ev(`document.querySelector('[data-discovery-ticket]').innerText`),/Portal de autoservicio · #12345 · agileNestCorp/);
  assert.match(await ev(`document.querySelector('[data-discovery-ticket]').innerText`),/No se crea otro expediente/);
  await click('[data-discovery-confirm]');
  await wait(`!document.querySelector('[data-discovery-panel]') && !document.querySelector('.detail-meta [data-discovery-badge]')`,'linked: panel and badge gone');
  assert.match(await ev(`document.querySelector('#message').textContent`),/Listo/);
  assert.equal(await errorNotice(),'');
  const stored=await store.read(caseId(51));
  assert.equal(stored.sourceSnapshots.find(s=>s.kind==='azure').snapshot.root.id,12345);assert.equal(stored.workflowState,'accepted','acceptance kept (ADR-010)');
  await open(51,'context');
  assert.equal(await ev(`!!document.querySelector('[data-action="refresh-azure"]')`),true,'«Actualizar fuente de Azure» available');
  // ESC-15 · AC-15: la guía no vuelve a ofrecer «Pasar a Azure».
  await click('[data-guide-open]');await wait(`!document.querySelector('#guide-panel').hidden`,'guide opens');
  assert.equal(await ev(`document.querySelector('#guide-panel').innerText.includes('Pasar a Azure')`),false);
  await ev(`document.querySelector('[data-guide="hide"]')?.click()`);
  // ESC-03 · AC-03: Reporte con datos del expediente.
  await open(54,'report');
  await wait(`!!document.querySelector('[data-report]')`,'report tab');
  assert.equal(await ev(`document.querySelector('[data-report-metric="blocking"] b').textContent.trim()`),'0');
  assert.equal(await ev(`document.querySelector('[data-report-metric="criteria"] b').textContent.trim()`),'2 de 2');
  assert.match(await ev(`document.querySelector('[data-report-section="approval"]').innerText`),new RegExp(QUOTE));
  assert.match(await ev(`document.querySelector('[data-report-section="approval"]').innerText`),/Revisor sintético/);
  assert.equal(await ev(`!!document.querySelector('[data-report] [data-discovery-panel]')`),true,'pass-to-Azure also offered from the report');
  await shot('discovery-report-desktop.png',1440,1000);
  // ESC-04 · AC-04: PDF por audiencia (impresión del navegador).
  await ev(`window.print=()=>{window.__printed=document.body.dataset.printAudience;}`);
  await ev(`(()=>{const s=document.querySelector('[data-report-audience]');s.value='executive';s.dispatchEvent(new Event('change',{bubbles:true}));})()`);
  await click('[data-action="report-print"]');
  assert.equal(await ev('window.__printed'),'executive');
  await cdp('Emulation.setEmulatedMedia',{media:'print'},sessionId);
  await ev(`document.body.dataset.printAudience='executive'`);
  const visible=section=>ev(`(()=>{const el=document.querySelector('[data-report-section=${JSON.stringify(section)}]');return !!el&&getComputedStyle(el).display!=='none';})()`);
  assert.equal(await visible('approval'),true,'executive keeps approval');assert.equal(await visible('criteria'),false,'executive hides criteria');
  assert.equal(await ev(`getComputedStyle(document.querySelector('.sidebar')).display`),'none','print shows only the report');
  assert.match(await ev(`document.querySelector('[data-report-footer]').innerText`),/Panel de cartera · Funcional v\d+ · /);
  await ev(`document.body.dataset.printAudience='technical'`);
  assert.equal(await visible('criteria'),true,'technical shows criteria');assert.equal(await visible('commercial'),false,'technical hides commercial');
  await cdp('Emulation.setEmulatedMedia',{media:''},sessionId);await ev(`delete document.body.dataset.printAudience`);
  // Secciones vacías: «Sin información» (BR-09).
  await open(53,'report');await wait(`!!document.querySelector('[data-report]')`,'empty report');
  assert.match(await ev(`document.querySelector('[data-report-section="criteria"]').innerText`),/Sin información/);
  // NFR-01: reporte grande en menos de 2 s.
  await open(55,'functional');
  const elapsed=await ev(`(async()=>{const t=performance.now();document.querySelector('[data-tab="report"]').click();while(!document.querySelector('[data-report] [data-report-section="criteria"] li:nth-child(50)'))await new Promise(r=>setTimeout(r,10));return performance.now()-t;})()`);
  assert.ok(elapsed<2000,`report renders in ${elapsed}ms`);
  // ESC-06 · AC-06 (interfaz): la aceptación de un caso en Descubrimiento pide la cita.
  await login('reviewer');await open(52,'review');
  await click('[data-action="accept-functional"]');await wait(`!!document.querySelector('#modal textarea[name="reason"]')`,'decision dialog');
  assert.equal(await ev(`document.querySelector('#modal textarea[name="reason"]').required`),true,'quote required');
  assert.match(await ev(`document.querySelector('#modal').innerText`),/Cita de aprobación/);
  await ev(`(()=>{const f=document.querySelector('#modal form');f.elements.reason.value=${JSON.stringify(QUOTE)};f.requestSubmit();})()`);
  await wait(`document.querySelector('.detail-meta .badge').textContent.includes('Aceptada')`,'accepted with quote');
  // ESC-16 · AC-16: sin rol editor no hay «Pasar a Azure».
  await login('qa');await open(54,'review');
  assert.equal(await ev(`!!document.querySelector('[data-discovery-panel]')`),false,'qa: no pass-to-Azure');
  // AC-05 (navegador): sin sesión la API no entrega el expediente.
  assert.equal(await ev(`fetch(${JSON.stringify(base+'/api/cases/'+caseId(54))},{credentials:'omit'}).then(r=>r.status)`),401);
  await login('ba');await open(54,'review');await shot('discovery-pass-to-azure-mobile.png',390,844,true);
  assert.deepEqual(exceptions.map(x=>x.text),[]);
 }finally{
  browser.kill('SIGTERM');await new Promise(r=>browser.exitCode!==null?r():browser.once('exit',r));
  server.closeAllConnections();await new Promise(r=>server.close(r));
  await rm(dir,{recursive:true,force:true,maxRetries:5,retryDelay:100});
 }
});
