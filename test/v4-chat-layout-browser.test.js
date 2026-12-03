import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {spawn} from 'node:child_process';
import {mkdtemp,readFile,rm,mkdir,writeFile} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';

const questionId='Q-'+'a'.repeat(32);
const questionText='¿Qué debe mostrar el buscador cuando no haya coincidencias o falle la consulta de sugerencias? Revisar también la recuperación de una consulta con una referencia extensa: '+'referencia'.repeat(16);
const responseText='RESPUESTA_VISIBLE: Mostrar un estado vacío comprensible y permitir reintentar cuando la consulta falle. La respuesta conserva el contexto guardado y debe revisarse antes de copiarla.';

// The real chat module and all V4 styles run in Chrome. Only its HTTP dependency
// is replaced with an explicit read-only session fixture; no Hermes inference.
test('Hermes question chat keeps its conversation and controls visible in narrow and short viewports',{timeout:90000},async()=>{
 const binary=[process.env.V4_BROWSER_PATH,process.env.CHROME_BIN,'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/usr/bin/chromium','/usr/bin/google-chrome'].find(p=>p&&existsSync(p));assert.ok(binary,'Chrome required');
 const root=path.resolve('public/onboarding-v4'),dir=await mkdtemp(path.join(tmpdir(),'v4-chat-layout-'));
 const evidence=process.env.V4_CHAT_LAYOUT_EVIDENCE||dir,phase=process.env.V4_CHAT_LAYOUT_PHASE||'current';await mkdir(evidence,{recursive:true});
 const html=`<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${['styles.css','chat.css','question-workspace.css','attachment-viewer.css','context-workspace.css'].map(name=>'<link rel="stylesheet" href="/'+name+'">').join('')}</head><body><div class="app-shell"><main><h1>Requerimiento sintético</h1></main></div><script type="module">
 import {createV4Chat} from '/chat.js';
 const question={id:${JSON.stringify(questionId)},text:${JSON.stringify(questionText)}};
 const view={case:{id:'11111111-1111-4111-8111-111111111111',revision:29,functionalVersion:3,functional:{title:'Buscador sintético',questions:[question]}},permissions:{canEdit:true}};
 window.fixtureRequests=[];
 window.layoutChat=createV4Chat({basePath:'/dashboard/onboarding-v4',getContext:()=>({authenticated:true,actor:{id:'synthetic-reader'},view,section:'context'}),request:async(route,options={})=>{
  window.fixtureRequests.push({route,method:options.method||'GET'});
  if(route.endsWith('/capabilities'))return {available:true,coverage:{status:'project-unmapped'},capabilities:{ask:true}};
  if(route.endsWith('/sessions'))return {items:[{id:'synthetic-session'}]};
  if(route.includes('/messages'))return {items:[{id:'synthetic-answer',role:'assistant',questionId:question.id,text:${JSON.stringify(responseText)},canCopyToQuestion:true}],runs:[],proposals:[]};
  throw Error('Unexpected fixture route: '+route);
 }});
 window.layoutChat.openQuestion(question);
 window.layoutFixture={question,view};
 </script></body></html>`;
 const server=http.createServer((req,res)=>{void(async()=>{const name=new URL(req.url,'http://fixture').pathname.slice(1);if(!name){res.writeHead(200,{'content-type':'text/html'});return res.end(html);}if(!/^[a-z0-9.-]+$/.test(name)){res.writeHead(404);return res.end();}try{const body=await readFile(path.join(root,name));res.writeHead(200,{'content-type':name.endsWith('.js')?'text/javascript':'text/css'});res.end(body);}catch{res.writeHead(404);res.end();}})();});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=spawn(binary,['--headless=new','--no-sandbox','--disable-gpu','--no-first-run',`--user-data-dir=${path.join(dir,'profile')}`,'--remote-debugging-pipe'],{stdio:['ignore','ignore','ignore','pipe','pipe']});
 let sequence=0,buffer='';const pending=new Map(),errors=[];
 const cdp=async(method,params={},sessionId)=>{const id=++sequence,p=new Promise((resolve,reject)=>pending.set(id,{resolve,timer:setTimeout(()=>{pending.delete(id);reject(Error('CDP timeout: '+method));},15000)}));browser.stdio[3].write(JSON.stringify({id,method,params,sessionId})+'\0');const r=await p;if(r.error)throw Error(JSON.stringify(r.error));return r.result;};
 browser.stdio[4].on('data',chunk=>{buffer+=chunk;let end;while((end=buffer.indexOf('\0'))>=0){const r=JSON.parse(buffer.slice(0,end));buffer=buffer.slice(end+1);if(r.method==='Runtime.exceptionThrown')errors.push(r.params.exceptionDetails);const item=pending.get(r.id);if(item){clearTimeout(item.timer);item.resolve(r);pending.delete(r.id);}}});
 try{
  const {targetId}=await cdp('Target.createTarget',{url:'about:blank'}),{sessionId}=await cdp('Target.attachToTarget',{targetId,flatten:true});
  const ev=async expression=>{const r=await cdp('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true},sessionId);if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result?.value;};
  const wait=async expression=>{for(let i=0;i<200;i++){if(await ev(expression))return;await new Promise(r=>setTimeout(r,30));}throw Error('Browser wait: '+expression);};
  await cdp('Runtime.enable',{},sessionId);await cdp('Page.enable',{},sessionId);
  await cdp('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false},sessionId);
  await cdp('Page.navigate',{url:`http://127.0.0.1:${server.address().port}/`},sessionId);
  await wait('document.querySelector("[data-chat-messages]")?.textContent.includes("RESPUESTA_VISIBLE")');
  const observations=[],failures=[];
  for(const [width,height]of [[1440,900],[1024,600],[768,500],[390,844],[390,500]]){
   await cdp('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width===390},sessionId);await ev('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');
   await ev("(()=>{const body=document.querySelector('[data-chat-body]');body.scrollTop=body.scrollHeight;})()");
   const metrics=await ev(`(()=>{
    const get=selector=>document.querySelector(selector),rect=selector=>{const r=get(selector).getBoundingClientRect();return {left:r.left,top:r.top,right:r.right,bottom:r.bottom,width:r.width,height:r.height};};
    const panel=rect('[data-chat-panel]'),body=rect('[data-chat-body]');
    const controls=['[data-chat-close]','[data-chat-composer]','[data-chat-send]'].map(selector=>{const node=get(selector),r=rect(selector),x=(r.left+r.right)/2,y=(r.top+r.bottom)/2,hit=document.elementFromPoint(x,y);return {selector,rect:r,visible:r.width>0&&r.height>0&&r.left>=panel.left&&r.right<=panel.right&&r.top>=panel.top&&r.bottom<=panel.bottom&&r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight&&Boolean(hit&&(node===hit||node.contains(hit)))};});
    const message=rect('[data-message-id="synthetic-answer"]'),copy=get('[data-chat-copy-question]'),copyRect=copy.getBoundingClientRect(),copyHit=document.elementFromPoint((copyRect.left+copyRect.right)/2,(copyRect.top+copyRect.bottom)/2);
    const copyReachable=copyRect.top>=body.top&&copyRect.bottom<=body.bottom&&Boolean(copyHit&&(copy===copyHit||copy.contains(copyHit)));
    return {viewport:{width:innerWidth,height:innerHeight},panel,body,controls,copyReachable,documentWidth:document.documentElement.scrollWidth,panelScrollWidth:get('[data-chat-panel]').scrollWidth,panelClientWidth:get('[data-chat-panel]').clientWidth,questionWidth:get('[data-chat-question-focus]').scrollWidth,questionClientWidth:get('[data-chat-question-focus]').clientWidth,messageVisible:message.bottom>body.top&&message.top<body.bottom&&body.height>=90};
   })()`);
   observations.push(metrics);
   if(metrics.panel.left<0||metrics.panel.right>width||metrics.panel.top<0||metrics.panel.bottom>height)failures.push(`${width}x${height}: panel outside viewport`);
   for(const control of metrics.controls)if(!control.visible)failures.push(`${width}x${height}: ${control.selector} clipped or obscured`);
   if(metrics.body.height<90)failures.push(`${width}x${height}: conversation height ${metrics.body.height}px is below readable 90px`);
   if(!metrics.messageVisible)failures.push(`${width}x${height}: saved reply cannot be seen in conversation`);
   if(!metrics.copyReachable)failures.push(`${width}x${height}: reply copy action cannot be reached after scrolling conversation`);
   if(metrics.panelScrollWidth>metrics.panelClientWidth+1||metrics.questionWidth>metrics.questionClientWidth+1)failures.push(`${width}x${height}: chat content overflows horizontally`);
   const shot=await cdp('Page.captureScreenshot',{format:'png'},sessionId);await writeFile(path.join(evidence,`chat-${phase}-${width}x${height}.png`),Buffer.from(shot.data,'base64'));
  }
  // Keep typing and close behavior intact while the layout is corrected.
  await ev(`(()=>{const c=document.querySelector('[data-chat-composer]');c.value='BORRADOR_PRESERVADO';c.dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('[data-chat-close]').click();window.layoutChat.openQuestion(window.layoutFixture.question);})()`);
  assert.equal(await ev('document.querySelector("[data-chat-composer]").value'),'BORRADOR_PRESERVADO');
  assert.deepEqual(await ev('window.fixtureRequests.filter(r=>r.method!=="GET")'),[],'Opening and resizing never create inference or mutate a case');
  assert.deepEqual(errors,[]);
  await writeFile(path.join(evidence,`chat-${phase}-layout.json`),JSON.stringify({observations,failures,mutations:0,runtimeErrors:errors},null,2)+'\n');
  assert.deepEqual(failures,[],JSON.stringify(observations,null,2));
  await ev(`(()=>{window.layoutChat.close();const a=window.layoutChat.activity;window.syntheticTask=a?.begin('/cases/'+window.layoutFixture.view.case.id+'/diagnosis',{method:'POST',body:{clientRequestId:'diagnose-local'}},window.layoutFixture.view);})()`);
  assert.match(await ev('document.querySelector("[data-chat-launcher]").textContent'),/Analizando|Trabajando/,'Floating indicator exposes a running Hermes task');
  await ev(`window.layoutChat.activity.succeed(window.syntheticTask,{job:{id:'diagnosis-local',status:'in-progress'}})`);
  assert.equal(await ev('document.querySelector("[data-chat-launcher]").dataset.hermesState'),'running');
  await ev(`window.layoutChat.activity.observe(window.layoutFixture.view.case.id,{questionWorkspace:{jobs:[{id:'diagnosis-local',status:'completed'}]}})`);
  await wait('!document.querySelector("[data-chat-panel]").hidden');
  assert.match(await ev('document.querySelector("[data-hermes-activity]").textContent'),/diagnóstico.*disponible/i);
  await ev(`(()=>{window.layoutChat.close();const v=window.layoutFixture.view;window.syntheticApply=window.layoutChat.activity.begin('/cases/'+v.case.id+'/ai/adopt',{method:'POST',body:{clientRequestId:'apply-local'}},v);const next=structuredClone(v);next.case.revision++;next.case.functional.need='Necesidad actualizada';next.case.functional.questions.push({id:'Q-new',text:'Pregunta agregada'});window.layoutChat.activity.succeed(window.syntheticApply,next);})()`);
  await wait('!document.querySelector("[data-chat-panel]").hidden');
  assert.match(await ev('document.querySelector("[data-hermes-activity]").textContent'),/1 pregunta/);
  assert.match(await ev('document.querySelector("[data-hermes-activity]").textContent'),/Necesidad/);
  assert.equal(await ev('document.querySelector("[data-chat-composer]").value'),'BORRADOR_PRESERVADO','Automatic result panel preserves the composer');
  await ev('window.layoutChat.close(); window.layoutChat.update()');
  await new Promise(r=>setTimeout(r,300));
  assert.equal(await ev('document.querySelector("[data-chat-panel]").hidden'),true,'Repeated view refresh does not reopen already explained results');
  await ev(`(()=>{const d=document.createElement('dialog');d.id='synthetic-dialog';d.textContent='Otra revisión';document.body.append(d);d.showModal();window.laterTask=window.layoutChat.activity.begin('/cases/'+window.layoutFixture.view.case.id+'/diagnosis',{method:'POST',body:{clientRequestId:'deferred-task'}},window.layoutFixture.view);window.layoutChat.activity.succeed(window.laterTask,{job:{id:'deferred-job',status:'completed'}});})()`);
  await new Promise(r=>setTimeout(r,350));
  assert.equal(await ev('document.querySelector("[data-chat-panel]").hidden'),true,'Another modal is never covered by automatic chat');
  await ev('document.querySelector("#synthetic-dialog").close();document.querySelector("#synthetic-dialog").remove()');
  await wait('!document.querySelector("[data-chat-panel]").hidden');
  await ev(`(()=>{window.layoutChat.close();const t=window.layoutChat.activity.begin('/cases/'+window.layoutFixture.view.case.id+'/chat/sessions/s/messages',{method:'POST',body:{clientRequestId:'reply-visible',questionId:window.layoutFixture.question.id}},window.layoutFixture.view);window.layoutChat.activity.succeed(t,{run:{id:'reply-visible',status:'completed',questionId:window.layoutFixture.question.id}});})()`);
  await wait('!document.querySelector("[data-chat-panel]").hidden');
  assert.equal(await ev(`(()=>{const body=document.querySelector('[data-chat-body]').getBoundingClientRect(),reply=document.querySelector('[data-message-id="synthetic-answer"]').getBoundingClientRect();return reply.bottom>body.top&&reply.top<body.bottom;})()`),true,'A completed chat opens on its actual answer, not a status card');
  for(const [width,height]of [[1440,900],[390,500]]){
   await cdp('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width===390},sessionId);
   await ev('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');
   const shot=await cdp('Page.captureScreenshot',{format:'png'},sessionId);await writeFile(path.join(evidence,`activity-${phase}-${width}x${height}.png`),Buffer.from(shot.data,'base64'));
  }


 }finally{for(const p of pending.values())clearTimeout(p.timer);browser.kill('SIGTERM');await new Promise(r=>{if(browser.exitCode!==null)return r();browser.once('exit',r);});server.closeAllConnections();await new Promise(r=>server.close(r));await rm(dir,{recursive:true,force:true,maxRetries:3,retryDelay:100});}
});
