import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {createV4Server} from '../src/onboarding-v4/server.js';
import {DocumentaryAI} from '../src/onboarding-v3/documentary-ai.js';
import {users} from '../test-support/v4-fixture.js';

test('V4 Chrome generates bounded summary and enrichment only after confirmation and preserves the human draft',{timeout:120000},async()=>{
  const chrome=[process.env.V4_BROWSER_PATH,process.env.CHROME_BIN,'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/usr/bin/chromium','/usr/bin/chromium-browser','/usr/bin/google-chrome'].find(value=>value&&existsSync(value));
  assert.ok(chrome,'Chrome/Chromium is required; set V4_BROWSER_PATH.');
  const dir=await mkdtemp(path.join(tmpdir(),'v4-generation-browser-')),requests=[];
  const snapshot={organization:'https://dev.azure.com/MobileappsAmerica',project:'agileNestCorp',root:{id:901,rev:3,
    fields:{'System.TeamProject':'agileNestCorp','System.Title':'Fuente extensa sintética','System.Description':'Necesidad humana original: consultar productos.',
      'Microsoft.VSTS.Common.AcceptanceCriteria':'Mostrar coincidencias.'},comments:{items:[{id:3,version:1,text:'Comentario sintético.'}]},
    attachments:[{name:'wireframe.pdf',status:'metadata-only'},{name:'synthetic-long-document.txt',status:'extracted',text:'Dato sintético á😀 "documentado". '.repeat(6000)}]},children:[]};
  const documentaryAI=new DocumentaryAI({model:'synthetic-browser',transport:async payload=>{
    requests.push(payload);const cited=text=>({text,sourceRefs:['AZ-901-r3:description']});
    if(payload.purpose==='summary')return {businessNeed:cited('Resumen propuesto para revisión.'),scope:[],criteria:[cited('Criterio del resumen.')],ambiguities:[],questions:[],attachments:[],instruction:'Revisar con el equipo.'};
    return {context:'Enriquecimiento propuesto para revisión.',constraints:'Pendiente de confirmación humana.',criteria:[cited('Criterio del enriquecimiento.')],questions:[],limitations:[]};
  }});
  const azureIntake={configured:()=>true,search:async()=>({items:[{id:901,title:'Fuente extensa sintética',project:'agileNestCorp'}]}),read:async()=>structuredClone(snapshot)};
  const server=createV4Server({authMode:'local-review',dataDir:path.join(dir,'data'),users:users.map(user=>({...user,token:`synthetic-generation-${user.id}-token`})),documentaryAI,azureIntake});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const base=`http://127.0.0.1:${server.address().port}/dashboard/onboarding-v4`;
  const browser=spawn(chrome,['--headless=new','--no-sandbox','--disable-gpu','--disable-dev-shm-usage','--no-first-run',`--user-data-dir=${path.join(dir,'profile')}`,'--remote-debugging-pipe'],{stdio:['ignore','ignore','ignore','pipe','pipe']});
  let sequence=0,buffer='';const pending=new Map(),errors=[];
  browser.stdio[4].on('data',chunk=>{buffer+=chunk;let end;while((end=buffer.indexOf('\0'))>=0){const message=JSON.parse(buffer.slice(0,end));buffer=buffer.slice(end+1);
    if(message.method==='Runtime.exceptionThrown'||message.method==='Runtime.consoleAPICalled'&&message.params.type==='error')errors.push(message.params);
    if(message.method==='Log.entryAdded'&&message.params.entry.level==='error'&&['javascript','security'].includes(message.params.entry.source))errors.push(message.params.entry);
    pending.get(message.id)?.(message);pending.delete(message.id);
  }});
  const cdp=async(method,params={},sessionId)=>{const id=++sequence,promise=new Promise(resolve=>pending.set(id,resolve));browser.stdio[3].write(JSON.stringify({id,method,params,sessionId})+'\0');const response=await promise;if(response.error)throw Error(JSON.stringify(response.error));return response.result;};
  try{
    const {targetId}=await cdp('Target.createTarget',{url:'about:blank'}),{sessionId}=await cdp('Target.attachToTarget',{targetId,flatten:true});
    const evaluate=async expression=>{const result=await cdp('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true},sessionId);if(result.exceptionDetails)throw Error(result.exceptionDetails.exception?.description||result.exceptionDetails.text);return result.result?.value;};
    const wait=async expression=>{for(let count=0;count<200;count++){if(await evaluate(expression))return;await new Promise(resolve=>setTimeout(resolve,40));}throw Error(`Browser wait: ${expression}\n`+await evaluate('document.body.innerText'));};
    const fill=(selector,value)=>evaluate(`(()=>{const element=document.querySelector(${JSON.stringify(selector)});if(!element)throw Error('Missing input');element.value=${JSON.stringify(value)};element.dispatchEvent(new Event('input',{bubbles:true}));element.dispatchEvent(new Event('change',{bubbles:true}));})()`);
    const click=selector=>evaluate(`(()=>{const element=document.querySelector(${JSON.stringify(selector)});if(!element)throw Error('Missing control '+${JSON.stringify(selector)});element.click();})()`);
    await cdp('Runtime.enable',{},sessionId);await cdp('Page.enable',{},sessionId);await cdp('Log.enable',{},sessionId);
    await cdp('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:1,mobile:false},sessionId);
    await cdp('Page.navigate',{url:base},sessionId);
    await wait('!!document.querySelector("#loginForm")');await fill('#token','synthetic-generation-ba-token');
    await evaluate('document.querySelector("#loginForm").requestSubmit()');await wait('!!document.querySelector("[data-action=import-azure]")');
    await click('[data-action="import-azure"]');await fill('#modal input[name="q"]','901');
    await evaluate('document.querySelector("[data-form=azure-search]").requestSubmit()');await wait('!!document.querySelector("[data-action=import-ticket]")');
    await click('[data-action="import-ticket"]');await wait('!!document.querySelector("[data-action=ai-preview]")');
    const caseId=await evaluate('location.hash.split("/")[1]');
    const read=()=>evaluate(`fetch(${JSON.stringify(base+'/api/cases/'+caseId)}).then(response=>response.json()).then(value=>value.case)`);
    const before=await read();
    await click('[data-action="ai-preview"]');await wait('!!document.querySelector("#ai-preview-result [data-context-coverage=partial]")');
    assert.equal(requests.length,0,'Preview never invokes a model');
    assert.match(await evaluate('document.querySelector("#ai-preview-result").textContent'),/Contexto parcial por extensión/);
    await evaluate('window.confirmCalls=[];window.confirm=message=>{window.confirmCalls.push(message);return false;}');
    await click('[data-action="ai-generate"]');await wait('window.confirmCalls.length===1');
    assert.match(await evaluate('window.confirmCalls[0]'),/contexto parcial/);
    assert.equal(requests.length,0,'Cancelling generation leaves the transport untouched');
    assert.equal((await read()).aiExecutions.length,0,'Cancelling does not reserve an execution');
    await evaluate('window.confirm=()=>true');await click('[data-action="ai-generate"]');await wait('document.querySelectorAll("[data-form=ai-adopt]").length===1');
    if(await evaluate('document.querySelector(".proposal-review-dialog")?.open'))await click('[data-review-close]');
    await wait('document.querySelector("[data-chat-launcher]").dataset.hermesState==="completed"');
    assert.match(await evaluate('document.querySelector("[data-hermes-activity]").textContent'),/resumen para revisar/i,'Real async generation is reported without claiming adoption');
    assert.equal(requests.length,1);
    assert.equal(requests[0].purpose,'summary');
    assert.ok(Buffer.byteLength(JSON.stringify(requests[0]))<=40000);
    assert.match(await evaluate('document.querySelector("[data-form=ai-adopt]").textContent'),/Resumen para conversar/);
    assert.ok(await evaluate('!!document.querySelector("[data-form=ai-adopt] [data-context-coverage=partial]")'));
    assert.equal((await read()).functional.need,before.functional.need,'Summary generation never applies its suggested need');
    await click('[data-action="review-summary"]');await wait('document.querySelector("#ai-include-summary").disabled===false');
    await fill('#ai-purpose','enrich');await evaluate('document.querySelector("#ai-include-summary").checked=true');
    await click('[data-action="ai-generate"]');await wait('document.querySelectorAll("[data-form=ai-adopt]").length===2');
    if(await evaluate('document.querySelector(".proposal-review-dialog")?.open'))await click('[data-review-close]');
    assert.equal(requests.length,2);assert.equal(requests[1].purpose,'enrich');
    assert.ok(requests[1].derivatives.reviewedSummary,'Explicitly reviewed summary is included');
    assert.ok(Buffer.byteLength(JSON.stringify(requests[1]))<=40000);
    assert.match(await evaluate('document.querySelector("[data-form=ai-adopt]").textContent'),/Propuesta para el funcional/);
    const after=await read();
    assert.equal(after.functional.need,before.functional.need,'Enrichment generation never applies its suggested need');
    assert.deepEqual(after.sourceSnapshots,before.sourceSnapshots,'Original evidence survives both generations');
    assert.equal(after.proposals.length,2);
    for(const [width,height,label]of [[1440,1000,'desktop'],[390,844,'mobile']]){
      await cdp('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width===390},sessionId);
      await evaluate('document.querySelector("[data-panel=ai]").scrollIntoView();new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))');
      assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth'),true,`No horizontal overflow at ${width}`);
      const shot=await cdp('Page.captureScreenshot',{format:'png'},sessionId);await writeFile(path.join(dir,`generation-${label}.png`),Buffer.from(shot.data,'base64'));
    }
    assert.deepEqual(errors,[],'No runtime, console or security errors');
    console.log('V4 generation browser evidence:',dir);
  }finally{
    browser.kill('SIGTERM');await new Promise(resolve=>{if(browser.exitCode!==null)return resolve();browser.once('exit',resolve);});
    await new Promise(resolve=>server.close(resolve));await rm(path.join(dir,'profile'),{recursive:true,force:true,maxRetries:5,retryDelay:100});
  }
});
