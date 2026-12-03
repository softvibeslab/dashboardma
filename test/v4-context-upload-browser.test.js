import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {spawn} from 'node:child_process';
import {mkdtemp,writeFile,readFile,rm} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
const root=path.resolve('public/onboarding-v4'),base='/dashboard/onboarding-v4',ids=['11111111-1111-4111-8111-111111111111','22222222-2222-4222-8222-222222222222'];
const deferred=()=>{let resolve;const promise=new Promise(r=>resolve=r);return {promise,resolve};};
function fixture(){
 const actor={id:'editor',displayName:'Synthetic Editor',roles:['editor']};
 const views=Object.fromEntries(ids.map((id,i)=>[id,{actor,identities:[actor],permissions:{canEdit:true},integrations:{ai:{enabled:false}},case:{id,revision:1,functionalVersion:1,functional:{title:'Upload case '+(i?'B':'A'),need:'Synthetic need',questions:[],criteria:[],scenarios:[]},assignments:{},sourceSnapshots:[],proposals:[],aiExecutions:[],seedVersions:[],summaryReviews:[],history:[],comments:[]},nextActions:[],blockers:[]}]));
 const contexts=Object.fromEntries(ids.map(id=>[id,{caseRevision:1,selection:{revision:0,selectedSourceIds:[]},sources:[],files:[],urls:[],jobs:[],currentGraphId:null,coverage:{partial:false}}]));
 const requests=[];let heldUpload=null,heldRead=null,mode='success';
 const json=(res,status,value)=>{res.writeHead(status,{'content-type':'application/json'});res.end(JSON.stringify(value));};
 return {requests,contexts,holdUpload(){heldUpload=deferred();return heldUpload;},holdRead(){heldRead=deferred();return heldRead;},setMode(value){mode=value;},async handle(req,res){
  const route=new URL(req.url,'http://fixture').pathname.slice((base+'/api').length);let raw='';for await(const chunk of req)raw+=chunk;requests.push({route,method:req.method,raw});
  if(route==='/config')return json(res,200,{basePath:base,authMode:'local-review'});
  if(route==='/access')return json(res,200,{actor,identities:[actor],permissions:{canEdit:true}});
  if(route==='/cases')return json(res,200,{items:ids.map(id=>({id,title:views[id].case.functional.title,workflowState:'draft'})),total:2});
  const match=route.match(/^\/cases\/([^/]+)(.*)$/),id=match?.[1],tail=match?.[2];if(!views[id])return json(res,404,{});
  if(!tail)return json(res,200,views[id]);
  if(tail==='/context'&&req.method==='GET'){const snapshot=structuredClone(contexts[id]);if(heldRead){const hold=heldRead;heldRead=null;hold.started=true;await hold.promise;}return json(res,200,snapshot);}
  if(tail==='/context/files'&&req.method==='POST'){
   const metadata=JSON.parse(raw.match(/name="metadata"\r\n\r\n([^\r]+)/)[1]);requests.at(-1).metadata=metadata;
   if(heldUpload){const hold=heldUpload;heldUpload=null;hold.started=true;await hold.promise;}
   if(mode==='conflict'){mode='success';views[id].case.revision+=10;contexts[id].caseRevision=views[id].case.revision;return json(res,409,{error:{code:'stale-revision',message:'La ficha cambió.'}});}
   if(mode==='lost'){mode='success';res.writeHead(202,{'content-type':'application/json','content-length':'1000'});res.write('{"accepted":');setTimeout(()=>res.destroy(),10);return;}
   if(metadata.expectedRevision!==views[id].case.revision)return json(res,409,{error:{code:'stale-revision',message:'La ficha cambió.'}});
   views[id].case.revision++;contexts[id].caseRevision=views[id].case.revision;return json(res,202,{caseRevision:views[id].case.revision});
  }
  return json(res,404,{});
 }};
}
test('upload batch stays in its originating case, stops on conflict and waits for fresh metadata',{timeout:90000},async()=>{
 const binary=[process.env.V4_BROWSER_PATH,process.env.CHROME_BIN,'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/usr/bin/chromium','/usr/bin/google-chrome'].find(p=>p&&existsSync(p));assert.ok(binary,'Chrome required');
 const dir=await mkdtemp(path.join(tmpdir(),'v4-upload-browser-')),files=[path.join(dir,'first.txt'),path.join(dir,'second.txt')];for(const file of files)await writeFile(file,'Synthetic batch content');const f=fixture(),errors=[];
 const server=http.createServer((req,res)=>void(async()=>{const pathname=new URL(req.url,'http://fixture').pathname;if(pathname.startsWith(base+'/api'))return f.handle(req,res);const name=pathname===base+'/'?'index.html':pathname.slice(base.length+1);if(!/^[a-z0-9.-]+$/.test(name)){res.writeHead(404);return res.end();}let content=await readFile(path.join(root,name));if(name==='index.html')content=Buffer.from(content.toString().replaceAll('__V4_BASE__',base));res.writeHead(200,{'content-type':name.endsWith('.js')?'text/javascript':name.endsWith('.css')?'text/css':'text/html'});res.end(content);})().catch(err=>{errors.push(err.stack);res.writeHead(500);res.end('{}');}));await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=spawn(binary,['--headless=new','--no-sandbox','--disable-gpu','--no-first-run',`--user-data-dir=${path.join(dir,'profile')}`,'--remote-debugging-pipe'],{stdio:['ignore','ignore','ignore','pipe','pipe']});let sequence=0,buffer='';const pending=new Map();browser.stdio[4].on('data',chunk=>{buffer+=chunk;let end;while((end=buffer.indexOf('\0'))>=0){const m=JSON.parse(buffer.slice(0,end));buffer=buffer.slice(end+1);if(m.method==='Runtime.exceptionThrown')errors.push(m.params);pending.get(m.id)?.(m);pending.delete(m.id);}});const cdp=async(method,params={},sessionId)=>{const id=++sequence,p=new Promise(r=>pending.set(id,r));browser.stdio[3].write(JSON.stringify({id,method,params,sessionId})+'\0');const r=await p;if(r.error)throw Error(JSON.stringify(r.error));return r.result;};
 try{
  const {targetId}=await cdp('Target.createTarget',{url:'about:blank'}),{sessionId}=await cdp('Target.attachToTarget',{targetId,flatten:true});const ev=async expression=>{const r=await cdp('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true},sessionId);if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result?.value;};const wait=async predicate=>{for(let i=0;i<240;i++){if(await predicate())return;await new Promise(r=>setTimeout(r,25));}throw Error('Browser wait failed: '+await ev('document.body.innerText'));};const click=selector=>ev(`document.querySelector(${JSON.stringify(selector)}).click()`);const upload=async(selected=files)=>{const {root:documentNode}=await cdp('DOM.getDocument',{},sessionId),{nodeId}=await cdp('DOM.querySelector',{nodeId:documentNode.nodeId,selector:'input[type=file]'},sessionId);await cdp('DOM.setFileInputFiles',{nodeId,files:selected},sessionId);};const posts=()=>f.requests.filter(r=>r.method==='POST'&&r.route.endsWith('/context/files'));
  await cdp('Runtime.enable',{},sessionId);await cdp('Page.navigate',{url:`http://127.0.0.1:${server.address().port}${base}/#case/${ids[0]}/context`},sessionId);await wait(()=>ev('!!document.querySelector(".context-selection-summary")'));
  const hold=f.holdUpload();await upload();await wait(()=>hold.started);await click('[data-scope=team]');await wait(()=>ev(`!!document.querySelector('[data-open="${ids[1]}"]')`));await click(`[data-open="${ids[1]}"]`);await wait(()=>ev('document.querySelector("h1")?.textContent==="Upload case B" && !!document.querySelector(".context-selection-summary")'));hold.resolve();await wait(()=>ev('!document.querySelector("[data-context-upload]").disabled'));await new Promise(r=>setTimeout(r,200));assert.deepEqual(posts().map(r=>r.route),[`/cases/${ids[0]}/context/files`],'navigation must stop the remaining files instead of uploading them to B');
  f.setMode('conflict');let count=posts().length;await upload();await wait(()=>ev('document.querySelector(".context-workspace [role=alert]")?.textContent.includes("first.txt")'));assert.equal(posts().length,count+1,'409 stops the rest of the batch');assert.match(await ev('document.querySelector(".context-workspace [role=alert]").textContent'),/second\.txt/);assert.ok(f.requests.some(r=>r.route===`/cases/${ids[1]}/context`&&r.method==='GET'));await upload([files[0]]);await wait(()=>ev('!document.querySelector("[data-context-upload]").disabled'));assert.equal(posts().at(-1).metadata.expectedRevision,f.contexts[ids[1]].caseRevision-1,'explicit retry uses refreshed revision');
  f.setMode('lost');count=posts().length;await upload();await wait(()=>ev('document.querySelector(".context-workspace [role=alert]")?.textContent.includes("No pudimos confirmar")'));await new Promise(r=>setTimeout(r,200));assert.equal(posts().length,count+1,'uncertain response is never automatically resubmitted');assert.match(await ev('document.querySelector(".context-workspace [role=alert]").textContent'),/second\.txt/);
  const read=f.holdRead();await click('[data-context-refresh]');await wait(()=>read.started);count=posts().length;await upload();await wait(()=>posts().length===count+1);read.resolve();await wait(()=>posts().length===count+2);await wait(()=>ev('!document.querySelector("[data-context-upload]").disabled'));assert.equal(posts().at(-1).metadata.expectedRevision,posts().at(-2).metadata.expectedRevision+1,'second upload waits for fresh metadata after the older GET');assert.deepEqual(errors,[]);
 }finally{browser.kill('SIGTERM');await new Promise(r=>browser.once('exit',r));server.closeAllConnections();await new Promise(r=>server.close(r));await rm(dir,{recursive:true,force:true});}
});
