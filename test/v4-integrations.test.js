import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash, randomUUID} from 'node:crypto';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {DocumentaryAI} from '../src/onboarding-v3/documentary-ai.js';
import {hash as legacyHash} from '../src/onboarding-v2/model.js';
import {brokerTransport} from '../src/onboarding-v2/hermes-broker.js';
import {BoundedBroker} from '../src/onboarding-v2/hermes-broker-service.js';

let api = {};
try { api = await import('../src/onboarding-v4/integrations.js'); }
catch (error) { if (error.code !== 'ERR_MODULE_NOT_FOUND') throw error; }
const contract = () => {
  assert.equal(typeof api.createIntegrations, 'function', 'V4 requires an explicit, non-mutating integration adapter');
  return api;
};
const sorted = value => Array.isArray(value) ? value.map(sorted) : value && typeof value === 'object'
  ? Object.fromEntries(Object.keys(value).sort().map(key => [key, sorted(value[key])])) : value;
const digest = value => createHash('sha256').update(JSON.stringify(sorted(value))).digest('hex');
const actor = {id:'editor.demo',roles:['editor'],authenticated:true,mode:'local-review'};
const snapshot = () => ({
  organization:'https://dev.azure.com/MobileappsAmerica',project:'agileNestCorp',
  fetchedAt:'2026-11-26T15:00:00Z',
  root:{id:901,rev:3,fetchedAt:'2026-11-26T15:00:00Z',fields:{
    'System.TeamProject':'agileNestCorp','System.Title':'Buscar productos sintéticos',
    'System.Description':'<p>Encontrar productos por su nombre.</p>',
    'Microsoft.VSTS.Common.AcceptanceCriteria':'La consulta vacía muestra una indicación.'
  },comments:{items:[{id:1,version:1,text:'Revisar la búsqueda sin coincidencias.'}]},attachments:[
    {name:'rules.md',status:'extracted',text:'La consulta ignora mayúsculas.'},
    {name:'wireframe.pdf',status:'metadata-only',text:'MUST NOT BE READ'}
  ]},children:[]
});
const manual = () => ({id:'7ea506b3-79a2-4d4e-abcf-4d4a4475ba45',revision:2,functionalVersion:1,
  assignments:{functionalOwnerId:actor.id,functionalApproverId:'reviewer.demo'},
  functional:{title:'Buscar productos',initiative:'Piloto sintético',need:'Texto humano vigente',inScope:[],outOfScope:[],actors:[],processSteps:[],preconditions:[],dependencies:[],businessRules:[],wireframes:[],criteria:[],scenarios:[],questions:[]},
  sourceSnapshots:[],proposals:[],seedVersions:[],summaryReviews:[]});
function sourced() {
  const s=manual(),dto=contract().importSnapshot(s,snapshot(),actor);
  s.sourceSnapshots.push(dto.sourceSnapshot);
  return s;
}
const cited = (text,ref='AZ-901-r3:description') => ({text,sourceRefs:[ref]});
const summary = () => ({businessNeed:cited('Encontrar un producto por nombre.'),scope:[cited('Buscar por nombre.')],
  criteria:[cited('La consulta vacía explica qué escribir.','AZ-901-r3:acceptanceCriteria')],
  ambiguities:[],questions:[cited('¿Se permiten coincidencias parciales?')],attachments:[],instruction:'Revisar los criterios con el equipo.'});
const enrich = () => ({context:'Búsqueda funcional de productos propuesta.',constraints:'Pendiente confirmar longitud máxima.',
  criteria:[cited('Mostrar mensaje cuando no hay coincidencias.')],questions:[cited('¿Qué longitud mínima admite la consulta?')],limitations:[cited('La maqueta PDF no se ha leído.')]});
const input = (s,extra={}) => ({expectedRevision:s.revision,executionId:'v4-synthetic-execution-0001',purpose:'summary',...extra});

test('V4 reports unconfigured integrations and keeps manual cases usable without inventing AI', async () => {
  const service=contract().createIntegrations();
  assert.deepEqual(await service.available(),{azure:false,ai:false});
  await assert.rejects(service.search('901'),e=>e.status===503);
  assert.throws(()=>service.preview(manual(),{purpose:'summary'}),e=>e.code==='source-required');
});

test('V4 reads only the admitted Azure scope and never follows an untrusted item URL', async () => {
  const calls=[];
  const service=contract().createIntegrations({azureIntake:{configured:()=>true,search:async q=>({items:[{id:901,project:'agileNestCorp'}],q}),read:async id=>{calls.push(id);return snapshot();}}});
  assert.equal((await service.available()).azure,true);
  assert.equal((await service.search('901')).items[0].webUrl,'https://dev.azure.com/MobileappsAmerica/agileNestCorp/_workitems/edit/901');
  assert.equal((await service.read(901)).root.id,901);
  assert.deepEqual(calls,[901]);
  await assert.rejects(service.read(-1),e=>e.status===400);
  await assert.rejects(service.search('a'),e=>e.status===400);
  const wrong=contract().createIntegrations({azureIntake:{configured:()=>true,search:async()=>({items:[]}),read:async()=>({...snapshot(),project:'another-project'})}});
  await assert.rejects(wrong.read(901),e=>e.status===502);
});

test('V4 imports immutable source DTOs with canonical hashes and only extracted source references', () => {
  const s=manual(),before=structuredClone(s),source=snapshot();
  const dto=contract().importSnapshot(s,source,actor);
  assert.deepEqual(s,before);
  assert.equal(dto.sourceSnapshot.sourceHash,digest(source));
  assert.equal(dto.sourceSnapshot.kind,'azure');
  assert.ok(dto.sourceSnapshot.sourceRefs.includes('AZ-901-r3:attachment-0'));
  assert.ok(!dto.sourceSnapshot.sourceRefs.includes('AZ-901-r3:attachment-1'));
  assert.equal(dto.functional.need,'Texto humano vigente','Import must preserve an already edited field');
  assert.deepEqual(dto.functional.questions,[],'Import is not a defect triage workflow');
  source.root.fields['System.Title']='Mutated after import';
  assert.equal(dto.sourceSnapshot.snapshot.root.fields['System.Title'],'Buscar productos sintéticos');
});

test('V4 refresh keeps source evidence and proposal validity when only Azure capture timestamps change', async () => {
  const {createCase,applyAction}=await import('../src/onboarding-v4/model.js');
  const original=snapshot(),at='2026-11-26T15:00:00Z',later='2026-11-26T16:00:00Z';
  original.root.comments.fetchedAt=at;
  original.root.attachments.forEach(attachment=>{attachment.fetchedAt=at;});
  original.children=[{...structuredClone(original.root),id:902},
    {id:903,status:'failed',fetchedAt:at,warning:'No se pudo leer el hijo.'}];
  let s=createCase({id:manual().id,title:'Buscar productos',actor,clientRequestId:randomUUID(),payloadHash:'synthetic'});
  s=applyAction(s,{type:'source-import',expectedRevision:s.revision,clientRequestId:randomUUID(),initial:true,
    ...contract().importSnapshot(s,original,actor)},actor,[actor]);
  const service=contract().createIntegrations({documentaryAI:new DocumentaryAI({model:'fixture',transport:async()=>summary()})});
  const proposal=await service.generate(s,actor,input(s)),before=structuredClone(s),fresh=structuredClone(original);
  fresh.fetchedAt=later;
  for(const item of [fresh.root,...fresh.children]){
    item.fetchedAt=later;
    if(item.comments)item.comments.fetchedAt=later;
    for(const attachment of item.attachments||[])attachment.fetchedAt=later;
  }
  const received=structuredClone(fresh),dto=contract().importSnapshot(s,fresh,actor);
  assert.deepEqual(dto.sourceSnapshot,before.sourceSnapshots[0],'Capture timestamps must preserve the entire existing evidence and its original hash');
  assert.deepEqual(s,before);assert.deepEqual(fresh,received);assert.deepEqual(dto.functional,s.functional);
  assert.notEqual(dto.sourceSnapshot,s.sourceSnapshots[0]);
  s=applyAction(s,{type:'source-import',expectedRevision:s.revision,clientRequestId:randomUUID(),...dto},actor,[actor]);
  assert.equal(s.sourceSnapshots.length,1);assert.equal(s.functionalVersion,before.functionalVersion);
  assert.equal(s.sourceReconciliationRequired,false);assert.equal(contract().assertProposalCurrent(s,proposal),true);
});

test('V4 refresh still records real revisions, comments, attachment metadata and arbitrary business timestamps', () => {
  const s=sourced(),before=structuredClone(s);
  const changes={
    revision:source=>{source.root.rev++;},
    comment:source=>{source.root.comments.items[0].text='Nuevo comentario.';},
    commentMetadata:source=>{source.root.comments.items[0].fetchedAt='A business field is not a capture wrapper';},
    attachmentName:source=>{source.root.attachments[1].name='new-wireframe.pdf';},
    attachmentStatus:source=>{source.root.attachments[1].status='failed';},
    attachmentContent:source=>{source.root.attachments[0].text='Nueva regla.';},
    businessTimestamp:source=>{source.root.fields.fetchedAt='2026-11-26T16:00:00Z';},
    commentReadStatus:source=>{source.root.comments.status='partial';}
  };
  for(const [name,change]of Object.entries(changes)){
    const fresh=snapshot();change(fresh);
    const dto=contract().importSnapshot(s,fresh,actor);
    assert.notEqual(dto.sourceSnapshot.sourceHash,s.sourceSnapshots[0].sourceHash,name);
    assert.equal(dto.sourceSnapshot.sourceHash,digest(fresh),name);
    assert.deepEqual(dto.sourceSnapshot.snapshot,fresh,name);
    assert.deepEqual(dto.functional,s.functional,name);
  }
  assert.deepEqual(s,before);
});

test('V4 preview is read only, strips metadata-only content and checks source integrity', () => {
  let calls=0;
  const service=contract().createIntegrations({documentaryAI:new DocumentaryAI({model:'fixture',transport:async()=>{calls++;return summary();}})});
  const s=sourced(),before=structuredClone(s),preview=service.preview(s,{purpose:'summary'});
  assert.equal(preview.sourceHash,s.sourceSnapshots[0].sourceHash);
  assert.equal(preview.snapshot.items[0].attachments[1].text,undefined);
  assert.ok(!JSON.stringify(preview).includes('MUST NOT BE READ'));
  assert.equal(calls,0);assert.deepEqual(s,before);
  s.sourceSnapshots[0].snapshot.root.rev=99;
  assert.throws(()=>service.preview(s,{purpose:'summary'}),e=>e.code==='source-integrity');
});

test('V4 generates scoped proposals and never applies output or approves human content', async () => {
  let request;
  const service=contract().createIntegrations({documentaryAI:new DocumentaryAI({model:'fixture',transport:async value=>{request=value;return summary();}})});
  const s=sourced(),before=structuredClone(s),result=await service.generate(s,actor,input(s));
  assert.equal(result.caseId,s.id);assert.equal(result.functionalVersion,s.functionalVersion);
  assert.equal(result.sourceHash,s.sourceSnapshots[0].sourceHash);
  assert.equal(result.status,'generated-pending-review');
  assert.ok(result.fields.some(f=>f.id==='criterion:0'&&f.target==='criteria'));
  assert.ok(result.fields.some(f=>f.id==='need'&&f.target==='need'));
  assert.equal(request.snapshot.items[0].attachments[1].text,undefined);
  assert.deepEqual(s,before);
  const dto=contract().adoption(s,result,['criterion:0'],actor);
  assert.equal(dto.need,s.functional.need);assert.equal(dto.criteria.length,1);
  assert.equal(dto.questions.length,0);assert.equal(dto.criteria[0].reviewerId,'');
  assert.deepEqual(s,before);
});

test('V4 namespaces broker execution IDs by case and actor while preserving local IDs and payload evidence', async () => {
  const requests=[],s=sourced(),executionId=randomUUID();
  const service=contract().createIntegrations({documentaryAI:new DocumentaryAI({model:'fixture',transport:async request=>{
    requests.push(structuredClone(request));return summary();
  }})});
  const result=await service.generate(s,actor,input(s,{executionId}));
  const expected='v4-'+digest({caseId:s.id,actorId:actor.id,executionId});
  assert.equal(requests[0].executionId,expected,'Broker identity must be derived before signing the request');
  assert.equal(expected.length,67);assert.equal(result.id,executionId);assert.equal(result.executionId,executionId);
  assert.equal(result.brokerExecutionId,expected);
  const {inputHash,...unsigned}=requests[0];assert.equal(result.inputHash,inputHash);assert.equal(inputHash,legacyHash(unsigned));
  await service.generate(s,actor,input(s,{executionId}));
  assert.equal(requests[1].executionId,expected,'The same case/actor/local execution is deterministic');
  await service.generate({...s,id:randomUUID()},actor,input(s,{executionId}));
  assert.notEqual(requests[2].executionId,expected,'Another case must use another broker execution');
  await service.generate(s,{...actor,id:'another-editor'},input(s,{executionId}));
  assert.notEqual(requests[3].executionId,expected,'Another actor must use another broker execution');
});

test('V4 never consumes a V3 broker journal entry for the same local execution UUID', async t => {
  const directory=await mkdtemp(path.join(tmpdir(),'v4-broker-namespace-'));
  let calls=0;
  const broker=await BoundedBroker.open({directory,key:'synthetic-shared-broker-fixture-key',model:'fixture',
    runtime:{execute:async()=>{calls++;return summary();}}});
  t.after(async()=>{await broker.close();await rm(directory,{recursive:true,force:true});});
  const transport=brokerTransport({socketPath:'/synthetic/broker.sock',key:broker.key,approved:true,exchange:envelope=>broker.exchange(envelope)});
  const documentaryAI=new DocumentaryAI({model:'fixture',transport}),s=sourced(),executionId=randomUUID();
  const source=s.sourceSnapshots[0].snapshot;
  await documentaryAI.generate({revision:1,azureIntakes:[{snapshot:source,sourceHash:legacyHash(source)}]},actor,
    {revision:1,executionId,purpose:'summary'});
  const service=contract().createIntegrations({documentaryAI});
  const result=await service.generate(s,actor,input(s,{executionId}));
  assert.equal(calls,2,'V4 must make its own execution instead of replaying the V3 journal entry');
  await service.generate(s,actor,input(s,{executionId}));
  assert.equal(calls,2,'Repeating the exact V4 execution still reuses its own journal entry');
  assert.equal(result.executionId,executionId);assert.notEqual(result.brokerExecutionId,executionId);
});

test('V4 rejects invented citations, wrong actors and stale request revisions before output adoption', async () => {
  const bad=summary();bad.criteria[0].sourceRefs=['invented'];
  const s=sourced(),service=contract().createIntegrations({documentaryAI:new DocumentaryAI({model:'fixture',transport:async()=>bad})});
  await assert.rejects(service.generate(s,actor,input(s)),e=>e.code==='invalid-output');
  await assert.rejects(service.generate(s,{...actor,roles:['qa']},input(s)),e=>e.status===403);
  await assert.rejects(service.generate(s,actor,input(s,{expectedRevision:0})),e=>e.status===409);
  await assert.rejects(service.generate(s,actor,input(s,{executionId:'invalid'})),e=>e.code==='execution-id');
});

test('V4 adoption accepts only selected generated fields and rejects tampering cross-case or stale functional content', async () => {
  const s=sourced(),service=contract().createIntegrations({documentaryAI:new DocumentaryAI({model:'fixture',transport:async()=>summary()})});
  const proposal=await service.generate(s,actor,input(s));
  const newerLedger={...structuredClone(s),revision:s.revision+5};
  assert.equal(contract().adoption(newerLedger,proposal,['question:0'],actor).questions[0].answer,'');
  assert.throws(()=>contract().adoption(s,proposal,['arbitrary-field'],actor),e=>e.code==='invalid-selection');
  assert.throws(()=>contract().adoption(s,proposal,['need','need'],actor),e=>e.code==='invalid-selection');
  assert.throws(()=>contract().adoption({...s,id:'another-case'},proposal,['need'],actor),e=>e.code==='proposal-binding');
  assert.throws(()=>contract().adoption({...s,functionalVersion:2},proposal,['need'],actor),e=>e.code==='proposal-stale');
  assert.throws(()=>contract().adoption(s,{...proposal,output:{...proposal.output,businessNeed:cited('Tampered')}},['need'],actor),e=>e.code==='proposal-integrity');
  assert.throws(()=>contract().adoption(s,proposal,['need'],{...actor,roles:['reviewer']}),e=>e.status===403);
});

test('V4 projects source-bound seeds and includes a summary only after an explicit review', async () => {
  let request;
  const s=sourced(),service=contract().createIntegrations({documentaryAI:new DocumentaryAI({model:'fixture',transport:async value=>{request=value;return value.purpose==='summary'?summary():enrich();}})});
  s.seedVersions.push({text:'Priorizar teclado',version:3,sourceHash:s.sourceSnapshots[0].sourceHash,hash:'server-record'});
  const proposal=await service.generate(s,actor,input(s));
  assert.equal(request.derivatives.seed.text,'Priorizar teclado');
  s.proposals.push({...proposal,version:4});
  assert.throws(()=>service.preview(s,{purpose:'enrich',includeSummary:true}),e=>e.code==='summary-not-reviewed');
  s.summaryReviews.push({proposalId:proposal.id,version:4,outputHash:proposal.outputHash,sourceHash:proposal.sourceHash});
  const preview=service.preview(s,{purpose:'enrich',includeSummary:true});
  assert.equal(preview.derivatives.reviewedSummary.outputHash,proposal.outputHash);
  const result=await service.generate(s,actor,input(s,{executionId:'v4-synthetic-execution-0002',purpose:'enrich',includeSummary:true}));
  assert.ok(result.fields.every(f=>f.target!=='outOfScope'),'Constraints must not be misrepresented as exclusions');
  s.seedVersions.push({text:'Una orientación distinta',version:5,sourceHash:proposal.sourceHash,hash:'another-server-record'});
  assert.throws(()=>contract().assertProposalCurrent(s,result),e=>e.code==='proposal-stale');
});

test('V4 preserves state after provider failure and validates citations after bounding oversized sources', async () => {
  const s=sourced(),before=structuredClone(s),bad=summary();
  bad.attachments=[{sourceRef:'AZ-901-r3:attachment-1',contribution:'Invented PDF detail',usage:'None',limitations:'None'}];
  const service=contract().createIntegrations({documentaryAI:new DocumentaryAI({model:'fixture',transport:async()=>bad})});
  await assert.rejects(service.generate(s,actor,input(s)),e=>e.code==='invalid-output');
  assert.deepEqual(s,before);
  const failed=contract().createIntegrations({documentaryAI:new DocumentaryAI({model:'fixture',transport:async()=>{throw Error('fixture-provider-unavailable');}})});
  await assert.rejects(failed.generate(s,actor,input(s)),e=>e.code==='broker-failed');
  assert.deepEqual(s,before);
  const large=snapshot();large.root.fields['System.Description']='x'.repeat(50000);
  const dto=contract().importSnapshot(manual(),large,actor),oversized={...manual(),sourceSnapshots:[dto.sourceSnapshot]};
  // Large evidence now reaches the bounded transport; it still cannot justify a
  // fabricated citation to a metadata-only file in the fixture output.
  await assert.rejects(service.generate(oversized,actor,input(oversized)),e=>e.code==='invalid-output');
});

test('V4 integration DTOs persist through the real model without bypassing authorship or functional versions', async () => {
  const {createCase,applyAction}=await import('../src/onboarding-v4/model.js');
  const users=[actor];
  let s=createCase({id:manual().id,title:'Buscar productos',actor,clientRequestId:randomUUID(),payloadHash:'synthetic'});
  const dto=contract().importSnapshot(s,snapshot(),actor);
  s=applyAction(s,{type:'source-import',expectedRevision:s.revision,clientRequestId:randomUUID(),initial:true,...dto},actor,users);
  assert.equal(s.sourceReconciliationRequired,false);
  assert.equal(s.functional.need,'Encontrar productos por su nombre.');
  const service=contract().createIntegrations({documentaryAI:new DocumentaryAI({model:'fixture',transport:async()=>summary()})});
  const proposal=await service.generate(s,actor,input(s));
  const functional=contract().adoption(s,proposal,['criterion:0','question:0'],actor);
  const version=s.functionalVersion;
  s=applyAction(s,{type:'functional',expectedRevision:s.revision,clientRequestId:randomUUID(),functional,sectionDeclarations:s.sectionDeclarations},actor,users);
  assert.equal(s.functional.criteria[0].authorId,actor.id);
  assert.equal(s.functional.questions[0].answer,'');
  assert.equal(s.functionalVersion,version+1);
  assert.equal(s.functionalDecisions.length,0);
});
