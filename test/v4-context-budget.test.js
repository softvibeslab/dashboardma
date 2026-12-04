import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {randomUUID} from 'node:crypto';
import {createIntegrations, importSnapshot, assertProposalCurrent} from '../src/onboarding-v4/integrations.js';
import {DocumentaryAI} from '../src/onboarding-v3/documentary-ai.js';
import {BoundedBroker} from '../src/onboarding-v2/hermes-broker-service.js';
import {brokerTransport} from '../src/onboarding-v2/hermes-broker.js';
import {hash as legacyHash} from '../src/onboarding-v2/model.js';

const actor = {id:'synthetic-editor',authenticated:true,roles:['editor']};
const cited = ref => ({text:'Propuesta sintética pendiente de revisión.',sourceRefs:[ref]});
function output(payload, ref = Object.keys(payload.sourceRefs)[0]) {
  if (payload.purpose === 'summary') return {businessNeed:cited(ref),scope:[],criteria:[],ambiguities:[],questions:[],attachments:[],instruction:'Revisar con el equipo.'};
  return {context:'Contexto propuesto.',constraints:'Pendiente de revisión.',criteria:[cited(ref)],questions:[],limitations:[]};
}
function fixture({large=true, text='Contenido sintético á😀 "citado". '}={}) {
  const item = id => ({id,rev:3,fields:{'System.TeamProject':'agileNestCorp','System.Title':`Caso sintético ${id}`,
    'System.Description':large ? text.repeat(2200) : 'Descripción breve.',
    'Microsoft.VSTS.Common.AcceptanceCriteria':'Validar con datos sintéticos.'},comments:{items:[{id:11,version:1,text:large ? text.repeat(1200) : 'Comentario breve.'}]},
    attachments:[{name:'metadata.pdf',status:'metadata-only'},{name:'synthetic.txt',status:'extracted',text:large ? text.repeat(3000) : 'Adjunto breve.'}]});
  const snapshot={organization:'https://dev.azure.com/MobileappsAmerica',project:'agileNestCorp',root:item(901),children:large ? [item(902),item(903)] : []};
  const state={id:randomUUID(),revision:2,functionalVersion:1,functional:{title:'Caso sintético',need:'Necesidad humana',criteria:[],questions:[]},sourceSnapshots:[],proposals:[],seedVersions:[],summaryReviews:[]};
  state.sourceSnapshots.push(importSnapshot(state,snapshot,actor).sourceSnapshot);
  return state;
}
const request = (state,purpose='summary',extra={}) => ({expectedRevision:state.revision,executionId:randomUUID(),purpose,...extra});
const workerBuild = payload => {
  const code = `import json,sys\nfrom pathlib import Path\nns={'__name__':'synthetic_readonly_test'}\nexec(compile(Path('scripts/stateless-codex-worker.py').read_text(),'worker','exec'),ns)\nbody=ns['build_request'](json.load(sys.stdin))\nprint(len(json.dumps(body,ensure_ascii=False).encode()))`;
  return Number(execFileSync('/usr/bin/python3',['-I','-S','-c',code],{input:JSON.stringify(payload),encoding:'utf8'}));
};

for (const purpose of ['summary','enrich']) test(`V4 bounds large UTF8 ${purpose} sources through the real broker without changing original evidence`, async t => {
  const state=fixture(),before=structuredClone(state),directory=await mkdtemp(path.join(tmpdir(),'v4-context-test-'));
  let sent;
  const broker=await BoundedBroker.open({directory,key:'synthetic-context-broker-key-1234567890',model:'gpt-6.1-sol',runtime:{execute:async payload=>{
    sent=payload;
    assert.ok(Buffer.byteLength(JSON.stringify(payload))<=40000);
    assert.ok(workerBuild(payload)+2048<=48000,'The actual Python request builder must admit the request without inference');
    return output(payload);
  }}});
  t.after(async()=>{await broker.close();await rm(directory,{recursive:true,force:true});});
  const transport=brokerTransport({socketPath:'/synthetic/context.sock',key:broker.key,approved:true,exchange:envelope=>broker.exchange(envelope)});
  const service=createIntegrations({documentaryAI:new DocumentaryAI({model:'gpt-6.1-sol',transport})});
  const preview=service.preview(state,{purpose});
  const result=await service.generate(state,actor,request(state,purpose));
  assert.equal(result.contextCoverage.partial,true);
  assert.ok(result.contextCoverage.originalBytes>150000);
  assert.ok(result.contextCoverage.truncatedRefs.length>0);
  assert.deepEqual(sent.snapshot,preview.snapshot);
  assert.deepEqual(sent.sourceRefs,preview.sourceRefs);
  assert.deepEqual(result.contextCoverage,preview.contextCoverage);
  assert.equal(result.sourceHash,state.sourceSnapshots[0].sourceHash);
  assert.equal(result.documentarySourceHash,preview.documentarySourceHash);
  assert.deepEqual(state,before);
  assert.equal(assertProposalCurrent(state,result),true);
});

test('V4 keeps small snapshots and documentary hashes unchanged',async()=>{
  const state=fixture({large:false});let sent;
  const service=createIntegrations({documentaryAI:new DocumentaryAI({model:'gpt-6.1-sol',transport:async p=>{sent=p;return output(p);}})});
  const result=await service.generate(state,actor,request(state));
  assert.equal(result.documentarySourceHash,legacyHash(state.sourceSnapshots[0].snapshot));
  assert.equal(result.contextCoverage.partial,false);
  assert.equal(sent.snapshot.items[0].attachments[1].text,'Adjunto breve.');
});

test('V4 rejects citations to omitted content and preserves stable attachment identifiers',async()=>{
  const state=fixture();let ref;
  const service=createIntegrations({documentaryAI:new DocumentaryAI({model:'gpt-6.1-sol',transport:async p=>output(p,ref)})});
  const preview=service.preview(state);
  assert.ok(preview.contextCoverage.omittedRefs.length>0);
  ref=preview.contextCoverage.omittedRefs[0];
  assert.equal(Object.hasOwn(preview.sourceRefs,ref),false);
  await assert.rejects(service.generate(state,actor,request(state)),e=>e.code==='invalid-output');
  for(const item of preview.snapshot.items) for(const [index,attachment] of item.attachments.entries()) {
    if(attachment.status==='extracted') assert.ok(Object.hasOwn(preview.sourceRefs,`AZ-${item.id}-r${item.revision}:attachment-${index}`));
  }
});

test('V4 budgets seeds and reviewed summaries and keeps current proposals adoptable',async()=>{
  const state=fixture();const calls=[];
  const service=createIntegrations({documentaryAI:new DocumentaryAI({model:'gpt-6.1-sol',transport:async p=>{calls.push(p);workerBuild(p);return output(p,Object.keys(p.sourceRefs).at(-1));}})});
  state.seedVersions.push({text:'Orientación humana sintética. '.repeat(120),version:3,sourceHash:state.sourceSnapshots[0].sourceHash});
  const summary=await service.generate(state,actor,request(state));
  state.proposals.push({...summary,version:4});
  state.summaryReviews.push({proposalId:summary.id,version:4,outputHash:summary.outputHash,sourceHash:summary.sourceHash});
  const result=await service.generate(state,actor,request(state,'enrich',{includeSummary:true}));
  assert.equal(calls[1].derivatives.seed.text,state.seedVersions[0].text);
  assert.equal(calls[1].derivatives.reviewedSummary.outputHash,summary.outputHash);
  assert.equal(calls[1].derivatives.reviewedSummary.sourceHash,calls[1].sourceHash);
  assert.equal(assertProposalCurrent(state,result),true);
  const citedRef=summary.output.businessNeed.sourceRefs[0];
  assert.ok(Object.hasOwn(calls[1].sourceRefs,citedRef));
});

test('V4 refuses oversized reviewed derivatives without truncating human guidance or sending a request',async()=>{
  const state=fixture();let calls=0;
  const service=createIntegrations({documentaryAI:new DocumentaryAI({model:'gpt-6.1-sol',transport:async p=>{calls++;return output(p);}})});
  const summary=await service.generate(state,actor,request(state));
  const statement={text:'😀'.repeat(950),sourceRefs:[summary.output.businessNeed.sourceRefs[0]]};
  summary.output.scope=Array.from({length:7},()=>structuredClone(statement));
  summary.outputHash=legacyHash(summary.output);
  state.proposals.push({...summary,version:4});
  state.summaryReviews.push({proposalId:summary.id,version:4,outputHash:summary.outputHash,sourceHash:summary.sourceHash});
  state.seedVersions.push({text:'😀'.repeat(1900),version:5,sourceHash:state.sourceSnapshots[0].sourceHash});
  const before=structuredClone(state);
  await assert.rejects(service.generate(state,actor,request(state,'enrich',{includeSummary:true})),e=>e.code==='context-limit');
  assert.equal(calls,1);
  assert.deepEqual(state,before);
});
