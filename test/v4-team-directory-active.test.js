import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {mkdtemp,writeFile,rename,rm} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import * as directory from '../src/onboarding-v4/team-directory.js';
import {createCase,applyAction} from '../src/onboarding-v4/model.js';
import {applyQuestionAction,projectQuestionWorkspace} from '../src/onboarding-v4/question-workflow.js';
import {createDiagnosisService} from '../src/onboarding-v4/diagnosis-service.js';
import {validateDiagnosisOutput} from '../src/onboarding-v4/diagnosis-contract.js';
import {KnowledgeCatalog} from '../src/onboarding-v4/knowledge-catalog.js';
import {renderQuestionWorkspace} from '../public/onboarding-v4/question-workspace.js';
import {users,actor,completeFunctional,completeDeclarations} from '../test-support/v4-fixture.js';

const team=()=>({schema:'onboarding.v4.team-directory.v1',revision:1,areas:[{id:'qa',name:'QA histórico'},{id:'backend',name:'Backend'}],memberships:[{actorId:'qa',primaryAreaId:'qa',areaIds:['qa']},{actorId:'peer',primaryAreaId:'qa',areaIds:['qa']},{actorId:'ba',primaryAreaId:'backend',areaIds:['backend']}]});
const archived=()=>{const d=team();d.revision++;d.areas[0].active=false;return d;};
const options=d=>({users,directory:d,eligibleActorIds:users.map(u=>u.id)});
const fresh=()=>createCase({id:randomUUID(),title:'Caso sintético de áreas',actor:actor('ba'),clientRequestId:randomUUID(),payloadHash:'synthetic'});
const seeded=()=>applyAction(fresh(),{type:'functional',expectedRevision:0,clientRequestId:randomUUID(),functional:completeFunctional(),sectionDeclarations:completeDeclarations()},actor('ba'),users);
const act=(state,type,extra={},who='ba',d=team())=>applyQuestionAction(state,{type,questionId:'Q-1',expectedRevision:state.revision,clientRequestId:randomUUID(),...extra},actor(who),options(d));
const assigned=ownerId=>act(seeded(),'assign',{areaId:'qa',ownerId});

test('directory accepts explicit archive state and rejects non-boolean active values',()=>{
 const result=directory.validateTeamDirectory(archived());assert.equal(result.areas[0].active,false);assert.equal(result.memberships[0].primaryAreaId,'qa');
 for(const active of ['false',0,null])assert.throws(()=>directory.validateTeamDirectory({...team(),areas:[{id:'qa',name:'QA',active},{id:'backend',name:'Backend'}]}),e=>e.code==='team-directory-invalid');
});

test('directory content hash normalizes legacy active values and ordering but binds archive state',()=>{
 assert.equal(typeof directory.teamDirectoryHash,'function','directory consumers need the same semantic content hash');
 const original=team(),explicit=structuredClone(original);explicit.revision=40;explicit.areas.reverse().forEach(a=>a.active=true);explicit.memberships.reverse();
 assert.match(directory.teamDirectoryHash(original),/^[0-9a-f]{64}$/);
 assert.equal(directory.teamDirectoryHash(original),directory.teamDirectoryHash(explicit));
 assert.notEqual(directory.teamDirectoryHash(original),directory.teamDirectoryHash(archived()));
 const multi=team();multi.memberships[0].areaIds=['qa','backend'];const reordered=structuredClone(multi);reordered.memberships[0].areaIds.reverse();assert.equal(directory.teamDirectoryHash(multi),directory.teamDirectoryHash(reordered));
});

test('same directory instance sees atomic replacements and rejects archive edits without a new revision',async()=>{
 const root=await mkdtemp(path.join(os.tmpdir(),'v4-active-directory-')),file=path.join(root,'team-directory.json'),pending=path.join(root,'pending.json');
 try{
  await writeFile(file,JSON.stringify(team()));const loader=new directory.TeamDirectory({filePath:file});assert.equal((await loader.load()).areas[0].active,undefined);
  await writeFile(pending,JSON.stringify(archived()));await rename(pending,file);assert.equal((await loader.load()).areas[0].active,false);
  const changed=archived();changed.areas[0].active=true;await writeFile(pending,JSON.stringify(changed));await rename(pending,file);await assert.rejects(loader.load(),e=>e.code==='team-directory-invalid');
  changed.revision++;await writeFile(pending,JSON.stringify(changed));await rename(pending,file);assert.equal((await loader.load()).areas[0].active,true);
 }finally{await rm(root,{recursive:true,force:true});}
});

test('archived areas reject new question classifications without removing historical membership',()=>{
 assert.throws(()=>act(seeded(),'assign',{areaId:'qa',ownerId:'qa'},'ba',archived()),e=>e.status===400&&e.code==='invalid-input');
 const candidate={id:'DQ-new',text:'¿Qué decisión falta?',reason:'Aclarar el alcance.',areaId:'qa',blocking:true,suggestion:{text:'',basis:'unknown',sourceRefs:[]},sourceRefs:[]};
 const state=seeded();assert.throws(()=>applyQuestionAction(state,{type:'adopt',selection:[candidate.id],expectedRevision:state.revision,clientRequestId:randomUUID()},actor('ba'),{...options(archived()),proposedQuestions:[candidate]}),e=>e.status===400&&e.code==='invalid-input');
 assert.deepEqual(directory.areaProfile(archived(),'qa').areaIds,['qa']);
});

test('existing archived questions can retain their area, be claimed, drafted and confirmed by eligible members',()=>{
 let state=assigned('');const existing=projectQuestionWorkspace(state,actor('qa'),options(archived()));assert.equal(existing.questions[0].permissions.canClaim,true);assert.equal(existing.areas.find(a=>a.id==='qa').name,'QA histórico');
 state=act(state,'claim',{},'qa',archived());state=act(state,'draft',{answer:'Respuesta de ejemplo.',rationale:'Decisión pendiente.'},'qa',archived());
 state=act(state,'confirm',{answer:'Respuesta de ejemplo.',rationale:'Decisión confirmada por responsable.'},'qa',archived());
 assert.equal(projectQuestionWorkspace(state,actor('qa'),options(archived())).questions[0].status,'confirmed');
 state=act(state,'assign',{areaId:'qa',ownerId:'peer'},'ba',archived());assert.equal(state.functional.questions[0].ownerId,'peer');assert.equal(state.questionDetails['Q-1'].areaId,'qa');
 assert.throws(()=>applyQuestionAction(assigned(''),{type:'claim',questionId:'Q-1',expectedRevision:assigned('').revision,clientRequestId:randomUUID()},actor('qa'),{...options(archived()),eligibleActorIds:['ba']}),e=>e.status===403);
});

test('question selector offers active areas plus the current archived area and preserves its label',()=>{
 const state=assigned('qa'),d=archived();d.areas.push({id:'other-archived',name:'Área archivada ajena',active:false});
 const projected=projectQuestionWorkspace(state,actor('ba'),options(d)),view={actor:actor('ba'),case:state,identities:users,team:{areas:d.areas,currentAreaId:'backend',actorAreaIds:['backend'],eligibleActors:projected.eligiblePeople},questionWorkspace:{...projected,enabled:true,canEditQuestions:true}};
 const html=renderQuestionWorkspace(view,{filter:{area:'all'}}),selector=html.match(/<select name="areaId"[^>]*>([\s\S]*?)<\/select>/)?.[1];
 assert.ok(selector);assert.match(selector,/value="qa"[^>]*selected[^>]*>QA histórico · Archivada/);assert.match(selector,/value="backend"/);assert.doesNotMatch(selector,/other-archived/);
});

test('diagnosis sends only active areas and rejects model classifications into archived areas',async()=>{
 const state=fresh(),catalog=new KnowledgeCatalog(),d=archived();let proposedArea='backend',payload;
 const service=createDiagnosisService({catalog,teamDirectory:{load:async()=>d},profile:{generate:async p=>{payload=p;const ref=p.context.sources[0].id;return {diagnosisOutput:{status:'needs-answers',summary:'Falta una decisión.',findings:[],questions:[{text:'¿Qué ocurre al fallar?',reason:'Definir comportamiento.',areaId:proposedArea,blocking:true,suggestedAnswer:{text:'',basis:'unknown',sourceRefs:[]},sourceRefs:[ref]}]},toolTrace:[{status:'executed',sourceIds:p.context.sources.map(s=>s.id)}]};}}});
 const result=await service.generate(state,actor('ba'),{executionId:randomUUID()});assert.equal(result.output.questions[0].areaId,'backend');assert.deepEqual(JSON.parse(payload.diagnosis.prompt).areas,[{id:'backend',name:'Backend'}]);
 proposedArea='qa';await assert.rejects(service.generate(state,actor('ba'),{executionId:randomUUID()}),e=>e.code==='invalid-output');
 d.revision++;await assert.rejects(service.assertCurrent(state,actor('ba'),result),e=>e.code==='diagnosis-stale');
});

test('direct diagnosis output validation rejects archived classifications even with the complete directory',()=>{
 const context={manifest:{sources:[{id:'synthetic-source',coverage:'complete'}]}},options={context,areas:archived().areas,readSourceIds:['synthetic-source']};
 const output={status:'needs-answers',summary:'Una decisión requiere validación.',findings:[],questions:[{text:'¿Qué estado aplica?',reason:'Definir el comportamiento.',areaId:'qa',blocking:true,suggestedAnswer:{text:'',basis:'unknown',sourceRefs:[]},sourceRefs:[]}]};
 assert.throws(()=>validateDiagnosisOutput(output,options),e=>e.code==='invalid-output');
 output.questions[0].areaId='backend';assert.equal(validateDiagnosisOutput(output,options).questions[0].areaId,'backend');
});
