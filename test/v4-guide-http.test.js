import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {createV4Server} from '../src/onboarding-v4/server.js';
import {CaseStore} from '../src/onboarding-v4/store.js';
import {createCase,applyAction} from '../src/onboarding-v4/model.js';
import {users as baseUsers,actor,caseId,completeFunctional,completeDeclarations} from '../test-support/v4-fixture.js';

// Historia: work/stories/2026-12-02-onboarding-v4-guia-inicio.md (AC-04, AC-06..AC-11; BR-01..BR-07).
const base='/dashboard/onboarding-v4';
const users=baseUsers.map(u=>({...u,token:`synthetic-guide-${u.id}-token-2026`}));
const act=(s,type,data={},who='ba')=>applyAction(s,{type,expectedRevision:s.revision,clientRequestId:randomUUID(),...data},actor(who),baseUsers);
const make=(n,title)=>createCase({id:caseId(n),title,actor:actor('ba'),clientRequestId:randomUUID(),payloadHash:'synthetic-'+n});
const prepared=n=>{let s=act(make(n,'Caso con pregunta bloqueante'),'functional',{functional:completeFunctional(),sectionDeclarations:completeDeclarations()});return act(s,'assignments',{functionalOwnerId:'ba',functionalApproverId:'reviewer',criterionReviewers:{'AC-1':'reviewer','AC-2':'qa'}});};
const inReview=n=>{let s=act(prepared(n),'answer',{questionId:'Q-1',answer:'Pendiente o finalizada.',rationale:'Decisión sintética.'},'qa');return act(s,'submit-review');};
const azure=(state={enabled:true})=>{
 const tickets={901:'Fuente sintética Azure',902:'Detalle sintético importado',903:'Fuente sintética secundaria'};
 const item=id=>({id,title:tickets[id],type:'User Story',state:'New',project:'agileNestCorp',importAllowed:true});
 const snapshot=id=>({schema:'azure-intake.v1',organization:'https://dev.azure.com/MobileappsAmerica',project:'agileNestCorp',fetchedAt:'2026-12-02T00:00:00Z',root:{id,rev:1,fetchedAt:'2026-12-02T00:00:00Z',fields:{'System.TeamProject':'agileNestCorp','System.Title':tickets[id],'System.Description':'<p>Descripción sintética.</p>'},comments:{items:[]},attachments:[]},children:[],warnings:[]});
 return {state,configured:()=>state.enabled,
  async search(q){const t=q.trim();if(/^[0-9]+$/.test(t))return {items:tickets[t]?[item(Number(t))]:[]};return {items:Object.keys(tickets).map(Number).filter(id=>tickets[id].toLowerCase().includes(t.toLowerCase())).map(item)};},
  async read(id){if(!tickets[id])throw Object.assign(Error('no'),{status:404});return snapshot(id);}};
};
async function fixture(t){
 const dataDir=await mkdtemp(path.join(os.tmpdir(),'v4-guide-http-'));
 const store=new CaseStore({dataDir});
 await store.write(prepared(11));     // qa: pregunta bloqueante; ba: responsable con bloqueos
 await store.write(inReview(12));     // reviewer: criterio AC-1 + decisión; qa: criterio AC-2
 await store.write(make(13,'Borrador de ba'));  // solo ba
 const intake=azure();
 const server=createV4Server({dataDir,users,authMode:'local-review',azureIntake:intake});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const origin=`http://127.0.0.1:${server.address().port}`,cookies={};
 const req=async(route,{method='GET',body,who='ba'}={})=>{
  if(!cookies[who]){const r=await fetch(origin+base+'/api/login',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify({token:users.find(u=>u.id===who).token})});cookies[who]=r.headers.get('set-cookie').split(';')[0];}
  const response=await fetch(origin+base+'/api'+route,{method,headers:{origin,'content-type':'application/json',cookie:cookies[who]},...(body?{body:JSON.stringify(body)}:{})});
  return {status:response.status,body:await response.json()};
 };
 t.after(async()=>{server.closeAllConnections();await new Promise(r=>server.close(r));await rm(dataDir,{recursive:true,force:true});});
 return {req,intake};
}

test('guide_state_lists_only_actor_pending_in_priority_order',async t=>{
 const f=await fixture(t);
 let r=await f.req('/guide/state',{who:'qa'});assert.equal(r.status,200,JSON.stringify(r.body));
 assert.deepEqual(r.body.suggestions.map(s=>`${s.type}:${s.caseId||''}`),['areas:',`question:${caseId(11)}`,`criterion:${caseId(12)}`]);
 assert.equal(r.body.suggestions[1].tab,'questions');assert.equal(r.body.suggestions[2].tab,'review');
 assert.equal(r.body.counts.total,3);assert.equal(r.body.canImport,false,'qa is not editor');
 assert.ok(!JSON.stringify(r.body).includes(caseId(13)),'case without role is absent (AC-04)');
 r=await f.req('/guide/state',{who:'reviewer'});
 assert.deepEqual(r.body.suggestions.map(s=>`${s.type}:${s.caseId||''}`),['areas:',`criterion:${caseId(12)}`,`decision:${caseId(12)}`]);
 r=await f.req('/guide/state',{who:'ba'});
 assert.deepEqual(r.body.suggestions.filter(s=>s.type==='owned').map(s=>s.caseId).sort(),[caseId(11),caseId(13)]);
 assert.equal(r.body.canImport,true);assert.equal(r.body.azureAvailable,true);
 r=await f.req('/guide/state',{who:'dev'});
 assert.deepEqual(r.body.suggestions.map(s=>s.type),['areas'],'dev only lacks areas');assert.equal(r.body.counts.total,1);assert.equal(r.body.canImport,true);
});

test('guide_azure_lookup_parses_id_and_links_and_rejects_foreign',async t=>{
 const f=await fixture(t);
 let r=await f.req('/guide/azure/lookup',{method:'POST',who:'dev',body:{input:'901'}});
 assert.equal(r.status,200,JSON.stringify(r.body));assert.equal(r.body.kind,'id');
 assert.deepEqual(r.body.items,[{id:901,title:'Fuente sintética Azure',project:'agileNestCorp',target:{connectionId:'legacy',organization:'https://dev.azure.com/MobileappsAmerica',project:'agileNestCorp',workItemId:901},importAllowed:true,existingCaseId:null}]);
 r=await f.req('/guide/azure/lookup',{method:'POST',who:'dev',body:{input:'https://dev.azure.com/MobileappsAmerica/agileNestCorp/_workitems/edit/901'}});
 assert.equal(r.body.kind,'link');assert.deepEqual(r.body.items.map(i=>i.id),[901]);
 r=await f.req('/guide/azure/lookup',{method:'POST',who:'dev',body:{input:'sintética'}});
 assert.equal(r.body.kind,'title');assert.deepEqual(r.body.items.map(i=>i.id).sort(),[901,903],'DS-03: «sintética» → 2 resultados');
 assert.equal((await f.req('/guide/azure/lookup',{method:'POST',who:'dev',body:{input:'https://dev.azure.com/OtraOrg/OtroProyecto/_workitems/edit/5'}})).status,422);
 assert.equal((await f.req('/guide/azure/lookup',{method:'POST',who:'dev',body:{input:'0'}})).status,400);
 assert.equal((await f.req('/guide/azure/lookup',{method:'POST',who:'dev',body:{input:'a'}})).status,400);
 assert.equal((await f.req('/guide/azure/lookup',{method:'POST',who:'dev',body:{input:'901',extra:true}})).status,400);
 assert.equal((await f.req('/guide/azure/lookup',{method:'POST',who:'qa',body:{input:'901'}})).status,403,'non-editor');
 f.intake.state.enabled=false;
 assert.equal((await f.req('/guide/azure/lookup',{method:'POST',who:'dev',body:{input:'901'}})).status,503);
});

test('guide_import_is_idempotent_and_resumes_existing',async t=>{
 const f=await fixture(t);
 const first=await f.req('/cases/import-azure',{method:'POST',who:'dev',body:{clientRequestId:randomUUID(),workItemId:902}});
 assert.equal(first.status,200,JSON.stringify(first.body));
 const lookup=await f.req('/guide/azure/lookup',{method:'POST',who:'dev',body:{input:'902'}});
 assert.equal(lookup.body.items[0].existingCaseId,first.body.case.id,'already imported is detected');
 const again=await f.req('/cases/import-azure',{method:'POST',who:'dev',body:{clientRequestId:randomUUID(),workItemId:902}});
 assert.equal(again.body.case.id,first.body.case.id,'no duplicate');
});

test('guide_azure_lookup_rate_limits_per_actor',async t=>{
 const f=await fixture(t);
 for(let i=0;i<10;i++)assert.equal((await f.req('/guide/azure/lookup',{method:'POST',who:'ba',body:{input:'901'}})).status,200,'lookup '+i);
 const limited=await f.req('/guide/azure/lookup',{method:'POST',who:'ba',body:{input:'901'}});
 assert.equal(limited.status,429);assert.match(limited.body.error.message,/espera/i);
 assert.equal((await f.req('/guide/azure/lookup',{method:'POST',who:'dev',body:{input:'901'}})).status,200,'other actor unaffected');
});
