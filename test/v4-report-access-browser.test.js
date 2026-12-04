import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {existsSync} from 'node:fs';
import {mkdir,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {reportAccessServer,people,outsiders,SECRET} from '../test-support/v4-report-access-fixture.js';
import {createHmac} from 'node:crypto';

// Feature 2026-12-04-v4-accesos-reportes · T03 (ESC-06; AC-06, AC-07, AC-09, AC-11). Chrome aislado, datos sintéticos.
test('report access page: restrict, share, revoke, responsive; link only for managers; org reader sees report without errors',{timeout:150000},async t=>{
 const f=await reportAccessServer(t);
 const base=f.origin+'/dashboard/onboarding-v4/';
 const binary=[process.env.V4_BROWSER_PATH,process.env.CHROME_BIN,'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/usr/bin/chromium','/usr/bin/google-chrome'].find(p=>p&&existsSync(p));
 assert.ok(binary,'Chrome is required; configure V4_BROWSER_PATH');
 const browser=spawn(binary,['--headless=new','--no-sandbox','--disable-gpu','--no-first-run',`--user-data-dir=${path.join(f.dir,'chrome')}`,'--remote-debugging-pipe'],{stdio:['ignore','ignore','ignore','pipe','pipe']});
 t.after(async()=>{if(browser.exitCode===null&&browser.signalCode===null){const gone=new Promise(r=>browser.once('exit',r));browser.kill('SIGKILL');await gone;}});
 let sequence=0,buffer='';const pending=new Map(),exceptions=[];
 browser.stdio[4].on('data',chunk=>{buffer+=chunk;let end;while((end=buffer.indexOf('\0'))>=0){const m=JSON.parse(buffer.slice(0,end));buffer=buffer.slice(end+1);if(m.method==='Runtime.exceptionThrown')exceptions.push(m.params.exceptionDetails);pending.get(m.id)?.(m);pending.delete(m.id);}});
 const cdp=async(method,params={},sessionId)=>{const id=++sequence,p=new Promise(r=>pending.set(id,r));browser.stdio[3].write(JSON.stringify({id,method,params,sessionId})+'\0');const m=await p;if(m.error)throw Error(JSON.stringify(m.error));return m.result;};
 const {targetId}=await cdp('Target.createTarget',{url:'about:blank'}),{sessionId}=await cdp('Target.attachToTarget',{targetId,flatten:true});
 for(const domain of ['Runtime','Page','Network'])await cdp(domain+'.enable',{},sessionId);
 const ev=async expression=>{const r=await cdp('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true},sessionId);if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result?.value;};
 const wait=async expression=>{for(let i=0;i<300;i++){if(await ev(expression))return;await new Promise(r=>setTimeout(r,30));}throw Error('Browser wait: '+expression+'\n'+String(await ev('document.body.innerText')).slice(0,1500));};
 const click=s=>ev(`document.querySelector(${JSON.stringify(s)}).click()`);
 const loginAs=async who=>{const p=people[who]||outsiders[who];const body=Buffer.from(JSON.stringify({exp:Math.floor(Date.now()/1000)+600,tid:p.tid,oid:p.oid,name:p.name,email:p.email})).toString('base64url');await cdp('Network.setCookie',{name:'ma_ct_session',value:body+'.'+createHmac('sha256',SECRET).update(body).digest('base64url'),url:f.origin,path:'/dashboard'},sessionId);};
 const go=async url=>{await cdp('Page.navigate',{url},sessionId);};

 // Sin permiso: la navegación no muestra el enlace.
 await loginAs('editor-v4');await go(base);await wait('!!document.querySelector(".identity-toggle")');
 assert.equal(await ev('!!document.querySelector("#reportAccessLink:not([hidden])")'),false,'editor sin rol no ve el enlace');
 // Coordinación: enlace visible y página del panel.
 await loginAs('coord');await go(base);await wait('!!document.querySelector("#reportAccessLink:not([hidden])")');
 assert.match(await ev('document.querySelector("#reportAccessLink").getAttribute("href")'),/\/dashboard\/onboarding-v4\/accesos-reportes$/);
 await go(base+'accesos-reportes');await wait('document.querySelectorAll("[data-report-row]").length===2');
 assert.match(await ev(`document.querySelector('[data-report-row="${f.r1.id}"] [data-access-chip]').textContent`),/Toda la organización/);
 await click(`[data-report-row="${f.r1.id}"] [data-open-report]`);await wait('!!document.querySelector("#ra-detail:not([hidden]) input[name=mode][value=restricted]")');
 // D-08: con un link activo, al elegir «Solo personas autorizadas» el panel avisa y ofrece revocarlo.
 await ev(`(()=>{const form=document.querySelector('[data-form=ra-share]');form.querySelector('[name=days]').value='5';form.requestSubmit();})()`);
 await wait('!!document.querySelector("#ra-detail [data-share][data-status=active]")');
 assert.equal(await ev('!!document.querySelector("[data-active-links-warning]:not([hidden])")'),false,'sin aviso mientras el reporte es de toda la organización');
 await click('#ra-detail input[name=mode][value=restricted]');
 await wait('!!document.querySelector("[data-active-links-warning]:not([hidden])")');
 assert.match(await ev('document.querySelector("[data-active-links-warning]").textContent'),/Hay 1 link activo/);
 await click('[data-active-links-warning] [data-revoke-all]');
 await wait('!document.querySelector("#ra-detail [data-share][data-status=active]")');
 assert.equal(await ev('document.querySelector("#ra-detail input[name=mode][value=restricted]").checked'),true,'revocar no pierde la opción elegida');
 assert.equal(await ev('!!document.querySelector("[data-active-links-warning]:not([hidden])")'),false,'sin links activos ya no hay aviso');
 // Restringir a una persona.
 await click('#ra-detail input[name=mode][value=restricted]');await wait('!!document.querySelector("#ra-people:not([hidden]) input[value=autorizada]")');
 await click('#ra-people input[value=autorizada]');await click('#ra-save');
 await wait('/Guardado/.test(document.querySelector("#ra-message").textContent)');
 await wait(`/Solo autorizados \\(1\\)/.test(document.querySelector('[data-report-row="${f.r1.id}"] [data-access-chip]').textContent)`);
 await wait('document.querySelectorAll("#ra-history li").length===1');
 assert.match(await ev('document.querySelector("#ra-history li").textContent'),/Coordinación sintética/);
 assert.equal((await f.as('org-sin-v4',f.origin+'/dashboard/enrich/3675/')).status,403,'la política se aplica de inmediato');
 // Compartir con externos y revocar.
 await ev(`(()=>{const form=document.querySelector('[data-form=ra-share]');form.querySelector('[name=days]').value='7';form.requestSubmit();})()`);
 await wait('!!document.querySelector("[data-share-created] code")');
 assert.match(await ev('document.querySelector("[data-share-created] code").textContent'),/\/dashboard\/onboarding-v4\/compartido\/[A-Za-z0-9_-]{43}$/);
 await wait('!!document.querySelector("#ra-detail [data-share][data-status=active] [data-revoke-share]")');
 await click('#ra-detail [data-share][data-status=active] [data-revoke-share]');
 await wait('!!document.querySelector("#ra-detail [data-share][data-status=revoked]")');
 // Responsive: sin desbordes en escritorio y móvil, con el detalle abierto.
 for(const [width,height,label] of [[1440,1000,'desktop'],[390,844,'mobile']]){
  await cdp('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width===390},sessionId);await new Promise(r=>setTimeout(r,150));
  assert.equal(await ev('document.documentElement.scrollWidth<=innerWidth'),true,label);
  if(process.env.V4_SCREENSHOT_DIR){await mkdir(process.env.V4_SCREENSHOT_DIR,{recursive:true});const shot=await cdp('Page.captureScreenshot',{format:'png'},sessionId);await writeFile(path.join(process.env.V4_SCREENSHOT_DIR,'report-access-'+label+'.png'),Buffer.from(shot.data,'base64'));}
 }
 await cdp('Emulation.clearDeviceMetricsOverride',{},sessionId);
 // Lector de la organización sin alta en V4: ve el reporte abierto; el tablero no rompe el script.
 await loginAs('org-sin-v4');await go(f.origin+'/dashboard/enrich/3676/');await wait('/Rutas de reparto/.test(document.body.innerText)');
 await new Promise(r=>setTimeout(r,1000));
 assert.deepEqual(exceptions,[],'sin excepciones de script');
});
