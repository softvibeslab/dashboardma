import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,lstat} from 'node:fs/promises';
import {runEcosystemSmoke} from '../scripts/v4-ecosystem-real-smoke.mjs';

test('real-provider probe itself completes with an injected synthetic transport and mixed context',async()=>{
 const contexts=[],events=[],profile={available:async()=>({available:true,modelMode:'real-provider',profileId:'onboarding-v4',profileRevision:'synthetic-probe-self-test',capabilities:{diagnose:true}}),generate:async p=>{
  contexts.push(p.context);const prompt=JSON.parse(p.documentary?.prompt||p.diagnosis?.prompt||p.text),ref=p.context.sources[0].id,common={toolTrace:[{status:'executed',sourceIds:p.context.sources.map(s=>s.id)}]};
  if(p.intent==='documentary')return {...common,documentaryOutput:{sections:prompt.sections.map(s=>({...s,text:'Contenido sintético.',sourceRefs:[ref],basis:'supported'}))}};
  if(p.intent==='diagnose')return {...common,diagnosisOutput:{status:'enrichable',summary:'Revisar propuesta.',findings:[],questions:[]}};
  return {...common,text:'Propuesta sintética.',operations:prompt.stage==='functional-overview'?[{op:'set',field:'need',value:'Consultar una solicitud sintética.',evidenceRefs:[ref]}]:[],citations:[ref]};
 }};
 const report=await runEcosystemSmoke(profile,{emit:value=>events.push(value)});assert.equal(report.result,'PASS');assert.equal(report.stages,8);assert.equal(report.productionCaseWrites,0);assert.equal(events.filter(e=>e.event==='stage-start').length,8);
 assert.ok(contexts.every(c=>c.sources.some(s=>s.kind==='azure')&&c.sources.some(s=>s.kind==='file')));assert.equal(report.explicitSyntheticApply,true);
});

test('failed synthetic probe preserves its payload and explicit resume skips completed stages',async()=>{
 const events=[],seen=[];let failRules=true;
 const profile={available:async()=>({available:true,modelMode:'real-provider',capabilities:{diagnose:true}}),generate:async p=>{
  const prompt=JSON.parse(p.documentary?.prompt||p.diagnosis?.prompt||p.text),ref=p.context.sources[0].id;seen.push(prompt.stage);
  if(failRules&&prompt.stage==='rules'){failRules=false;throw Object.assign(Error('synthetic failure'),{code:'profile-unavailable'});}
  const base={toolTrace:[{status:'executed',sourceIds:p.context.sources.map(s=>s.id)}]};
  if(p.intent==='documentary')return {...base,documentaryOutput:{sections:prompt.sections.map(s=>({...s,text:'Detalle sintético',sourceRefs:[ref],basis:'supported'}))}};
  if(p.intent==='diagnose')return {...base,diagnosisOutput:{status:'enrichable',summary:'Revisar',findings:[],questions:[]}};
  return {...base,text:'Propuesta',operations:[],citations:[ref]};
 }};
 await assert.rejects(runEcosystemSmoke(profile,{emit:e=>events.push(e)}));const preserved=events.find(e=>e.event==='probe-preserved');assert.ok(preserved?.statePath,'failed probe must report its own synthetic temporary state path');
 const payload=JSON.parse(await readFile(preserved.statePath+'/last-native-request.json','utf8'));assert.equal(JSON.parse(payload.text).stage,'rules');assert.equal((await lstat(preserved.statePath+'/last-native-request.json')).mode&0o777,0o600);assert.equal(seen.length,3);
 const report=await runEcosystemSmoke(profile,{resumeStatePath:preserved.statePath,emit:e=>events.push(e)});assert.equal(report.result,'PASS');assert.equal(report.resumed,true);assert.equal(report.completedBeforeResume,2);assert.equal(seen.length,9);assert.equal(seen.filter(stage=>stage==='functional-overview').length,1);await assert.rejects(lstat(preserved.statePath),e=>e.code==='ENOENT');
});
