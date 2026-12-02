import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn,spawnSync} from 'node:child_process';
import {createHmac} from 'node:crypto';
import {mkdtemp,writeFile,readFile,rm,mkdir} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import http from 'node:http';
import {createPeopleServer} from '../src/people/server.js';
import {createV4Server} from '../src/onboarding-v4/server.js';
import {TeamDirectory} from '../src/onboarding-v4/team-directory.js';

function chromePath(){
 const choices=[process.env.V4_BROWSER_PATH,process.env.CHROME_BIN,'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/usr/bin/chromium','/usr/bin/chromium-browser','/usr/bin/google-chrome'].filter(Boolean);
 for(const candidate of choices)if(existsSync(candidate))return candidate;
 const found=spawnSync('which',['chromium'],{encoding:'utf8'});if(found.status===0)return found.stdout.trim();
 throw Error('Chrome/Chromium is required for the V4 browser gate; set V4_BROWSER_PATH.');
}

// Historia: work/stories/2026-12-01-onboarding-v4-mis-areas.md — ESC-01..ESC-05 en navegador real.
test('my-areas browser flow (plan a): confirm assigned areas, remove only, defer, identity menu, unassigned and unlinked notices',{timeout:120000},async()=>{
 const dir=await mkdtemp(path.join(tmpdir(),'v4-my-areas-browser-'));
 const secret='synthetic-my-areas-secret';
 const ana={id:'actor-a',tid:'tenant-a',oid:'oid-a',roles:['editor'],name:'Ana Prueba',email:'ana.prueba@example.invalid'};
 const bruno={id:'actor-b',tid:'tenant-b',oid:'oid-b',roles:['editor'],name:'Bruno Prueba',email:'bruno.prueba@example.invalid'};
 const carla={id:'actor-c',tid:'tenant-c',oid:'oid-c',roles:['editor'],name:'Carla Prueba',email:'carla.prueba@example.invalid'};
 const dana={id:'actor-d',tid:'tenant-d',oid:'oid-d',roles:['editor'],name:'Dana Prueba',email:'dana.prueba@example.invalid'};
 const identities=[ana,bruno,carla,dana];
 const dataFile=path.join(dir,'people.json'),directoryFile=path.join(dir,'azure.json'),bindingsFile=path.join(dir,'bindings.json'),identitiesFile=path.join(dir,'identities.json'),directoryDir=path.join(dir,'projection');
 await writeFile(directoryFile,JSON.stringify({source:'azure-devops-snapshot',syncedAt:'2026-11-01T00:00:00Z',users:[{id:'azure-a',name:ana.name,email:ana.email,projects:[]},{id:'azure-b',name:bruno.name,email:bruno.email,projects:[]},{id:'azure-d',name:dana.name,email:dana.email,projects:[]}]}));
 await writeFile(bindingsFile,JSON.stringify({schema:'people.v4-bindings.v1',bindings:[{personId:'azure-a',actorId:ana.id,tid:ana.tid,oid:ana.oid},{personId:'azure-b',actorId:bruno.id,tid:bruno.tid,oid:bruno.oid},{personId:'azure-d',actorId:dana.id,tid:dana.tid,oid:dana.oid}]}));
 await writeFile(identitiesFile,JSON.stringify(identities));
 await writeFile(dataFile,JSON.stringify({revision:1,areas:[{id:'product',name:'Producto',active:true},{id:'qa',name:'QA',active:true},{id:'backend',name:'Backend',active:true},{id:'legacy',name:'Legado',active:false}],people:[
  {id:'azure-a',areas:['product','qa','legacy'],primaryAreaId:'product',responsibilities:[],enabled:true,notes:''},
  {id:'azure-b',areas:['qa'],primaryAreaId:'qa',responsibilities:[],enabled:true,notes:''}
 ],history:[]}));
 await mkdir(directoryDir);const projectedFile=path.join(directoryDir,'team-directory.json');
 await writeFile(projectedFile,JSON.stringify({schema:'onboarding.v4.team-directory.v1',revision:1,areas:[{id:'backend',name:'Backend'},{id:'legacy',name:'Legado',active:false},{id:'product',name:'Producto'},{id:'qa',name:'QA'}],memberships:[{actorId:'actor-a',primaryAreaId:'product',areaIds:['legacy','product','qa']},{actorId:'actor-b',primaryAreaId:'qa',areaIds:['qa']}]}));
 const people=createPeopleServer({dataFile,directoryFile,users:[],sessionSecret:secret,v4Directory:{directoryDir,bindingsFile,identitiesFile}});
 const v4=createV4Server({dataDir:path.join(dir,'v4-data'),users:identities,sessionSecret:secret,teamDirectory:new TeamDirectory({filePath:projectedFile})});
 const server=http.createServer((req,res)=>(req.url.startsWith('/dashboard/people')||req.url.startsWith('/dashboard/equipo')?people:v4).emit('request',req,res));
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const origin=`http://127.0.0.1:${server.address().port}`,base=origin+'/dashboard/onboarding-v4';
 const cookieValue=who=>{const claims=Buffer.from(JSON.stringify({tid:who.tid,oid:who.oid,name:who.name,email:who.email,exp:Math.floor(Date.now()/1000)+600})).toString('base64url');return claims+'.'+createHmac('sha256',secret).update(claims).digest('base64url');};
 const peopleState=async()=>JSON.parse(await readFile(dataFile,'utf8'));
 const browser=spawn(chromePath(),['--headless=new','--no-sandbox','--disable-gpu','--disable-dev-shm-usage','--no-first-run',`--user-data-dir=${path.join(dir,'profile')}`,'--remote-debugging-pipe'],{stdio:['ignore','ignore','ignore','pipe','pipe']});
 let sequence=0,buffer='';const pending=new Map(),exceptions=[];
 browser.stdio[4].on('data',chunk=>{buffer+=chunk;let end;while((end=buffer.indexOf('\0'))>=0){const response=JSON.parse(buffer.slice(0,end));buffer=buffer.slice(end+1);if(response.method==='Runtime.exceptionThrown')exceptions.push(response.params.exceptionDetails);pending.get(response.id)?.(response);pending.delete(response.id);}});
 const cdp=async(method,params={},sessionId)=>{const id=++sequence,promise=new Promise(resolve=>pending.set(id,resolve));browser.stdio[3].write(JSON.stringify({id,method,params,sessionId})+'\0');const response=await promise;if(response.error)throw Error(JSON.stringify(response.error));return response.result;};
 const attach=async()=>{
  const {targetId}=await cdp('Target.createTarget',{url:'about:blank'}),{sessionId}=await cdp('Target.attachToTarget',{targetId,flatten:true});
  await cdp('Runtime.enable',{},sessionId);await cdp('Page.enable',{},sessionId);
  const evaluate=async expression=>{const r=await cdp('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true},sessionId);if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result?.value;};
  const wait=async(expression,message=expression)=>{for(let i=0;i<200;i++){if(await evaluate(expression))return;await new Promise(r=>setTimeout(r,40));}throw Error(`Browser wait: ${message}\n`+await evaluate('document.body.innerText'));};
  const click=selector=>evaluate(`(()=>{const el=document.querySelector(${JSON.stringify(selector)});if(!el)throw Error('Missing '+${JSON.stringify(selector)});el.click();})()`);
  return {sessionId,evaluate,wait,click};
 };
 const evidence=process.env.V4_MY_AREAS_EVIDENCE_DIR||path.join(dir,'evidence');
 const capture=async(tab,name,width,height,mobile=false)=>{
  await cdp('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile},tab.sessionId);
  await tab.evaluate('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');
  assert.equal(await tab.evaluate('document.documentElement.scrollWidth'),width,`${name}: no horizontal overflow`);
  await mkdir(evidence,{recursive:true});
  const shot=await cdp('Page.captureScreenshot',{format:'png'},tab.sessionId);await writeFile(path.join(evidence,name),Buffer.from(shot.data,'base64'));
 };
 const setCookie=(who,sessionId)=>cdp('Network.setCookie',{name:'ma_ct_session',value:cookieValue(who),url:origin,path:'/dashboard'},sessionId);
 try{
  // --- Ana: primera sesión → confirma las áreas que coordinación le asignó (plan a) ---
  let tab=await attach();
  await setCookie(ana,tab.sessionId);
  await cdp('Page.navigate',{url:base},tab.sessionId);
  await tab.wait(`document.querySelector('#modal')?.open && document.querySelector('#modal').innerText.includes('Bienvenido')`,'wizard visible');
  assert.equal(await tab.evaluate(`document.querySelector('#modal').innerText.includes('Legado')`),false,'archived area hidden');
  assert.equal(await tab.evaluate(`document.querySelector('#modal').innerText.includes('Backend')`),false,'unassigned area never offered');
  assert.equal(await tab.evaluate(`document.querySelector('input[name="areas"][value="product"]').checked && document.querySelector('input[name="areas"][value="qa"]').checked`),true,'assigned areas preloaded');
  // Teclado (AC-10): el foco entra al diálogo y Tab recorre sus controles sin salir de él.
  await tab.wait(`document.querySelector('#modal').contains(document.activeElement)`,'focus inside wizard');
  // TRUST 5 (obs. 4): el foco inicial cae en la primera área, no en "×".
  await tab.wait(`document.activeElement?.matches('input[name="areas"]')`,'initial focus on first area');
  for(let i=0;i<6;i++){await cdp('Input.dispatchKeyEvent',{type:'keyDown',key:'Tab',code:'Tab',windowsVirtualKeyCode:9},tab.sessionId);await cdp('Input.dispatchKeyEvent',{type:'keyUp',key:'Tab',code:'Tab',windowsVirtualKeyCode:9},tab.sessionId);{const where=await tab.evaluate(`(()=>{const a=document.activeElement;return a===document.body||!a?"body":document.querySelector("#modal").contains(a)?"modal":a.tagName+"#"+a.id+"."+a.className})()`);assert.ok(["modal","body"].includes(where),`tab ${i} reached background: ${where}`);}}
  await capture(tab,'my-areas-wizard-desktop.png',1440,1000);
  // Dos áreas: se muestra la principal; quitar una la oculta; volver a marcarla la muestra.
  await tab.wait(`document.querySelector('[data-myareas-primary]').hidden===false`,'primary selector with two areas');
  await tab.click('input[name="areas"][value="qa"]');
  await tab.wait(`document.querySelector('[data-myareas-primary]').hidden===true`,'single area hides primary');
  // Ninguna área: error, no se guarda.
  await tab.click('input[name="areas"][value="product"]');
  await tab.evaluate(`document.querySelector('[data-myareas-form]').requestSubmit()`);
  await tab.wait(`!document.querySelector('[data-myareas-error]').hidden`,'empty selection error');
  await tab.click('input[name="areas"][value="product"]');await tab.click('input[name="areas"][value="qa"]');
  await tab.wait(`document.querySelector('[data-myareas-primary]').hidden===false`,'primary selector appears');
  await tab.click('input[name="primary"][value="qa"]');
  await tab.evaluate(`document.querySelector('[data-myareas-form]').requestSubmit()`);
  await tab.wait(`!document.querySelector('#modal').open`,'wizard saved and closed');
  let state=await peopleState();
  let person=state.people.find(p=>p.id==='azure-a');
  assert.deepEqual(person.areas,['product','qa']);assert.equal(person.primaryAreaId,'qa');assert.equal(person.onboarding.status,'completado');
  const projected=JSON.parse(await readFile(projectedFile,'utf8'));
  assert.deepEqual(projected.memberships.find(m=>m.actorId===ana.id),{actorId:ana.id,primaryAreaId:'qa',areaIds:['product','qa']});
  // --- Menú de identidad: Mis áreas precargado + Cerrar sesión (ESC-04, AC-11) ---
  await tab.wait(`!!document.querySelector('.identity-toggle')`,'identity menu button');
  await tab.click('.identity-toggle');
  await tab.wait(`document.querySelector('[data-myareas-menu]').hidden===false`,'menu opens');
  // TRUST 5 (obs. 4): flechas recorren las opciones y Escape cierra devolviendo el foco al botón.
  const key=async(k,code,vk)=>{await cdp('Input.dispatchKeyEvent',{type:'keyDown',key:k,code,windowsVirtualKeyCode:vk},tab.sessionId);await cdp('Input.dispatchKeyEvent',{type:'keyUp',key:k,code,windowsVirtualKeyCode:vk},tab.sessionId);};
  await tab.wait(`document.activeElement?.dataset.myareas==='edit'`,'menu focuses first item');
  await key('ArrowDown','ArrowDown',40);
  await tab.wait(`document.activeElement?.dataset.myareas==='logout'`,'ArrowDown moves to logout');
  await key('Escape','Escape',27);
  await tab.wait(`document.querySelector('[data-myareas-menu]').hidden===true && document.activeElement?.classList.contains('identity-toggle')`,'Escape closes menu and restores focus');
  await tab.click('.identity-toggle');
  await tab.wait(`document.querySelector('[data-myareas-menu]').hidden===false`,'menu reopens after Escape');
  assert.ok(await tab.evaluate(`document.querySelector('[data-myareas-menu]').innerText.includes('ana.prueba@example.invalid')`),'menu shows email');
  assert.ok(await tab.evaluate(`document.querySelector('[data-myareas="logout"]')!==null`),'logout present');
  await capture(tab,'my-areas-menu-desktop.png',1440,1000);
  await capture(tab,'my-areas-menu-mobile.png',390,844,true);
  // Bug encontrado en UAT: a 390px el bloque de identidad quedaba oculto y Mis áreas / Cerrar sesión eran inalcanzables.
  const visible=selector=>tab.evaluate(`(()=>{const el=document.querySelector(${JSON.stringify(selector)});if(!el)return false;const r=el.getBoundingClientRect();return r.width>0&&r.height>0&&r.right<=innerWidth&&r.bottom<=innerHeight;})()`);
  assert.equal(await visible('.identity-toggle'),true,'identity toggle reachable at 390px');
  assert.equal(await visible('[data-myareas="edit"]'),true,'Mis áreas reachable at 390px');
  assert.equal(await visible('[data-myareas="logout"]'),true,'Cerrar sesión reachable at 390px');
  await tab.click('.identity-toggle');await tab.wait(`document.querySelector('[data-myareas-menu]').hidden===true`,'menu closes');
  await capture(tab,'my-areas-identity-mobile.png',390,844,true);
  await tab.click('.identity-toggle');await tab.wait(`document.querySelector('[data-myareas-menu]').hidden===false`,'menu reopens');
  await cdp('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:1,mobile:false},tab.sessionId);
  await tab.click('[data-myareas="edit"]');
  await tab.wait(`document.querySelector('#modal')?.open && document.querySelector('#modal').innerText.includes('Mis áreas')`,'editor opens');
  assert.equal(await tab.evaluate(`document.querySelector('input[name="areas"][value="product"]').checked`),true,'preloaded product');
  assert.equal(await tab.evaluate(`document.querySelector('input[name="areas"][value="qa"]').checked`),true,'preloaded qa');
  await tab.click('input[name="areas"][value="qa"]');
  await tab.evaluate(`document.querySelector('[data-myareas-form]').requestSubmit()`);
  await tab.wait(`!document.querySelector('#modal').open`,'editor saved');
  person=(await peopleState()).people.find(p=>p.id==='azure-a');
  assert.deepEqual(person.areas,['product']);assert.equal(person.primaryAreaId,'product');
  // Quitar es definitivo para el autoservicio: el editor ya no ofrece QA (volver a agregarla es de coordinación).
  await tab.click('.identity-toggle');await tab.wait(`document.querySelector('[data-myareas-menu]').hidden===false`,'menu for re-add check');
  await tab.click('[data-myareas="edit"]');
  await tab.wait(`document.querySelector('#modal')?.open && document.querySelector('#modal').innerText.includes('Mis áreas')`,'editor reopens');
  assert.equal(await tab.evaluate(`!!document.querySelector('input[name="areas"][value="qa"]')`),false,'removed area not re-addable');
  assert.ok(await tab.evaluate(`document.querySelector('#modal').innerText.includes('pide a coordinación')`),'explains how to add');
  await tab.click('[data-myareas="close"]');
  // Logout devuelve la URL corporativa en modo sso.
  const logout=await tab.evaluate(`fetch(${JSON.stringify(base+'/api/logout')},{method:'POST',credentials:'same-origin'}).then(r=>r.json())`);
  assert.equal(logout.logoutUrl,'/dashboard/auth/logout');
  // Recarga: completado → sin modal (AC-04).
  await cdp('Page.navigate',{url:base},tab.sessionId);
  await tab.wait(`!!document.querySelector('.identity-toggle')`,'reloaded');
  await tab.evaluate('new Promise(r=>setTimeout(r,500))');
  assert.equal(await tab.evaluate(`document.querySelector('#modal').open===true`),false,'no wizard after completion');
  // --- Bruno: "Ahora no" persiste y reaparece solo en sesión nueva (ESC-03) ---
  tab=await attach();
  await setCookie(bruno,tab.sessionId);
  await cdp('Page.navigate',{url:base},tab.sessionId);
  await tab.wait(`document.querySelector('#modal')?.open && document.querySelector('#modal').innerText.includes('Bienvenido')`,'bruno wizard');
  await tab.click('[data-myareas="defer"]');
  await tab.wait(`!document.querySelector('#modal').open`,'deferred');
  person=(await peopleState()).people.find(p=>p.id==='azure-b');
  assert.equal(person.onboarding.status,'pospuesto');
  await cdp('Page.navigate',{url:base},tab.sessionId);
  await tab.wait(`!!document.querySelector('.identity-toggle')`,'bruno reloaded');
  await tab.evaluate('new Promise(r=>setTimeout(r,500))');
  assert.equal(await tab.evaluate(`document.querySelector('#modal').open===true`),false,'no wizard in same session after defer');
  const freshTab=await attach();
  await setCookie(bruno,freshTab.sessionId);
  await cdp('Page.navigate',{url:base},freshTab.sessionId);
  await freshTab.wait(`document.querySelector('#modal')?.open && document.querySelector('#modal').innerText.includes('Bienvenido')`,'wizard reappears in new session');
  await capture(freshTab,'my-areas-wizard-mobile.png',390,844,true);
  // --- Carla: sin binding → aviso informativo (FA-02, AC-06 visual) ---
  const carlaTab=await attach();
  await setCookie(carla,carlaTab.sessionId);
  await cdp('Page.navigate',{url:base},carlaTab.sessionId);
  await carlaTab.wait(`document.querySelector('#modal')?.open && document.querySelector('#modal').innerText.includes('no está vinculado')`,'unlinked notice');
  await carlaTab.click('[data-myareas="close"]');
  // --- Dana: vinculada pero sin áreas asignadas → aviso, sin selector ---
  const danaTab=await attach();
  await setCookie(dana,danaTab.sessionId);
  await cdp('Page.navigate',{url:base},danaTab.sessionId);
  await danaTab.wait(`document.querySelector('#modal')?.open && document.querySelector('#modal').innerText.includes('no tienes áreas asignadas')`,'unassigned notice');
  assert.equal(await danaTab.evaluate(`!!document.querySelector('#modal input[name="areas"]')`),false,'no selector without assigned areas');
  await danaTab.click('[data-myareas="close"]');
  assert.equal((await peopleState()).people.find(p=>p.id==='azure-d'),undefined,'no phantom record');
  assert.deepEqual(exceptions.map(x=>x.text),[]);
 }finally{
  browser.kill('SIGTERM');await new Promise(r=>browser.exitCode!==null?r():browser.once('exit',r));
  await new Promise(r=>server.close(r));
  await rm(dir,{recursive:true,force:true,maxRetries:5,retryDelay:100});
 }
});
