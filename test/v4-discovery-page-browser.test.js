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
 t.after(()=>rm(dir,{recursive:true,force:true}));
 const state=caseWithAzure();
 const analysis={funcional:syntheticAnalysis.funcional,calidad:syntheticAnalysis.calidad,plan:syntheticAnalysis.plan};
 const html=renderDiscoveryPage(composeDiscoveryData(state,{analysis}));
 const file=path.join(dir,'index.html');
 await writeFile(file,html);
 const browser=spawn(chromePath(),['--headless=new','--no-sandbox','--disable-gpu','--disable-dev-shm-usage','--no-first-run',`--user-data-dir=${path.join(dir,'profile')}`,'--remote-debugging-pipe'],{stdio:['ignore','ignore','ignore','pipe','pipe']});
 t.after(()=>browser.kill('SIGKILL'));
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
 assert.equal(await evaluate('document.querySelectorAll(".tab").length'),7,'7 pestañas como en enrich/sfa');
 assert.ok((await evaluate('document.getElementById("hdrTitle").textContent')).includes('Exhibición de productos'),'título del requerimiento');
 // Resumen visible con el resumen ejecutivo del análisis.
 assert.ok((await evaluate('document.getElementById("p-resumen").textContent')).includes('Resumen ejecutivo sintético'),'resumen ejecutivo en la pestaña Resumen');
 // Cada pestaña renderiza contenido al activarse (sin excepciones del script).
 for(const tab of ['bloqueantes','tareas','calidad','fases','reglas','documento']){
  await evaluate(`document.getElementById('t-${tab}').click()`);
  const text=await evaluate(`document.getElementById('p-${tab}').textContent`);
  assert.ok(text.trim().length>40,'pestaña con contenido: '+tab);
 }
 assert.ok((await evaluate('document.getElementById("p-calidad").textContent')).includes('ESC-01'),'escenarios en Criterios y pruebas');
 assert.ok((await evaluate('document.getElementById("p-tareas").textContent')).includes('Badge de exhibición en Home'),'WBS propuesto en Tareas');
 assert.ok((await evaluate('document.getElementById("p-documento").textContent')).includes('Especificación Funcional'),'documento de requerimientos');
 assert.deepEqual(exceptions,[],'sin excepciones de script en la página');
});
