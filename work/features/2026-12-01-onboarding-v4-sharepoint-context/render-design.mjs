import {spawn} from 'node:child_process';
import {mkdir,mkdtemp,readFile,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
const feature=path.dirname(fileURLToPath(import.meta.url));
await mkdir(path.join(feature,'evidence'),{recursive:true});
const profile=await mkdtemp(path.join(tmpdir(),'v4-sharepoint-design-'));
const chrome=spawn(process.env.CHROME_BIN||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',['--headless=new','--no-first-run','--disable-extensions','--disable-background-networking','--remote-debugging-port=0',`--user-data-dir=${profile}`,'about:blank'],{stdio:'ignore'});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let socket;
const checks=[],interactionChecks=[],captures=[],captureDimensions=[],networkRequests=[];
try{
 let port;
 for(let i=0;i<300;i++){try{port=(await readFile(path.join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0];break;}catch{await sleep(100);}}
 if(!port)throw Error('Chrome did not start');
 const tabs=await(await fetch(`http://127.0.0.1:${port}/json/list`)).json();
 socket=new WebSocket(tabs[0].webSocketDebuggerUrl);
 await new Promise((resolve,reject)=>{socket.addEventListener('open',resolve,{once:true});socket.addEventListener('error',reject,{once:true});});
 let id=0;const pending=new Map();
 socket.addEventListener('message',({data})=>{const m=JSON.parse(data);if(m.method==='Network.requestWillBeSent'&&/^https?:/.test(m.params.request.url))networkRequests.push(m.params.request.url);const p=pending.get(m.id);if(!p)return;pending.delete(m.id);clearTimeout(p.timer);m.error?p.reject(Error(JSON.stringify(m.error))):p.resolve(m.result);});
 const send=(method,params={})=>new Promise((resolve,reject)=>{const current=++id,timer=setTimeout(()=>reject(Error(method+' timed out')),20000);pending.set(current,{resolve,reject,timer});socket.send(JSON.stringify({id:current,method,params}));});
 const evaluate=async expression=>{const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value;};
 await send('Page.enable');
 await send('Network.enable');
 await send('Network.setBlockedURLs',{urls:['http://*','https://*']});
 await send('Runtime.enable');
 await send('Emulation.setDeviceMetricsOverride',{width:1440,height:1100,deviceScaleFactor:1,mobile:false});
 await send('Page.navigate',{url:pathToFileURL(path.join(feature,'design/wireframe.html')).href});
 for(let i=0;i<100;i++){if(await evaluate('document.readyState==="complete"'))break;await sleep(100);}

 const report=async failure=>{const result={generatedAt:new Date().toISOString(),scope:'Offline design prototype only',redEvidence:{check:'La actualización propia conserva su proveedor y nombre',observed:'Failed before the fix: upload update displayed the SharePoint row.',command:'node work/features/2026-12-01-onboarding-v4-sharepoint-context/render-design.mjs'},checks,interactionChecks,captures,captureDimensions,productionRequests:networkRequests.length,...(failure?{failure}:{})};await writeFile(path.join(feature,'evidence/design-validation.json'),JSON.stringify(result,null,2)+'\n');};
 const assertUI=async(name,expression)=>{const passed=Boolean(await evaluate(expression));interactionChecks.push({name,passed});if(!passed){await report(name);throw Error(name);}};
 const click=selector=>evaluate(`document.querySelector(${JSON.stringify(selector)}).click();true`);
 const show=(state,kind='sharepoint')=>evaluate(`resetDemo();showState(${JSON.stringify(state)},${JSON.stringify(kind)});scrollTo(0,0);true`);
 const shot=async(name,{modal=false,figure=false}={})=>{await evaluate('scrollTo(0,0);true');const viewport=await evaluate('({width:innerWidth,height:innerHeight})');let clip=modal?{x:0,y:0,width:viewport.width,height:viewport.height,scale:1}:{x:0,y:0,width:viewport.width,height:await evaluate('Math.ceil(document.querySelector(".compare").getBoundingClientRect().bottom+scrollY+25)'),scale:1};if(figure)clip=await evaluate('(()=>{const r=document.querySelector("img[src=\\"crud-flow.svg\\"]").getBoundingClientRect();return {x:Math.ceil(r.x),y:Math.ceil(r.y+scrollY),width:Math.floor(r.width),height:Math.floor(r.height),scale:1};})()');const r=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:true,clip});await writeFile(path.join(feature,'design',name),Buffer.from(r.data,'base64'));captures.push(name);captureDimensions.push({file:name,width:clip.width,height:clip.height});};
 const inspect=async label=>{const check=await evaluate(`({state:${JSON.stringify(label)},width:innerWidth,overflow:document.documentElement.scrollWidth>innerWidth,missingImages:[...document.images].filter(e=>!e.complete||!e.naturalWidth).length,externalResources:performance.getEntriesByType('resource').filter(e=>/^https?:/.test(e.name)).length})`);checks.push(check);if(check.overflow||check.missingImages||check.externalResources){await report(label+' layout/resources');throw Error(label+' layout/resources');}};
 try{
  for(const width of [1440,390]){
   await send('Emulation.setDeviceMetricsOverride',{width,height:1100,deviceScaleFactor:1,mobile:width===390});
   for(const state of ['form','connect','download','extract','ready','partial','denied','expired','uncertain','excluded','partialIncluded','partialExcluded','pendingExcluded']){
    await show(state);await inspect(state);
    if(state==='form')await shot(width===1440?'wireframe-desktop.png':'wireframe-mobile.png');
    if(state==='ready'&&width===1440)await shot('wireframe-in-context.png');
    if(state==='partial'&&width===390)await shot('wireframe-partial-mobile.png');
   }
   for(const kind of ['sharepoint','upload','public-url','azure']){
    await show('ready',kind==='azure'?'sharepoint':kind);
    const menu=kind==='azure'?'.azure-list .row-menu':'[data-preview=desktop] .row-menu';
    await click(menu+' summary');
    await assertUI(width+' '+kind+' menú cabe en pantalla',`(()=>{const r=document.querySelector(${JSON.stringify(menu+' .menu-pop')}).getBoundingClientRect();return r.left>=0&&r.right<=innerWidth;})()`);
    if(kind==='sharepoint')await shot(width===1440?'wireframe-actions.png':'wireframe-actions-mobile.png');
    await click(menu+' [data-crud=update]');
    await assertUI(width+' '+kind+' actualización explica su alcance',kind==='azure'?'document.querySelector("#crud-dialog").textContent.includes("no actualiza únicamente este archivo")':`document.querySelector('#crud-dialog [name=source-name]').value===sourceNames[${JSON.stringify(kind)}]`);
    if(kind==='sharepoint')await shot(width===1440?'wireframe-update.png':'wireframe-update-mobile.png',{modal:true});
    if(kind==='upload')await click('[data-demo-file]');
    await click('[data-confirm-crud]');
    await assertUI(width+' '+kind+' conserva la versión anterior',kind==='azure'?'document.querySelector("[data-azure-status]").textContent.includes("copia anterior")':`document.querySelector('[data-preview=desktop] .source-title').textContent===sourceNames[${JSON.stringify(kind)}]&&document.querySelector('[data-preview=desktop] .source-state').textContent.includes(providerLabels[${JSON.stringify(kind)}])&&document.querySelector('[data-preview=desktop]').textContent.includes('versión 1')`);
    const host=kind==='azure'?'[data-azure-status]':'[data-preview=desktop]';
    await assertUI(width+' '+kind+' permite eliminar durante actualización',`!document.querySelector(${JSON.stringify(menu+' [data-crud=delete]')}).disabled&&document.querySelector(${JSON.stringify(menu+' [data-crud=update]')}).disabled`);
    if(kind!=='azure'){
    await click(host+' [data-outcome=updatePartial]');
    await assertUI(width+' '+kind+' parcial no se activa sin confirmar',kind==='azure'?'azureOperation.state==="updatePartial"&&document.querySelector("[data-azure-status]").textContent.includes("copia anterior")':'current.version===1&&current.state==="updatePartial"');
    await click(host+' [data-review-partial]');
    await assertUI(width+' '+kind+' confirmación parcial visible','dialog.open&&dialog.textContent.includes("contenido disponible")');
    if(width===390&&kind==='sharepoint')await shot('wireframe-update-partial-mobile.png',{modal:true});
    await click('[data-close]');
    await assertUI(width+' '+kind+' cancelar parcial conserva anterior',kind==='azure'?'azureOperation.state==="updatePartial"':'current.version===1');
    await click(host+' [data-review-partial]');await click('[data-confirm-crud]');
    await assertUI(width+' '+kind+' parcial solo se activa tras confirmar',kind==='azure'?'azureOperation.state==="updatedPartial"':'current.version===2&&current.state==="updatedPartial"');
    }else await assertUI(width+' Azure no ofrece activación parcial','!document.querySelector("[data-azure-status] [data-outcome=updatePartial]")');
    await show('ready',kind==='azure'?'sharepoint':kind);await click(menu+' [data-crud=update]');if(kind==='upload')await click('[data-demo-file]');await click('[data-confirm-crud]');await click(host+' [data-outcome=updateFailed]');
    await assertUI(width+' '+kind+' fallo mantiene lectura anterior',kind==='azure'?'document.querySelector("[data-azure-status]").textContent.includes("Se conserva la copia anterior")':'current.version===1&&current.included&&document.querySelector("[data-preview=desktop]").textContent.includes("Se conserva la versión 1")');
    await inspect('updateFailed '+kind);
    await show('ready',kind==='azure'?'sharepoint':kind);await click(menu+' [data-crud=delete]');
    await assertUI(width+' '+kind+' eliminación solo V4', 'dialog.textContent.includes("Eliminar de V4")&&(/no se eliminará|no se modifica/.test(dialog.textContent))');
    if(kind==='sharepoint')await shot(width===1440?'wireframe-delete.png':'wireframe-delete-mobile.png',{modal:true});
    await click('[data-confirm-crud]');
    await assertUI(width+' '+kind+' no elimina antes de confirmar',kind==='azure'?'document.querySelector(".azure-list .azure-row").hidden===false&&document.querySelector("[data-azure-count]").textContent.endsWith("2")':'current.state==="deletePending"&&current.included&&Boolean(document.querySelector("[data-preview=desktop] .source-row"))');
    await click(host+' [data-outcome=deleteUncertain]');
    await assertUI(width+' '+kind+' conserva fila con respuesta incierta',kind==='azure'?'document.querySelector(".azure-list .azure-row").getBoundingClientRect().height>0&&!removedAzure.size':'current.state==="deleteUncertain"&&current.included');
    if(width===390&&kind==='sharepoint')await shot('wireframe-delete-uncertain-mobile.png');
    await click(host+' [data-outcome=deleteConfirmed]');
    await assertUI(width+' '+kind+' elimina tras respuesta confirmada',kind==='azure'?'document.querySelector(".azure-list .azure-row").hidden&&document.querySelector(".azure-list .azure-row").getBoundingClientRect().height===0&&document.querySelector("[data-azure-count]").textContent.endsWith("1")':'current.state==="deleted"&&!current.included&&!document.querySelector("[data-preview=desktop] .source-row")');
    await inspect('deleted '+kind);
   }
  }
  await send('Emulation.setDeviceMetricsOverride',{width:1440,height:1100,deviceScaleFactor:1,mobile:false});await show('form');await shot('crud-flow.png',{figure:true});
  await assertUI('No se solicitaron recursos HTTP externos','performance.getEntriesByType("resource").every(x=>!/^https?:/.test(x.name))');
  if(networkRequests.length)throw Error('Unexpected HTTP resource request');
  await report();process.stdout.write(JSON.stringify({states:13,viewports:2,layoutChecks:checks.length,interactionChecks:interactionChecks.length,passed:interactionChecks.every(x=>x.passed),productionRequests:networkRequests.length,captures,captureDimensions})+'\n');
 }catch(error){await report(error.message);throw error;}

}finally{
 socket?.close();chrome.kill('SIGTERM');
 await new Promise(resolve=>{if(chrome.exitCode!==null)resolve();else{chrome.once('exit',resolve);setTimeout(resolve,3000);}});
 await rm(profile,{recursive:true,force:true,maxRetries:3,retryDelay:200});
}
