import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {existsSync} from 'node:fs';
import {mkdtemp,mkdir,readFile,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {createHash,randomUUID} from 'node:crypto';
import {CaseStore} from '../src/onboarding-v4/store.js';
import {createCase} from '../src/onboarding-v4/model.js';
import {KnowledgeCatalog} from '../src/onboarding-v4/knowledge-catalog.js';
import {DiscoveryReportService} from '../src/onboarding-v4/discovery-report.js';
import {composeDiscoveryData,clientDiscoveryData,readPublishedData,renderDiscoveryPage} from '../src/onboarding-v4/discovery-data.js';
import {users,actor} from '../test-support/v4-fixture.js';
import {caseWithAzure,syntheticAnalysis} from '../test-support/v4-discovery-fixture.js';

const handoffFor=(caseId,reportId)=>({caseId,reportId,caseUrl:`/dashboard/onboarding-v4/?guideReport=${reportId}#case/${caseId}/context`});
const digest=value=>createHash('sha256').update(value).digest('hex');

test('report handoff binds the admitted case UUID and exact report version',()=>{
 const state=caseWithAzure(),reportId=randomUUID();
 const data=composeDiscoveryData(state,{reportId,analysis:{...syntheticAnalysis,handoff:{caseId:randomUUID()}}});
 assert.deepEqual(data.handoff,handoffFor(state.id,reportId));
 assert.deepEqual(readPublishedData(renderDiscoveryPage(data)).handoff,data.handoff);
});

test('report handoff rejects malformed UUIDs and keeps embedded input escaped',()=>{
 const state=caseWithAzure(),reportId=randomUUID();
 for(const invalid of [null,undefined,'',3675,'../another-case',`${reportId}\"><script>throw 1</script>`]){
  assert.equal(composeDiscoveryData(state,{reportId:invalid}).handoff,null);
  assert.equal(composeDiscoveryData({...state,id:invalid},{reportId}).handoff,null);
 }
 state.functional.title='</script><script>globalThis.injected=true</script> & "texto"';
 const data=composeDiscoveryData(state,{reportId}),html=renderDiscoveryPage(data);
 assert.equal((html.match(/<\/script>/g)||[]).length,1);
 assert.equal(readPublishedData(html).story.title,state.functional.title);
 assert.ok(html.includes('&lt;/script&gt;'),'the document title remains HTML-escaped');
});

test('client copy removes handoff identifiers and preserves existing redaction',()=>{
 const state=caseWithAzure(),reportId=randomUUID(),data=composeDiscoveryData(state,{reportId});
 data.handoff=handoffFor(state.id,reportId);
 data.story.summary='Contacto sintético: editor@example.test';
 const client=clientDiscoveryData(data,{createdAt:'2026-12-08T10:00:00Z',expiresAt:'2026-12-22T10:00:00Z'});
 assert.equal(Object.hasOwn(client,'handoff'),false);
 assert.equal(client.next,null);
 assert.equal(client.board,null);
 assert.doesNotMatch(JSON.stringify(client),new RegExp(`${state.id}|${reportId}|editor@example.test|guideReport=`));
 assert.match(client.story.summary,/correo omitido/);
 assert.deepEqual(data.handoff,handoffFor(state.id,reportId),'sanitizing a copy does not mutate the internal report');
});

async function serviceFixture(t){
 const dir=await mkdtemp(path.join(tmpdir(),'v4-handoff-report-'));
 const store=new CaseStore({dataDir:dir}),catalog=new KnowledgeCatalog();
 const state=createCase({id:randomUUID(),title:'Expediente sintético',actor:actor('ba'),clientRequestId:randomUUID(),payloadHash:'synthetic'});
 const publishRoot=path.join(dir,'published-reports');
 const service=new DiscoveryReportService({store,catalog,users,publishRoot});
 await store.write(state);
 t.after(async()=>{await service.drain();await rm(dir,{recursive:true,force:true});});
 return{dir,store,state,publishRoot,service,catalog};
}

test('new generation includes its version and leaves historical HTML and hash untouched',async t=>{
 const f=await serviceFixture(t),historicalId=randomUUID();
 const historicalData=composeDiscoveryData(f.state);delete historicalData.handoff;
 const historicalHtml=renderDiscoveryPage(historicalData),historicalHash=digest(historicalHtml);
 const historicalDir=path.join(f.publishRoot,'cases',f.state.id,historicalId);
 await mkdir(historicalDir,{recursive:true});await writeFile(path.join(historicalDir,'index.html'),historicalHtml);
 f.state.discoveryReports=[{id:historicalId,caseId:f.state.id,schema:'onboarding.v4.discovery-report.v2',status:'published',version:1,contentHash:historicalHash}];
 await f.store.write(f.state);
 const accepted=await f.service.generate(f.state.id,actor('ba'),{clientRequestId:randomUUID()});
 await f.service.drain();
 const published=await f.service.readPublished({caseId:f.state.id,reportId:accepted.report.id},actor('ba'));
 assert.equal(published.report.version,2);
 assert.deepEqual(readPublishedData(published.html).handoff,handoffFor(f.state.id,accepted.report.id));
 const unchanged=await f.service.readPublished({caseId:f.state.id,reportId:historicalId},actor('ba'));
 assert.equal(unchanged.html,historicalHtml);
 assert.equal(unchanged.report.contentHash,historicalHash);
 assert.equal(digest(await readFile(path.join(historicalDir,'index.html'))),historicalHash);
 assert.equal(Object.hasOwn(readPublishedData(unchanged.html),'handoff'),false);
});

test('reading a published report with its report policy grants no case operations',async t=>{
 const f=await serviceFixture(t);
 const accepted=await f.service.generate(f.state.id,actor('ba'),{clientRequestId:randomUUID()});await f.service.drain();
 const reader=actor('dev');let reportPolicyChecks=0;
 const report=await f.service.readPublished({caseId:f.state.id,reportId:accepted.report.id},reader,{authorize:async state=>{assert.equal(state.id,f.state.id);reportPolicyChecks++;}});
 assert.equal(reportPolicyChecks,1);
 assert.deepEqual(readPublishedData(report.html).handoff,handoffFor(f.state.id,accepted.report.id));
 await assert.rejects(f.service.list(f.state.id,reader),error=>error.status===403);
 await assert.rejects(f.service.generate(f.state.id,reader,{clientRequestId:randomUUID()}),error=>error.status===403);
 await assert.rejects(f.catalog.resolve(await f.store.read(f.state.id),reader),error=>error.status===403);
});

async function browserFixture(t){
 const binary=[process.env.V4_BROWSER_PATH,process.env.CHROME_BIN,'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/usr/bin/chromium','/usr/bin/google-chrome'].filter(Boolean).find(existsSync);
 assert.ok(binary,'Chrome/Chromium is required for the report handoff browser check');
 const dir=await mkdtemp(path.join(tmpdir(),'v4-handoff-page-'));
 const browser=spawn(binary,['--headless=new','--no-sandbox','--disable-gpu','--disable-dev-shm-usage','--no-first-run',`--user-data-dir=${path.join(dir,'profile')}`,'--remote-debugging-pipe'],{stdio:['ignore','ignore','ignore','pipe','pipe']});
 t.after(async()=>{if(browser.exitCode===null&&browser.signalCode===null){const exited=new Promise(resolve=>browser.once('exit',resolve));browser.kill('SIGKILL');await exited;}await rm(dir,{recursive:true,force:true,maxRetries:5,retryDelay:100});});
 let sequence=0,buffer='',page=0;const pending=new Map(),exceptions=[];
 browser.stdio[4].on('data',chunk=>{buffer+=chunk;let end;while((end=buffer.indexOf('\0'))>=0){const response=JSON.parse(buffer.slice(0,end));buffer=buffer.slice(end+1);if(response.method==='Runtime.exceptionThrown')exceptions.push(response.params.exceptionDetails);pending.get(response.id)?.(response);pending.delete(response.id);}});
 const cdp=async(method,params={},sessionId)=>{const id=++sequence,promise=new Promise(resolve=>pending.set(id,resolve));browser.stdio[3].write(JSON.stringify({id,method,params,sessionId})+'\0');const response=await promise;assert.ok(!response.error,JSON.stringify(response.error));return response.result;};
 const {targetId}=await cdp('Target.createTarget',{url:'about:blank'}),{sessionId}=await cdp('Target.attachToTarget',{targetId,flatten:true});
 await cdp('Runtime.enable',{},sessionId);await cdp('Page.enable',{},sessionId);
 const evaluate=async expression=>{const result=await cdp('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true},sessionId);assert.ok(!result.exceptionDetails,JSON.stringify(result.exceptionDetails));return result.result.value;};
 const open=async data=>{const file=path.join(dir,`${++page}.html`);await writeFile(file,renderDiscoveryPage(data));await cdp('Page.navigate',{url:'file://'+file},sessionId);for(let attempt=0;attempt<200;attempt++){if(await evaluate(`location.pathname.endsWith('/${page}.html')&&document.querySelectorAll('.tab').length>0`))return;await new Promise(resolve=>setTimeout(resolve,25));}assert.fail('The report page did not render');};
 return{open,evaluate,exceptions};
}

test('only an internal valid report shows the escaped same-case guide CTA',{timeout:120000},async t=>{
 const state=caseWithAzure(),reportId=randomUUID(),data=composeDiscoveryData(state,{reportId,analysis:syntheticAnalysis});
 state.functional.title='</script><img src=x onerror="globalThis.injected=true">';
 const browser=await browserFixture(t);
 await browser.open({...data,story:{...data.story,title:state.functional.title}});
 assert.equal(await browser.evaluate('document.querySelectorAll("[data-report-guide]").length'),1);
 assert.deepEqual(await browser.evaluate('({href:document.querySelector("[data-report-guide]").getAttribute("href"),text:document.querySelector("[data-report-guide]").textContent})'),{href:handoffFor(state.id,reportId).caseUrl,text:'Continuar con guía'});
 assert.match(await browser.evaluate('document.querySelector("[data-report-handoff]").textContent'),/Revisa las fuentes, incorpora lo elegido y sigue con el mismo expediente/);
 assert.match(await browser.evaluate('document.querySelector("[data-report-handoff]").textContent'),/permisos/);
 assert.equal(await browser.evaluate('Boolean(globalThis.injected)'),false);
 const client=clientDiscoveryData(data,{createdAt:'2026-12-08',expiresAt:'2026-12-22'});
 for(const hidden of [client,{...data,handoff:null},{...data,handoff:{...data.handoff,caseUrl:'javascript:alert(1)'}},{...data,handoff:{...data.handoff,reportId:'../escape'}}]){
  await browser.open(hidden);
  assert.equal(await browser.evaluate('document.querySelectorAll("[data-report-guide],[data-report-handoff]").length'),0);
 }
 assert.deepEqual(browser.exceptions,[]);
});
