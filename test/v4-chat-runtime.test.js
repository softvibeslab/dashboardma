import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
const module=await import('../src/onboarding-v4/hermes-profile-client.js').catch(()=>({}));
const commit='ae2a81ccc00e9b7c06301523e5bb09608397149c';
const profile={profileId:'onboarding-v4',profileRevision:'a'.repeat(64),hermesCommit:commit,modelMode:'real-provider',model:'gpt-6.1-sol',isolation:{hostHomeHidden:true,hostWorkspacesHidden:true,credentialsHidden:true,networkDisabled:true,runtimeReadOnly:true,profileReadOnly:true,capabilitiesDropped:true},capabilities:{ask:true,propose:true,documentary:true},available:true};
const payload={runId:'run-a',actorId:'editor-a',caseId:'case-a',scope:{clientId:'client-a',projectId:'project-a'},context:{manifest:{hash:'b'.repeat(64),sources:[]}},history:[],text:'¿Qué falta?',intent:'ask'};
async function withSocket(fn){const dir=await mkdtemp(join(tmpdir(),'v4-runtime-'));let mode='real',seen=[];
 const server=http.createServer(async(req,res)=>{let body='';for await(const part of req)body+=part;seen.push({path:req.url,body:JSON.parse(body),authorization:req.headers.authorization});
 let result=req.url==='/health'?{...profile,modelMode:mode==='fixture'?'deterministic-fixture':'real-provider'}:{text:'Falta precisar los criterios.',operations:[],citations:[],coverage:'case-only',profile:{...profile},runId:payload.runId,actorId:payload.actorId,caseId:payload.caseId,contextHash:mode==='wrong-binding'?'wrong':payload.context.manifest.hash};
 res.writeHead(200,{'content-type':'application/json'});res.end(JSON.stringify(result));});
 await new Promise(r=>server.listen(join(dir,'profile.sock'),r));try{await fn({socketPath:join(dir,'profile.sock'),seen,setMode:value=>mode=value});}finally{await new Promise(r=>server.close(r));await rm(dir,{recursive:true,force:true});}}
test('profile client refuses unavailable or fixture profiles and never selects a default profile',async()=>{
 assert.equal(typeof module.HermesProfileClient,'function','The dedicated profile transport must exist');
 assert.equal((await new module.HermesProfileClient().available()).available,false);
 await withSocket(async({socketPath,setMode})=>{const client=new module.HermesProfileClient({socketPath,key:'k'.repeat(32)});assert.equal((await client.available()).available,true);setMode('fixture');assert.equal((await client.available()).available,false);});
});
test('profile transport binds results to run actor case and context and sends only Unix authenticated requests',async()=>{
 assert.equal(typeof module.HermesProfileClient,'function','The profile transport must bind real outputs');
 await withSocket(async({socketPath,seen,setMode})=>{const client=new module.HermesProfileClient({socketPath,key:'k'.repeat(32)});const out=await client.generate(payload);assert.equal(out.text,'Falta precisar los criterios.');assert.equal(seen.at(-1).authorization,'Bearer '+'k'.repeat(32));assert.equal(seen.at(-1).body.intent,'ask');setMode('wrong-binding');await assert.rejects(client.generate(payload),error=>error.code==='invalid-output');});
});
test('runtime enforces SOUL loading, read-only tools, serialized provider budget, and durable replay',()=>{
 const result=execFileSync('python3',['test-support/v4_runtime_contract_test.py'],{encoding:'utf8'});assert.match(result,/runtime-contract: PASS/);
});
