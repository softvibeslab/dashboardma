import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {AzureConnections} from '../src/onboarding-v4/azure-connections.js';
import {createV4Server} from '../src/onboarding-v4/server.js';
import {CaseStore} from '../src/onboarding-v4/store.js';
import {createCase,applyAction,criterionHash,functionalHash,hash} from '../src/onboarding-v4/model.js';
import {users as baseUsers,actor,caseId,completeFunctional,completeDeclarations} from '../test-support/v4-fixture.js';

// Historia: work/stories/2026-12-02-onboarding-v4-descubrimiento-antes-de-azure.md
// CP2: REQ-001..REQ-004, REQ-009 · ADR-010. Datos simulados (DS-02/DS-03).
const base='/dashboard/onboarding-v4';
const users=baseUsers.map(u=>({...u,token:`synthetic-discovery-${u.id}-token-2026`}));
const QUOTE='apruebo el análisis para pasarlo a Azure';
const act=(s,type,data={},who='ba')=>applyAction(s,{type,expectedRevision:s.revision,clientRequestId:randomUUID(),...data},actor(who),baseUsers);
const make=(n,title)=>createCase({id:caseId(n),title,actor:actor('ba'),clientRequestId:randomUUID(),payloadHash:'synthetic-'+n});
const review=(s,id,who)=>act(s,'criterion-review',{criterionId:id,criterionVersion:s.functional.criteria.find(c=>c.id===id).criterionVersion,subjectHash:criterionHash(s,id),decision:'accept',reason:'Criterio verificable.'},who);
const inReview=(n,title)=>{
 let s=act(make(n,title),'functional',{functional:{...completeFunctional(),title},sectionDeclarations:completeDeclarations()});
 s=act(s,'assignments',{functionalOwnerId:'ba',functionalApproverId:'reviewer',criterionReviewers:{'AC-1':'reviewer','AC-2':'qa'}});
 s=act(s,'answer',{questionId:'Q-1',answer:'Pendiente o finalizada.',rationale:'Decisión sintética.'},'qa');
 return act(s,'submit-review');
};
const accepted=(n,title)=>{
 let s=review(review(inReview(n,title),'AC-1','reviewer'),'AC-2','qa');
 return act(s,'functional-decision',{functionalVersion:s.functionalVersion,functionalHash:functionalHash(s),decision:'accept',reason:QUOTE},'reviewer');
};
// DS-03: tickets simulados. 4040 pertenece a otro proyecto; 999999 no existe.
const TICKETS={12345:['Portal de autoservicio','agileNestCorp'],12346:['Panel de cartera','agileNestCorp'],777:['Integración de pagos','agileNestCorp'],4040:['Migración de datos','OtroProyecto']};
const azure=(state={enabled:true})=>{
 const snapshot=id=>({schema:'azure-intake.v1',organization:'https://dev.azure.com/MobileappsAmerica',project:'agileNestCorp',fetchedAt:'2026-12-02T00:00:00Z',root:{id,rev:1,fetchedAt:'2026-12-02T00:00:00Z',fields:{'System.TeamProject':TICKETS[id][1],'System.Title':TICKETS[id][0],'System.Description':'<p>Descripción sintética.</p>'},comments:{items:[]},attachments:[]},children:[],warnings:[]});
 const calls=[];
 return {state,calls,configured:()=>state.enabled,
  async search(q){calls.push(['search',q]);const id=Number(q);return {items:TICKETS[id]?[{id,title:TICKETS[id][0],type:'Epic',state:'New',project:TICKETS[id][1],importAllowed:true}]:[]};},
  async read(id){calls.push(['read',id]);if(!TICKETS[id])throw Object.assign(Error('no'),{status:404});return snapshot(id);}};
};
async function fixture(t,{seed=[],azureConnections}={}){
 const dataDir=await mkdtemp(path.join(os.tmpdir(),'v4-discovery-http-'));
 const store=new CaseStore({dataDir});
 for(const s of seed)await store.write(s);
 const intake=azure();
 const server=createV4Server({dataDir,users,authMode:'local-review',azureIntake:intake,azureConnections});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const origin=`http://127.0.0.1:${server.address().port}`,cookies={};
 const req=async(route,{method='GET',body,who='ba'}={})=>{
  if(!cookies[who]){const r=await fetch(origin+base+'/api/login',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify({token:users.find(u=>u.id===who).token})});cookies[who]=r.headers.get('set-cookie').split(';')[0];}
  const response=await fetch(origin+base+'/api'+route,{method,headers:{origin,'content-type':'application/json',cookie:cookies[who]},...(body?{body:JSON.stringify(body)}:{})});
  return {status:response.status,body:await response.json()};
 };
 const get=async id=>(await req(`/cases/${id}`)).body;
 const link=async(id,workItemId,{who='ba',clientRequestId=randomUUID(),expectedRevision}={})=>{const v=await get(id);return req(`/cases/${id}/azure-link`,{method:'POST',who,body:{expectedRevision:expectedRevision??v.case.revision,clientRequestId,workItemId}});};
 t.after(async()=>{server.closeAllConnections();await new Promise(r=>server.close(r));await rm(dataDir,{recursive:true,force:true});});
 return {req,get,link,intake,store};
}
// Caso con ticket #777 importado (CASE-B en DS-02).
async function importedCase(f){const r=await f.req('/cases/import-azure',{method:'POST',body:{clientRequestId:randomUUID(),workItemId:777}});assert.equal(r.status,200,JSON.stringify(r.body));return r.body.case.id;}

// T01 · AC-01 · REQ-001
test('case_view_marks_discovery_when_no_azure_source',async t=>{
 const f=await fixture(t,{seed:[accepted(21,'Portal de autoservicio')]});
 const linkedId=await importedCase(f);
 let v=await f.get(caseId(21));assert.equal(v.discovery,true,'case without Azure source is in discovery');
 v=await f.get(linkedId);assert.equal(v.discovery,false,'imported case is not in discovery');
 let r=await f.req('/cases?scope=team');assert.equal(r.status,200);
 const byId=Object.fromEntries(r.body.items.map(i=>[i.id,i]));
 assert.equal(byId[caseId(21)].discovery,true);assert.equal(byId[linkedId].discovery,false);
 r=await f.req('/cases?scope=team&discovery=1');assert.equal(r.status,200,JSON.stringify(r.body));
 assert.deepEqual(r.body.items.map(i=>i.id),[caseId(21)],'filter «Sin Azure» returns only discovery cases');
});

// T02 · AC-06 · REQ-002
test('discovery_accept_requires_approval_quote',async t=>{
 const ready=review(review(inReview(22,'Alertas de inventario'),'AC-1','reviewer'),'AC-2','qa');
 const f=await fixture(t,{seed:[ready]});
 let v=await f.get(caseId(22));
 const decide=reason=>f.req(`/cases/${caseId(22)}/functional-decision`,{who:'reviewer',method:'POST',body:{expectedRevision:v.case.revision,clientRequestId:randomUUID(),functionalVersion:v.case.functionalVersion,functionalHash:v.functionalHash,decision:'accept',reason}});
 let r=await decide('   ');assert.equal(r.status,400,JSON.stringify(r.body));assert.equal(r.body.error?.code,'approval-quote-required');
 assert.match(JSON.stringify(r.body),/Escribe la cita de aprobación/);
 r=await decide(QUOTE);assert.equal(r.status,200,JSON.stringify(r.body));
 assert.equal(r.body.case.workflowState,'accepted');
 const decision=r.body.case.functionalDecisions.at(-1);
 assert.equal(decision.actor,'reviewer');assert.equal(decision.reason,QUOTE);assert.ok(decision.at,'decision keeps its timestamp');
});

// T03 · AC-09, AC-13, AC-14 · REQ-003, REQ-004 · ADR-010
test('azure_link_attaches_ticket_to_same_case_with_audit',async t=>{
 const f=await fixture(t,{seed:[accepted(23,'Portal de autoservicio')]});
 const before=await f.get(caseId(23));
 const r=await f.link(caseId(23),12345);assert.equal(r.status,200,JSON.stringify(r.body));
 const v=r.body;
 assert.equal(v.case.id,caseId(23),'same case');assert.equal(v.discovery,false);
 const source=v.case.sourceSnapshots.find(s=>s.kind==='azure');
 assert.equal(source.snapshot.root.id,12345);assert.equal(source.origin,'discovery-link');
 assert.equal(v.case.history.length,before.case.history.length,'history preserved, no new version entry');
 const audit=v.case.audit.at(-1);assert.equal(audit.type,'source.link-discovery');assert.equal(audit.actor,'ba');assert.equal(audit.workItemId,12345);assert.ok(audit.at);
 assert.equal(f.intake.calls.filter(c=>c[0]!=='read'&&c[0]!=='search').length,0,'no write calls to Azure (NFR-02)');
});
test('azure_link_keeps_acceptance_without_reconciliation',async t=>{
 const f=await fixture(t,{seed:[accepted(24,'Portal de autoservicio')]});
 const before=await f.get(caseId(24));
 const r=await f.link(caseId(24),12345);assert.equal(r.status,200,JSON.stringify(r.body));
 assert.equal(r.body.case.workflowState,'accepted');assert.equal(r.body.case.functionalVersion,before.case.functionalVersion);
 assert.equal(r.body.case.sourceReconciliationRequired,false);assert.equal(r.body.functionalHash,before.functionalHash,'approval hash unchanged');
 assert.equal(r.body.permissions.canHandoff,true,'acceptance still current');
 const refreshed=await f.req(`/cases/${caseId(24)}/azure-refresh`,{method:'POST',body:{expectedRevision:r.body.case.revision,clientRequestId:randomUUID()}});
 assert.equal(refreshed.status,200,'«Actualizar fuente de Azure» available after link: '+JSON.stringify(refreshed.body));
});
test('functional_hash_ignores_only_discovery_link_sources',()=>{
 const s=accepted(25,'Portal de autoservicio'),h=functionalHash(s);
 const linked=structuredClone(s);linked.sourceSnapshots.push({id:'azure-link-1',kind:'azure',version:1,sourceHash:'x',retrievedAt:'2026-12-02T00:00:00Z',snapshot:{root:{id:12345}},sourceRefs:[],origin:'discovery-link'});
 assert.equal(functionalHash(linked),h,'discovery-link source excluded from approval hash');
 const normal=structuredClone(s);normal.sourceSnapshots.push({id:'azure-1',kind:'azure',version:1,sourceHash:'x',retrievedAt:'2026-12-02T00:00:00Z',snapshot:{root:{id:12345}},sourceRefs:[]});
 assert.notEqual(functionalHash(normal),h,'normal sources still change the hash (NFR-07)');
});
test('azure_link_is_idempotent_per_request',async t=>{
 const f=await fixture(t,{seed:[accepted(26,'Portal de autoservicio')]});
 const v=await f.get(caseId(26)),clientRequestId=randomUUID();
 const first=await f.link(caseId(26),12345,{clientRequestId,expectedRevision:v.case.revision});assert.equal(first.status,200,JSON.stringify(first.body));
 const again=await f.link(caseId(26),12345,{clientRequestId,expectedRevision:v.case.revision});assert.equal(again.status,200,JSON.stringify(again.body));
 assert.equal(again.body.case.revision,first.body.case.revision);
 assert.equal(again.body.case.sourceSnapshots.filter(s=>s.kind==='azure').length,1);
 assert.equal(again.body.case.audit.filter(a=>a.type==='source.link-discovery').length,1);
 const conflict=await f.link(caseId(26),777,{clientRequestId,expectedRevision:v.case.revision});assert.equal(conflict.status,409,JSON.stringify(conflict.body));
});

// T04 · AC-07, AC-10, AC-11, AC-16 · NFR-06
test('azure_link_rejected_until_case_accepted',async t=>{
 const f=await fixture(t,{seed:[inReview(31,'Alertas de inventario')]});
 const before=await f.get(caseId(31));
 const r=await f.link(caseId(31),12345);assert.equal(r.status,409,JSON.stringify(r.body));assert.equal(r.body.error?.code,'approval-required');
 assert.equal((await f.get(caseId(31))).case.revision,before.case.revision,'case unchanged');
});
test('azure_link_rejects_ticket_linked_to_other_case',async t=>{
 const f=await fixture(t,{seed:[accepted(32,'Portal de autoservicio')]});
 const other=await importedCase(f);
 const r=await f.link(caseId(32),777);assert.equal(r.status,409,JSON.stringify(r.body));assert.equal(r.body.error?.code,'ticket-linked-elsewhere');
 assert.equal(r.body.details?.caseId,other);assert.equal(r.body.details?.title,'Integración de pagos');
 assert.equal((await f.get(caseId(32))).discovery,true,'case A unchanged');
});
test('azure_link_rejects_foreign_missing_or_unavailable',async t=>{
 const f=await fixture(t,{seed:[accepted(33,'Portal de autoservicio')]});
 const rev=(await f.get(caseId(33))).case.revision;
 let r=await f.link(caseId(33),4040);assert.equal(r.status,400,JSON.stringify(r.body));assert.equal(r.body.error?.code,'work-item-foreign');
 r=await f.link(caseId(33),999999);assert.equal(r.status,400,JSON.stringify(r.body));assert.equal(r.body.error?.code,'work-item-not-found');
 f.intake.state.enabled=false;
 r=await f.link(caseId(33),12345);assert.equal(r.status,503,JSON.stringify(r.body));assert.match(JSON.stringify(r.body),/No se puede leer Azure ahora/);
 f.intake.state.enabled=true;
 const v=await f.get(caseId(33));assert.equal(v.case.revision,rev);assert.equal(v.discovery,true);
});
test('azure_link_forbidden_without_editor_role',async t=>{
 const f=await fixture(t,{seed:[accepted(34,'Portal de autoservicio')]});
 const r=await f.link(caseId(34),12345,{who:'qa'});assert.equal(r.status,403,JSON.stringify(r.body));
 assert.equal((await f.get(caseId(34))).discovery,true);
});
test('azure_link_already_linked_case_is_rejected',async t=>{
 const f=await fixture(t,{seed:[accepted(35,'Portal de autoservicio')]});
 assert.equal((await f.link(caseId(35),12345)).status,200);
 const r=await f.link(caseId(35),12346);assert.equal(r.status,409,JSON.stringify(r.body));assert.equal(r.body.error?.code,'already-linked');
});
test('azure_link_concurrent_same_ticket_links_exactly_once',async t=>{
 const f=await fixture(t,{seed:[accepted(36,'Portal de autoservicio'),accepted(37,'Portal de autoservicio (copia)')]});
 const results=await Promise.all([f.link(caseId(36),12345),f.link(caseId(37),12345)]);
 assert.deepEqual(results.map(r=>r.status).sort(),[200,409]);
 const linked=[await f.get(caseId(36)),await f.get(caseId(37))].filter(v=>!v.discovery);assert.equal(linked.length,1);
});

// T05 · AC-12 · REQ-009 (regresión)
test('import_azure_returns_case_linked_from_discovery',async t=>{
 const f=await fixture(t,{seed:[accepted(41,'Portal de autoservicio')]});
 assert.equal((await f.link(caseId(41),12345)).status,200);
 const total=(await f.req('/cases?scope=team')).body.total;
 const r=await f.req('/cases/import-azure',{method:'POST',body:{clientRequestId:randomUUID(),workItemId:12345}});
 assert.equal(r.status,200,JSON.stringify(r.body));assert.equal(r.body.case.id,caseId(41),'«Ya lo tienes»: same case');
 assert.equal((await f.req('/cases?scope=team')).body.total,total,'no duplicate case');
});

// Meeting contributions: integration review regressions, synthetic targets only.
test('legacy duplicate import checks case access before returning another creators case',async t=>{
 const f=await fixture(t);const id=await importedCase(f);const before=await f.store.read(id);
 const r=await f.req('/cases/import-azure',{method:'POST',who:'dev',body:{clientRequestId:randomUUID(),workItemId:777}});
 assert.equal(r.status,403,JSON.stringify(r.body));assert.ok(!JSON.stringify(r.body).includes(id));assert.equal((await f.store.read(id)).revision,before.revision);
});
test('legacy selection rejects partial and contradictory explicit destinations before remote calls',async t=>{
 const f=await fixture(t);
 for(const suffix of ['&connectionId=other&project=Other','&connectionId=legacy','&project=agileNestCorp']){
  const r=await f.req('/azure/search?q=12345'+suffix);assert.equal(r.status,suffix.includes('other')?403:400,JSON.stringify(r.body));
 }
 assert.equal(f.intake.calls.length,0);
 const ok=await f.req('/azure/search?q=12345&connectionId=legacy&project=agileNestCorp');assert.equal(ok.status,200);
});
test('case-insensitive canonical Azure organization cannot link a legacy resource to a second case',async t=>{
 const prior=accepted(51,'Legacy synthetic'),next=accepted(52,'New synthetic');prior.sourceSnapshots=[{kind:'azure',snapshot:{organization:'https://dev.azure.com/MobileappsAmerica',project:'agileNestCorp',root:{id:12345}}}];
 const legacy=azure(),registry={schema:'onboarding.v4.azure-connections.v1',revision:1,legacyDefault:{connectionId:'same',project:'agileNestCorp'},connections:[{id:'same',label:'Synthetic',organization:'https://dev.azure.com/mobileappsamerica',enabled:true,secretRef:'SYNTHETIC',readerActorIds:['ba'],writerActorIds:[],projects:[{project:'agileNestCorp',readerActorIds:['ba'],writerActorIds:[]}]}]};
 const connections=new AzureConnections({registry,connectorFactory:c=>({...legacy,read:async id=>({...await legacy.read(id),organization:c.organization})})});
 const f=await fixture(t,{seed:[prior,next],azureConnections:connections}),r=await f.link(next.id,12345);
 assert.equal(r.status,409,JSON.stringify(r.body));assert.equal(r.body.error.code,'ticket-linked-elsewhere');assert.equal((await f.store.read(next.id)).sourceSnapshots.length,0);
});

test('legacy conflicting link does not disclose an inaccessible existing case',async t=>{
 const other=accepted(53,'PRIVATE-OTHER-TITLE'),mine=accepted(54,'Synthetic own case');other.createdBy='dev';other.assignments.functionalOwnerId='dev';other.sourceSnapshots=[{kind:'azure',snapshot:{organization:'https://dev.azure.com/MobileappsAmerica',project:'agileNestCorp',root:{id:12345}}}];
 const f=await fixture(t,{seed:[other,mine]}),r=await f.link(mine.id,12345);assert.equal(r.status,403,JSON.stringify(r.body));assert.doesNotMatch(JSON.stringify(r.body),/PRIVATE-OTHER-TITLE/);assert.ok(!JSON.stringify(r.body).includes(other.id));
});

test('pre-registry import receipts remain replayable only for their original target',async t=>{
 const f=await fixture(t),id=await importedCase(f),state=await f.store.read(id),input={clientRequestId:state.creationRequest.clientRequestId,workItemId:777};state.creationRequest.payloadHash=hash({type:'import',input});await f.store.write(state);
 const replay=await f.req('/cases/import-azure',{method:'POST',body:input});assert.equal(replay.status,200,JSON.stringify(replay.body));assert.equal(replay.body.case.id,id);assert.equal((await f.store.read(id)).revision,state.revision);
});
