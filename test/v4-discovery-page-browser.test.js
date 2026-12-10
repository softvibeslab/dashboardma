import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn,spawnSync} from 'node:child_process';
import {mkdtemp,rm,writeFile} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';

// Feature 2026-12-03-v4-reporte-descubrimiento (paridad con la plantilla de enrich/sfa):
// la página publicada renderiza sus 7 pestañas en un navegador real sin excepciones.
function chromePath(){
 const choices=[process.env.V4_BROWSER_PATH,process.env.CHROME_BIN,'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/usr/bin/chromium','/usr/bin/chromium-browser','/usr/bin/google-chrome'].filter(Boolean);
 for(const candidate of choices)if(existsSync(candidate))return candidate;
 const found=spawnSync('which',['chromium'],{encoding:'utf8'});if(found.status===0)return found.stdout.trim();
 throw Error('Chrome/Chromium is required for the V4 browser gate; set V4_BROWSER_PATH.');
}

test('published_discovery_page_renders_all_tabs_in_a_real_browser',{timeout:120000},async t=>{
 const {composeDiscoveryData,renderDiscoveryPage}=await import('../src/onboarding-v4/discovery-data.js');
 const {syntheticAnalysis,caseWithAzure}=await import('../test-support/v4-discovery-fixture.js');
 const dir=await mkdtemp(path.join(tmpdir(),'v4-discovery-page-'));
 const state=caseWithAzure();
 const analysis={funcional:syntheticAnalysis.funcional,calidad:syntheticAnalysis.calidad,plan:syntheticAnalysis.plan};
 const html=renderDiscoveryPage(composeDiscoveryData(state,{analysis}));
 const file=path.join(dir,'index.html');
 await writeFile(file,html);
 const browser=spawn(chromePath(),['--headless=new','--no-sandbox','--disable-gpu','--disable-dev-shm-usage','--no-first-run',`--user-data-dir=${path.join(dir,'profile')}`,'--remote-debugging-pipe'],{stdio:['ignore','ignore','ignore','pipe','pipe']});
 // Primero cerrar Chrome y esperar su salida; luego borrar el perfil (si no, ENOTEMPTY bajo carga y el proceso queda vivo).
 t.after(async()=>{if(browser.exitCode===null&&browser.signalCode===null){const gone=new Promise(r=>browser.once('exit',r));browser.kill('SIGKILL');await gone;}await rm(dir,{recursive:true,force:true,maxRetries:5,retryDelay:100});});
 let sequence=0,buffer='';const pending=new Map(),exceptions=[];
 browser.stdio[4].on('data',chunk=>{buffer+=chunk;let end;while((end=buffer.indexOf('\0'))>=0){const response=JSON.parse(buffer.slice(0,end));buffer=buffer.slice(end+1);if(response.method==='Runtime.exceptionThrown')exceptions.push(response.params.exceptionDetails);pending.get(response.id)?.(response);pending.delete(response.id);}});
 const cdp=async(method,params={},sessionId)=>{const id=++sequence,promise=new Promise(resolve=>pending.set(id,resolve));browser.stdio[3].write(JSON.stringify({id,method,params,sessionId})+'\0');const response=await promise;if(response.error)throw Error(JSON.stringify(response.error));return response.result;};
 const {targetId}=await cdp('Target.createTarget',{url:'about:blank'});
 const {sessionId}=await cdp('Target.attachToTarget',{targetId,flatten:true});
 await cdp('Runtime.enable',{},sessionId);
 await cdp('Page.enable',{},sessionId);
 await cdp('Page.navigate',{url:'file://'+file},sessionId);
 const evaluate=async expr=>{
  const {result,exceptionDetails}=await cdp('Runtime.evaluate',{expression:expr,returnByValue:true,awaitPromise:true},sessionId);
  assert.ok(!exceptionDetails,JSON.stringify(exceptionDetails??''));
  return result.value;
 };
 for(let i=0;i<200;i++){if(await evaluate('document.querySelectorAll(".tab").length'))break;await new Promise(r=>setTimeout(r,25));}
 assert.equal(await evaluate('document.querySelectorAll(".tab").length'),8,'7 pestañas de enrich/sfa más Estimación');
 assert.ok((await evaluate('document.getElementById("hdrTitle").textContent')).includes('Exhibición de productos'),'título del requerimiento');
 // Resumen visible con el resumen ejecutivo del análisis.
 assert.ok((await evaluate('document.getElementById("p-resumen").textContent')).includes('Resumen ejecutivo sintético'),'resumen ejecutivo en la pestaña Resumen');
 // Cada pestaña renderiza contenido al activarse (sin excepciones del script).
 for(const tab of ['bloqueantes','tareas','calidad','fases','estimacion','reglas','documento']){
  await evaluate(`document.getElementById('t-${tab}').click()`);
  const text=await evaluate(`document.getElementById('p-${tab}').textContent`);
  assert.ok(text.trim().length>40,'pestaña con contenido: '+tab);
 }
 assert.ok((await evaluate('document.getElementById("p-calidad").textContent')).includes('ESC-01'),'escenarios en Criterios y pruebas');
 assert.ok((await evaluate('document.getElementById("p-tareas").textContent')).includes('Badge de exhibición en Home'),'WBS propuesto en Tareas');
 assert.ok((await evaluate('document.getElementById("p-documento").textContent')).includes('Especificación Funcional'),'documento de requerimientos');
 assert.equal(await evaluate('document.getElementById("enrichAsk").hidden'),false,'botón flotante visible');
 await evaluate(`document.getElementById('enrichAsk').click()`);
 assert.equal(await evaluate('document.getElementById("enrichChat").hidden'),false,'el chat se abre');
 await evaluate(`document.querySelector('[data-enrich-form] input').value='en que semana termina'; document.querySelector('[data-enrich-form]').requestSubmit()`);
 const chat=await evaluate('document.querySelector("[data-enrich-log]").textContent');
 assert.match(chat,/pendiente/i,'el chat no inventa calendario');
 assert.doesNotMatch(chat,/20\\d\\d-\\d\\d-\\d\\d/);
 assert.deepEqual(exceptions,[],'sin excepciones de script en la página');
});

// Feature 2026-12-04-v4-reporte-cliente-y-progreso (ADR-013): la copia del cliente muestra solo
// 5 pestañas, sin personas, horas ni tablero; la interna activa el tablero de responsables.
async function openPage(t,html){
 const dir=await mkdtemp(path.join(tmpdir(),'v4-discovery-page-'));
 const file=path.join(dir,'index.html');await writeFile(file,html);
 const browser=spawn(chromePath(),['--headless=new','--no-sandbox','--disable-gpu','--disable-dev-shm-usage','--no-first-run',`--user-data-dir=${path.join(dir,'profile')}`,'--remote-debugging-pipe'],{stdio:['ignore','ignore','ignore','pipe','pipe']});
 // Primero cerrar Chrome y esperar su salida; luego borrar el perfil (si no, ENOTEMPTY bajo carga y el proceso queda vivo).
 t.after(async()=>{if(browser.exitCode===null&&browser.signalCode===null){const gone=new Promise(r=>browser.once('exit',r));browser.kill('SIGKILL');await gone;}await rm(dir,{recursive:true,force:true,maxRetries:5,retryDelay:100});});
 let sequence=0,buffer='';const pending=new Map(),exceptions=[];
 browser.stdio[4].on('data',chunk=>{buffer+=chunk;let end;while((end=buffer.indexOf('\0'))>=0){const response=JSON.parse(buffer.slice(0,end));buffer=buffer.slice(end+1);if(response.method==='Runtime.exceptionThrown')exceptions.push(response.params.exceptionDetails);pending.get(response.id)?.(response);pending.delete(response.id);}});
 const cdp=async(method,params={},sessionId)=>{const id=++sequence,promise=new Promise(resolve=>pending.set(id,resolve));browser.stdio[3].write(JSON.stringify({id,method,params,sessionId})+'\0');const response=await promise;if(response.error)throw Error(JSON.stringify(response.error));return response.result;};
 const {targetId}=await cdp('Target.createTarget',{url:'about:blank'});
 const {sessionId}=await cdp('Target.attachToTarget',{targetId,flatten:true});
 await cdp('Runtime.enable',{},sessionId);await cdp('Page.enable',{},sessionId);
 await cdp('Page.navigate',{url:'file://'+file},sessionId);
 const evaluate=async expr=>{const {result,exceptionDetails}=await cdp('Runtime.evaluate',{expression:expr,returnByValue:true,awaitPromise:true},sessionId);assert.ok(!exceptionDetails,JSON.stringify(exceptionDetails??''));return result.value;};
 for(let i=0;i<200;i++){if(await evaluate('document.querySelectorAll(".tab").length'))break;await new Promise(r=>setTimeout(r,25));}
 return {evaluate,exceptions};
}

test('client_page_renders_five_tabs_without_people_or_hours',{timeout:120000},async t=>{
 const {composeDiscoveryData,renderDiscoveryPage,clientDiscoveryData}=await import('../src/onboarding-v4/discovery-data.js');
 const {syntheticAnalysis,caseWithAzure}=await import('../test-support/v4-discovery-fixture.js');
 const data=composeDiscoveryData(caseWithAzure(),{analysis:{...syntheticAnalysis}});
 data.board={id:'azure-3675',api:'/dashboard/onboarding-v4/api/assignment-boards/azure-3675'};
 const client=clientDiscoveryData(data,{createdAt:'2026-12-04T10:00:00.000Z',expiresAt:'2026-12-18T10:00:00.000Z'});
 const {evaluate,exceptions}=await openPage(t,renderDiscoveryPage(client));
 assert.deepEqual(await evaluate('[...document.querySelectorAll(".tab")].map(x=>x.id)'),['t-resumen','t-tareas','t-calidad','t-fases','t-documento'],'5 pestañas para el cliente');
 for(const id of ['p-bloqueantes','p-reglas','p-estimacion','enrichAsk'])assert.equal(await evaluate(`document.getElementById('${id}')`),null,'panel interno eliminado: '+id);
 const banner=await evaluate('document.querySelector("[data-client-banner]")?.textContent||""');
 assert.match(banner,/Versión para el cliente/);assert.match(banner,/18\/12\/2026|2026-12-18/);
 for(const tab of ['tareas','calidad','fases','documento']){await evaluate(`document.getElementById('t-${tab}').click()`);assert.ok((await evaluate(`document.getElementById('p-${tab}').textContent`)).trim().length>40,'contenido: '+tab);}
 const tareas=await evaluate('document.getElementById("p-tareas").textContent');
 assert.ok(tareas.includes('Badge de exhibición en Home'),'WBS visible');
 assert.doesNotMatch(tareas,/Responsables por área|Persona|No disponible|Horas/,'sin personas, tablero ni horas');
 assert.equal(await evaluate('document.querySelectorAll("[data-board-status],[data-wbs-person],[data-board-areas]").length'),0);
 const resumen=await evaluate('document.getElementById("p-resumen").textContent');
 assert.doesNotMatch(resumen,/verify-story|Preguntas bloqueantes|con persona|Horas planeadas|Ruta del/,'Resumen sin tarjetas internas');
 assert.ok(resumen.includes('Resumen ejecutivo sintético'));
 assert.deepEqual(exceptions,[],'sin excepciones de script');
});

test('internal_page_turns_on_assignment_board_when_published_with_board',{timeout:120000},async t=>{
 const {composeDiscoveryData,renderDiscoveryPage}=await import('../src/onboarding-v4/discovery-data.js');
 const {syntheticAnalysis,caseWithAzure}=await import('../test-support/v4-discovery-fixture.js');
 const data=composeDiscoveryData(caseWithAzure(),{analysis:{...syntheticAnalysis}});
 data.board={id:'azure-3675',api:'/dashboard/onboarding-v4/api/assignment-boards/azure-3675'};
 const {evaluate,exceptions}=await openPage(t,renderDiscoveryPage(data));
 assert.equal(await evaluate('document.querySelectorAll(".tab").length'),8);
 assert.equal(await evaluate('document.querySelector("[data-client-banner]")'),null,'sin banda de cliente en la página interna');
 await evaluate(`document.getElementById('t-tareas').click()`);
 // Desde file:// la API no responde: el tablero queda «No disponible» con «Reintentar», sin romper la página.
 for(let i=0;i<100&&!(await evaluate('!!document.querySelector("#p-tareas [data-board-retry]")'));i++)await new Promise(r=>setTimeout(r,25));
 assert.equal(await evaluate('!!document.querySelector("#p-tareas [data-board-retry]")'),true,'tablero activo con estado y reintento');
 assert.deepEqual(exceptions,[]);
});

test('estimate tab lists front and back for each story',{timeout:120000},async t=>{
 const {composeDiscoveryData,renderDiscoveryPage,clientDiscoveryData}=await import('../src/onboarding-v4/discovery-data.js');
 const {syntheticAnalysis,caseWithAzure}=await import('../test-support/v4-discovery-fixture.js');
 const analysis={...syntheticAnalysis,plan:{...syntheticAnalysis.plan,stories:[{id:'HU-01',titulo:'Badge',aprobado:'Sí',front:{o:'8',m:'8',p:'8'},back:{o:'2',m:'2',p:'2'}}],steps:[{id:'back-api',hours:'2.30',dependsOn:[]},{id:'front-ui',hours:'9.20',dependsOn:['back-api']}]}};
 const data=composeDiscoveryData(caseWithAzure(),{analysis});
 const {evaluate,exceptions}=await openPage(t,renderDiscoveryPage(data));
 await evaluate(`document.getElementById('t-estimacion').click()`);
 const text=await evaluate('document.getElementById("p-estimacion").textContent');
 assert.match(text,/HU-01/);
 assert.match(text,/9\.20 h/);
 assert.match(text,/2\.30 h/);
 assert.equal(await evaluate('document.querySelector("[data-critical-path]").textContent'),'back-apifront-ui');
 await evaluate(`document.getElementById('enrichAsk').click()`);
 await evaluate(`document.querySelector('[data-enrich-form] input').value='detalle de HU-01'; document.querySelector('[data-enrich-form]').requestSubmit()`);
 assert.match(await evaluate('document.querySelector("[data-enrich-log]").textContent'),/9\.20/);
 const client=clientDiscoveryData(data,{createdAt:'2026-12-10T00:00:00.000Z',expiresAt:'2026-12-24T00:00:00.000Z'});
 const hidden=await openPage(t,renderDiscoveryPage(client));
 assert.equal(await hidden.evaluate('document.getElementById("p-estimacion")'),null);
 assert.equal(await hidden.evaluate('document.body.innerText.includes("9.20")'),false);
 assert.deepEqual(exceptions,[]);
 assert.deepEqual(hidden.exceptions,[]);
});
