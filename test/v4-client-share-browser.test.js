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
import {users as fixtures} from '../test-support/v4-fixture.js';
import {caseWithAzure} from '../test-support/v4-discovery-fixture.js';

// Feature 2026-12-04-v4-reporte-cliente-y-progreso (REQ-03, ADR-013) · integración con reuniones
// (TRUST 5 FND-I1): en la pestaña Reporte aparece «Compartir con el cliente», crea el link y no
// entra en un ciclo de peticiones. Servidor real, Chrome aislado, datos sintéticos.
test('report tab shows client share panel, creates a link and does not loop requests',{timeout:120000},async t=>{
 const dir=await mkdtemp(path.join(tmpdir(),'v4-client-share-')),dataDir=path.join(dir,'data');
 const users=fixtures.map(u=>({...u,token:'synthetic-client-share-'+u.id}));
 const state=caseWithAzure();await new CaseStore({dataDir}).write(state);
 await mkdir(path.join(dataDir,'discovery-shares'),{recursive:true});
 await writeFile(path.join(dataDir,'discovery-shares','access.json'),JSON.stringify({schema:'onboarding.v4.discovery-share-access.v1',sharers:['ba']}));
 const server=createV4Server({dataDir,users,authMode:'local-review'});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const origin=`http://127.0.0.1:${server.address().port}`,base=origin+'/dashboard/onboarding-v4/',api=base+'api';
 // Reporte publicado (Hermes apagado: publica con resumen pendiente).
 const login=await fetch(api+'/login',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify({token:users.find(u=>u.id==='ba').token})});
 const cookie=login.headers.getSetCookie().find(c=>c.includes('Path=/dashboard/onboarding-v4')).split(';')[0];
 await fetch(`${api}/cases/${state.id}/discovery-report`,{method:'POST',headers:{cookie,origin,'content-type':'application/json'},body:JSON.stringify({clientRequestId:randomUUID()})});
 for(let i=0;i<100;i++){const {report}=await (await fetch(`${api}/cases/${state.id}/discovery-report`,{headers:{cookie}})).json();if(report?.status==='published')break;await new Promise(r=>setTimeout(r,50));}
 const binary=[process.env.V4_BROWSER_PATH,process.env.CHROME_BIN,'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/usr/bin/chromium','/usr/bin/google-chrome'].find(p=>p&&existsSync(p));
 assert.ok(binary,'Chrome is required; configure V4_BROWSER_PATH');
 const browser=spawn(binary,['--headless=new','--no-sandbox','--disable-gpu','--no-first-run',`--user-data-dir=${path.join(dir,'chrome')}`,'--remote-debugging-pipe'],{stdio:['ignore','ignore','ignore','pipe','pipe']});
 t.after(async()=>{if(browser.exitCode===null&&browser.signalCode===null){const gone=new Promise(r=>browser.once('exit',r));browser.kill('SIGKILL');await gone;}server.closeAllConnections();await new Promise(r=>server.close(r));await rm(dir,{recursive:true,force:true,maxRetries:5,retryDelay:100});});
 let sequence=0,buffer='';const pending=new Map(),exceptions=[],requests=[];
 browser.stdio[4].on('data',chunk=>{buffer+=chunk;let end;while((end=buffer.indexOf('\0'))>=0){const m=JSON.parse(buffer.slice(0,end));buffer=buffer.slice(end+1);if(m.method==='Runtime.exceptionThrown')exceptions.push(m.params.exceptionDetails);if(m.method==='Network.requestWillBeSent')requests.push(m.params.request.method+' '+m.params.request.url);pending.get(m.id)?.(m);pending.delete(m.id);}});
 const cdp=async(method,params={},sessionId)=>{const id=++sequence,p=new Promise(r=>pending.set(id,r));browser.stdio[3].write(JSON.stringify({id,method,params,sessionId})+'\0');const m=await p;if(m.error)throw Error(JSON.stringify(m.error));return m.result;};
 const {targetId}=await cdp('Target.createTarget',{url:'about:blank'}),{sessionId}=await cdp('Target.attachToTarget',{targetId,flatten:true});
 for(const domain of ['Runtime','Page','Network'])await cdp(domain+'.enable',{},sessionId);
 const ev=async expression=>{const r=await cdp('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true},sessionId);if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result?.value;};
 const wait=async expression=>{for(let i=0;i<300;i++){if(await ev(expression))return;await new Promise(r=>setTimeout(r,30));}throw Error('Browser wait: '+expression+'\n'+String(await ev('document.body.innerText')).slice(0,1500));};
 await cdp('Page.navigate',{url:base},sessionId);await wait('!!document.querySelector("#loginForm")');
 await ev(`(()=>{const e=document.querySelector('#token');e.value=${JSON.stringify(users.find(u=>u.id==='ba').token)};e.dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('#loginForm').requestSubmit();})()`);
 await wait('!!document.querySelector(".identity-toggle")');
 await cdp('Page.navigate',{url:base+`?open=report#case/${state.id}/report`},sessionId);
 await wait('!!document.querySelector("[data-client-share] [data-form=discovery-share]")');
 assert.match(await ev('document.querySelector("[data-client-share]").textContent'),/Compartir con el cliente/);
 // Sin ciclo: con la pestaña quieta, la lista de links no se vuelve a pedir en bucle.
 await new Promise(r=>setTimeout(r,1500));
 const sharesGets=()=>requests.filter(r=>/^GET .*\/discovery-shares$/.test(r)).length;
 const before=sharesGets();await new Promise(r=>setTimeout(r,1500));
 assert.equal(sharesGets(),before,'la lista de links no se consulta en bucle');
 assert.ok(before<=3,'pocas consultas al abrir la pestaña: '+before);
 // Crear el link: se muestra una sola vez y la lista lo marca activo.
 await ev(`(()=>{const f=document.querySelector('[data-form=discovery-share]');f.querySelector('[name=days]').value='7';f.requestSubmit();})()`);
 await wait('!!document.querySelector("[data-share-created]")');
 assert.match(await ev('document.querySelector("[data-share-created] code").textContent'),/\/dashboard\/onboarding-v4\/compartido\/[A-Za-z0-9_-]{43}$/);
 await wait('!!document.querySelector("[data-client-share] [data-share][data-status=active]")');
 assert.deepEqual(exceptions,[],'sin excepciones de script');
});
