import test from 'node:test';
import assert from 'node:assert/strict';
import * as ui from '../public/onboarding-v4/app.js';

const baseline=()=>({functional:{title:'Consulta',need:'Base',initiative:'Iniciativa base',criteria:[{id:'AC-1',text:'Criterio base',expectedOutcome:'Resultado',sourceRefs:[],reviewerId:'reviewer',authorId:'ba',criterionVersion:1}],questions:[]},sectionDeclarations:{dependencies:{status:'supplied',rationale:''},wireframes:{status:'supplied',rationale:''}}});
test('V4 three-way merge combines non-overlapping functional and declaration changes',()=>{
 const base=baseline(),local=structuredClone(base),remote=structuredClone(base);
 local.functional.need='Necesidad local';remote.functional.initiative='Iniciativa remota';
 local.sectionDeclarations.dependencies={status:'not-applicable',rationale:'Sin dependencias locales'};
 remote.sectionDeclarations.wireframes={status:'not-applicable',rationale:'Texto remoto suficiente'};
 const result=ui.mergeDraftVersions?.(base,local,remote);
 assert.deepEqual(result?.conflicts,[]);assert.equal(result?.functional.need,'Necesidad local');assert.equal(result?.functional.initiative,'Iniciativa remota');
 assert.equal(result?.sectionDeclarations.dependencies.rationale,'Sin dependencias locales');assert.equal(result?.sectionDeclarations.wireframes.rationale,'Texto remoto suficiente');
});
test('V4 three-way merge exposes overlapping arrays and declarations and requires explicit choices',()=>{
 const base=baseline(),local=structuredClone(base),remote=structuredClone(base);
 local.functional.criteria[0].text='Texto local';remote.functional.criteria[0].reviewerId='peer';
 local.sectionDeclarations.dependencies={status:'not-applicable',rationale:'Motivo local'};remote.sectionDeclarations.dependencies={status:'not-applicable',rationale:'Motivo remoto'};
 const result=ui.mergeDraftVersions?.(base,local,remote);
 assert.deepEqual(result?.conflicts.map(c=>c.key),['functional.criteria','sectionDeclarations.dependencies']);
 assert.throws(()=>ui.resolveDraftMerge?.(result,{}),/Elige/);
 const chosen=ui.resolveDraftMerge?.(result,{'functional.criteria':'remote','sectionDeclarations.dependencies':'local'});
 assert.equal(chosen?.functional.criteria[0].reviewerId,'peer');assert.equal(chosen?.sectionDeclarations.dependencies.rationale,'Motivo local');
});
test('V4 merges compare human content and omit stale server metadata without deleting current answers',()=>{
 const base=baseline(),local=structuredClone(base),remote=structuredClone(base);
 local.functional.criteria[0].text='Texto local';remote.functional.criteria[0].criterionVersion=2;
 remote.functional.questions=[{id:'Q-1',text:'Pregunta',ownerId:'qa',blocking:true,answer:'Respuesta QA actual',rationale:'Fundamento actual',answeredBy:'qa',answeredAt:'2026-11-26'}];
 const result=ui.mergeDraftVersions?.(base,local,remote);
 assert.deepEqual(result?.conflicts,[]);assert.equal(result?.functional.criteria[0].text,'Texto local');assert.equal(result?.functional.questions[0].answer,'Respuesta QA actual');
 assert.equal('criterionVersion' in result.functional.criteria[0],false);assert.equal('authorId' in result.functional.criteria[0],false);assert.equal('answeredBy' in result.functional.questions[0],false);
});
test('V4 acknowledges only the submitted snapshot and keeps later human edits pending',()=>{
 const sent=baseline(),later=structuredClone(sent),saved=structuredClone(sent);
 later.functional.need='Texto posterior al envío';saved.functional.criteria[0].criterionVersion=3;
 const result=ui.mergeDraftVersions?.(sent,later,saved);
 assert.equal(result?.functional.need,'Texto posterior al envío');assert.deepEqual(result?.conflicts,[]);
});
