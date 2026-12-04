// Verifica el manual dinámico de «Mis áreas» en Chrome real (sin red).
// Uso: node work/features/2026-12-01-onboarding-v4-mis-areas-manual/validate-manual.mjs
import {spawn,spawnSync} from 'node:child_process';
import {existsSync} from 'node:fs';
import {mkdtemp,rm,mkdir,writeFile,access} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';

const feature=path.dirname(fileURLToPath(import.meta.url));
const root=path.resolve(feature,'../../..');
const manual=path.join(root,'docs/onboarding-v4/wiki/mis-areas-manual.html');
await access(manual).catch(()=>{throw Error('RED: no existe docs/onboarding-v4/wiki/mis-areas-manual.html');});
const chrome=[process.env.CHROME_BIN,'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/usr/bin/chromium','/usr/bin/google-chrome'].filter(Boolean).find(existsSync)||spawnSync('which',['chromium'],{encoding:'utf8'}).stdout.trim();
const profile=await mkdtemp(path.join(tmpdir(),'mis-areas-manual-'));
const browser=spawn(chrome,['--headless=new','--no-sandbox','--disable-gpu','--no-first-run','--disable-background-networking',`--user-data-dir=${profile}`,'--remote-debugging-pipe'],{stdio:['ignore','ignore','ignore','pipe','pipe']});
let seq=0,buffer='';const pending=new Map(),errors=[],requests=[];
browser.stdio[4].on('data',c=>{buffer+=c;let i;while((i=buffer.indexOf('\0'))>=0){const m=JSON.parse(buffer.slice(0,i));buffer=buffer.slice(i+1);if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);if(m.method==='Runtime.consoleAPICalled'&&m.params.type==='error')errors.push(JSON.stringify(m.params.args));if(m.method==='Network.requestWillBeSent')requests.push(m.params.request.url);pending.get(m.id)?.(m);pending.delete(m.id);}});
const cdp=async(method,params={},sessionId)=>{const id=++seq,p=new Promise(r=>pending.set(id,r));browser.stdio[3].write(JSON.stringify({id,method,params,sessionId})+'\0');const r=await p;if(r.error)throw Error(JSON.stringify(r.error));return r.result;};
const results=[];const check=(name,ok,detail='')=>{results.push({name,ok,detail});assert.ok(ok,`${name} ${detail}`);};
try{
 const {targetId}=await cdp('Target.createTarget',{url:'about:blank'}),{sessionId}=await cdp('Target.attachToTarget',{targetId,flatten:true});
 await cdp('Runtime.enable',{},sessionId);await cdp('Page.enable',{},sessionId);await cdp('Network.enable',{},sessionId);
 const ev=async expr=>{const r=await cdp('Runtime.evaluate',{expression:expr,awaitPromise:true,returnByValue:true},sessionId);if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result?.value;};
 const wait=async(expr,msg)=>{for(let i=0;i<150;i++){if(await ev(expr))return;await new Promise(r=>setTimeout(r,40));}throw Error('wait: '+msg);};
 const view=async(width,height,mobile=false)=>{await cdp('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile},sessionId);await ev('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');};
 await view(1440,1000);
 await cdp('Page.navigate',{url:pathToFileURL(manual).href},sessionId);
 await wait(`document.readyState==='complete' && !!document.querySelector('[data-sim]')`,'manual loaded');
 check('título',await ev(`document.title.includes('Mis áreas')`));
 check('secciones de equipo y técnicas',await ev(`document.querySelectorAll('section[data-audience="equipo"]').length>=4 && document.querySelectorAll('section[data-audience="tecnico"]').length>=2`));
 check('imágenes cargadas',await ev(`[...document.images].length>=4 && [...document.images].every(i=>i.complete&&i.naturalWidth>0)`));
 check('sin recursos externos',requests.every(u=>u.startsWith('file:')||u.startsWith('data:')||u==='about:blank'),requests.filter(u=>!u.startsWith('file:')&&!u.startsWith('data:')).join(','));
 // Simulador: mismas reglas que public/onboarding-v4/my-areas.js
 const sim=action=>ev(`(()=>{${action}})()`);
 // v4: el selector parte de tus áreas y cualquier área activa se puede agregar con «Configurar áreas».
 check('sim: asignadas precargadas',await ev(`document.querySelector('[data-sim-area="product"]').getAttribute('aria-pressed')==='true' && document.querySelector('[data-sim-area="qa"]').getAttribute('aria-pressed')==='true'`));
 check('sim: varias muestran principal',await ev(`document.querySelector('[data-sim-primary]').hidden===false`));
 check('sim: cualquier área activa seleccionable',await ev(`document.querySelector('[data-sim-area="backend"]')?.disabled===false`));
 await sim(`document.querySelector('[data-sim-area="backend"]').click()`);
 check('sim: agregar área nueva',await ev(`document.querySelector('[data-sim-area="backend"]').getAttribute('aria-pressed')==='true'`));
 await sim(`document.querySelector('[data-sim-area="backend"]').click()`);
 await sim(`document.querySelector('[data-sim-area="qa"]').click()`);
 check('sim: una área oculta principal',await ev(`document.querySelector('[data-sim-primary]').hidden===true`));
 await sim(`document.querySelector('[data-sim-area="product"]').click()`);
 await sim(`document.querySelector('[data-sim-save]').click()`);
 check('sim: cero áreas exige elegir',await ev(`document.querySelector('[data-sim-error]').textContent.includes('al menos un área')`));
 await sim(`document.querySelector('[data-sim-area="product"]').click()`);
 await sim(`document.querySelector('[data-sim-area="qa"]').click()`);
 await sim(`document.querySelector('input[name="sim-primary"][value="qa"]').click()`);
 await sim(`document.querySelector('[data-sim-save]').click()`);
 const payload=JSON.parse(await ev(`document.querySelector('[data-sim-payload]').textContent`));
 check('sim: payload del contrato',payload.type==='person.areas.self'&&payload.confirm===true&&JSON.stringify(payload.data)===JSON.stringify({areas:['product','qa'],primaryAreaId:'qa'}),JSON.stringify(payload));
 check('sim: archivada no aparece',await ev(`!document.querySelector('[data-sim-area="legacy"]')`));
 await sim(`document.querySelector('[data-sim-reset]').click()`);
 check('sim: reiniciar restaura asignadas',await ev(`document.querySelector('[data-sim-area="qa"]').getAttribute('aria-pressed')==='true'`));
 await sim(`document.querySelector('[data-sim-defer]').click()`);
 check('sim: ahora no',JSON.parse(await ev(`document.querySelector('[data-sim-payload]').textContent`)).data.defer===true);
 check('Configurar áreas explicado',await ev(`document.body.innerText.includes('Configurar áreas') && !document.body.innerText.includes('Solo coordinación puede agregarte áreas nuevas')`));
 // Demostración de Hermes
 await sim(`document.querySelector('[data-hermes-apply]').click()`);
 check('hermes: aplicar es acción humana',await ev(`document.querySelector('[data-hermes-status]').textContent.includes('Aplicada')`));
 // Filtro por audiencia
 await sim(`document.querySelector('[data-audience-filter="tecnico"]').click()`);
 check('filtro técnico',await ev(`[...document.querySelectorAll('section[data-audience="equipo"]')].every(s=>s.hidden) && [...document.querySelectorAll('section[data-audience="tecnico"]')].every(s=>!s.hidden)`));
 await sim(`document.querySelector('[data-audience-filter="todo"]').click()`);
 // Buscador
 await sim(`const q=document.querySelector('#manual-search');q.value='binding';q.dispatchEvent(new Event('input',{bubbles:true}))`);
 check('buscador filtra',await ev(`document.querySelectorAll('section[data-searchable]:not([hidden])').length>=1 && document.querySelectorAll('section[data-searchable][hidden]').length>=1 && document.querySelector('[data-search-count]').textContent.length>0`));
 await sim(`const q=document.querySelector('#manual-search');q.value='zzzz-sin-resultado';q.dispatchEvent(new Event('input',{bubbles:true}))`);
 check('buscador sin resultados',await ev(`!document.querySelector('[data-search-empty]').hidden`));
 await sim(`const q=document.querySelector('#manual-search');q.value='';q.dispatchEvent(new Event('input',{bubbles:true}))`);
 // Copiar ejemplo (sin depender del portapapeles del sistema)
 check('botones de copia',await ev(`document.querySelectorAll('[data-copy]').length>=2`));
 // Teclado: pestañas de capturas
 check('pestañas accesibles',await ev(`document.querySelectorAll('[role="tab"]').length>=2 && document.querySelectorAll('[role="tabpanel"]').length>=2`));
 const evidence=path.join(feature,'evidence');await mkdir(evidence,{recursive:true});
 await cdp('Page.captureScreenshot',{format:'png'},sessionId).then(r=>writeFile(path.join(evidence,'manual-desktop.png'),Buffer.from(r.data,'base64')));
 await view(390,844,true);
 check('390px sin desbordamiento',await ev('document.documentElement.scrollWidth')===390,String(await ev('document.documentElement.scrollWidth')));
 await ev('scrollTo(0,0)');
 await cdp('Page.captureScreenshot',{format:'png'},sessionId).then(r=>writeFile(path.join(evidence,'manual-mobile.png'),Buffer.from(r.data,'base64')));
 await ev(`document.querySelector('#simulador').scrollIntoView()`);await ev('new Promise(r=>setTimeout(r,100))');
 await cdp('Page.captureScreenshot',{format:'png'},sessionId).then(r=>writeFile(path.join(evidence,'manual-mobile-simulator.png'),Buffer.from(r.data,'base64')));
 check('sin errores de consola',errors.length===0,errors.join(' | '));
 console.log(JSON.stringify({result:'PASS',checks:results.length,results},null,1));
}finally{browser.kill('SIGTERM');await new Promise(r=>browser.exitCode!==null?r():browser.once('exit',r));await rm(profile,{recursive:true,force:true,maxRetries:5,retryDelay:100});}
