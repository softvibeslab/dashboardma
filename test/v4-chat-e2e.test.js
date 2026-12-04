import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtemp,rm,writeFile,mkdir} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {createV4Server} from '../src/onboarding-v4/server.js';
import {users} from '../test-support/v4-fixture.js';

// Real browser -> HTTP -> chat/domain persistence. Only inference is deterministic.
test('V4 actual HTTP chat and documentary flow in Chrome',{timeout:120000},async t=>{
 const dir=await mkdtemp(path.join(tmpdir(),'v4-chat-browser-'));
 const profileIntents=[],stageCalls=[];
 const profile={available:async()=>({available:true,profileId:'onboarding-v4',capabilities:{ask:true,propose:true,documentary:true,diagnose:true}}),generate:async payload=>{profileIntents.push(payload.intent);const ref=payload.context.manifest.sources[0].id;
 let stage;try{stage=JSON.parse(payload.documentary?.prompt||payload.diagnosis?.prompt||payload.text);}catch{}
 if(stage?.stage){stageCalls.push(stage.stage);const common={toolTrace:[{status:'executed',sourceIds:payload.context.sources.map(s=>s.id)}],profile:{profileId:'onboarding-v4',profileRevision:'synthetic-browser'}};
  if(payload.intent==='documentary')return {...common,documentaryOutput:{sections:stage.sections.map(section=>({...section,text:'Detalle sintético revisado para '+section.id,basis:'supported',sourceRefs:[ref]}))}};
  if(payload.intent==='diagnose')return {...common,diagnosisOutput:{status:'enrichable',summary:'Revisar propuesta sintética completa.',findings:[],questions:[]}};
  return {...common,text:'Propuesta sintética para '+stage.stage,operations:stage.stage==='functional-overview'?[{op:'set',field:'need',value:'Consultar solicitudes y su estado confirmado.',evidenceRefs:[ref],explanation:'Resultado esperado propuesto.'}]:[],citations:[ref]};
 }
 return payload.intent==='diagnose'?{diagnosisOutput:{status:'sufficient',summary:'Contexto sintético revisado.',findings:[{kind:'known',text:'La solicitud describe la consulta.',sourceRefs:[ref]}],questions:[]},toolTrace:[{name:'authorized_context',status:'executed',sourceIds:payload.context.sources.map(s=>s.id)}],profile:{profileId:'onboarding-v4'}}:payload.intent==='documentary'?{documentaryOutput:payload.documentary.purpose==='summary'?{businessNeed:{text:'Resumen integrado sintético',sourceRefs:[ref]},scope:[],criteria:[],ambiguities:[],questions:[],attachments:[],instruction:'Revisar.',reviewPoints:[]}:{context:'Enriquecimiento integrado sintético',constraints:'Validar alcance',criteria:[],questions:[],limitations:[],reviewPoints:[]},toolTrace:[{name:'authorized_context',status:'executed',sourceIds:payload.context.sources.map(s=>s.id)}],profile:{profileId:'onboarding-v4'}}:{text:'Propuesta integrada sintética',operations:payload.intent==='propose'?[{op:'set',field:'need',value:'Consultar solicitudes por estado.',evidenceRefs:[ref],explanation:'Aclaración para revisión humana.'}]:[],citations:[ref],profile:{profileId:'onboarding-v4'}};}};
 const server=createV4Server({chatProfile:profile,authMode:'local-review',dataDir:path.join(dir,'data'),users:users.map(u=>({...u,token:`synthetic-v4-chat-${u.id}-token`}))});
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
  await click('[data-chat-launcher]');await wait('!document.querySelector("[data-chat-send]").disabled');
  await fill('[data-chat-composer]','Completa la necesidad');await ev('document.querySelector("[data-chat-form]").requestSubmit()');
  await wait('!!document.querySelector("[data-chat-apply]")');
  assert.equal((await api(`/cases/${caseA}`)).data.case.functional.need,'');
  await fill('[data-chat-composer]','aplica estos cambios');await ev('document.querySelector("[data-chat-form]").requestSubmit()');
  await wait('document.querySelector("[data-chat-proposals]").textContent.includes("Guardada")');
  assert.equal((await api(`/cases/${caseA}`)).data.case.functional.need,'Consultar solicitudes por estado.');
  await click('[data-chat-close]');await ev('window.confirm=()=>true');
  await click('[data-tab=context]');await wait('document.querySelector(".diagnosis-status strong")?.textContent.includes("Contexto suficiente")');
  await click('[data-action=question-workspace-tab][data-value=enrichment]');await fill('#ai-purpose','summary');await click('[data-action=ai-generate]');
  let summary;for(let i=0;i<100;i++){summary=(await api(`/cases/${caseA}`)).data.case.proposals.find(p=>p.purpose==='summary');if(summary)break;await new Promise(r=>setTimeout(r,30));}
  assert.ok(summary,'summary retains the documentary adapter and saved proposal');await wait(`!!document.querySelector('[data-form="ai-adopt"][data-id="${summary.id}"]')`);
  await wait('document.querySelector(".proposal-review-dialog").open');await click('[data-review-close]');
  await fill('#ai-purpose','enrich');await click('[data-action=ai-generate]');await wait('document.querySelector(".ecosystem-dialog").open');await click('[data-ecosystem-action=start]');
  await wait('!!document.querySelector("[data-ecosystem-selection]")');const generated=(await api(`/cases/${caseA}/ecosystem`)).data,job=generated.jobs[0];
  assert.equal(job.status,'completed',JSON.stringify(job.error));assert.equal(job.stages.length,8);assert.equal(job.canApply,true);assert.equal(generated.checkpoints.length,6);assert.equal(generated.stageProgress.stages.length,5);assert.equal((await api(`/cases/${caseA}`)).data.case.functional.need,'Consultar solicitudes por estado.','generation alone leaves the functional data unchanged');
  await click(`[data-ecosystem-selection="${job.proposal.operations[0].id}"]`);await click(`[data-ecosystem-selection="section:${job.proposal.sections[0].id}"]`);await click('[data-ecosystem-action=apply]');
  await wait('document.querySelector(".ecosystem-dialog").innerText.includes("no permite incorporar")');const applied=(await api(`/cases/${caseA}`)).data;
  assert.equal(applied.case.functional.need,'Consultar solicitudes y su estado confirmado.');assert.equal(applied.ecosystem.details.length,1);assert.equal(applied.ecosystem.jobs[0].proposal.status,'partially-applied');assert.ok(applied.ecosystem.checkpoints.every(cp=>cp.status!=='approved'),'incorporation never approves checkpoints');
  await click('[data-ecosystem-action=close]');await wait('!document.querySelector("[data-chat-panel]").hidden');assert.match(await ev('document.querySelector("[data-hermes-activity]").innerText'),/Necesidad/);
  await ev('document.querySelector("[data-guide=hide]")?.click()');
  if(process.env.V4_ECOSYSTEM_SCREENSHOTS){await mkdir(process.env.V4_ECOSYSTEM_SCREENSHOTS,{recursive:true});await writeFile(path.join(process.env.V4_ECOSYSTEM_SCREENSHOTS,'real-server-applied.png'),Buffer.from((await cdp('Page.captureScreenshot',{format:'png',captureBeyondViewport:false},sessionId)).data,'base64'));}
  assert.deepEqual(stageCalls,['functional-overview','scope','rules','acceptance','business-context','quality-security','implementation-handoff','questions']);assert.deepEqual(profileIntents.slice(0,3),['propose','diagnose','documentary']);assert.deepEqual(exceptions,[]);
 }finally{browser.kill('SIGTERM');await new Promise(r=>{if(browser.exitCode!==null)return r();browser.once('exit',r);});server.closeAllConnections();await new Promise(r=>server.close(r));await rm(dir,{recursive:true,force:true,maxRetries:5,retryDelay:100});}
});
