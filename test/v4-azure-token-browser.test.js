import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {existsSync} from 'node:fs';
import {mkdir,writeFile,mkdtemp} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {tokenServer,cleanup,people,sessionCookie,TOKENS} from '../test-support/v4-azure-token-fixture.js';

// Feature 2026-12-04-v4-formulario-tokens-azure · T04 (ESC-06 automatizable; AC-01, AC-03, AC-05). Chrome aislado, datos sintéticos.
test('admin creates a token link; the public page explains, validates, saves and is responsive',{timeout:150000},async t=>{
 const dir=await mkdtemp(path.join(tmpdir(),'v4-azure-token-browser-'));await cleanup(t,dir);const f=await tokenServer(t,{dir,publicOrigin:''});// El navegador envía su Origin real (servidor de prueba sin origen público fijo).
 const binary=[process.env.V4_BROWSER_PATH,process.env.CHROME_BIN,'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/usr/bin/chromium','/usr/bin/google-chrome'].find(p=>p&&existsSync(p));
 assert.ok(binary,'Chrome is required; configure V4_BROWSER_PATH');
 const browser=spawn(binary,['--headless=new','--no-sandbox','--disable-gpu','--no-first-run',`--user-data-dir=${path.join(dir,'chrome')}`,'--remote-debugging-pipe'],{stdio:['ignore','ignore','ignore','pipe','pipe']});
 t.after(async()=>{if(browser.exitCode===null&&browser.signalCode===null){const gone=new Promise(r=>browser.once('exit',r));browser.kill('SIGKILL');await gone;}});
 let sequence=0,buffer='';const pending=new Map(),exceptions=[];
 browser.stdio[4].on('data',chunk=>{buffer+=chunk;let end;while((end=buffer.indexOf('\0'))>=0){const m=JSON.parse(buffer.slice(0,end));buffer=buffer.slice(end+1);if(m.method==='Runtime.exceptionThrown')exceptions.push(m.params.exceptionDetails);pending.get(m.id)?.(m);pending.delete(m.id);}});
 const cdp=async(method,params={},sessionId)=>{const id=++sequence,p=new Promise(r=>pending.set(id,r));browser.stdio[3].write(JSON.stringify({id,method,params,sessionId})+'\0');const m=await p;if(m.error)throw Error(JSON.stringify(m.error));return m.result;};
 const {targetId}=await cdp('Target.createTarget',{url:'about:blank'}),{sessionId}=await cdp('Target.attachToTarget',{targetId,flatten:true});
 for(const domain of ['Runtime','Page','Network'])await cdp(domain+'.enable',{},sessionId);
 const ev=async expression=>{const r=await cdp('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true},sessionId);if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result?.value;};
 const wait=async expression=>{for(let i=0;i<300;i++){if(await ev(expression))return;await new Promise(r=>setTimeout(r,30));}throw Error('Browser wait: '+expression+'\n'+String(await ev('document.body.innerText')).slice(0,1500));};
 const click=s=>ev(`document.querySelector(${JSON.stringify(s)}).click()`);
 const go=async url=>{await cdp('Page.navigate',{url},sessionId);};
 const loginAs=async who=>{const [name,value]=sessionCookie(who).split(/=(.*)/s);await cdp('Network.setCookie',{name,value,url:f.origin,path:'/dashboard'},sessionId);};
 const responsive=async label=>{for(const [width,height,size] of [[1440,1000,'desktop'],[390,844,'mobile']]){
  await cdp('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width===390},sessionId);await new Promise(r=>setTimeout(r,150));
  assert.equal(await ev('document.documentElement.scrollWidth<=innerWidth'),true,`${label} ${size}`);
  if(process.env.V4_SCREENSHOT_DIR){await mkdir(process.env.V4_SCREENSHOT_DIR,{recursive:true});const shot=await cdp('Page.captureScreenshot',{format:'png'},sessionId);await writeFile(path.join(process.env.V4_SCREENSHOT_DIR,`azure-token-${label}-${size}.png`),Buffer.from(shot.data,'base64'));}
 }await cdp('Emulation.clearDeviceMetricsOverride',{},sessionId);};

 // Un editor sin allowlist no ve la sección.
 await loginAs('ba');await go(f.base+'/admin');await wait('/allowlist|personal autorizado/.test(document.body.innerText)');
 assert.equal(await ev('!!document.querySelector("#azure-admin:not([hidden])")'),false);
 // Admin: estados y creación del link.
 await loginAs('admin');await go(f.base+'/admin');await wait('!!document.querySelector("#azure-admin:not([hidden]) [data-azure-org=mobilityappsinc]")');
 assert.match(await ev('document.querySelector("[data-azure-org=mobilityappsinc]").textContent'),/Sin token/);
 assert.match(await ev('document.querySelector("[data-azure-org=mobileappsamerica]").textContent'),/Token actual.*agileNestCorp/);
 await click('#azure-link-create');await wait('!!document.querySelector("[data-token-link-created] code")');
 const url=await ev('document.querySelector("[data-token-link-created] code").textContent');
 assert.match(url,/\/dashboard\/onboarding-v4\/azure-token\/[A-Za-z0-9_-]{43}$/);
 await wait('!!document.querySelector("[data-token-link][data-status=active]")');
 assert.match(await ev('document.querySelector("[data-token-link][data-status=active]").textContent'),/Vigente hasta/);
 await responsive('admin');
 // Página pública sin sesión.
 await cdp('Network.clearBrowserCookies',{},sessionId);await go(url);
 await wait('document.querySelectorAll("[data-field]").length===2');
 assert.match(await ev('document.body.innerText'),/Personal access tokens[\s\S]*Work Items[\s\S]*Project and Team/);
 assert.equal(await ev('[...document.querySelectorAll("input[data-token]")].every(i=>i.type==="password")'),true);
 await responsive('public');
 await ev(`(()=>{const set=(id,v)=>{const i=document.querySelector('input[data-token='+id+']');i.value=v;};set('mobilityappsinc',${JSON.stringify(TOKENS.valid)});set('mobileappsamerica',${JSON.stringify(TOKENS.rejected)});document.querySelector('#token-form').requestSubmit();})()`);
 await wait('!!document.querySelector("[data-result=mobilityappsinc][data-status=connected]")');
 assert.match(await ev('document.querySelector("[data-result=mobilityappsinc]").textContent'),/Conectada: 3 proyectos/);
 assert.match(await ev('document.querySelector("[data-result=mobileappsamerica][data-status=error]").textContent'),/rechazó el token/);
 assert.equal(await ev('!document.querySelector("#token-done").hidden'),true);
 assert.equal(await ev('[...document.querySelectorAll("input[data-token]")].every(i=>i.value==="")'),true,'los campos se borran');
 assert.equal(await ev(`document.documentElement.outerHTML.includes(${JSON.stringify(TOKENS.valid)})`),false);
 // De vuelta en /admin: conectada y link usado.
 await loginAs('admin');await go(f.base+'/admin');await wait('/Conectada: 3 proyectos/.test(document.querySelector("[data-azure-org=mobilityappsinc]")?.textContent||"")');
 await wait('!!document.querySelector("[data-token-link][data-status=used]")');
 await new Promise(r=>setTimeout(r,500));
 assert.deepEqual(exceptions,[],'sin excepciones de script');
});
