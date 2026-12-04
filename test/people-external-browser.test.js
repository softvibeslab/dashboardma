import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtemp,writeFile,readFile,mkdir,rm} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import http from 'node:http';
import {createHmac} from 'node:crypto';
import {createPeopleServer} from '../src/people/server.js';
import {createV4Server} from '../src/onboarding-v4/server.js';
import {TeamDirectory} from '../src/onboarding-v4/team-directory.js';

test('Equipo external directory UI creates publishes disables and fits mobile',{timeout:90000},async()=>{
 const dir=await mkdtemp(path.join(tmpdir(),'people-simple-browser-')),source=path.join(dir,'source.json'),dataFile=path.join(dir,'people.json'),directoryDir=path.join(dir,'projection');
 const secret='synthetic-browser-only-session-secret',actor={id:'actor-a',name:'Coordinación de ejemplo',email:'coordinator@example.com',roles:['coordinator','editor'],tid:'fixture-tenant',oid:'fixture-oid'},reader={id:'actor-r',name:'Consulta de ejemplo',email:'reader@example.com',roles:['editor'],tid:'fixture-tenant',oid:'fixture-reader'};
 const people=[{id:'source-a',name:'Ana Torres',email:'ana.torres@example.com',projects:[]},{id:'source-b',name:'David Ríos',email:'david.rios@example.com',projects:[]},{id:'source-c',name:'Laura <img src=x onerror=window.peopleXss=true>',email:'laura@example.com',projects:[]},{id:'source-d',name:'Pablo León',email:'pablo@example.com',projects:[]}];
 await writeFile(source,JSON.stringify({source:'azure-devops-snapshot',syncedAt:'2026-11-13T12:00:00Z',users:people}));
 await writeFile(dataFile,JSON.stringify({revision:1,areas:[{id:'ai-lead',name:'IA/Lead',active:true},{id:'backend',name:'Backend',active:true},{id:'qa',name:'QA',active:true},{id:'frontend',name:'Frontend',active:true}],people:[{id:'source-a',areas:['ai-lead'],primaryAreaId:'ai-lead',responsibilities:['product'],enabled:true,notes:'Conservar nota de ejemplo'},{id:'source-b',areas:['qa'],primaryAreaId:'qa',responsibilities:[],enabled:true,notes:''}],history:[]}));
 const bindingsFile=path.join(dir,'bindings.json'),identitiesFile=path.join(dir,'identities.json');await mkdir(directoryDir);
 await writeFile(bindingsFile,JSON.stringify({schema:'people.v4-bindings.v1',bindings:[{personId:'source-a',actorId:actor.id,tid:actor.tid,oid:actor.oid}]}));await writeFile(identitiesFile,JSON.stringify([actor,reader]));
 const app=createPeopleServer({directoryFile:source,dataFile,users:[actor,reader],sessionSecret:secret,v4Directory:{directoryDir,bindingsFile,identitiesFile}});
 const v4=createV4Server({dataDir:path.join(dir,'v4'),users:[actor,reader],sessionSecret:secret,teamDirectory:new TeamDirectory({filePath:path.join(directoryDir,'team-directory.json')})});
 const server=http.createServer((req,res)=>(req.url.startsWith('/dashboard/onboarding-v4')?v4:app).emit('request',req,res));await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const origin=`http://127.0.0.1:${server.address().port}`;let browser;
 try{
  const response=await fetch(origin+'/dashboard/equipo/');assert.equal(response.status,200,'approved alternate Equipo screen is served');assert.match(await response.text(),/Editar áreas/);
  const chrome=[process.env.V4_BROWSER_PATH,process.env.CHROME_BIN,'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/usr/bin/chromium','/usr/bin/google-chrome'].filter(Boolean).find(existsSync);assert.ok(chrome,'Chrome required');
  browser=spawn(chrome,['--headless=new','--no-sandbox','--disable-gpu','--disable-dev-shm-usage','--no-first-run',`--user-data-dir=${dir}/chrome`,'--remote-debugging-pipe'],{stdio:['ignore','ignore','ignore','pipe','pipe']});
  let seq=0,buf='';const pending=new Map(),exceptions=[];browser.stdio[4].on('data',chunk=>{buf+=chunk;let end;while((end=buf.indexOf('\0'))>=0){const m=JSON.parse(buf.slice(0,end));buf=buf.slice(end+1);if(m.method==='Runtime.exceptionThrown')exceptions.push(m.params.exceptionDetails);pending.get(m.id)?.(m);pending.delete(m.id);}});
  const cdp=async(method,params={},sessionId)=>{const id=++seq,p=new Promise(r=>pending.set(id,r));browser.stdio[3].write(JSON.stringify({id,method,params,sessionId})+'\0');const m=await p;if(m.error)throw Error(JSON.stringify(m.error));return m.result;};
  const {targetId}=await cdp('Target.createTarget',{url:'about:blank'}),{sessionId}=await cdp('Target.attachToTarget',{targetId,flatten:true});await cdp('Page.enable',{},sessionId);await cdp('Runtime.enable',{},sessionId);
  const ev=async expression=>{const r=await cdp('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true},sessionId);if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result?.value;};
  const wait=async expr=>{for(let i=0;i<180;i++){if(await ev(expr))return;await new Promise(r=>setTimeout(r,30));}throw Error('Timeout '+expr+'\n'+await ev('document.body.innerText'));};
  const click=s=>ev(`document.querySelector(${JSON.stringify(s)}).click()`),fill=(s,value)=>ev(`(()=>{const e=document.querySelector(${JSON.stringify(s)});e.value=${JSON.stringify(value)};e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));})()`);
  const login=async user=>{const b=Buffer.from(JSON.stringify({tid:user.tid,oid:user.oid,name:user.name,email:user.email,exp:Math.floor(Date.now()/1000)+600})).toString('base64url');await cdp('Network.setCookie',{name:'ma_ct_session',value:b+'.'+createHmac('sha256',secret).update(b).digest('base64url'),url:origin,path:'/dashboard'},sessionId);};
  await login(actor);await cdp('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:1,mobile:false},sessionId);await cdp('Page.navigate',{url:origin+'/dashboard/equipo/'},sessionId);await wait('document.querySelectorAll("[data-edit-person]").length===4');
  assert.equal(await ev('!!document.querySelector("#newExternal")'),true,'external creation is available');
  await click('#newExternal');await wait('document.querySelector("#externalDialog").open');await fill('#externalName','Contacto <Demo>');await fill('#externalEmail','contact@example.test');await fill('#externalOrganization','Empresa sintética');await click('#externalAreas input[value=qa]');await click('#saveExternal');await wait('!document.querySelector("#externalDialog").open');
  const saved=JSON.parse(await readFile(dataFile,'utf8')).people.find(p=>p.id.startsWith('external:'));assert.ok(saved);assert.equal(saved.email,'contact@example.test');assert.match(await ev('document.querySelector("#peopleList").textContent'),/Contacto <Demo>/);assert.equal(await ev('!!document.querySelector("#peopleList demo")'),false);
  const derived=JSON.parse(await readFile(path.join(directoryDir,'team-directory.json'),'utf8'));assert.equal(derived.externalPeople[0].id,saved.id);assert.equal(derived.memberships[0].actorId,actor.id);
  for(const [width,height,label] of [[1440,1000,'desktop'],[390,844,'mobile']]){await cdp('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width===390},sessionId);await click('[data-edit-person="'+saved.id+'"]');await wait('document.querySelector("#externalDialog").open');assert.equal(await ev('document.documentElement.scrollWidth<=innerWidth'),true,label);if(process.env.PEOPLE_SCREENSHOT_DIR){await mkdir(process.env.PEOPLE_SCREENSHOT_DIR,{recursive:true});const shot=await cdp('Page.captureScreenshot',{format:'png'},sessionId);await writeFile(path.join(process.env.PEOPLE_SCREENSHOT_DIR,'external-'+label+'.png'),Buffer.from(shot.data,'base64'));}await click('#closeExternal');}
  await click('[data-edit-person="'+saved.id+'"]');await click('#externalEnabled');await click('#saveExternal');await wait('!document.querySelector("#externalDialog").open');assert.equal(JSON.parse(await readFile(path.join(directoryDir,'team-directory.json'),'utf8')).externalPeople[0].enabled,false);assert.equal(exceptions.length,0,JSON.stringify(exceptions));
 }finally{if(browser){await new Promise(resolve=>{if(browser.exitCode!==null)return resolve();browser.once('exit',resolve);browser.kill();setTimeout(resolve,1500).unref();});}server.closeAllConnections();await new Promise(r=>server.close(r));app.close();v4.close();await rm(dir,{recursive:true,force:true,maxRetries:5,retryDelay:100});}
});
