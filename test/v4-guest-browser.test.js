import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtemp,writeFile,readFile,mkdir,rm} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import http from 'node:http';
import {createHmac,randomUUID} from 'node:crypto';
import {createPeopleServer} from '../src/people/server.js';
import {createV4Server} from '../src/onboarding-v4/server.js';
import {TeamDirectory} from '../src/onboarding-v4/team-directory.js';
import {CaseStore} from '../src/onboarding-v4/store.js';
import {createCase} from '../src/onboarding-v4/model.js';

// T12 · ESC-05/06/11: el coordinador da de alta a la persona externa, le asigna área y genera su
// link en Equipo; la invitada abre el link, ve solo lo suyo y guarda un borrador; un link inválido
// muestra una única página sin causa.
test('Equipo registers an external person with areas and link; the guest answers only her scope in the browser',{timeout:120000},async()=>{
 const dir=await mkdtemp(path.join(tmpdir(),'v4-guest-browser-')),source=path.join(dir,'source.json'),dataFile=path.join(dir,'people.json'),directoryDir=path.join(dir,'projection');
 const secret='synthetic-browser-guest-secret',actor={id:'actor-a',name:'Coordinación de ejemplo',email:'coordinator@example.com',roles:['coordinator','editor'],tid:'fixture-tenant',oid:'fixture-oid'};
 await writeFile(source,JSON.stringify({source:'azure-devops-snapshot',syncedAt:'2026-11-13T12:00:00Z',users:[{id:'source-a',name:'Ana Torres',email:'ana.torres@example.com',projects:[]}]}));
 await writeFile(dataFile,JSON.stringify({revision:1,areas:[{id:'qa',name:'QA',active:true},{id:'backend',name:'Backend',active:true}],people:[{id:'source-a',areas:['qa'],primaryAreaId:'qa',responsibilities:[],enabled:true,notes:''}],history:[]}));
 const bindingsFile=path.join(dir,'bindings.json'),identitiesFile=path.join(dir,'identities.json');await mkdir(directoryDir);
 await writeFile(bindingsFile,JSON.stringify({schema:'people.v4-bindings.v1',bindings:[{personId:'source-a',actorId:actor.id,tid:actor.tid,oid:actor.oid}]}));
 await writeFile(identitiesFile,JSON.stringify([actor]));
 // Expediente V4 con una pregunta del área QA (la que verá la invitada) y una de otra área.
 const v4Data=path.join(dir,'v4');
 const store=new CaseStore({dataDir:v4Data});
 const state=createCase({id:randomUUID(),title:'Buscador de la demo',actor:{...actor,authenticated:true},clientRequestId:randomUUID(),payloadHash:'synthetic'});
 const detail=areaId=>({schema:'onboarding.v4.question-detail.v1',areaId,reason:'Aclarar con el cliente',questionVersion:1,decisionVersion:0,sourceRefs:[],dependencies:[],history:[],createdBy:actor.id,createdAt:state.createdAt});
 state.functional.questions=[
  {id:'Q-area',text:'¿Qué filtros requiere el buscador?',ownerId:'',blocking:true,answer:'',rationale:''},
  {id:'Q-ajena',text:'¿Qué índice usa el backend?',ownerId:actor.id,blocking:false,answer:'',rationale:''}
 ];
 state.questionDetails={'Q-area':detail('qa'),'Q-ajena':detail('backend')};
 await store.write(state);
 const app=createPeopleServer({directoryFile:source,dataFile,users:[actor],sessionSecret:secret,v4Directory:{directoryDir,bindingsFile,identitiesFile}});
 const v4=createV4Server({dataDir:v4Data,users:[actor],sessionSecret:secret,teamDirectory:new TeamDirectory({filePath:path.join(directoryDir,'team-directory.json')}),guestAccessFile:path.join(directoryDir,'guest-access.json')});
 const server=http.createServer((req,res)=>(req.url.startsWith('/dashboard/onboarding-v4')?v4:app).emit('request',req,res));await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const origin=`http://127.0.0.1:${server.address().port}`;let browser;
 try{
  await app.ready;
  const chrome=[process.env.V4_BROWSER_PATH,process.env.CHROME_BIN,'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/usr/bin/chromium','/usr/bin/google-chrome'].filter(Boolean).find(existsSync);assert.ok(chrome,'Chrome required');
  browser=spawn(chrome,['--headless=new','--no-sandbox','--disable-gpu','--disable-dev-shm-usage','--no-first-run',`--user-data-dir=${dir}/chrome`,'--remote-debugging-pipe'],{stdio:['ignore','ignore','ignore','pipe','pipe']});
  let seq=0,buf='';const pending=new Map(),exceptions=[];browser.stdio[4].on('data',chunk=>{buf+=chunk;let end;while((end=buf.indexOf('\0'))>=0){const m=JSON.parse(buf.slice(0,end));buf=buf.slice(end+1);if(m.method==='Runtime.exceptionThrown')exceptions.push(m.params.exceptionDetails);pending.get(m.id)?.(m);pending.delete(m.id);}});
  const cdp=async(method,params={},sessionId)=>{const id=++seq,p=new Promise(r=>pending.set(id,r));browser.stdio[3].write(JSON.stringify({id,method,params,sessionId})+'\0');const m=await p;if(m.error)throw Error(JSON.stringify(m.error));return m.result;};
  const {targetId}=await cdp('Target.createTarget',{url:'about:blank'}),{sessionId}=await cdp('Target.attachToTarget',{targetId,flatten:true});await cdp('Page.enable',{},sessionId);await cdp('Runtime.enable',{},sessionId);
  const ev=async expression=>{const r=await cdp('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true},sessionId);if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result?.value;};
  const wait=async expr=>{for(let i=0;i<240;i++){if(await ev(expr))return;await new Promise(r=>setTimeout(r,30));}throw Error('Timeout '+expr+'\n'+await ev('document.body.innerText'));};
  const click=s=>ev(`document.querySelector(${JSON.stringify(s)}).click()`),fill=(s,value)=>ev(`(()=>{const e=document.querySelector(${JSON.stringify(s)});e.value=${JSON.stringify(value)};e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));})()`);
  const p=Buffer.from(JSON.stringify({tid:actor.tid,oid:actor.oid,name:actor.name,email:actor.email,exp:Math.floor(Date.now()/1000)+600})).toString('base64url');
  await cdp('Network.setCookie',{name:'ma_ct_session',value:p+'.'+createHmac('sha256',secret).update(p).digest('base64url'),url:origin,path:'/dashboard'},sessionId);
  await cdp('Page.navigate',{url:origin+'/dashboard/equipo/'},sessionId);
  await wait('document.querySelectorAll("[data-edit-person]").length===1');
  // Alta de la persona externa.
  await click('#newExternal');await wait('document.querySelector("#externalDialog").open');
  await fill('#externalName','Elena Externa');await fill('#externalEmail','elena@cliente.invalid');await fill('#externalOrg','Cliente SA');
  await click('#saveExternal');await wait('!document.querySelector("#externalDialog").open');
  await wait('document.querySelectorAll("[data-link-external]").length===1');
  let saved=JSON.parse(await readFile(dataFile,'utf8'));
  assert.equal(saved.externals[0].name,'Elena Externa');
  const externalId=saved.externals[0].id;
  // Correo duplicado: la UI muestra el error sin cerrar el diálogo.
  await click('#newExternal');await wait('document.querySelector("#externalDialog").open');
  await fill('#externalName','Clon');await fill('#externalEmail','ana.torres@example.com');await fill('#externalOrg','X');
  await click('#saveExternal');await wait('document.querySelector("#externalError").textContent.includes("correo")');
  await click('#cancelExternal');await wait('!document.querySelector("#externalDialog").open');
  // Áreas de la externa.
  await click('[data-areas-external]');await wait('document.querySelector("#externalAreasDialog").open');
  await click('#externalAreasChoices input[value="qa"]');
  await click('#saveExternalAreas');await wait('!document.querySelector("#externalAreasDialog").open');
  await wait('document.body.innerText.includes("QA")');
  const published=JSON.parse(await readFile(path.join(directoryDir,'team-directory.json'),'utf8'));
  assert.equal(published.schema,'onboarding.v4.team-directory.v2');
  assert.ok(published.memberships.some(m=>m.actorId==='guest:'+externalId));
  // Link de acceso: se muestra una sola vez.
  await click('[data-link-external]');await wait('document.querySelector("#linkDialog").open');
  const link=await ev('document.querySelector("#linkValue").value');
  assert.match(link,/\/dashboard\/onboarding-v4\/guest#/);
  assert.ok(!(await readFile(dataFile,'utf8')).includes(link.split('#')[1]),'raw token never persists');
  await click('[data-close="linkDialog"]');await wait('!document.querySelector("#linkDialog").open');
  await wait('document.body.innerText.includes("Link vigente")');
  // La invitada abre su link: ve solo su pregunta y guarda un borrador.
  await cdp('Network.clearBrowserCookies',{},sessionId);
  await cdp('Page.navigate',{url:link},sessionId);
  await wait('document.querySelector("#guestWorkspace") && !document.querySelector("#guestWorkspace").hidden');
  assert.match(await ev('document.querySelector("#guestIdentity").textContent'),/Invitado/);
  assert.match(await ev('document.querySelector("#guestIdentity").textContent'),/Elena Externa/);
  assert.equal(await ev('location.hash'),'','token leaves the URL after redemption');
  assert.ok(await ev('document.body.innerText.includes("Buscador de la demo")'));
  assert.ok(await ev('document.body.innerText.includes("¿Qué filtros requiere el buscador?")'));
  assert.equal(await ev('document.body.innerText.includes("¿Qué índice usa el backend?")'),false,'out-of-scope questions never render');
  await fill('[data-guest-form="Q-area"] textarea[name="answer"]','Filtros por catálogo y fecha');
  await fill('[data-guest-form="Q-area"] textarea[name="rationale"]','Validado con el cliente');
  await ev('document.querySelector(\'[data-guest-form="Q-area"]\').requestSubmit()');
  await wait('document.querySelector("#guestStatus").textContent.includes("Borrador guardado")');
  let caseState=JSON.parse(await readFile(path.join(v4Data,'cases',state.id+'.json'),'utf8'));
  assert.equal(caseState.questionDetails['Q-area'].guestDraft.answer,'Filtros por catálogo y fecha');
  assert.equal(caseState.questionDetails['Q-area'].guestDraft.actorId,'guest:'+externalId);
  // PR #2 review (cubic P2): tras guardar, el botón debe seguir habilitado y un segundo
  // borrador debe poder guardarse sin recargar la página.
  assert.equal(await ev('document.querySelector(\'[data-guest-form="Q-area"] button\').disabled'),false,'save button stays enabled after the first draft');
  await fill('[data-guest-form="Q-area"] textarea[name="answer"]','Filtros por catálogo, fecha y estado');
  await ev('document.querySelector(\'[data-guest-form="Q-area"]\').requestSubmit()');
  await wait('JSON.stringify([...document.querySelectorAll("textarea")].map(t=>t.value)).includes("fecha y estado")&&document.querySelector("#guestStatus").textContent.includes("Borrador guardado")');
  caseState=JSON.parse(await readFile(path.join(v4Data,'cases',state.id+'.json'),'utf8'));
  assert.equal(caseState.questionDetails['Q-area'].guestDraft.answer,'Filtros por catálogo, fecha y estado','second draft persists without reloading');
  // Link inválido: una única página sin distinción de causa.
  await cdp('Network.clearBrowserCookies',{},sessionId);
  await cdp('Page.navigate',{url:'about:blank'},sessionId);
  await cdp('Page.navigate',{url:origin+'/dashboard/onboarding-v4/guest#token-invalido-0123456789abcdef0123456789'},sessionId);
  await wait('document.querySelector("#guestInvalid") && !document.querySelector("#guestInvalid").hidden');
  assert.equal(await ev('document.querySelector("#guestWorkspace").hidden'),true);
  assert.equal(exceptions.length,0,JSON.stringify(exceptions));
 }finally{if(browser){await new Promise(resolve=>{if(browser.exitCode!==null)return resolve();browser.once('exit',resolve);browser.kill();setTimeout(resolve,1500).unref();});}server.closeAllConnections();await new Promise(r=>server.close(r));app.close();v4.close();await rm(dir,{recursive:true,force:true,maxRetries:5,retryDelay:100});}
});
