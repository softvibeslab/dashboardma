import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {spawn} from 'node:child_process';
import {mkdtemp,readFile,rm,mkdir,writeFile} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';

const base='/dashboard/onboarding-v4',root=path.resolve('public/onboarding-v4');
const caseId='33333333-3333-4333-8333-333333333333';
function fixture(){
 const actor={id:'coordinator',displayName:'Coordinación sintética',roles:['editor','coordinator']};
 const people=[{id:'qa-only',displayName:'Persona QA',areaIds:['qa']},{id:'backend-only',displayName:'Persona Backend',areaIds:['backend']},{id:'multi',displayName:'Persona multiárea',areaIds:['qa','backend']},{id:'no-area',displayName:'Persona sin área',areaIds:[]}];
 const q={id:'Q-1',text:'¿Qué debe ocurrir al reintentar?',ownerId:'qa-only',blocking:true,answer:'',rationale:''};
 const c={id:caseId,revision:1,functionalVersion:1,functional:{title:'Asignación sintética',need:'Revisar el reintento',inScope:[],outOfScope:[],actors:[],processSteps:[],businessRules:[],preconditions:[],dependencies:[],wireframes:[],criteria:[],scenarios:[],questions:[q]},sectionDeclarations:{},workflowState:'draft',assignments:{functionalOwnerId:actor.id},sourceSnapshots:[],proposals:[{id:'proposal-1',purpose:'enrich',schema:'onboarding.v4.profile-documentary.v2',current:false,canAdopt:false,output:{context:'Contexto sintético',constraints:'',criteria:[],questions:[],limitations:[]},fields:[],reviewPoints:[],createdAt:'2026-12-01T12:00:00Z'}],aiExecutions:[{executionId:'proposal-1',status:'completed',purpose:'enrich'}],seedVersions:[],summaryReviews:[],history:[],comments:[],proposalReviewAdoptions:[{proposalId:'proposal-1',mapping:[{pointId:'P-1',questionId:q.id,status:'created'}]}]};
 const view={case:c,actor,identities:[actor,...people,{id:'not-eligible',displayName:'Persona sin acceso'}],permissions:{canEdit:true,canAssign:true},integrations:{ai:{enabled:true,profileId:'onboarding-v4'}},team:{currentAreaId:'qa',actorAreaIds:['qa'],areas:[{id:'qa',name:'QA'},{id:'backend',name:'Backend'},{id:'data',name:'Datos'}],eligibleActors:structuredClone(people)},questionWorkspace:{enabled:true,canAnalyze:true,canAdopt:true,canEditQuestions:true,questions:[{...q,areaId:'qa',managed:true,status:'pending-answer',permissions:{canAssign:true,canDraft:false,canConfirm:false}}],jobs:[{id:'diagnosis-pending',status:'in-progress'}],analysis:null},blockers:[],nextActions:[]};
 const requests=[];
 const send=(res,status,value)=>{res.writeHead(status,{'content-type':'application/json'});res.end(JSON.stringify(value));};
 return {view,requests,reset(){view.team.eligibleActors=structuredClone(people);view.questionWorkspace.questions[0].areaId='qa';view.questionWorkspace.questions[0].ownerId='qa-only';q.ownerId='qa-only';c.revision++;},async handle(req,res){const route=new URL(req.url,'http://fixture').pathname.slice((base+'/api').length);let raw='';for await(const chunk of req)raw+=chunk;const body=raw?JSON.parse(raw):null;requests.push({route,method:req.method,body});
  if(route==='/config')return send(res,200,{basePath:base,authMode:'local-review'});
  if(route==='/access')return send(res,200,{actor,identities:view.identities,permissions:{canEdit:true}});
  if(route===`/cases/${caseId}`)return send(res,200,view);
  if(route===`/cases/${caseId}/questions/Q-1/assign`&&req.method==='POST'){
   assert.equal(body.expectedRevision,c.revision);assert.ok(body.clientRequestId);
   Object.assign(view.questionWorkspace.questions[0],{areaId:body.areaId,ownerId:body.ownerId});q.ownerId=body.ownerId;c.revision++;
   return send(res,200,view);
  }
  if(route.endsWith('/context'))return send(res,200,{caseRevision:c.revision,selection:{revision:0,selectedSourceIds:[]},files:[],urls:[],sources:[],jobs:[],coverage:{partial:false}});
  if(route.endsWith('/chat/capabilities'))return send(res,200,{available:false});
  return send(res,404,{error:{message:'Synthetic route unavailable: '+route}});
 }};
}

const popupHtml=`<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="${base}/styles.css"><link rel="stylesheet" href="${base}/question-workspace.css"><link rel="stylesheet" href="${base}/context-workspace.css"><main id="main"></main><script type="module">
import {createProposalReview} from '${base}/proposal-review-ui.js';
let view=await fetch('${base}/api/cases/${caseId}').then(r=>r.json());
const drafts=new Map();
const request=async(route,options={})=>{const r=await fetch('${base}/api'+route,{method:options.method||'GET',headers:{'content-type':'application/json'},body:options.body?JSON.stringify(options.body):undefined});const value=await r.json();if(!r.ok)throw Object.assign(Error(value.error.message),{status:r.status});return value;};
window.review=createProposalReview({request,getContext:()=>({view,actor:view.actor}),onRemoteView:next=>{view=next;},getAssignmentDraft:id=>drafts.get(id),setAssignmentDraft:(id,values)=>drafts.set(id,values),clearAssignmentDraft:id=>drafts.delete(id)});
review.update(view);review.open('proposal-1');
window.refreshReview=async()=>{view=await request('/cases/${caseId}');review.update(view);};
</script></html>`;

test('area-dependent assignees stay consistent in questions and proposal review',{timeout:90000},async()=>{
 const binary=[process.env.V4_BROWSER_PATH,process.env.CHROME_BIN,'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/usr/bin/chromium','/usr/bin/google-chrome'].find(p=>p&&existsSync(p));assert.ok(binary,'Chrome required');
 const dir=await mkdtemp(path.join(tmpdir(),'v4-assignee-browser-')),f=fixture(),errors=[];
 const server=http.createServer((req,res)=>{void(async()=>{const pathname=new URL(req.url,'http://fixture').pathname;
  if(pathname.startsWith(base+'/api/'))return f.handle(req,res);
  if(pathname==='/popup'){res.writeHead(200,{'content-type':'text/html'});return res.end(popupHtml);}
  const name=pathname===base+'/'?'index.html':pathname.slice(base.length+1);if(!/^[a-z0-9.-]+$/.test(name)){res.writeHead(404);return res.end();}
  try{let content=await readFile(path.join(root,name));if(name==='index.html')content=Buffer.from(content.toString().replaceAll('__V4_BASE__',base));res.writeHead(200,{'content-type':name.endsWith('.js')?'text/javascript':name.endsWith('.css')?'text/css':'text/html'});res.end(content);}catch{res.writeHead(404);res.end();}
 })().catch(error=>{errors.push(error.stack);res.writeHead(500);res.end('{}');});});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin=`http://127.0.0.1:${server.address().port}`;
 const browser=spawn(binary,['--headless=new','--no-sandbox','--disable-gpu','--no-first-run',`--user-data-dir=${path.join(dir,'profile')}`,'--remote-debugging-pipe'],{stdio:['ignore','ignore','ignore','pipe','pipe']});
 let sequence=0,buffer='';const pending=new Map();
 browser.stdio[4].on('data',chunk=>{buffer+=chunk;let end;while((end=buffer.indexOf('\0'))>=0){const m=JSON.parse(buffer.slice(0,end));buffer=buffer.slice(end+1);if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails);const entry=pending.get(m.id);if(entry){clearTimeout(entry.timer);entry.resolve(m);pending.delete(m.id);}}});
 const cdp=async(method,params={},sessionId)=>{const id=++sequence,p=new Promise((resolve,reject)=>pending.set(id,{resolve,timer:setTimeout(()=>{pending.delete(id);reject(Error('CDP timeout: '+method));},15000)}));browser.stdio[3].write(JSON.stringify({id,method,params,sessionId})+'\0');const r=await p;if(r.error)throw Error(JSON.stringify(r.error));return r.result;};
 try{
  const {targetId}=await cdp('Target.createTarget',{url:'about:blank'}),{sessionId}=await cdp('Target.attachToTarget',{targetId,flatten:true});
  const ev=async expression=>{const r=await cdp('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true},sessionId);if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result?.value;};
  const wait=async expression=>{for(let i=0;i<200;i++){if(await ev(expression))return;await new Promise(r=>setTimeout(r,40));}throw Error('Browser wait: '+expression+'\n'+await ev('document.body.innerText'));};
  const click=selector=>ev(`document.querySelector(${JSON.stringify(selector)}).click()`);
  const fill=(selector,value)=>ev(`(()=>{const el=document.querySelector(${JSON.stringify(selector)});el.value=${JSON.stringify(value)};el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));})()`);
  const values=selector=>ev(`[...document.querySelector(${JSON.stringify(selector)}).options].filter(o=>o.value&&!o.disabled).map(o=>o.value).sort()`);
  const value=selector=>ev(`document.querySelector(${JSON.stringify(selector)}).value`);
  const assignments=()=>f.requests.filter(r=>r.method==='POST'&&r.route.endsWith('/assign'));
  const shot=async(name,selector)=>{if(!process.env.V4_AREA_SCREENSHOTS)return;await mkdir(process.env.V4_AREA_SCREENSHOTS,{recursive:true});await ev(`document.querySelector(${JSON.stringify(selector)}).scrollIntoView({block:'center'})`);await writeFile(path.join(process.env.V4_AREA_SCREENSHOTS,name),Buffer.from((await cdp('Page.captureScreenshot',{format:'png',captureBeyondViewport:false},sessionId)).data,'base64'));};
  await cdp('Runtime.enable',{},sessionId);await cdp('Page.enable',{},sessionId);await cdp('Emulation.setDeviceMetricsOverride',{width:1440,height:1100,deviceScaleFactor:1,mobile:false},sessionId);
  await cdp('Page.navigate',{url:origin+base+'/#case/'+caseId+'/questions'},sessionId);
  const form='[data-form="question-assign"][data-id="Q-1"]',area=form+' [name=areaId]',owner=form+' [name=ownerId]';
  await wait(`!!document.querySelector('${form}')`);
  assert.deepEqual(await values(owner),['multi','qa-only'],'QA offers only its eligible members, including secondary memberships');
  assert.equal(assignments().length,0,'render does not save assignments');
  await fill(owner,'multi');await fill(area,'backend');assert.equal(await value(owner),'multi','changing area preserves a member shared by both areas');
  assert.deepEqual(await values(owner),['backend-only','multi']);
  await shot('questions-assignment-desktop.png',form);
  await click('[data-tab=functional]');await click('[data-tab=questions]');assert.equal(await value(area),'backend');assert.equal(await value(owner),'multi','local draft survives rerender');
  const getCount=f.requests.filter(r=>r.route===`/cases/${caseId}`).length;f.view.case.revision++;
  await wait(`document.querySelector('${owner}').value==='multi' && document.querySelector('${area}').value==='backend'`);
  for(let i=0;i<120&&f.requests.filter(r=>r.route===`/cases/${caseId}`).length===getCount;i++)await new Promise(r=>setTimeout(r,40));
  assert.ok(f.requests.filter(r=>r.route===`/cases/${caseId}`).length>getCount,'real app poll fetched the current view');
  assert.equal(await value(owner),'multi','poll preserves compatible assignment draft');
  await fill(area,'qa');await fill(owner,'qa-only');await fill(area,'backend');assert.equal(await value(owner),'','changing area clears an incompatible person locally');
  await fill(area,'data');assert.deepEqual(await values(owner),[]);assert.match(await ev(`document.querySelector('${form}').textContent`),/No hay personas disponibles/);assert.match(await ev(`document.querySelector('${owner} option').textContent`),/Bandeja del área/);
  await fill(area,'');assert.deepEqual(await values(owner),['backend-only','multi','no-area','qa-only'],'individual assignment without area retains eligible people');
  await fill(area,'backend');await fill(owner,'backend-only');assert.equal(assignments().length,0,'editing never autosaves');
  await ev(`document.querySelector('${form}').requestSubmit()`);await wait(`document.querySelector('#message').textContent.includes('Asignación')`);
  assert.deepEqual({areaId:assignments().at(-1).body.areaId,ownerId:assignments().at(-1).body.ownerId},{areaId:'backend',ownerId:'backend-only'});
  await click('[data-action=question-area][data-area=all]');f.view.questionWorkspace.questions[0].areaId='data';f.view.case.revision++;
  await wait(`document.querySelector('${area}')?.value==='data'`);assert.deepEqual(await values(owner),[]);
  assert.equal(await ev(`document.querySelector('${form} button:not([type=button])').disabled`),true,'empty area with incompatible saved owner requires an explicit choice');
  const beforeInbox=assignments().length;assert.equal(await ev(`!!document.querySelector('${form} [data-assignment-inbox]')`),true,'empty area offers an explicit action to leave the question in its inbox');
  await click(form+' [data-assignment-inbox]');assert.equal(assignments().length,beforeInbox,'choosing the inbox only edits the local draft');assert.equal(await value(owner),'');
  await ev(`document.querySelector('${form}').requestSubmit()`);
  // The notice from the previous save is still visible; await this POST before reading it.
  for(let i=0;i<200&&assignments().length===beforeInbox;i++)await new Promise(r=>setTimeout(r,40));
  await wait(`document.querySelector('#message').textContent.includes('Asignación') && !document.querySelector('${form} button:not([type=button])').disabled`);
  assert.equal(assignments().length,beforeInbox+1);assert.deepEqual({areaId:assignments().at(-1).body.areaId,ownerId:assignments().at(-1).body.ownerId},{areaId:'data',ownerId:''});

  // The popup uses the real proposal module with the same GET/POST protocol and independent local drafts.
  f.reset();await cdp('Page.navigate',{url:origin+'/popup'},sessionId);
  const popup='[data-review-assignment="Q-1"]',popupArea=popup+' [name=areaId]',popupOwner=popup+' [name=ownerId]';
  await wait(`!!document.querySelector('${popup}')`);assert.deepEqual(await values(popupOwner),['multi','qa-only']);
  await fill(popupOwner,'multi');await fill(popupArea,'backend');assert.equal(await value(popupOwner),'multi','popup preserves compatible multi-area person');assert.deepEqual(await values(popupOwner),['backend-only','multi'],'previous QA owner does not leak into Backend candidates');
  await shot('proposal-assignment-desktop.png',popup);
  if(process.env.V4_AREA_SCREENSHOTS){await cdp('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true},sessionId);await shot('proposal-assignment-mobile.png',popup);await cdp('Emulation.setDeviceMetricsOverride',{width:1440,height:1100,deviceScaleFactor:1,mobile:false},sessionId);}
  f.view.case.revision++;await ev('refreshReview()');assert.equal(await value(popupArea),'backend');assert.equal(await value(popupOwner),'multi','popup refresh preserves compatible draft');
  await fill(popupArea,'qa');await fill(popupOwner,'qa-only');await fill(popupArea,'backend');assert.equal(await value(popupOwner),'');
  await fill(popupArea,'data');assert.deepEqual(await values(popupOwner),[]);assert.match(await ev(`document.querySelector('${popup}').textContent`),/No hay personas disponibles/);
  await fill(popupArea,'');assert.deepEqual(await values(popupOwner),['backend-only','multi','no-area','qa-only']);
  await fill(popupArea,'backend');await fill(popupOwner,'backend-only');const before=assignments().length;
  await ev(`document.querySelector('${popup}').requestSubmit()`);await wait(`!document.querySelector('${popup} button:not([type=button])').disabled`);
  assert.equal(assignments().length,before+1);assert.deepEqual({areaId:assignments().at(-1).body.areaId,ownerId:assignments().at(-1).body.ownerId},{areaId:'backend',ownerId:'backend-only'});

  // A changed directory must not turn an incompatible stored owner into a valid option or save on render.
  f.view.questionWorkspace.questions[0].areaId='qa';f.view.case.revision++;const posts=assignments().length;
  await ev('refreshReview()');assert.deepEqual(await values(popupOwner),['multi','qa-only']);assert.match(await ev(`document.querySelector('${popup}').textContent`),/Persona Backend/);assert.equal(assignments().length,posts);assert.equal(f.view.questionWorkspace.questions[0].ownerId,'backend-only');
  assert.equal(await ev(`document.querySelector('${popup} button:not([type=button])').disabled`),true,'incompatible historical owner needs explicit correction before saving');
  await fill(popupOwner,'multi');await ev('refreshReview()');assert.equal(await value(popupOwner),'multi');
  f.view.team.eligibleActors=f.view.team.eligibleActors.map(p=>p.id==='multi'?{...p,areaIds:['backend']}:p);f.view.case.revision++;await ev('refreshReview()');
  assert.deepEqual(await values(popupOwner),['qa-only']);assert.equal(await ev(`document.querySelector('${popup} button:not([type=button])').disabled`),true,'changed directory invalidates a pending incompatible person');assert.equal(assignments().length,posts,'invalid draft is not silently resubmitted');
  await cdp('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true},sessionId);
  assert.equal(await ev('document.querySelector(".proposal-review-dialog").scrollWidth<=document.querySelector(".proposal-review-dialog").clientWidth'),true,'assignment controls fit mobile popup');
  await shot('proposal-assignment-unavailable-mobile.png',popup);
  f.view.questionWorkspace.questions[0].areaId='data';f.view.case.revision++;await cdp('Page.navigate',{url:origin+'/popup'},sessionId);await wait(`!!document.querySelector('${popup}')`);
  assert.deepEqual(await values(popupOwner),[]);assert.equal(await ev(`document.querySelector('${popup} button:not([type=button])').disabled`),true);
  const beforePopupInbox=assignments().length;assert.equal(await ev(`!!document.querySelector('${popup} [data-assignment-inbox]')`),true,'popup also offers explicit area inbox selection when there are no people');
  await click(popup+' [data-assignment-inbox]');assert.equal(assignments().length,beforePopupInbox);assert.equal(await value(popupOwner),'');
  await ev(`document.querySelector('${popup}').requestSubmit()`);await wait(`!document.querySelector('${popup} button:not([type=button])').disabled`);
  assert.equal(assignments().length,beforePopupInbox+1);assert.deepEqual({areaId:assignments().at(-1).body.areaId,ownerId:assignments().at(-1).body.ownerId},{areaId:'data',ownerId:''});
  assert.deepEqual(errors,[]);
 }finally{
  for(const entry of pending.values())clearTimeout(entry.timer);browser.kill('SIGTERM');await new Promise(resolve=>{if(browser.exitCode!==null)resolve();else{browser.once('exit',resolve);setTimeout(resolve,3000);}});server.closeAllConnections();await new Promise(r=>server.close(r));await rm(dir,{recursive:true,force:true,maxRetries:3,retryDelay:100});
 }
});
