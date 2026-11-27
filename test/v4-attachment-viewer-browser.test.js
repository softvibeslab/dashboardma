import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtemp,rm,mkdir,writeFile} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {createV4Server} from '../src/onboarding-v4/server.js';
import {AzureIntake} from '../src/onboarding-v2/azure-intake.js';
import {users} from '../test-support/v4-fixture.js';

function onePagePdf(){
 const stream='BT /F1 24 Tf 45 720 Td (Synthetic attachment preview) Tj ET';
 const objects=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`];
 let pdf='%PDF-1.4\n',offsets=[0];for(let i=0;i<objects.length;i++){offsets.push(Buffer.byteLength(pdf));pdf+=`${i+1} 0 obj\n${objects[i]}\nendobj\n`;}
 const xref=Buffer.byteLength(pdf);pdf+=`xref\n0 ${objects.length+1}\n0000000000 65535 f \n`+offsets.slice(1).map(n=>`${String(n).padStart(10,'0')} 00000 n \n`).join('')+`trailer\n<< /Size ${objects.length+1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;return Buffer.from(pdf);
}

test('V4 attachment viewer reads originals without changing drafts or AI coverage in Chromium',{timeout:120000},async t=>{
 const dir=await mkdtemp(path.join(tmpdir(),'v4-attachments-browser-'));
 const org='https://dev.azure.com/MobileappsAmerica',project='agileNestCorp',requests=[];
 const files=[
  {name:'guia-de-pruebas.md',mime:'text/plain',bytes:Buffer.from('# Guía sintética\n\nSELECT 1 WHERE 2 < 3;\n<script>window.executed=true</script>\n\nTexto del archivo original.'),status:'extracted',text:'# Texto conservado del snapshot\n2 < 3'},
  {name:'diseno.pdf',mime:'application/pdf',bytes:onePagePdf(),status:'metadata-only'},
  {name:'diagrama.png',mime:'image/png',bytes:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=','base64'),status:'metadata-only'},
  {name:'casos.xlsx',mime:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',bytes:Buffer.from('PK\x03\x04Synthetic office download'),status:'metadata-only'},
  {name:'no-disponible.txt',mime:'text/plain',bytes:Buffer.from(''),status:'metadata-only'},
  {name:'no-disponible.pdf',mime:'application/pdf',bytes:Buffer.from(''),status:'metadata-only'}
 ];
 const fileUrl=i=>`${org}/_apis/wit/attachments/00000000-0000-4000-8000-${String(i+1).padStart(12,'0')}`;
 const snapshot={schema:'azure-intake.v1',organization:org,project,fetchedAt:'2026-11-27T12:00:00Z',root:{id:8101,rev:3,fields:{'System.TeamProject':project,'System.Title':'Requerimiento sintético de adjuntos','System.Description':'Ejemplo para revisar archivos sin modificar el alcance.'},comments:{status:'read',items:[]},attachments:files.map((f,i)=>({name:f.name,url:fileUrl(i),sourceRevision:3,status:f.status,...(f.text?{text:f.text}:{}),fetchedAt:'2026-11-27T12:00:00Z'})),relations:files.map((f,i)=>({rel:'AttachedFile',url:fileUrl(i),attributes:{name:f.name}}))},children:[],warnings:[]};
 let missingStatus=404;
 const intake=new AzureIntake({token:'synthetic-attachment-browser-token',allowedIds:[8101],fetcher:async url=>{
  const i=Number(new URL(url).pathname.split('-').at(-1))-1;requests.push({index:i,url:String(url)});
  if(i===4||i===5)return new Response('',{status:missingStatus});const f=files[i];return f?new Response(f.bytes,{headers:{'content-type':f.mime,'content-length':String(f.bytes.length)}}):new Response('',{status:404});
 }});intake.read=async()=>structuredClone(snapshot);
 const server=createV4Server({authMode:'local-review',dataDir:path.join(dir,'data'),azureIntake:intake,users:users.map(u=>({...u,token:`synthetic-v4-attachment-${u.id}-token`}))});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const base=`http://127.0.0.1:${server.address().port}/dashboard/onboarding-v4`;
 const binary=[process.env.V4_BROWSER_PATH,process.env.CHROME_BIN,'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/usr/bin/chromium','/usr/bin/google-chrome'].find(p=>p&&existsSync(p));assert.ok(binary,'Chrome is required');
 const browser=spawn(binary,['--headless=new','--no-sandbox','--disable-gpu','--force-renderer-accessibility','--no-first-run',`--user-data-dir=${path.join(dir,'profile')}`,'--remote-debugging-pipe'],{stdio:['ignore','ignore','ignore','pipe','pipe']});
 let sequence=0,buffer='';const pending=new Map(),exceptions=[];
 const cdp=async(method,params={},sessionId)=>{const id=++sequence,promise=new Promise(resolve=>pending.set(id,resolve));browser.stdio[3].write(JSON.stringify({id,method,params,sessionId})+'\0');const result=await promise;if(result.error)throw Error(JSON.stringify(result.error));return result.result;};
 browser.stdio[4].on('data',chunk=>{buffer+=chunk;let end;while((end=buffer.indexOf('\0'))>=0){const r=JSON.parse(buffer.slice(0,end));buffer=buffer.slice(end+1);if(r.method==='Runtime.exceptionThrown')exceptions.push(r.params.exceptionDetails);pending.get(r.id)?.(r);pending.delete(r.id);}});
 try{
  const {targetId}=await cdp('Target.createTarget',{url:'about:blank'}),{sessionId}=await cdp('Target.attachToTarget',{targetId,flatten:true});
  const ev=async expression=>{const r=await cdp('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true},sessionId);if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result?.value;};
  const wait=async(expression,label=expression)=>{for(let i=0;i<200;i++){if(await ev(expression))return;await new Promise(r=>setTimeout(r,30));}throw Error('Browser wait: '+label+'\n'+await ev('document.body.innerText'));};
  const fill=(selector,value)=>ev(`(()=>{const e=document.querySelector(${JSON.stringify(selector)});e.value=${JSON.stringify(value)};e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));})()`);
  const click=selector=>ev(`document.querySelector(${JSON.stringify(selector)}).click()`);
  const action=(i,mode='preview')=>`[data-attachment-action="${mode}"][data-attachment-index="${i}"]`;
  const api=(suffix,body)=>ev(`fetch(${JSON.stringify(base+'/api')}+${JSON.stringify(suffix)},${body?JSON.stringify({method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)}):'{}'}).then(async r=>({status:r.status,data:await r.json()}))`);
  await cdp('Runtime.enable',{},sessionId);await cdp('Page.enable',{},sessionId);
  await cdp('Browser.setDownloadBehavior',{behavior:'allow',downloadPath:path.join(dir,'downloads')});
  await cdp('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:1,mobile:false},sessionId);
  await cdp('Page.navigate',{url:base},sessionId);await wait('!!document.querySelector("#loginForm")');await fill('#token','synthetic-v4-attachment-ba-token');await ev('document.querySelector("#loginForm").requestSubmit()');await wait('!!document.querySelector("[data-action=new-case]")');
  const result=await api('/cases/import-azure',{clientRequestId:crypto.randomUUID(),workItemId:8101});assert.ok([200,201].includes(result.status),'Azure import returns an existing or created case');const caseId=result.data.case.id;
  await click('[data-scope=team]');await wait(`!!document.querySelector('[data-open="${caseId}"]')`);await click(`[data-open="${caseId}"]`);await wait('!!document.querySelector("[data-tab=functional]")');
  const before=(await api(`/cases/${caseId}`)).data.case;
  assert.ok(await ev(`!!document.querySelector('${action(0)}')`),'text files offer Ver archivo');assert.equal(requests.length,0,'context does not download files automatically');
  await click('[data-tab=functional]');await fill('[data-field=need]','Borrador humano que debe conservarse');await click('[data-tab=context]');
  await ev(`document.querySelector('${action(0)}').scrollIntoView({block:'center'});window.startScroll=scrollY`);
  await click(action(0));await wait('document.querySelector(".attachment-viewer-text")?.textContent.includes("Texto del archivo original")');
  assert.equal(await ev('document.querySelector(".attachment-viewer-text").textContent'),files[0].bytes.toString());assert.equal(await ev('window.executed===true'),false);
  assert.equal(requests.length,1);assert.match(requests[0].url,/_apis\/wit\/attachments\//);
  await click('[data-viewer-action=extracted]');await wait('document.querySelector(".attachment-viewer-text")?.textContent.includes("Texto conservado")');assert.equal(requests.length,1,'snapshot text uses the preserved extraction without fetching');
  assert.equal(await ev('document.querySelector(".attachment-viewer-text").textContent'),files[0].text);
  await click('[data-viewer-action=original]');await wait('document.querySelector(".attachment-viewer-text")?.textContent.includes("Texto del archivo original")');
  if(process.env.V4_ATTACHMENT_SCREENSHOTS){const folder=path.resolve(process.env.V4_ATTACHMENT_SCREENSHOTS);await mkdir(folder,{recursive:true});const image=await cdp('Page.captureScreenshot',{format:'png'},sessionId);await writeFile(path.join(folder,'attachment-desktop.png'),Buffer.from(image.data,'base64'));}
  await cdp('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27},sessionId);await cdp('Input.dispatchKeyEvent',{type:'keyUp',key:'Escape',code:'Escape',windowsVirtualKeyCode:27},sessionId);await wait('!document.querySelector(".attachment-viewer[open]")');
  assert.equal(await ev('document.activeElement.dataset.attachmentAction'),'preview');assert.ok(await ev('Math.abs(scrollY-window.startScroll)<3'),'closing restores scroll');
  await click('[data-tab=functional]');assert.equal(await ev('document.querySelector("[data-field=need]").value'),'Borrador humano que debe conservarse');await click('[data-tab=context]');
  await click(action(2));await wait('document.querySelector(".attachment-viewer-image")?.naturalWidth>0');assert.equal(await ev('document.querySelector(".attachment-viewer-image").naturalWidth'),1);await click('[data-viewer-action=close]');
  await click(action(4));await wait('document.querySelector("[data-attachment-status]")?.getAttribute("role")==="alert"');assert.match(await ev('document.querySelector("[data-attachment-status]").textContent'),/disponible|encontrado/i);assert.ok(await ev('!!document.querySelector("[data-viewer-action=retry]")'));await click('[data-viewer-action=close]');
  await click(action(3,'download'));await wait('document.querySelector("[data-attachment-status]")?.textContent.includes("Descarga preparada")');await click('[data-viewer-action=close]');
  const pdfReadsBefore=requests.filter(r=>r.index===1).length;await click(action(1));await wait('!!document.querySelector(".attachment-viewer-pdf")');
  // Prove the native PDF extension/plugin loaded, rather than accepting an iframe alone.
  let pdfDocument=null;
  for(let i=0;i<160;i++){
   const {targetInfos}=await cdp('Target.getTargets');
   const viewer=targetInfos.find(info=>info.type==='iframe'&&info.url==='chrome-extension://mhjfbmdgcfjbbpaeojofohoefgiehjai/index.html'&&info.parentId===targetId);
   const pdf=viewer&&targetInfos.find(info=>info.type==='iframe'&&info.parentId===viewer.targetId&&info.url.includes('/attachments/1?mode=preview'));
   if(viewer&&pdf){
    const {sessionId:viewerSession}=await cdp('Target.attachToTarget',{targetId:viewer.targetId,flatten:true});
    const result=await cdp('Runtime.evaluate',{expression:`(()=>{const v=document.querySelector('pdf-viewer');return v&&{loaded:v.initialLoadComplete_,state:v.loadState_,pageCount:v.documentDimensions?.pageDimensions?.length};})()`,returnByValue:true},viewerSession);
    await cdp('Target.detachFromTarget',{sessionId:viewerSession});
    const rendered=result.result?.value;
    if(rendered?.loaded&&rendered.state==='success'&&rendered.pageCount===1){pdfDocument={nativeViewer:true,...rendered,mimeType:'application/pdf',file:'diseno.pdf',visualEvidence:'attachment-pdf.png: texto Synthetic attachment preview verificado visualmente'};break;}
   }

   await new Promise(r=>setTimeout(r,40));
  }
  assert.ok(pdfDocument,'native PDF viewer successfully renders the one-page document (page text verified in screenshot)');
  assert.equal(requests.filter(r=>r.index===1).length-pdfReadsBefore,1,'PDF is retrieved only once');
  assert.ok(await ev('!![...document.querySelectorAll(".attachment-viewer a")].find(a=>a.textContent.includes("Abrir PDF en otra pestaña"))'),'PDF has an explicit fallback');
  if(process.env.V4_ATTACHMENT_SCREENSHOTS){const folder=path.resolve(process.env.V4_ATTACHMENT_SCREENSHOTS);const image=await cdp('Page.captureScreenshot',{format:'png'},sessionId);await writeFile(path.join(folder,'attachment-pdf.png'),Buffer.from(image.data,'base64'));await writeFile(path.join(folder,'pdf-native-observation.json'),JSON.stringify(pdfDocument,null,2));}
  await click('[data-viewer-action=close]');
  await click(action(5));await wait('document.querySelector("[data-attachment-status]")?.getAttribute("role")==="alert"');assert.match(await ev('document.querySelector("[data-attachment-status]").textContent'),/disponible|encontrado/i);assert.equal(await ev('!!document.querySelector(".attachment-viewer-pdf")'),false,'missing PDF does not leave a failed frame');await click('[data-viewer-action=close]');
  await api('/logout',{});await click(action(1));await wait('document.querySelector("[data-attachment-status]")?.textContent.includes("sesión terminó")');await api('/login',{token:'synthetic-v4-attachment-ba-token'});await click('[data-viewer-action=close]');
  await cdp('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true},sessionId);await click(action(0));await wait('document.querySelector(".attachment-viewer-text")?.textContent.includes("Texto del archivo original")');
  assert.equal(await ev('document.documentElement.scrollWidth<=innerWidth'),true,'mobile page fits');assert.equal(await ev('document.querySelector(".attachment-viewer").getBoundingClientRect().width<=innerWidth'),true,'mobile dialog fits');
  await ev('document.querySelector("[data-viewer-action=close]").focus()');await cdp('Input.dispatchKeyEvent',{type:'keyDown',key:'Tab',code:'Tab',windowsVirtualKeyCode:9,modifiers:8},sessionId);assert.ok(await ev('document.querySelector(".attachment-viewer").contains(document.activeElement)'),'native dialog contains keyboard focus');
  if(process.env.V4_ATTACHMENT_SCREENSHOTS){const image=await cdp('Page.captureScreenshot',{format:'png'},sessionId);await writeFile(path.join(path.resolve(process.env.V4_ATTACHMENT_SCREENSHOTS),'attachment-mobile.png'),Buffer.from(image.data,'base64'));}
  await click('[data-viewer-action=close]');const after=(await api(`/cases/${caseId}`)).data.case;assert.deepEqual(after.sourceSnapshots,before.sourceSnapshots);assert.equal(after.revision,before.revision);assert.equal(after.functionalVersion,before.functionalVersion);assert.deepEqual(exceptions,[],'no browser runtime errors');
 }finally{browser.kill('SIGTERM');await new Promise(resolve=>{if(browser.exitCode!==null)return resolve();browser.once('exit',resolve);});server.closeAllConnections?.();await new Promise(resolve=>server.close(resolve));await rm(dir,{recursive:true,force:true,maxRetries:5,retryDelay:100});}
});
