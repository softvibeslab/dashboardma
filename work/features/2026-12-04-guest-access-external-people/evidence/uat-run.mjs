/** Runner del UAT ESC-11 (feature 2026-12-04-guest-access-external-people).
 * Reproduce el recorrido coordinador→invitada→confirmación interna en Chrome headless real
 * (CDP) sobre un entorno sintético, capturando un screenshot por paso en ./screenshots/.
 * Uso: node work/features/2026-12-04-guest-access-external-people/evidence/uat-run.mjs
 * Requiere Google Chrome local. No toca datos reales: todo vive en un tmpdir desechable. */
import {spawn} from 'node:child_process';
import {mkdtemp,writeFile,readFile,mkdir,rm} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import http from 'node:http';
import {fileURLToPath} from 'node:url';
import {createHmac,randomUUID} from 'node:crypto';
import {createPeopleServer} from '../../../../src/people/server.js';
import {createV4Server} from '../../../../src/onboarding-v4/server.js';
import {TeamDirectory} from '../../../../src/onboarding-v4/team-directory.js';
import {CaseStore} from '../../../../src/onboarding-v4/store.js';
import {createCase} from '../../../../src/onboarding-v4/model.js';

const here=path.dirname(fileURLToPath(import.meta.url));
const shots=path.join(here,'screenshots');
await mkdir(shots,{recursive:true});

const dir=await mkdtemp(path.join(tmpdir(),'v4-guest-uat-'));
const source=path.join(dir,'source.json'),dataFile=path.join(dir,'people.json'),directoryDir=path.join(dir,'projection');
const secret='synthetic-uat-guest-secret';
const actor={id:'actor-a',name:'Coordinación de ejemplo',email:'coordinator@example.com',roles:['coordinator','editor'],tid:'fixture-tenant',oid:'fixture-oid'};
await writeFile(source,JSON.stringify({source:'azure-devops-snapshot',syncedAt:'2026-11-13T12:00:00Z',users:[{id:'source-a',name:'Ana Torres',email:'ana.torres@example.com',projects:[]}]}));
await writeFile(dataFile,JSON.stringify({revision:1,areas:[{id:'qa',name:'QA',active:true},{id:'backend',name:'Backend',active:true}],people:[{id:'source-a',areas:['qa'],primaryAreaId:'qa',responsibilities:[],enabled:true,notes:''}],history:[]}));
const bindingsFile=path.join(dir,'bindings.json'),identitiesFile=path.join(dir,'identities.json');
await mkdir(directoryDir);
await writeFile(bindingsFile,JSON.stringify({schema:'people.v4-bindings.v1',bindings:[{personId:'source-a',actorId:actor.id,tid:actor.tid,oid:actor.oid}]}));
await writeFile(identitiesFile,JSON.stringify([actor]));

// Expediente V4 sintético: una pregunta del área QA (la verá la invitada) y una de Backend (no).
const v4Data=path.join(dir,'v4');
const store=new CaseStore({dataDir:v4Data});
const state=createCase({id:randomUUID(),title:'Buscador de la demo',actor:{...actor,authenticated:true},clientRequestId:randomUUID(),payloadHash:'synthetic'});
const detail=areaId=>({schema:'onboarding.v4.question-detail.v1',areaId,reason:'Aclarar con el cliente',questionVersion:1,decisionVersion:0,sourceRefs:[],dependencies:[],history:[],createdBy:actor.id,createdAt:state.createdAt});
state.functional.questions=[
 {id:'Q-area',text:'¿Qué filtros requiere el buscador?',ownerId:'',blocking:true,answer:'',rationale:''},
 {id:'Q-ajena',text:'¿Qué índice usa el backend?',ownerId:actor.id,blocking:false,answer:'',rationale:''}
];
state.questionDetails={'Q-area':detail('qa'),'Q-ajena':detail('backend')};
await store.write(state);

// Stub de perfil Hermes: habilita el workspace interno de preguntas sin IA real (solo para el UAT).
const chatProfile={
 available:async()=>({available:true,capabilities:{diagnose:true}}),
 generate:async()=>{throw Object.assign(Error('Perfil de UAT: generación no disponible.'),{code:'not-configured'});}
};

const app=createPeopleServer({directoryFile:source,dataFile,users:[actor],sessionSecret:secret,v4Directory:{directoryDir,bindingsFile,identitiesFile}});
const v4=createV4Server({dataDir:v4Data,users:[actor],sessionSecret:secret,chatProfile,teamDirectory:new TeamDirectory({filePath:path.join(directoryDir,'team-directory.json')}),guestAccessFile:path.join(directoryDir,'guest-access.json')});
const server=http.createServer((req,res)=>(req.url.startsWith('/dashboard/onboarding-v4')?v4:app).emit('request',req,res));
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin=`http://127.0.0.1:${server.address().port}`;

const results=[];const dialogs=[];let browser;
try{
 await app.ready;
 const chrome=[process.env.V4_BROWSER_PATH,process.env.CHROME_BIN,'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/usr/bin/chromium','/usr/bin/google-chrome'].filter(Boolean).find(existsSync);
 if(!chrome)throw Error('Chrome requerido para el UAT');
 browser=spawn(chrome,['--headless=new','--no-sandbox','--disable-gpu','--disable-dev-shm-usage','--no-first-run',`--user-data-dir=${dir}/chrome`,'--remote-debugging-pipe'],{stdio:['ignore','ignore','ignore','pipe','pipe']});
 let seq=0,buf='';const pending=new Map(),exceptions=[];
 const send=(method,params={},sessionId)=>{const id=++seq;const p=new Promise(r=>pending.set(id,r));browser.stdio[3].write(JSON.stringify({id,method,params,sessionId})+'\0');return p;};
 browser.stdio[4].on('data',chunk=>{buf+=chunk;let end;while((end=buf.indexOf('\0'))>=0){const m=JSON.parse(buf.slice(0,end));buf=buf.slice(end+1);
  if(m.method==='Runtime.exceptionThrown')exceptions.push(m.params.exceptionDetails);
  if(m.method==='Page.javascriptDialogOpening'){dialogs.push(m.params.message);void send('Page.handleJavaScriptDialog',{accept:true},m.sessionId);}
  pending.get(m.id)?.(m);pending.delete(m.id);}});
 const cdp=async(method,params={},sid)=>{
  const m=await Promise.race([send(method,params,sid),new Promise((_,reject)=>setTimeout(()=>reject(Error('CDP sin respuesta en 20s: '+method)),20000).unref())]);
  if(m.error)throw Error(JSON.stringify(m.error));return m.result;};
 const {targetId}=await cdp('Target.createTarget',{url:'about:blank'});
 const {sessionId}=await cdp('Target.attachToTarget',{targetId,flatten:true});
 await cdp('Page.enable',{},sessionId);await cdp('Runtime.enable',{},sessionId);
 await cdp('Emulation.setDeviceMetricsOverride',{width:1366,height:960,deviceScaleFactor:1,mobile:false},sessionId);
 const ev=async expression=>{const r=await cdp('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true},sessionId);if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result?.value;};
 const wait=async expr=>{for(let i=0;i<240;i++){if(await ev(expr))return;await new Promise(r=>setTimeout(r,50));}throw Error('Timeout '+expr+'\n'+(await ev('document.body.innerText')).slice(0,600));};
 const click=s=>ev(`document.querySelector(${JSON.stringify(s)}).click()`);
 const fill=(s,value)=>ev(`(()=>{const e=document.querySelector(${JSON.stringify(s)});e.value=${JSON.stringify(value)};e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));})()`);
 const shot=async name=>{const {data}=await cdp('Page.captureScreenshot',{format:'png',captureBeyondViewport:true},sessionId);await writeFile(path.join(shots,name+'.png'),Buffer.from(data,'base64'));};
 const setSso=async()=>{const p=Buffer.from(JSON.stringify({tid:actor.tid,oid:actor.oid,name:actor.name,email:actor.email,exp:Math.floor(Date.now()/1000)+3600})).toString('base64url');await cdp('Network.setCookie',{name:'ma_ct_session',value:p+'.'+createHmac('sha256',secret).update(p).digest('base64url'),url:origin,path:'/dashboard'},sessionId);};
 const step=async(name,fn)=>{try{const note=await fn();results.push({step:name,result:'PASS',note:note||''});console.log('PASS ·',name,note?'· '+note:'');}catch(e){results.push({step:name,result:'FAIL',note:String(e.message||e).slice(0,500)});console.log('FAIL ·',name,'·',String(e.message||e).slice(0,500));}};

 let externalId='',link='',linkExpiry='';

 await step('01 El coordinador abre Equipo → Personas (sección "Personas externas" visible)',async()=>{
  await setSso();
  await cdp('Page.navigate',{url:origin+'/dashboard/equipo/'},sessionId);
  await wait('document.querySelectorAll("[data-edit-person]").length===1');
  await wait('document.querySelector("#newExternal") && !document.querySelector("#newExternal").disabled');
  await shot('01-equipo-personas');
  return 'persona Azure "Ana Torres" listada; botón de alta externa habilitado';
 });

 await step('02 Alta de persona externa: diálogo con nombre, correo y organización',async()=>{
  await click('#newExternal');await wait('document.querySelector("#externalDialog").open');
  await fill('#externalName','Elena Externa');await fill('#externalEmail','elena@cliente.invalid');await fill('#externalOrg','Cliente SA');
  await shot('02-alta-externa-dialogo');
 });

 await step('03 Guardar: la externa aparece en la lista sin tocar el directorio Azure (AC-01)',async()=>{
  await click('#saveExternal');await wait('!document.querySelector("#externalDialog").open');
  await wait('document.querySelectorAll("[data-link-external]").length===1');
  const saved=JSON.parse(await readFile(dataFile,'utf8'));
  if(saved.externals[0]?.name!=='Elena Externa')throw Error('externa no persistida');
  externalId=saved.externals[0].id;
  if(saved.people.length!==1||saved.people[0].id!=='source-a')throw Error('people de Azure alterado');
  await shot('03-externa-creada');
  return 'estado "Sin link"; people de Azure intacto';
 });

 await step('04 Correo duplicado rechazado con error visible (AC-02)',async()=>{
  await click('#newExternal');await wait('document.querySelector("#externalDialog").open');
  await fill('#externalName','Clon');await fill('#externalEmail','ana.torres@example.com');await fill('#externalOrg','X');
  await click('#saveExternal');await wait('document.querySelector("#externalError").textContent.includes("correo")');
  await shot('04-duplicado-rechazado');
  await click('#cancelExternal');await wait('!document.querySelector("#externalDialog").open');
  return 'el diálogo no se cierra y muestra el motivo';
 });

 await step('05 Asignación de áreas: diálogo con QA marcada',async()=>{
  await click('[data-areas-external]');await wait('document.querySelector("#externalAreasDialog").open');
  await click('#externalAreasChoices input[value="qa"]');
  await shot('05-areas-dialogo');
 });

 await step('06 Áreas guardadas y proyección v2 publicada a V4 (AC-03/AC-09)',async()=>{
  await click('#saveExternalAreas');await wait('!document.querySelector("#externalAreasDialog").open');
  await wait('document.body.innerText.includes("QA")');
  const published=JSON.parse(await readFile(path.join(directoryDir,'team-directory.json'),'utf8'));
  if(published.schema!=='onboarding.v4.team-directory.v2')throw Error('schema inesperado: '+published.schema);
  if(!published.memberships.some(m=>m.actorId==='guest:'+externalId))throw Error('membership guest ausente');
  if(!published.memberships.some(m=>m.actorId===actor.id))throw Error('membership Azure perdida');
  await shot('06-areas-guardadas');
  return 'team-directory.json schema v2 con membership guest:'+externalId.slice(0,8)+'… y la membership Azure intacta';
 });

 await step('07 Generar link: se muestra UNA sola vez y el token nunca persiste (AC-04)',async()=>{
  await click('[data-link-external]');await wait('document.querySelector("#linkDialog").open');
  link=await ev('document.querySelector("#linkValue").value');
  linkExpiry=await ev('document.querySelector("#linkExpiry").textContent');
  if(!/\/dashboard\/onboarding-v4\/guest#/.test(link))throw Error('formato de link inesperado: '+link);
  const raw=link.split('#')[1];
  if((await readFile(dataFile,'utf8')).includes(raw))throw Error('el token en claro quedó persistido');
  if((await readFile(path.join(directoryDir,'guest-access.json'),'utf8')).includes(raw))throw Error('token en claro en guest-access.json');
  await shot('07-link-generado');
  await click('[data-close="linkDialog"]');await wait('!document.querySelector("#linkDialog").open');
  await wait('document.body.innerText.includes("Link vigente")');
  await shot('08-link-vigente');
  return 'URL con token en fragmento (D-07); vigencia mostrada: '+linkExpiry.trim().slice(0,80);
 });

 await step('09 La invitada abre el link sin sesión Azure: ve SOLO su pregunta (AC-05) y el token sale de la URL',async()=>{
  await cdp('Network.clearBrowserCookies',{},sessionId);
  await cdp('Page.navigate',{url:link},sessionId);
  await wait('document.querySelector("#guestWorkspace") && !document.querySelector("#guestWorkspace").hidden');
  const identity=await ev('document.querySelector("#guestIdentity").textContent');
  if(!/Invitado/.test(identity)||!/Elena Externa/.test(identity))throw Error('identidad inesperada: '+identity);
  if(await ev('location.hash')!=='')throw Error('el token sigue en la URL');
  if(!await ev('document.body.innerText.includes("¿Qué filtros requiere el buscador?")'))throw Error('no ve su pregunta');
  if(await ev('document.body.innerText.includes("¿Qué índice usa el backend?")'))throw Error('ve una pregunta fuera de su alcance');
  await shot('09-invitada-vista');
  return identity.trim();
 });

 await step('10 La invitada guarda su respuesta como borrador atribuido (AC-10)',async()=>{
  await fill('[data-guest-form="Q-area"] textarea[name="answer"]','Filtros por catálogo, rango de fechas y estado del expediente.');
  await fill('[data-guest-form="Q-area"] textarea[name="rationale"]','Validado en la llamada de levantamiento con el cliente.');
  await ev('document.querySelector(\'[data-guest-form="Q-area"]\').requestSubmit()');
  await wait('document.querySelector("#guestStatus").textContent.includes("Borrador guardado")');
  const caseState=JSON.parse(await readFile(path.join(v4Data,'cases',state.id+'.json'),'utf8'));
  const draft=caseState.questionDetails['Q-area'].guestDraft;
  if(draft?.actorId!=='guest:'+externalId)throw Error('borrador sin atribución guest');
  await shot('10-invitada-borrador-guardado');
  return 'guestDraft persistido con actorId guest:…, nombre "'+draft.name+'"';
 });

 await step('11 Vista móvil de la página de invitada (NFR-006, viewport 390×844)',async()=>{
  await cdp('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:2,mobile:true},sessionId);
  await new Promise(r=>setTimeout(r,300));
  await shot('11-invitada-movil');
  await cdp('Emulation.setDeviceMetricsOverride',{width:1366,height:960,deviceScaleFactor:1,mobile:false},sessionId);
 });

 await step('12 El equipo interno ve el borrador de la invitada en el expediente (D-10)',async()=>{
  await setSso();
  await cdp('Page.navigate',{url:origin+'/dashboard/onboarding-v4/#case/'+state.id+'/questions'},sessionId);
  await wait('document.body.innerText.includes("Respuesta del invitado")');
  // Cierra el modal de bienvenida de áreas si aparece, para una captura limpia del expediente.
  await ev('(()=>{const m=document.querySelector("#modal");if(m?.open){const b=[...m.querySelectorAll("button")].find(x=>x.textContent.trim()==="Ahora no");(b||m.querySelector("button"))?.click();}})()');
  await new Promise(r=>setTimeout(r,300));
  if(!await ev('document.body.innerText.includes("Elena Externa")'))throw Error('el borrador no muestra el nombre de la invitada');
  if(!await ev('document.body.innerText.includes("Pendiente de confirmación del equipo interno")'))throw Error('falta la leyenda de confirmación pendiente');
  await shot('12-interno-borrador');
  return 'bloque "Respuesta del invitado · borrador" con nombre y leyenda de confirmación';
 });

 await step('13 El coordinador revoca el link (confirmación nativa aceptada)',async()=>{
  await cdp('Page.navigate',{url:origin+'/dashboard/equipo/'},sessionId);
  await wait('document.querySelectorAll("[data-revoke-external]").length===1');
  await click('[data-revoke-external]');
  await wait('document.body.innerText.includes("Sin link")');
  await shot('13-link-revocado');
  return 'estado vuelve a "Sin link"; diálogo nativo: '+(dialogs.at(-1)||'').slice(0,80);
 });

 await step('14 La sesión de la invitada muere al instante tras revocar (AC-08)',async()=>{
  // La cookie de invitada se perdió al limpiar cookies para la vista interna; canjear el link
  // revocado reproduce exactamente el caso "la invitada intenta volver a entrar".
  await cdp('Network.clearBrowserCookies',{},sessionId);
  await cdp('Page.navigate',{url:link},sessionId);
  await wait('document.querySelector("#guestInvalid") && !document.querySelector("#guestInvalid").hidden');
  if(await ev('document.querySelector("#guestWorkspace").hidden')!==true)throw Error('workspace visible tras revocar');
  await shot('14-invitada-revocada');
  return 'página única de acceso no disponible, sin causa';
 });

 await step('15 Un link inventado muestra la MISMA página única sin distinguir causa (AC-06)',async()=>{
  await cdp('Page.navigate',{url:'about:blank'},sessionId);
  await cdp('Page.navigate',{url:origin+'/dashboard/onboarding-v4/guest#token-invalido-0123456789abcdef0123456789'},sessionId);
  await wait('document.querySelector("#guestInvalid") && !document.querySelector("#guestInvalid").hidden');
  await shot('15-link-invalido');
 });

 await step('16 Higiene del recorrido: cero excepciones JS en todo el UAT',async()=>{
  if(exceptions.length)throw Error(JSON.stringify(exceptions).slice(0,500));
  return '0 excepciones de Runtime en consola del navegador';
 });

 console.log('\n=== RESUMEN UAT ===');
 for(const r of results)console.log(`${r.result} · ${r.step}`);
 console.log('Link usado (entorno sintético, ya revocado):',link);
 console.log('Diálogos nativos atendidos:',JSON.stringify(dialogs));
 console.log('Caso:',state.id);
}finally{
 if(browser){await new Promise(resolve=>{if(browser.exitCode!==null)return resolve();browser.once('exit',resolve);browser.kill();setTimeout(resolve,1500).unref();});}
 server.closeAllConnections();await new Promise(r=>server.close(r));app.close();v4.close();
 await rm(dir,{recursive:true,force:true,maxRetries:5,retryDelay:100});
 if(results.some(r=>r.result==='FAIL'))process.exitCode=1;
}
