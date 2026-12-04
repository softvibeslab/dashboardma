import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {spawn} from 'node:child_process';
import {mkdtemp,readFile,rm,mkdir,writeFile} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';

test('older capability probe cannot overwrite the newer chat load in either direction',{timeout:60000},async()=>{
 const binary=[process.env.V4_BROWSER_PATH,process.env.CHROME_BIN,'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/usr/bin/chromium','/usr/bin/google-chrome'].find(p=>p&&existsSync(p));assert.ok(binary,'Chrome required');
 const root=path.resolve('public/onboarding-v4'),dir=await mkdtemp(path.join(tmpdir(),'v4-chat-capability-order-'));
 const html=`<!doctype html><html lang="es"><head><meta charset="utf-8"><link rel="stylesheet" href="/styles.css"><link rel="stylesheet" href="/chat.css"></head><body><div class="app-shell"><main>Contexto sintético</main></div><script type="module">
 import {createV4Chat} from '/chat.js';
 window.mountFixture=({oldAvailable,newAvailable})=>{
  window.fixtureChat?.destroy();let calls=0;window.capabilityCalls=0;window.messageCalls=0;
  const view={case:{id:'11111111-1111-4111-8111-111111111111',revision:1,functionalVersion:1,functional:{title:'Caso sintético',questions:[]}},permissions:{canEdit:true}};
  window.fixtureChat=createV4Chat({basePath:'/dashboard/onboarding-v4',getContext:()=>({authenticated:true,actor:{id:'synthetic-reader'},view,section:'context'}),request:async(route,options={})=>{
   if(route.endsWith('/capabilities')){window.capabilityCalls++;if(++calls===1)return new Promise(resolve=>{window.releaseProbe=()=>resolve({available:oldAvailable});});return {available:newAvailable};}
   if(route.endsWith('/sessions'))return options.method==='POST'?{session:{id:'fixture-session'}}:{items:[]};
   if(route.endsWith('/messages')){window.messageCalls++;return {run:{id:'fixture-run',status:'completed',message:{id:'fixture-answer',role:'assistant',text:'Respuesta disponible'}}};}
   throw Error('Unexpected fixture request '+route);
  }});
  window.fixtureChat.open();
 };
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
  await wait('typeof window.mountFixture==="function"');
  for(const [oldAvailable,newAvailable] of [[false,true],[true,false]]){
   await ev(`window.mountFixture(${JSON.stringify({oldAvailable,newAvailable})})`);await wait('window.capabilityCalls===2');await wait(newAvailable?'document.querySelector("[data-hermes-connection]").textContent.includes("verificada")':'document.querySelector("[data-hermes-connection]").textContent.includes("no disponible")');
   await ev('(async()=>{window.releaseProbe();await Promise.resolve();await Promise.resolve();})()');
   assert.equal(await ev('document.querySelector("[data-chat-send]").disabled'),!newAvailable,'stale probe must preserve newer availability '+JSON.stringify({oldAvailable,newAvailable}));
   if(newAvailable){await ev('(()=>{const c=document.querySelector("[data-chat-composer]");c.value="Consulta sintética";c.dispatchEvent(new Event("input",{bubbles:true}));document.querySelector("[data-chat-form]").requestSubmit();})()');await wait('window.messageCalls===1');await wait('document.querySelector("[data-chat-messages]").textContent.includes("Respuesta disponible")');}
  }
  assert.deepEqual(errors,[]);
 }finally{for(const p of pending.values())clearTimeout(p.timer);browser.kill('SIGTERM');await new Promise(r=>{if(browser.exitCode!==null)return r();browser.once('exit',r);});server.closeAllConnections();await new Promise(r=>server.close(r));await rm(dir,{recursive:true,force:true,maxRetries:3,retryDelay:100});}
});
