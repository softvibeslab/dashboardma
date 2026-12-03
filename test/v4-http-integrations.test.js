import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp, readFile, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {createV4Server} from '../src/onboarding-v4/server.js';
import {DocumentaryAI} from '../src/onboarding-v3/documentary-ai.js';

const base='/dashboard/onboarding-v4';
const users=[
  {id:'ba',name:'Editor sintético',roles:['editor','coordinator'],token:'v4-synthetic-editor-token'},
  {id:'qa',name:'QA sintético',roles:['qa'],token:'v4-synthetic-qa-token'},
  {id:'reviewer',name:'Revisor sintético',roles:['reviewer'],token:'v4-synthetic-reviewer-token'}
];
const snapshot=(id=901,rev=1)=>({organization:'https://dev.azure.com/MobileappsAmerica',project:'agileNestCorp',fetchedAt:'2026-11-26T12:00:00Z',
  root:{id,rev,fetchedAt:'2026-11-26T12:00:00Z',fields:{'System.TeamProject':'agileNestCorp','System.Title':`Funcionalidad sintética ${id}`,
    'System.Description':'<p>Consultar productos sintéticos.</p>','Microsoft.VSTS.Common.AcceptanceCriteria':'Mostrar indicación si no hay resultados.'},
    comments:{items:[]},attachments:[{name:'rules.md',status:'extracted',text:'Consultar por nombre.'},{name:'mockup.pdf',status:'metadata-only'}]},children:[]});
const output=request=>{
  const ref=Object.keys(request.sourceRefs).find(key=>key.endsWith(':description'));
  const cite=text=>({text,sourceRefs:[ref]});
  return request.purpose==='summary'
    ?{businessNeed:cite('Necesidad propuesta revisable.'),scope:[cite('Consulta por nombre.')],criteria:[cite('Mensaje de resultados vacíos.')],ambiguities:[],questions:[cite('¿Se permiten coincidencias parciales?')],attachments:[],instruction:'Revisar con Negocio.'}
    :{context:'Contexto enriquecido propuesto.',constraints:'La maqueta no se ha leído.',criteria:[cite('Mostrar resultados por nombre.')],questions:[cite('¿Se requiere una longitud mínima?')],limitations:[cite('Solo fuentes extraídas.') ]};
};

async function fixture(t,{transport}={}){
  const dir=await mkdtemp(path.join(tmpdir(),'dashboardma-v4-integrated-http-'));
  const requests=[],reads=[],sourceRevisions=new Map();
  const documentaryAI=new DocumentaryAI({model:'synthetic-documentary-fixture',transport:async request=>{
    requests.push(structuredClone(request));return transport?transport(request):output(request);
  }});
  const azureIntake={configured:()=>true,search:async q=>({items:[{id:901,project:'agileNestCorp',title:'Funcionalidad sintética'}],q}),read:async id=>{
    reads.push(id);return snapshot(id,sourceRevisions.get(id)||1);
  }};
  const server=createV4Server({dataDir:dir,users,authMode:'local-review',azureIntake,documentaryAI});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const origin=`http://127.0.0.1:${server.address().port}`,cookies={};
  t.after(async()=>{server.closeAllConnections?.();await new Promise(resolve=>server.close(resolve));await rm(dir,{recursive:true,force:true});});
  async function req(route,{actor='ba',method='GET',body}={}){
    const response=await fetch(origin+base+route,{method,headers:{...(cookies[actor]?{cookie:cookies[actor]}:{}),...(method==='POST'?{origin,'content-type':'application/json'}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})});
    return {status:response.status,data:await response.json()};
  }
  for(const user of users){
    const response=await fetch(origin+base+'/api/login',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify({token:user.token})});
    assert.equal(response.status,200);cookies[user.id]=response.headers.get('set-cookie').split(';')[0];
  }
  const get=async id=>{const r=await req(`/api/cases/${id}`);assert.equal(r.status,200,JSON.stringify(r.data));return r.data;};
  const imported=async(workItemId=901,clientRequestId=randomUUID())=>{const r=await req('/api/cases/import-azure',{method:'POST',body:{clientRequestId,workItemId}});assert.ok([200,201].includes(r.status),JSON.stringify(r.data));return r.data;};
  const post=async(id,route,view,extra={},actor='ba')=>req(`/api/cases/${id}/${route}`,{actor,method:'POST',body:{clientRequestId:randomUUID(),expectedRevision:view.case.revision,...extra}});
  const generate=async(view,{executionId=randomUUID(),purpose='summary',includeSummary=false}={})=>{
    // Fixture explicitly consents to the metadata-only Azure PDF in this selection.
    const body={executionId,expectedRevision:view.case.revision,purpose,includeSummary,allowPartial:true};
    const result=await req(`/api/cases/${view.case.id}/ai/generate`,{method:'POST',body});
    return {...result,body};
  };
  const finished=async(id,executionId)=>{
    for(let i=0;i<150;i++){
      const view=await get(id),job=view.case.aiExecutions.find(item=>item.executionId===executionId);
      if(job&&job.status!=='in-progress')return {view,job};
      await new Promise(resolve=>setTimeout(resolve,10));
    }
    assert.fail('La ejecución sintética no terminó dentro del plazo de la prueba');
  };
  return {dir,req,get,imported,post,generate,finished,requests,reads,sourceRevisions};
}

test('V4 HTTP Azure import refresh and request replay preserve separate human cases',async t=>{
  const f=await fixture(t),key=randomUUID();
  let v=await f.imported(901,key);const id=v.case.id;
  const replay=await f.imported(901,key);assert.equal(replay.case.id,id);assert.equal(f.reads.length,1);
  const duplicate=await f.imported(901);assert.equal(duplicate.case.id,id);assert.equal(duplicate.case.functionalVersion,v.case.functionalVersion);
  v=duplicate; // Its new request receipt advances the case revision, not the functional version.
  assert.equal((await f.req('/api/cases')).data.total,1);
  const other=await f.imported(902);assert.notEqual(other.case.id,id);assert.equal((await f.req('/api/cases')).data.total,2);
  let r=await f.post(id,'functional',v,{functional:{...v.case.functional,need:'Texto humano conservado.'},sectionDeclarations:v.case.sectionDeclarations});
  assert.equal(r.status,200,JSON.stringify(r.data));v=r.data;
  f.sourceRevisions.set(901,2);
  const body={expectedRevision:v.case.revision,clientRequestId:randomUUID()};
  r=await f.req(`/api/cases/${id}/azure-refresh`,{method:'POST',body});assert.equal(r.status,200,JSON.stringify(r.data));v=r.data;
  assert.equal(v.case.sourceSnapshots.length,2);assert.equal(v.case.functional.need,'Texto humano conservado.');assert.equal(v.case.sourceReconciliationRequired,true);
  const readCount=f.reads.length;
  const refreshReplay=await f.req(`/api/cases/${id}/azure-refresh`,{method:'POST',body});assert.equal(refreshReplay.status,200,JSON.stringify(refreshReplay.data));assert.equal(f.reads.length,readCount);
  assert.equal((await f.post(id,'submit-review',v)).status,409);
  r=await f.post(id,'functional',v,{functional:v.case.functional,sectionDeclarations:v.case.sectionDeclarations});assert.equal(r.status,200);assert.equal(r.data.case.sourceReconciliationRequired,false);
  assert.equal((await f.get(other.case.id)).case.sourceSnapshots.length,1);
});

test('V4 HTTP duplicate-ticket imports reserve request IDs against later payload changes',async t=>{
  const f=await fixture(t);await f.imported(901);
  const key=randomUUID();await f.imported(901,key);
  const reused=await f.req('/api/cases/import-azure',{method:'POST',body:{clientRequestId:key,workItemId:902}});
  assert.equal(reused.status,409,'A duplicate-ticket import must still reserve its request identity');
  assert.equal((await f.req('/api/cases')).data.total,1);
});

test('V4 HTTP completes AI ledger and explicitly adopts selected fields with idempotent replay',async t=>{
  const f=await fixture(t);let v=await f.imported();const id=v.case.id,original=structuredClone(v.case.functional);
  const execution=await f.generate(v);assert.equal(execution.status,202,JSON.stringify(execution.data));
  let {view,job}=await f.finished(id,execution.body.executionId);v=view;assert.equal(job.status,'completed',JSON.stringify(job));
  assert.deepEqual(v.case.functional,original);assert.equal(v.case.functionalDecisions.length,0);
  const proposal=v.case.proposals.at(-1);assert.equal(proposal.status,'generated-pending-review');
  assert.equal(proposal.caseId,id);assert.equal(proposal.sourceHash,v.case.sourceSnapshots.at(-1).sourceHash);
  const body={expectedRevision:v.case.revision,clientRequestId:randomUUID(),proposalId:proposal.id,outputHash:proposal.outputHash,selection:['need','criterion:0']};
  let adopted=await f.req(`/api/cases/${id}/ai/adopt`,{method:'POST',body});assert.equal(adopted.status,200,JSON.stringify(adopted.data));
  assert.equal(adopted.data.case.functional.need,'Necesidad propuesta revisable.');assert.equal(adopted.data.case.functional.criteria.length,1);assert.equal(adopted.data.case.functional.questions.length,0);
  assert.equal(adopted.data.case.functional.criteria[0].authorId,'ba');assert.equal(adopted.data.case.functionalDecisions.length,0);
  const adoptedVersion=adopted.data.case.functionalVersion;
  adopted=await f.req(`/api/cases/${id}/ai/adopt`,{method:'POST',body});assert.equal(adopted.status,200);assert.equal(adopted.data.case.functionalVersion,adoptedVersion);
  const repeated=await f.req(`/api/cases/${id}/ai/generate`,{method:'POST',body:execution.body});assert.equal(repeated.status,200);assert.equal(f.requests.length,1);
  const disk=JSON.parse(await readFile(path.join(f.dir,'cases',id+'.json'),'utf8'));assert.equal(disk.aiExecutions[0].status,'completed');
});

test('V4 HTTP source-bound seed and reviewed summary flow through real documentary adapters',async t=>{
  const f=await fixture(t);let v=await f.imported();const id=v.case.id;
  let r=await f.post(id,'ai/seed',v,{text:'Revisar la claridad de los criterios.'});assert.equal(r.status,200);v=r.data;
  const before=f.requests.length;r=await f.req(`/api/cases/${id}/ai/preview?purpose=summary`);assert.equal(r.status,200);assert.equal(f.requests.length,before);
  assert.equal(r.data.derivatives.seed.text,'Revisar la claridad de los criterios.');
  let execution=await f.generate(v);assert.equal(execution.status,202);v=(await f.finished(id,execution.body.executionId)).view;
  const proposal=v.case.proposals.at(-1),version=v.case.functionalVersion;
  assert.equal((await f.req(`/api/cases/${id}/ai/preview?purpose=enrich&includeSummary=true`)).status,409);
  r=await f.post(id,'ai/review-summary',v,{proposalId:proposal.id,outputHash:proposal.outputHash});assert.equal(r.status,200,JSON.stringify(r.data));v=r.data;
  assert.equal(v.case.functionalVersion,version);
  r=await f.req(`/api/cases/${id}/ai/preview?purpose=enrich&includeSummary=true`);assert.equal(r.status,200,JSON.stringify(r.data));assert.equal(r.data.derivatives.reviewedSummary.outputHash,proposal.outputHash);
  execution=await f.generate(v,{purpose:'enrich',includeSummary:true});assert.equal(execution.status,202);const done=await f.finished(id,execution.body.executionId);assert.equal(done.job.status,'completed',JSON.stringify(done.job));v=done.view;
  assert.equal(f.requests.at(-1).derivatives.reviewedSummary.outputHash,proposal.outputHash);
  const enriched=v.case.proposals.at(-1);
  r=await f.post(id,'ai/adopt',v,{proposalId:enriched.id,outputHash:enriched.outputHash,selection:['need']},'reviewer');assert.equal(r.status,403);
  assert.equal((await f.get(id)).case.functionalVersion,version);
});

test('V4 HTTP late AI output is obsolete after an edit and cannot cross into another case',async t=>{
  let release;
  const gate=new Promise(resolve=>{release=resolve;});
  const f=await fixture(t,{transport:async request=>{await gate;return output(request);}});
  t.after(()=>release());
  let v=await f.imported(901),other=await f.imported(902);const id=v.case.id;
  const execution=await f.generate(v);assert.equal(execution.status,202);v=await f.get(id);
  const busy=await f.generate(other);assert.equal(busy.status,429);
  let r=await f.post(id,'functional',v,{functional:{...v.case.functional,need:'Edición humana durante inferencia.'},sectionDeclarations:v.case.sectionDeclarations});assert.equal(r.status,200);
  release();const done=await f.finished(id,execution.body.executionId);assert.equal(done.job.status,'obsolete',JSON.stringify(done.job));
  assert.equal(done.view.case.proposals.length,0);assert.equal(done.view.case.functional.need,'Edición humana durante inferencia.');
  assert.equal((await f.get(other.case.id)).case.proposals.length,0);
});

test('V4 HTTP execution identifiers cannot be reused for a different case',async t=>{
  const f=await fixture(t);const a=await f.imported(901),b=await f.imported(902),executionId=randomUUID();
  let r=await f.generate(a,{executionId});assert.equal(r.status,202);const done=await f.finished(a.case.id,executionId);assert.equal(done.job.status,'completed');
  r=await f.generate(b,{executionId});
  if(r.status===202)await f.finished(b.case.id,executionId);
  assert.equal(r.status,409,'Execution IDs must remain bound to their original case');
  assert.equal(f.requests.length,1);
});

test('V4 HTTP preserves actionable generation failure codes without raw provider errors',async t=>{
  for(const code of ['input-limit','context-limit','unknown-provider-error']){
    const f=await fixture(t,{transport:async()=>{throw Object.assign(new Error('PRIVATE_PROVIDER_DETAIL'),{code,status:413});}});
    const v=await f.imported(),execution=await f.generate(v);
    assert.equal(execution.status,202);
    const done=await f.finished(v.case.id,execution.body.executionId);
    assert.equal(done.job.status,'failed');
    assert.equal(done.job.code,code==='unknown-provider-error'?'generation-failed':code);
    assert.doesNotMatch(JSON.stringify(done.view),/PRIVATE_PROVIDER_DETAIL/);
    assert.equal(done.view.case.proposals.length,0);
  }
});
