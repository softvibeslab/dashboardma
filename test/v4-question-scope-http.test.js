import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {createV4Server} from '../src/onboarding-v4/server.js';
import {KnowledgeCatalog,emptyKnowledgeCatalog} from '../src/onboarding-v4/knowledge-catalog.js';

const users=[{id:'owner',name:'Responsable sintético',roles:['editor','coordinator'],token:'synthetic-scope-owner-token'},{id:'outsider',name:'Editor sin acceso previo',roles:['editor','coordinator'],token:'synthetic-scope-outsider-token'}];
async function fixture(t,{enabled=true}={}){
 const dir=await mkdtemp(path.join(tmpdir(),'v4-question-scope-')),catalog=new KnowledgeCatalog({catalog:emptyKnowledgeCatalog()});
 const profile={available:async()=>({available:true,profileId:'onboarding-v4',capabilities:{diagnose:false,documentary:false}}),generate:async()=>assert.fail('Question editing must not call Hermes')};
 const server=createV4Server({dataDir:dir,users,authMode:'local-review',knowledgeCatalog:catalog,...(enabled?{chatProfile:profile}:{})});await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const origin=`http://127.0.0.1:${server.address().port}`,base=origin+'/dashboard/onboarding-v4/api',cookies={};
 const request=async(route,body,actor='owner')=>{
  if(!cookies[actor]){const response=await fetch(base+'/login',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify({token:users.find(u=>u.id===actor).token})});cookies[actor]=response.headers.get('set-cookie').split(';')[0];}
  const response=await fetch(base+route,{method:body?'POST':'GET',headers:{origin,'content-type':'application/json',cookie:cookies[actor]},...(body?{body:JSON.stringify(body)}:{})});return {status:response.status,body:await response.json()};
 };
 let v=(await request('/cases',{clientRequestId:randomUUID(),title:'Expediente sintético de autorización'})).body;const id=v.case.id;
 const view=async(actor='owner')=>(await request('/cases/'+id,undefined,actor)).body;
 const mutate=async(suffix,fields,actor='owner')=>{const current=await view(actor);return request('/cases/'+id+suffix,{expectedRevision:current.case.revision,clientRequestId:randomUUID(),...fields},actor);};
 v=(await mutate('/functional',{functional:{...v.case.functional,questions:[{id:'Q-1',text:'¿Qué estado se muestra?',ownerId:'owner',blocking:true,answer:'',rationale:''}]}})).body;
 if(enabled){v=(await mutate('/questions/Q-1/assign',{areaId:'qa',ownerId:'owner'})).body;v=(await mutate('/questions/Q-1/confirm',{answer:'Pendiente o finalizada.',rationale:'Decisión sintética confirmada.'})).body;}
 t.after(async()=>{await Promise.all(server.questions.running.values());server.closeAllConnections();await new Promise(r=>server.close(r));await rm(dir,{recursive:true,force:true});});
 return {id,view,mutate,catalog,initial:v};
}

test('functional question changes require the actor to be eligible before mutation',async t=>{
 const f=await fixture(t),v=await f.view('outsider');assert.equal(v.questionWorkspace.canAnalyze,false);assert.ok(!v.team.eligibleActors.some(x=>x.id==='outsider'));
 for(const field of ['text','blocking']){const questions=structuredClone(v.case.functional.questions);questions[0][field]=field==='text'?'Cambio fuera del ámbito autorizado':false;const result=await f.mutate('/functional',{functional:{questions}},'outsider');assert.equal(result.status,403,field+' must require prior access');assert.equal(result.body.error.code,'forbidden');}
 assert.deepEqual((await f.view()).case.functional.questions,f.initial.case.functional.questions);
});

test('functional deletion and append cannot bypass question scope',async t=>{
 const f=await fixture(t),v=await f.view('outsider');
 for(const questions of [[],[...v.case.functional.questions,{id:'Q-2',text:'Pregunta añadida sin acceso',ownerId:'owner',blocking:true,answer:'',rationale:''}]]){const result=await f.mutate('/functional',{functional:{questions}},'outsider');assert.equal(result.status,403);}
 assert.equal((await f.view()).case.functional.questions.length,1);
});

test('saving other functional fields keeps unchanged managed questions and ignores answer metadata',async t=>{
 const f=await fixture(t),v=await f.view('outsider'),withMetadata=v.case.functional.questions;
 for(const questions of [withMetadata,withMetadata.map(({answeredBy,answeredAt,...q})=>q)]){const result=await f.mutate('/functional',{functional:{need:'Necesidad sintética actualizada',questions}},'outsider');assert.equal(result.status,200,JSON.stringify(result.body));assert.deepEqual(result.body.case.functional.questions,withMetadata);}
 const withoutQuestions=await f.mutate('/functional',{functional:{initiative:'Solo un campo ajeno a preguntas'}},'outsider');assert.equal(withoutQuestions.status,200);assert.deepEqual(withoutQuestions.body.case.functional.questions,withMetadata);
 assert.equal((await f.view()).questionWorkspace.questions[0].status,'confirmed');
});

test('an eligible editor may revise question text while owner and confirmed answer remain intact',async t=>{
 const f=await fixture(t),v=await f.view(),questions=structuredClone(v.case.functional.questions);questions[0].text='¿Qué estados debe mostrar el flujo?';const result=await f.mutate('/functional',{functional:{questions}});assert.equal(result.status,200,JSON.stringify(result.body));assert.equal(result.body.case.functional.questions[0].ownerId,'owner');assert.equal(result.body.case.functional.questions[0].answer,'Pendiente o finalizada.');assert.equal(result.body.questionWorkspace.questions[0].status,'reconfirmation');
});

test('question editing rechecks current catalog access instead of treating a prior edit as a grant',async t=>{
 const f=await fixture(t);f.catalog.catalog.caseReaders.push({caseId:f.id,actorIds:['outsider']});f.catalog.catalog.revision++;
 let questions=structuredClone((await f.view('outsider')).case.functional.questions);questions[0].text='Aclaración de una persona con lectura explícita';assert.equal((await f.mutate('/functional',{functional:{questions}},'outsider')).status,200);
 f.catalog.catalog.caseReaders=[];f.catalog.catalog.revision++;questions=structuredClone((await f.view('outsider')).case.functional.questions);questions[0].text='Cambio posterior a retirar el acceso';assert.equal((await f.mutate('/functional',{functional:{questions}},'outsider')).status,403);
});

test('profile-disabled legacy functional editing retains its existing behavior',async t=>{
 const f=await fixture(t,{enabled:false}),v=await f.view('outsider'),questions=structuredClone(v.case.functional.questions);questions[0].text='Edición legada sin perfil de preguntas';assert.equal((await f.mutate('/functional',{functional:{questions}},'outsider')).status,200);
});
