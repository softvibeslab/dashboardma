import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn,spawnSync} from 'node:child_process';
import {mkdtemp,rm,mkdir,writeFile} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {createV4Server} from '../src/onboarding-v4/server.js';
import {users as baseUsers} from '../test-support/v4-fixture.js';

function chromePath(){
 const choices=[process.env.V4_BROWSER_PATH,process.env.CHROME_BIN,'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/usr/bin/chromium','/usr/bin/chromium-browser','/usr/bin/google-chrome'].filter(Boolean);
 for(const candidate of choices)if(existsSync(candidate))return candidate;
 const found=spawnSync('which',['chromium'],{encoding:'utf8'});if(found.status===0)return found.stdout.trim();
 throw Error('Chrome/Chromium is required for the V4 browser gate; set V4_BROWSER_PATH.');
}
// Historia: work/stories/2026-12-02-onboarding-v4-editar-eliminar.md — ESC-01, 02, 03, 06, 07, 08 en navegador real.
const users=baseUsers.map(u=>({...u,token:`synthetic-editdel-${u.id}-token-2026`}));
const extractor={async available(){return {available:true,extractor:{id:'synthetic',version:'1',configHash:'a'.repeat(64)}};},async extract(){return {mediaType:'text/plain',status:'ready',fragments:[{text:'Contenido sintético.',locator:{kind:'lines',label:'Líneas 1–1',start:1,end:1}}],coverage:{unit:'character',discoveredUnits:20,processedUnits:20,omittedUnits:0,limitations:[]},extractor:{id:'synthetic',version:'1',configHash:'a'.repeat(64)}};}};
const contextUrlCapture={async capture(url){return {status:'captured',bytes:Buffer.from('Referencia sintética '+url),name:'reference.txt',finalUrl:url,httpStatus:200,redirectChain:[],capturedAt:'2026-12-02T00:00:00Z'};}};

test('edit/delete browser flow: rename, change link, delete source, edit title, creator-only delete, deleted link',{timeout:180000},async()=>{
 const dir=await mkdtemp(path.join(tmpdir(),'v4-editdel-browser-'));
 const server=createV4Server({authMode:'local-review',dataDir:path.join(dir,'data'),users,contextExtractor:extractor,contextUrlCapture});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const base=`http://127.0.0.1:${server.address().port}/dashboard/onboarding-v4`;
 const browser=spawn(chromePath(),['--headless=new','--no-sandbox','--disable-gpu','--disable-dev-shm-usage','--no-first-run',`--user-data-dir=${path.join(dir,'profile')}`,'--remote-debugging-pipe'],{stdio:['ignore','ignore','ignore','pipe','pipe']});
 let sequence=0,buffer='';const pending=new Map(),exceptions=[];
 browser.stdio[4].on('data',chunk=>{buffer+=chunk;let end;while((end=buffer.indexOf('\0'))>=0){const response=JSON.parse(buffer.slice(0,end));buffer=buffer.slice(end+1);if(response.method==='Runtime.exceptionThrown')exceptions.push(response.params.exceptionDetails);pending.get(response.id)?.(response);pending.delete(response.id);}});
 const cdp=async(method,params={},sessionId)=>{const id=++sequence,promise=new Promise(resolve=>pending.set(id,resolve));browser.stdio[3].write(JSON.stringify({id,method,params,sessionId})+'\0');const response=await promise;if(response.error)throw Error(JSON.stringify(response.error));return response.result;};
 const evidence=process.env.V4_EDITDEL_EVIDENCE_DIR||path.join(dir,'evidence');
 try{
  const {targetId}=await cdp('Target.createTarget',{url:'about:blank'}),{sessionId}=await cdp('Target.attachToTarget',{targetId,flatten:true});
  await cdp('Runtime.enable',{},sessionId);await cdp('Page.enable',{},sessionId);
  await cdp('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:1,mobile:false},sessionId);
  const ev=async expression=>{const r=await cdp('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true},sessionId);if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result?.value;};
  const wait=async(expression,message=expression)=>{for(let i=0;i<250;i++){if(await ev(expression))return;await new Promise(r=>setTimeout(r,40));}throw Error(`Browser wait: ${message}\n`+await ev('document.body.innerText'));};
  const click=selector=>ev(`(()=>{const el=document.querySelector(${JSON.stringify(selector)});if(!el)throw Error('Missing '+${JSON.stringify(selector)});el.click();})()`);
  const noError=async label=>assert.equal(await ev(`(()=>{const m=document.querySelector('#message');return m&&!m.hidden&&m.classList.contains('error')?m.textContent:''})()`),'',label);
  const shot=async name=>{await mkdir(evidence,{recursive:true});const r=await cdp('Page.captureScreenshot',{format:'png'},sessionId);await writeFile(path.join(evidence,name),Buffer.from(r.data,'base64'));};
  const api=(route,{method='GET',body}={})=>ev(`fetch(${JSON.stringify(base+'/api')}+${JSON.stringify(route)},{method:${JSON.stringify(method)},headers:{'content-type':'application/json'},credentials:'same-origin',${body?`body:JSON.stringify(${JSON.stringify(body)})`:''}}).then(async r=>({status:r.status,body:await r.json()}))`);
  const go=async hash=>{await ev(`setTimeout(()=>{location.hash=${JSON.stringify(hash)};location.reload();},0)`);await new Promise(r=>setTimeout(r,400));await wait(`document.readyState==='complete' && !!document.querySelector('.identity-toggle')`,'reloaded '+hash);};
  const login=async id=>{await ev(`sessionStorage.clear()`).catch(()=>{});await ev(`fetch(${JSON.stringify(base+'/api/login')},{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({token:${JSON.stringify(users.find(u=>u.id===id).token)}})})`);await cdp('Page.navigate',{url:base+'/'},sessionId);await wait(`!!document.querySelector('.identity-toggle') && !!document.querySelector('.case-row, .empty')`,'logged in '+id);};
  await cdp('Page.navigate',{url:base+'/'},sessionId);await wait('!!document.querySelector("#loginForm")','login form');
  await login('ba');
  // Datos: requerimiento de Ana (ba) con un archivo y un enlace en contexto.
  const created=await api('/cases',{method:'POST',body:{clientRequestId:crypto.randomUUID(),title:'Buscador sintético'}});
  const caseIdValue=created.body.case.id;
  const meta=async extra=>({expectedRevision:(await api(`/cases/${caseIdValue}/context`)).body.caseRevision,clientRequestId:crypto.randomUUID(),...extra});
  await ev(`(async()=>{const ctx=await fetch(${JSON.stringify(base+'/api/cases/')}+${JSON.stringify(caseIdValue)}+'/context').then(r=>r.json());const form=new FormData();form.append('metadata',JSON.stringify({expectedRevision:ctx.caseRevision,clientRequestId:crypto.randomUUID(),name:'requisitos.txt'}));form.append('file',new Blob(['Texto sintético']),'requisitos.txt');return fetch(${JSON.stringify(base+'/api/cases/')}+${JSON.stringify(caseIdValue)}+'/context/files',{method:'POST',body:form}).then(r=>r.status);})()`);
  // La extracción en curso avanza la revisión; esperar a que termine antes de agregar el enlace.
  for(let i=0;i<100;i++){const c=(await api(`/cases/${caseIdValue}/context`)).body;if(c.files?.length&&!c.jobs.some(j=>['queued','running'].includes(j.status)))break;await new Promise(r=>setTimeout(r,30));}
  let url;for(let i=0;i<10;i++){url=await api(`/cases/${caseIdValue}/context/urls`,{method:'POST',body:await meta({name:'Referencia',url:'https://example.org/doc'})});if(url.status!==409)break;}
  assert.equal(url.status,201,JSON.stringify(url.body));
  // Abrir el expediente en Contexto.
  await login('ba');await click(`[data-open="${caseIdValue}"]`);await wait(`!!document.querySelector('[data-tab="context"]')`,'case opened');
  await click('[data-tab="context"]');
  await wait(`document.querySelectorAll('[data-context-menu]').length===2`,'two sources with ⋯');
  // ESC-01: renombrar el archivo.
  const fileRow=`[data-context-file^="FILE-"]`;
  await click(`${fileRow} [data-context-menu]`);await wait(`!!document.querySelector('.context-row-menu')`,'menu open');
  await shot('editdel-source-menu.png');
  await click('.context-row-menu [data-context-rename]');await wait(`!!document.querySelector('[data-context-edit-form] input')`,'rename form');
  await ev(`(()=>{const i=document.querySelector('[data-context-edit-form] input');i.value='requisitos-v2.txt';document.querySelector('[data-context-edit-form]').requestSubmit();})()`);
  await wait(`document.querySelector(${JSON.stringify(fileRow)})?.innerText.includes('requisitos-v2.txt') && !document.querySelector('[data-context-edit-form]')`,'renamed');
  await noError('rename without error');
  // ESC-02: cambiar el enlace.
  await click(`[data-context-file^="URL-"] [data-context-menu]`);await click('.context-row-menu [data-context-change-url]');
  await wait(`!!document.querySelector('[data-context-edit-form][data-mode="url"] input')`,'url form');
  await ev(`(()=>{const i=document.querySelector('[data-context-edit-form] input');i.value='https://example.org/doc-nuevo';document.querySelector('[data-context-edit-form]').requestSubmit();})()`);
  await wait(`!document.querySelector('[data-context-edit-form]') && document.querySelectorAll('[data-context-menu]').length===2`,'link replaced');
  const ctx=(await api(`/cases/${caseIdValue}/context`)).body;
  assert.equal(ctx.urls.filter(u=>!u.deletedAt).length,1);assert.equal(ctx.urls.find(u=>!u.deletedAt).originalUrl,'https://example.org/doc-nuevo');
  // ESC-03: eliminar el archivo de V4 (con confirmación).
  await click(`${fileRow} [data-context-menu]`);await click('.context-row-menu [data-context-delete]');
  await wait(`!!document.querySelector('[data-context-confirm-delete]')`,'delete confirmation');
  await shot('editdel-source-delete-confirm.png');
  await click('[data-context-confirm-delete]');
  // Comportamiento vigente de las escrituras de contexto: si la lectura del enlace avanzó la revisión, la interfaz recarga y pide repetir.
  for(let i=0;i<5&&await ev(`!!document.querySelector('[data-context-confirm-delete]')`);i++){await new Promise(r=>setTimeout(r,300));if(await ev(`document.body.innerText.includes('La versión cambió')&&!!document.querySelector('[data-context-confirm-delete]')`))await click('[data-context-confirm-delete]');}
  await wait(`!document.querySelector(${JSON.stringify(fileRow)}) && document.querySelectorAll('[data-context-menu]').length===1`,'file removed from list');
  await noError('delete without error');
  // ESC-06: editar título e iniciativa desde la lista.
  await login('ba');await wait(`!!document.querySelector('[data-action="case-menu"]')`,'queue with ⋯');
  await click(`[data-action="case-menu"][data-id="${caseIdValue}"]`);await wait(`document.querySelector('#modal').open && !!document.querySelector('#modal [data-action="case-delete"]')`,'creator sees delete');
  await shot('editdel-case-menu.png');
  await click('#modal [data-action="case-edit"]');await wait(`!!document.querySelector('#modal input[name="title"]')`,'edit form');
  await ev(`(()=>{const f=document.querySelector('#modal form');f.elements.title.value='Buscador renombrado';f.elements.initiative.value='Piloto sintético';f.requestSubmit();})()`);
  await wait(`!document.querySelector('#modal').open && document.querySelector('.case-list')?.innerText.includes('Buscador renombrado')`,'title updated in list');
  // ESC-08: otro editor no ve Eliminar.
  await login('dev');
  await click(`[data-action="case-menu"][data-id="${caseIdValue}"]`);await wait(`document.querySelector('#modal').open`,'dev menu');
  assert.equal(await ev(`!!document.querySelector('#modal [data-action="case-delete"]')`),false,'non-creator has no delete');
  assert.ok(await ev(`document.querySelector('#modal').innerText.includes('Solo quien creó')`));
  await click('#modal [data-action="close-modal"]');
  // ESC-07: quien lo creó elimina; el link directo avisa.
  await login('ba');
  await click(`[data-action="case-menu"][data-id="${caseIdValue}"]`);await wait(`!!document.querySelector('#modal [data-action="case-delete"]')`,'ba menu');
  await click('#modal [data-action="case-delete"]');await wait(`document.querySelector('#modal').innerText.includes('¿Eliminar')`,'delete confirm');
  await ev(`document.querySelector('#modal form').requestSubmit()`);
  await wait(`!document.querySelector('#modal').open && !document.querySelector('[data-action="case-menu"][data-id="${caseIdValue}"]')`,'case removed from list');
  await go(`#case/${caseIdValue}/context`);
  await wait(`(()=>{const m=document.querySelector('#message');return m&&!m.hidden&&m.textContent.includes('fue eliminado');})()`,'deleted notice');
  assert.ok(await ev(`location.hash.startsWith('#team')`),'back to team');
  await cdp('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true},sessionId);await ev('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');
  assert.equal(await ev('document.documentElement.scrollWidth'),390,'no overflow at 390px');
  assert.deepEqual(exceptions.map(x=>x.text),[]);
 }finally{
  browser.kill('SIGTERM');await new Promise(r=>browser.exitCode!==null?r():browser.once('exit',r));
  await server.contextFiles?.drain?.();server.closeAllConnections();await new Promise(r=>server.close(r));
  await rm(dir,{recursive:true,force:true,maxRetries:5,retryDelay:100});
 }
});
