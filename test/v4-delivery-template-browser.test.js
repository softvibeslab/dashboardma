import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {spawn,spawnSync} from 'node:child_process';
import {mkdtemp,readFile,rm,mkdir,writeFile} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';

const base='/dashboard/onboarding-v4',root=path.resolve('public/onboarding-v4');
const caseId='44444444-4444-4444-8444-444444444444';
const markers=['NEED_FINAL_2468','CRITERION_FINAL_2468','SCENARIO_FINAL_2468','ANSWER_FINAL_2468','SOURCE_FINAL_2468'];
const longSegments=Array.from({length:120},(_,i)=>String(i+1).padStart(3,'0'));
function fixture(){
 const actor={id:'reader',displayName:'Lector sintético',roles:['reader']};
 const functional={title:'Historia sintética de entrega',initiative:'Iniciativa sintética',need:'Permitir consultar solicitudes sin alterar el registro. '+markers[0],inScope:['Consultar solicitudes'],outOfScope:['Modificar solicitudes'],actors:['Persona solicitante'],processSteps:['Abrir consulta','Introducir el identificador','Revisar el resultado'],businessRules:['Solo se presentan coincidencias autorizadas'],preconditions:['La sesión está iniciada'],dependencies:['Catálogo de solicitudes'],wireframes:['Campo de búsqueda y listado de resultados'],criteria:[{id:'AC-01',text:'Consultar una solicitud existente',expectedOutcome:'Se presenta la solicitud. '+markers[1],sourceRefs:['SRC-01']}],scenarios:[{id:'SC-01',criterionId:'AC-01',preconditions:'Solicitud simulada disponible',steps:['Abrir consulta','Buscar la solicitud simulada'],expectedResult:'Se presenta el registro',testData:'SIMULADO IA: solicitud A. '+markers[2],status:'planned'}],questions:[{id:'Q-01',text:'¿Se puede editar la solicitud?',answer:'No, solo se permite consultar. '+markers[3],rationale:'Alcance acordado para el ejemplo sintético',ownerId:'owner',blocking:true}]};
 const c={id:caseId,revision:4,functionalVersion:2,functional,sectionDeclarations:{},workflowState:'accepted',createdAt:'2026-12-01T12:00:00Z',updatedAt:'2026-12-01T13:00:00Z',createdBy:'owner',functionalAuthorId:'owner',assignments:{functionalOwnerId:'owner',functionalApproverId:'approver'},sourceSnapshots:[{id:'SRC-01',kind:'azure',title:'Fuente sintética '+markers[4],version:3,sourceHash:'source-hash',snapshot:{root:{id:2468,rev:3,fields:{'System.TeamProject':'Proyecto sintético'}}}}],proposals:[],aiExecutions:[],seedVersions:[],summaryReviews:[],history:[],audit:[{revision:1,functionalVersion:2,type:'functional',actor:'owner',at:'2026-12-01T12:30:00Z'}],comments:[],functionalDecisions:[{decision:'accept',functionalVersion:2,functionalHash:'current-functional-hash',actor:'approver',at:'2026-12-01T13:00:00Z',reason:'Aceptación sintética'}],handoffs:[{id:'handoff-synthetic',functionalRevision:2,functionalHash:'current-functional-hash',preparedAt:'2026-12-01T13:05:00Z'}]};
 const view={case:c,actor,identities:[{id:actor.id,name:actor.displayName},{id:'owner',name:'Responsable sintético'},{id:'approver',name:'Aprobador sintético'}],permissions:{canEdit:false,canAssign:false,canHandoff:false},integrations:{ai:{enabled:false}},functionalHash:'current-functional-hash',blockers:[],reviewBlockers:[],nextActions:[]};
 const requests=[];
 const send=(res,status,value)=>{res.writeHead(status,{'content-type':'application/json'});res.end(JSON.stringify(value));};
 return {view,requests,long(){
  // Each legal prose field exceeds one printed page. The final marker must survive pagination.
  functional.need=longSegments.map(id=>'NEED_SEGMENT_'+id+' La persona consulta el contexto de su solicitud y comprueba el resultado registrado.').join('\n')+'\n'+markers[0];
  functional.criteria[0].text=longSegments.map(id=>'CRITERION_SEGMENT_'+id+' La consulta conserva la información acordada y permite revisar la solicitud completa.').join('\n');
  functional.criteria[0].expectedOutcome='El resultado muestra todo el contenido. '+markers[1];
  functional.processSteps.push('Paso largo sin espacios: '+('referencia'.repeat(70)));
  functional.wireframes.push('Referencia textual larga: '+('prototipo'.repeat(80)));
  c.revision++;
 },async handle(req,res){const route=new URL(req.url,'http://fixture').pathname.slice((base+'/api').length);requests.push({route,method:req.method});
  if(route==='/config')return send(res,200,{basePath:base,authMode:'local-review'});
  if(route==='/access')return send(res,200,{actor,identities:view.identities,permissions:{canEdit:false}});
  if(route===`/cases/${caseId}`)return send(res,200,view);
  if(route===`/cases/${caseId}/functional-export`){res.writeHead(200,{'content-type':'text/markdown'});return res.end('# Historia sintética de entrega');}
  if(route.endsWith('/chat/capabilities'))return send(res,200,{available:false});
  if(route.endsWith('/context'))return send(res,200,{caseRevision:c.revision,selection:{revision:0,selectedSourceIds:[]},files:[],urls:[],sources:[],jobs:[],coverage:{partial:false}});
  return send(res,404,{error:{message:'Synthetic route unavailable: '+route}});
 }};
}

test('delivery template renders saved history for readers and prints complete multipage content',{timeout:90000},async()=>{
 const binary=[process.env.V4_BROWSER_PATH,process.env.CHROME_BIN,'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/usr/bin/chromium','/usr/bin/google-chrome'].find(p=>p&&existsSync(p));assert.ok(binary,'Chrome required');
 const pdfTextBinary=['/opt/homebrew/bin/pdftotext','/usr/bin/pdftotext'].find(existsSync);assert.ok(pdfTextBinary,'pdftotext required to verify printed document integrity');
 const dir=await mkdtemp(path.join(tmpdir(),'v4-delivery-browser-')),f=fixture(),errors=[];
 const artifactDir=process.env.V4_DELIVERY_EVIDENCE||dir;await mkdir(artifactDir,{recursive:true});
 const server=http.createServer((req,res)=>{void(async()=>{const pathname=new URL(req.url,'http://fixture').pathname;
  if(pathname.startsWith(base+'/api/'))return f.handle(req,res);
  const name=pathname===base+'/'?'index.html':pathname.slice(base.length+1);if(!/^[a-z0-9.-]+$/.test(name)){res.writeHead(404);return res.end();}
  try{let content=await readFile(path.join(root,name));if(name==='index.html')content=Buffer.from(content.toString().replaceAll('__V4_BASE__',base));res.writeHead(200,{'content-type':name.endsWith('.js')?'text/javascript':name.endsWith('.css')?'text/css':'text/html'});res.end(content);}catch{res.writeHead(404);res.end();}
 })().catch(error=>{errors.push(error.stack);res.writeHead(500);res.end('{}');});});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin=`http://127.0.0.1:${server.address().port}`;
 const browser=spawn(binary,['--headless=new','--no-sandbox','--disable-gpu','--no-first-run',`--user-data-dir=${path.join(dir,'profile')}`,'--remote-debugging-pipe'],{stdio:['ignore','ignore','ignore','pipe','pipe']});
 let sequence=0,buffer='';const pending=new Map();
 browser.stdio[4].on('data',chunk=>{buffer+=chunk;let end;while((end=buffer.indexOf('\0'))>=0){const m=JSON.parse(buffer.slice(0,end));buffer=buffer.slice(end+1);if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails);const entry=pending.get(m.id);if(entry){clearTimeout(entry.timer);entry.resolve(m);pending.delete(m.id);}}});
 const cdp=async(method,params={},sessionId)=>{const id=++sequence,p=new Promise((resolve,reject)=>pending.set(id,{resolve,timer:setTimeout(()=>{pending.delete(id);reject(Error('CDP timeout: '+method));},20000)}));browser.stdio[3].write(JSON.stringify({id,method,params,sessionId})+'\0');const r=await p;if(r.error)throw Error(JSON.stringify(r.error));return r.result;};
 try{
  const {targetId}=await cdp('Target.createTarget',{url:'about:blank'}),{sessionId}=await cdp('Target.attachToTarget',{targetId,flatten:true});
  const ev=async expression=>{const r=await cdp('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true},sessionId);if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result?.value;};
  const wait=async expression=>{for(let i=0;i<200;i++){if(await ev(expression))return;await new Promise(r=>setTimeout(r,40));}throw Error('Browser wait: '+expression+'\n'+await ev('document.body.innerText'));};
  const click=selector=>ev(`document.querySelector(${JSON.stringify(selector)}).click()`);
  const reload=async()=>{await ev('window.deliveryPreviousPage=true');await cdp('Page.reload',{},sessionId);await wait('!window.deliveryPreviousPage && !!document.querySelector("[data-action=print]")');};
  const shot=async name=>writeFile(path.join(artifactDir,name),Buffer.from((await cdp('Page.captureScreenshot',{format:'png',captureBeyondViewport:false},sessionId)).data,'base64'));
  await cdp('Runtime.enable',{},sessionId);await cdp('Page.enable',{},sessionId);await cdp('Emulation.setDeviceMetricsOverride',{width:1440,height:1100,deviceScaleFactor:1,mobile:false},sessionId);
  await cdp('Page.navigate',{url:origin+base+'/#case/'+caseId+'/delivery'},sessionId);await wait('!!document.querySelector("[data-action=print]")');
  const documentText=await ev('document.querySelector(".print-document").innerText');
  for(const heading of ['I. Especificación funcional','II. Especificación técnica','III. Control documental'])assert.ok(documentText.toLocaleLowerCase('es').includes(heading.toLocaleLowerCase('es')),'Delivery includes template section: '+heading);
  for(const marker of markers)assert.ok(documentText.includes(marker),'Saved content retained: '+marker);
  assert.match(documentText,/VERSIÓN FUNCIONAL ACEPTADA/,'Readers see acceptance even without permission to prepare handoff');
  assert.equal(await ev('!!document.querySelector("[data-action=handoff]")'),false);
  assert.match(await ev('document.querySelector("[data-action=export-functional]").textContent'),/\.md/,'Markdown download is labeled explicitly');
  assert.match(await ev('document.querySelector("[data-action=print]").textContent'),/PDF/);
  await ev('window.print=()=>{window.syntheticPrintCalls=(window.syntheticPrintCalls||0)+1}');await click('[data-action=print]');assert.equal(await ev('window.syntheticPrintCalls'),1,'Print action uses the browser print flow');
  await cdp('Browser.setDownloadBehavior',{behavior:'allow',downloadPath:dir});await click('[data-action=export-functional]');await wait(`fetch('${base}/api/cases/${caseId}').then(()=>true)`);assert.ok(f.requests.some(r=>r.route.endsWith('/functional-export')),'Existing Markdown endpoint is used');
  await shot('browser-delivery-desktop.png');
  for(const [width,height]of [[1440,1100],[390,844]]){
   await cdp('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width===390},sessionId);await ev('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');
   assert.equal(await ev('document.documentElement.scrollWidth<=innerWidth'),true,`Document does not overflow at ${width}`);
   assert.equal(await ev('document.querySelector(".delivery-document").scrollWidth<=document.querySelector(".delivery-document").clientWidth'),true,`Document tables fit their container at ${width}`);
  }
  await shot('browser-delivery-mobile.png');
  await ev('document.querySelector(".delivery-document").scrollIntoView({block:"start"})');await shot('browser-delivery-document-mobile.png');
  f.view.permissions.canHandoff=true;await reload();assert.equal(await ev('!!document.querySelector("[data-action=handoff]")'),true,'Existing handoff permission still controls its action');
  f.view.permissions.canHandoff=false;f.long();await reload();
  assert.equal(await ev('document.documentElement.scrollWidth<=innerWidth'),true,'Long unbroken values wrap on mobile');
  await cdp('Emulation.setDeviceMetricsOverride',{width:1440,height:1100,deviceScaleFactor:1,mobile:false},sessionId);
  await cdp('Emulation.setEmulatedMedia',{media:'print'},sessionId);
  const controls=await ev(`['.detail-heading','.detail-sidebar','[data-action=print]','[data-action=download-handoff]','.journey-bar'].map(selector=>{const node=document.querySelector(selector);return !node||!node.getClientRects().length||getComputedStyle(node).display==='none'||!!node.closest('.no-print')&&getComputedStyle(node.closest('.no-print')).display==='none';})`);
  assert.ok(controls.every(Boolean),'Printed document hides controls, duplicated heading and prepared handoff panels');
  const pdf=await cdp('Page.printToPDF',{printBackground:true,preferCSSPageSize:true,paperWidth:8.27,paperHeight:11.69,marginTop:.4,marginBottom:.4,marginLeft:.4,marginRight:.4,displayHeaderFooter:false},sessionId);
  const pdfPath=path.join(artifactDir,'print-delivery-long.pdf');await writeFile(pdfPath,Buffer.from(pdf.data,'base64'));
  const converted=spawnSync(pdfTextBinary,['-layout',pdfPath,'-'],{encoding:'utf8'});assert.equal(converted.status,0,converted.stderr);
  const pdfText=converted.stdout;await writeFile(path.join(artifactDir,'print-delivery-long.txt'),pdfText);
  const pages=pdfText.split('\f').map(p=>p.trim()).filter((p,i,all)=>p||i<all.length-1);
  assert.ok(pages.length>=4,'Long fixture creates multiple printed pages');assert.ok(pages.every(p=>p.length>40),'No empty pages introduced by document wrappers');
  for(const marker of markers)assert.ok(pdfText.includes(marker),'PDF contains final field marker: '+marker);
  for(const id of longSegments)for(const prefix of ['NEED_SEGMENT_','CRITERION_SEGMENT_'])assert.ok(pdfText.includes(prefix+id),'PDF retains every segment across page breaks: '+prefix+id);
  for(const absent of ['Una entrega con contexto','Entregas preparadas','Saltar al contenido','Preparar entrega técnica'])assert.ok(!pdfText.includes(absent),'PDF omits application UI: '+absent);
  assert.deepEqual(f.requests.filter(r=>r.method!=='GET'),[],'Reading, exporting and printing never mutate a case');assert.deepEqual(errors,[],'No browser runtime errors');
  await writeFile(path.join(artifactDir,'browser-delivery-result.json'),JSON.stringify({viewportWidths:[1440,390],printedPages:pages.length,retainedMarkers:markers,mutations:0,runtimeErrors:errors},null,2)+'\n');
  console.log('Delivery browser evidence:',artifactDir,'pages:',pages.length);
 }finally{
  for(const entry of pending.values())clearTimeout(entry.timer);browser.kill('SIGTERM');await new Promise(resolve=>{if(browser.exitCode!==null)resolve();else{browser.once('exit',resolve);setTimeout(resolve,3000);}});server.closeAllConnections();await new Promise(r=>server.close(r));await rm(dir,{recursive:true,force:true,maxRetries:3,retryDelay:100});
 }
});
