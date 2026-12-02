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
test('my-areas browser flow (v4): configure own areas popup, select-on-login without areas, defer, identity menu, unlinked notice',{timeout:120000},async()=>{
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
  const visibleIn=(tab,selector)=>tab.evaluate(`(()=>{const el=document.querySelector(${JSON.stringify(selector)});if(!el)return false;const r=el.getBoundingClientRect();return r.width>0&&r.height>0&&r.right<=innerWidth&&r.bottom<=innerHeight;})()`);
  const configOpen=`document.querySelector('#myareas-config')?.open===true`;
  const configIds=tab=>tab.evaluate(`[...document.querySelectorAll('#myareas-config input[name="config-area"]')].map(i=>i.value)`);
  const mainIds=tab=>tab.evaluate(`[...document.querySelectorAll('#modal input[name="areas"]:checked')].map(i=>i.value)`);
  const key=async(tab,k,code,vk)=>{await cdp('Input.dispatchKeyEvent',{type:'keyDown',key:k,code,windowsVirtualKeyCode:vk},tab.sessionId);await cdp('Input.dispatchKeyEvent',{type:'keyUp',key:k,code,windowsVirtualKeyCode:vk},tab.sessionId);};
  // --- Ana: primera sesión con áreas → Bienvenido con «Configurar áreas» ---
  let tab=await attach();
  await setCookie(ana,tab.sessionId);
  await cdp('Page.navigate',{url:base},tab.sessionId);
  await tab.wait(`document.querySelector('#modal')?.open && document.querySelector('#modal').innerText.includes('Bienvenido')`,'wizard visible');
  assert.deepEqual(await mainIds(tab),['product','qa'],'own areas preloaded');
  assert.equal(await tab.evaluate(`document.querySelector('#modal').innerText.includes('Legado')`),false,'archived area hidden');
  assert.equal(await tab.evaluate(`!!document.querySelector('#modal [data-myareas="configure"]')`),true,'configure button present');
  // Teclado: foco inicial en la primera área y Tab nunca llega al fondo.
  await tab.wait(`document.activeElement?.matches('input[name="areas"]')`,'initial focus on first area');
  for(let i=0;i<7;i++){await key(tab,'Tab','Tab',9);const where=await tab.evaluate(`(()=>{const a=document.activeElement;return a===document.body||!a?"body":document.querySelector("#modal").contains(a)?"modal":a.tagName+"#"+a.id})()`);assert.ok(['modal','body'].includes(where),`tab ${i} reached background: ${where}`);}
  await capture(tab,'my-areas-wizard-desktop.png',1440,1000);
  // Configurar áreas: ventana con TODAS las áreas activas (no Legado), buscador y casillas.
  await tab.click('#modal [data-myareas="configure"]');
  await tab.wait(configOpen,'config popup opens');
  assert.deepEqual(await configIds(tab),['product','qa','backend'],'all active areas in popup');
  assert.equal(await tab.evaluate(`document.querySelector('#myareas-config input[value="product"]').checked && document.querySelector('#myareas-config input[value="qa"]').checked && !document.querySelector('#myareas-config input[value="backend"]').checked`),true,'current selection checked');
  await tab.wait(`document.querySelector('#myareas-config').contains(document.activeElement)`,'focus inside config popup');
  await capture(tab,'my-areas-config-desktop.png',1440,1000);
  await tab.evaluate(`(()=>{const q=document.querySelector('[data-myareas-search]');q.value='back';q.dispatchEvent(new Event('input',{bubbles:true}));})()`);
  assert.equal(await tab.evaluate(`[...document.querySelectorAll('#myareas-config [data-area-name]')].filter(r=>!r.hidden).length`),1,'search filters');
  await tab.evaluate(`(()=>{const q=document.querySelector('[data-myareas-search]');q.value='';q.dispatchEvent(new Event('input',{bubbles:true}));})()`);
  // Escape cierra solo la ventana de configuración; el modal principal sigue abierto.
  await key(tab,'Escape','Escape',27);
  await tab.wait(`!(${configOpen}) && document.querySelector('#modal').open`,'Escape closes only config');
  // Agregar Backend y quitar QA → Aplicar → el modal muestra la selección y exige principal.
  await tab.click('#modal [data-myareas="configure"]');await tab.wait(configOpen,'config reopens');
  await tab.click('#myareas-config input[value="backend"]');await tab.click('#myareas-config input[value="qa"]');
  await tab.click('#myareas-config [data-myareas="config-apply"]');
  await tab.wait(`!(${configOpen})`,'config applied');
  assert.deepEqual(await mainIds(tab),['product','backend'],'applied selection shown in main modal');
  await tab.wait(`document.querySelector('[data-myareas-primary]').hidden===false`,'primary selector with two areas');
  await tab.click('input[name="primary"][value="backend"]');
  await tab.evaluate(`document.querySelector('[data-myareas-form]').requestSubmit()`);
  await tab.wait(`!document.querySelector('#modal').open`,'wizard saved and closed');
  let person=(await peopleState()).people.find(p=>p.id==='azure-a');
  assert.deepEqual([...person.areas].sort(),['backend','product']);assert.equal(person.primaryAreaId,'backend');assert.equal(person.onboarding.status,'completado');
  const projected=JSON.parse(await readFile(projectedFile,'utf8'));
  assert.deepEqual(projected.memberships.find(m=>m.actorId===ana.id),{actorId:ana.id,primaryAreaId:'backend',areaIds:['backend','product']});
  // --- Menú de identidad (teclado, móvil) ---
  await tab.wait(`!!document.querySelector('.identity-toggle')`,'identity menu button');
  await tab.click('.identity-toggle');
  await tab.wait(`document.querySelector('[data-myareas-menu]').hidden===false`,'menu opens');
  await tab.wait(`document.activeElement?.dataset.myareas==='edit'`,'menu focuses first item');
  await key(tab,'ArrowDown','ArrowDown',40);
  await tab.wait(`document.activeElement?.dataset.myareas==='logout'`,'ArrowDown moves to logout');
  await key(tab,'Escape','Escape',27);
  await tab.wait(`document.querySelector('[data-myareas-menu]').hidden===true && document.activeElement?.classList.contains('identity-toggle')`,'Escape closes menu and restores focus');
  await tab.click('.identity-toggle');
  await tab.wait(`document.querySelector('[data-myareas-menu]').hidden===false`,'menu reopens');
  assert.ok(await tab.evaluate(`document.querySelector('[data-myareas-menu]').innerText.includes('ana.prueba@example.invalid')`),'menu shows email');
  await capture(tab,'my-areas-menu-desktop.png',1440,1000);
  await capture(tab,'my-areas-menu-mobile.png',390,844,true);
  assert.equal(await visibleIn(tab,'.identity-toggle'),true,'identity toggle reachable at 390px');
  assert.equal(await visibleIn(tab,'[data-myareas="edit"]'),true,'Mis áreas reachable at 390px');
  assert.equal(await visibleIn(tab,'[data-myareas="logout"]'),true,'Cerrar sesión reachable at 390px');
  await tab.click('.identity-toggle');await tab.wait(`document.querySelector('[data-myareas-menu]').hidden===true`,'menu closes');
  await capture(tab,'my-areas-identity-mobile.png',390,844,true);
  await cdp('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:1,mobile:false},tab.sessionId);
  // --- Mis áreas: quitar desde el modal y volver a agregar desde «Configurar áreas» ---
  await tab.click('.identity-toggle');await tab.wait(`document.querySelector('[data-myareas-menu]').hidden===false`,'menu for edit');
  await tab.click('[data-myareas="edit"]');
  await tab.wait(`document.querySelector('#modal')?.open && document.querySelector('#modal').innerText.includes('Mis áreas')`,'editor opens');
  assert.deepEqual(await mainIds(tab),['product','backend'],'editor preloaded');
  await tab.click('#modal input[name="areas"][value="backend"]');
  await tab.wait(`document.querySelector('[data-myareas-primary]').hidden===true`,'single area hides primary');
  await tab.evaluate(`document.querySelector('[data-myareas-form]').requestSubmit()`);
  await tab.wait(`!document.querySelector('#modal').open`,'editor saved');
  person=(await peopleState()).people.find(p=>p.id==='azure-a');
  assert.deepEqual(person.areas,['product']);assert.equal(person.primaryAreaId,'product');
  await tab.click('.identity-toggle');await tab.wait(`document.querySelector('[data-myareas-menu]').hidden===false`,'menu for re-add');
  await tab.click('[data-myareas="edit"]');
  await tab.wait(`document.querySelector('#modal')?.open && document.querySelector('#modal').innerText.includes('Mis áreas')`,'editor reopens');
  await tab.click('#modal [data-myareas="configure"]');await tab.wait(configOpen,'config from editor');
  await tab.click('#myareas-config input[value="qa"]');
  await tab.click('#myareas-config [data-myareas="config-apply"]');await tab.wait(`!(${configOpen})`,'applied');
  await tab.click('input[name="primary"][value="qa"]');
  await tab.evaluate(`document.querySelector('[data-myareas-form]').requestSubmit()`);
  await tab.wait(`!document.querySelector('#modal').open`,'re-add saved');
  person=(await peopleState()).people.find(p=>p.id==='azure-a');
  assert.deepEqual([...person.areas].sort(),['product','qa']);assert.equal(person.primaryAreaId,'qa');
  const logout=await tab.evaluate(`fetch(${JSON.stringify(base+'/api/logout')},{method:'POST',credentials:'same-origin'}).then(r=>r.json())`);
  assert.equal(logout.logoutUrl,'/dashboard/auth/logout');
  await cdp('Page.navigate',{url:base},tab.sessionId);
  await tab.wait(`!!document.querySelector('.identity-toggle')`,'reloaded');
  await tab.evaluate('new Promise(r=>setTimeout(r,500))');
  assert.equal(await tab.evaluate(`document.querySelector('#modal').open===true`),false,'no wizard after completion');
  // --- Bruno: "Ahora no" persiste y reaparece solo en sesión nueva ---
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
  // --- Carla: sin binding → aviso informativo ---
  const carlaTab=await attach();
  await setCookie(carla,carlaTab.sessionId);
  await cdp('Page.navigate',{url:base},carlaTab.sessionId);
  await carlaTab.wait(`document.querySelector('#modal')?.open && document.querySelector('#modal').innerText.includes('no está vinculado')`,'unlinked notice');
  await carlaTab.click('[data-myareas="close"]');
  // --- Dana: vinculada sin áreas → al iniciar sesión se abre directamente «Configurar áreas» ---
  let danaTab=await attach();
  await setCookie(dana,danaTab.sessionId);
  await cdp('Page.navigate',{url:base},danaTab.sessionId);
  await danaTab.wait(configOpen,'config popup opens on login without areas');
  assert.deepEqual(await configIds(danaTab),['product','qa','backend']);
  await capture(danaTab,'my-areas-config-mobile.png',390,844,true);
  await cdp('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:1,mobile:false},danaTab.sessionId);
  // "Ahora no" sin áreas: no escribe en Personas y no reaparece en la misma sesión.
  await danaTab.click('#myareas-config [data-myareas="config-cancel"]');await danaTab.wait(`!(${configOpen})`,'config closed');
  assert.ok(await danaTab.evaluate(`!!document.querySelector('#modal [data-myareas-empty]')`),'empty hint in main modal');
  await danaTab.click('[data-myareas="defer"]');await danaTab.wait(`!document.querySelector('#modal').open`,'dana deferred');
  assert.equal((await peopleState()).people.find(p=>p.id==='azure-d'),undefined,'no phantom record on defer');
  await cdp('Page.navigate',{url:base},danaTab.sessionId);
  await danaTab.wait(`!!document.querySelector('.identity-toggle')`,'dana reloaded');
  await danaTab.evaluate('new Promise(r=>setTimeout(r,500))');
  assert.equal(await danaTab.evaluate(configOpen),false,'no popup in same session after defer');
  danaTab=await attach();
  await setCookie(dana,danaTab.sessionId);
  await cdp('Page.navigate',{url:base},danaTab.sessionId);
  await danaTab.wait(configOpen,'popup again in new session');
  await danaTab.click('#myareas-config input[value="qa"]');
  await danaTab.click('#myareas-config [data-myareas="config-apply"]');await danaTab.wait(`!(${configOpen})`,'dana applied');
  assert.deepEqual(await mainIds(danaTab),['qa']);
  await danaTab.evaluate(`document.querySelector('[data-myareas-form]').requestSubmit()`);
  await danaTab.wait(`!document.querySelector('#modal').open`,'dana saved');
  person=(await peopleState()).people.find(p=>p.id==='azure-d');
  assert.deepEqual(person.areas,['qa']);assert.equal(person.primaryAreaId,'qa');assert.equal(person.onboarding.status,'completado');
  assert.deepEqual(exceptions.map(x=>x.text),[]);
 }finally{
  browser.kill('SIGTERM');await new Promise(r=>browser.exitCode!==null?r():browser.once('exit',r));
  await new Promise(r=>server.close(r));
  await rm(dir,{recursive:true,force:true,maxRetries:5,retryDelay:100});
 }
});
