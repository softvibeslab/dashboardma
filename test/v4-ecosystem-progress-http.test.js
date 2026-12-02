import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {createV4Server} from '../src/onboarding-v4/server.js';
import {CaseStore} from '../src/onboarding-v4/store.js';
import {createCase,applyAction} from '../src/onboarding-v4/model.js';
import {users as originalUsers,actor,caseId} from '../test-support/v4-fixture.js';
const base='/dashboard/onboarding-v4';
async function fixture(t){
 const dataDir=await mkdtemp(path.join(tmpdir(),'v4-e360-progress-')),store=new CaseStore({dataDir});
 const users=originalUsers.map(u=>({...u,token:`synthetic-ecosystem-${u.id}-2026`}));
 let state=createCase({id:caseId(801),title:'Solicitud sintética',actor:actor('ba'),clientRequestId:randomUUID(),payloadHash:'fixture'});
 state=applyAction(state,{type:'functional',expectedRevision:state.revision,clientRequestId:randomUUID(),functional:{need:'Consultar el estado de una solicitud.'}},actor('ba'),users);
 state=applyAction(state,{type:'assignments',expectedRevision:state.revision,clientRequestId:randomUUID(),functionalApproverId:'reviewer'},actor('ba'),users);await store.write(state);
 const server=createV4Server({dataDir,users,authMode:'local-review'});await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin=`http://127.0.0.1:${server.address().port}`,cookies={};
 const request=async(tail='',{who='ba',body,anonymous=false}={})=>{
  if(!anonymous&&!cookies[who]){const res=await fetch(origin+base+'/api/login',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify({token:users.find(u=>u.id===who).token})});cookies[who]=res.headers.get('set-cookie').split(';')[0];}
  const res=await fetch(origin+base+'/api/cases/'+state.id+tail,{method:body?'POST':'GET',headers:{origin,'content-type':'application/json',...(!anonymous?{cookie:cookies[who]}:{})},...(body?{body:JSON.stringify(body)}:{})});return {status:res.status,body:await res.json()};
 };
 t.after(async()=>{server.closeAllConnections();await new Promise(r=>server.close(r));await rm(dataDir,{recursive:true,force:true});});return {request,store,id:state.id};
}
test('five stage percentages come from saved requirements and empty questions are unevaluated',async t=>{
 const f=await fixture(t),res=await f.request();assert.equal(res.status,200);
 assert.ok(res.body.stageProgress,'case view must expose evaluated stage requirements');
 const stages=res.body.stageProgress.stages;assert.deepEqual(stages.map(s=>s.id),['context','functional','questions','review','delivery']);
 for(const s of stages){assert.equal(s.percent,s.total?Math.floor(100*s.completed/s.total):null);assert.ok(s.percent!==100||s.blockers.length===0);}
 assert.equal(stages.find(s=>s.id==='questions').percent,null);assert.ok(res.body.stageProgress.criticalPath.length);
});
test('context review is authenticated, bound, idempotent and invalidated when the source changes',async t=>{
 const f=await fixture(t);assert.equal((await f.request('/ecosystem',{anonymous:true})).status,401);
 let view=(await f.request()).body;const input={action:'review-context',expectedRevision:view.case.revision,clientRequestId:randomUUID(),rationale:'Revisé el contexto manual y sus límites.'};
 let res=await f.request('/ecosystem/checkpoints',{body:input});assert.equal(res.status,200,JSON.stringify(res.body));assert.equal(res.body.stageProgress.stages[0].percent,100);
 const replay=await f.request('/ecosystem/checkpoints',{body:input});assert.equal(replay.status,200);assert.equal(replay.body.case.revision,res.body.case.revision);
 const record=await f.store.read(f.id);record.functional.need='Nueva necesidad sintética';record.functionalVersion++;record.revision++;await f.store.write(record);
 res=await f.request();assert.ok(res.body.stageProgress.stages[0].percent<100);assert.ok(res.body.stageProgress.stages[0].requirements.some(r=>r.id==='context.review'&&r.status!=='complete'));
});
test('checkpoint acceptance needs independent human and exact artifact, never generated evidence',async t=>{
 const f=await fixture(t);let view=(await f.request()).body;
 let r=await f.request('/ecosystem/checkpoints',{body:{action:'review-context',expectedRevision:view.case.revision,clientRequestId:randomUUID(),rationale:'Contexto revisado.'}});assert.equal(r.status,200,JSON.stringify(r.body));view=r.body;
 const cp=view.ecosystem.checkpoints.find(c=>c.id==='cp0');assert.ok(cp.artifactHash);
 let input={action:'decide',checkpointId:'cp0',artifactHash:cp.artifactHash,decision:'approve',reason:'Fuente y alcance inicial revisados.',expectedRevision:view.case.revision,clientRequestId:randomUUID()};
 assert.equal((await f.request('/ecosystem/checkpoints',{body:input})).status,403);
 r=await f.request('/ecosystem/checkpoints',{who:'reviewer',body:input});assert.equal(r.status,200,JSON.stringify(r.body));assert.equal(r.body.ecosystem.checkpoints[0].status,'approved');
 const cp4=r.body.ecosystem.checkpoints.find(c=>c.id==='cp4');input={...input,checkpointId:'cp4',artifactHash:cp4.artifactHash,expectedRevision:r.body.case.revision,clientRequestId:randomUUID()};
 assert.equal((await f.request('/ecosystem/checkpoints',{who:'reviewer',body:input})).status,409);
 const artifacts=await f.request('/ecosystem/artifacts');assert.equal(artifacts.status,200);assert.match(artifacts.body.markdown,/CP4/);assert.match(artifacts.body.markdown,/Pendiente|pendiente/);
 assert.equal((await f.request('/ecosystem/checkpoints',{who:'reviewer',body:{...input,action:'record-evidence',title:'Prueba',reference:'https://example.test/run/1',result:'passed',executedAt:'2999-01-01T00:00:00Z',notes:'Futura'}})).status,400);
});
