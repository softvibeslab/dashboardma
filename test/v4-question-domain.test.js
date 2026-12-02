import test from 'node:test';import assert from 'node:assert/strict';import {randomUUID} from 'node:crypto';import {mkdtemp,writeFile,symlink,rm} from 'node:fs/promises';import os from 'node:os';import path from 'node:path';
import {createCase,applyAction,caseView,functionalHash,criterionHash,hash} from '../src/onboarding-v4/model.js';
import {users,actor,completeFunctional,completeDeclarations} from '../test-support/v4-fixture.js';
let workflow={},directory={},stateApi={};try{workflow=await import('../src/onboarding-v4/question-workflow.js');directory=await import('../src/onboarding-v4/team-directory.js');stateApi=await import('../src/onboarding-v4/question-state.js');}catch(e){if(e.code!=='ERR_MODULE_NOT_FOUND')throw e;}
function api(){for(const key of ['applyQuestionAction','projectQuestionWorkspace'])assert.equal(typeof workflow[key],'function','Question workflow must implement '+key);return workflow;}
const newCase=()=>createCase({id:randomUUID(),title:'Caso sintético',actor:actor('ba'),clientRequestId:randomUUID(),payloadHash:'synthetic'});
const seeded=()=>applyAction(newCase(),{type:'functional',expectedRevision:0,clientRequestId:randomUUID(),functional:completeFunctional(),sectionDeclarations:completeDeclarations()},actor('ba'),users);
const team=()=>({schema:'onboarding.v4.team-directory.v1',revision:1,areas:[{id:'qa',name:'QA'},{id:'product',name:'Producto'}],memberships:[{actorId:'qa',primaryAreaId:'qa',areaIds:['qa']},{actorId:'peer',primaryAreaId:'qa',areaIds:['qa']},{actorId:'ba',primaryAreaId:'product',areaIds:['product']}]});
const opts=(more={})=>({users,directory:team(),eligibleActorIds:users.map(u=>u.id),...more});
const act=(s,type,data={},who='ba',more={})=>api().applyQuestionAction(s,{type,expectedRevision:s.revision,clientRequestId:randomUUID(),questionId:'Q-1',...data},actor(who),opts(more));
const managed=()=>act(seeded(),'assign',{areaId:'qa',ownerId:'qa'});
const confirm=s=>act(s,'confirm',{answer:'Pendiente o finalizada.',rationale:'Decisión explícita del equipo sintético.'},'qa');
const forbidden=fn=>assert.throws(fn,e=>e.status===403);

test('team directory keeps organizational membership distinct from roles, validates and filters candidates',async()=>{
 api();assert.equal(typeof directory.TeamDirectory,'function');const defaults=directory.defaultTeamDirectory();assert.equal(defaults.areas.length,8);assert.deepEqual(defaults.memberships,[]);assert.equal(directory.areaProfile(defaults,'qa').primaryAreaId,null);
 const loaded=await new directory.TeamDirectory({directory:team()}).load();assert.equal(loaded.revision,1);assert.deepEqual(directory.areaProfile(loaded,'qa').areaIds,['qa']);
 assert.throws(()=>directory.validateTeamDirectory({...team(),memberships:[{actorId:'qa',primaryAreaId:'missing',areaIds:['missing']}]}),e=>e.code==='team-directory-invalid');
 const view=api().projectQuestionWorkspace(seeded(),actor('qa'),opts({eligibleActorIds:['qa','ba']}));assert.deepEqual(view.eligiblePeople.map(p=>p.id).sort(),['ba','qa']);assert.equal(view.currentUserArea,'qa');
});
test('private directory reads current revisions and rejects symbolic files',async()=>{
 api();const dir=await mkdtemp(path.join(os.tmpdir(),'v4-directory-')),file=path.join(dir,'team.json');try{await writeFile(file,JSON.stringify(team()));const loaded=new directory.TeamDirectory({filePath:file});assert.equal((await loaded.load()).revision,1);await writeFile(file,JSON.stringify({...team(),revision:2}));assert.equal((await loaded.load()).revision,2);const link=path.join(dir,'link.json');await symlink(file,link);await assert.rejects(new directory.TeamDirectory({filePath:link}).load(),e=>e.code==='team-directory-invalid');}finally{await rm(dir,{recursive:true,force:true});}
});
test('area assignment creates a queue without granting access and claim has one eligible owner',()=>{
 let s=act(seeded(),'assign',{areaId:'qa',ownerId:''});assert.equal(s.functional.questions[0].ownerId,'');assert.equal(stateApi.questionStatus(s,s.functional.questions[0]),'pending-assignment');assert.ok(caseView(s,actor('ba'),users).blockers.some(x=>x.includes('Q-1')));
 forbidden(()=>act(s,'claim',{},'qa',{eligibleActorIds:['ba']}));forbidden(()=>act(s,'claim',{},'dev'));s=act(s,'claim',{},'qa');assert.equal(s.functional.questions[0].ownerId,'qa');assert.throws(()=>act(s,'claim',{},'peer'),e=>e.status===409);
 forbidden(()=>act(s,'assign',{areaId:'qa',ownerId:'peer'},'dev'));forbidden(()=>act(s,'assign',{areaId:'qa',ownerId:'peer'},'ba',{eligibleActorIds:['ba','qa']}));
});
test('human draft is private, does not become an answer and does not change functional binding',()=>{
 let s=managed();const fv=s.functionalVersion,fh=functionalHash(s);s=act(s,'draft',{answer:'Borrador humano',rationale:'Pendiente de validar'},'qa');assert.equal(s.functional.questions[0].answer,'');assert.equal(s.functionalVersion,fv);assert.equal(functionalHash(s),fh);assert.equal(stateApi.questionStatus(s,s.functional.questions[0]),'draft');
 const own=api().projectQuestionWorkspace(s,actor('qa'),opts()).questions[0],other=api().projectQuestionWorkspace(s,actor('ba'),opts()).questions[0];assert.equal(own.draft.answer,'Borrador humano');assert.equal(other.draft,undefined);forbidden(()=>act(s,'draft',{answer:'Ajena',rationale:'No autorizado'},'ba'));
});
test('only explicit owner confirmation resolves a managed blocker and records provenance',()=>{
 let s=managed();assert.throws(()=>act(s,'confirm',{answer:'',rationale:'Dato'},'qa'),e=>e.status===400);assert.throws(()=>act(s,'confirm',{answer:'Dato',rationale:''},'qa'),e=>e.status===400);forbidden(()=>act(s,'confirm',{answer:'Dato',rationale:'Dato'},'ba'));
 const previous=functionalHash(s);s=confirm(s);assert.equal(stateApi.questionStatus(s,s.functional.questions[0]),'confirmed');assert.equal(s.questionDetails['Q-1'].confirmation.actorId,'qa');assert.ok(s.questionDetails['Q-1'].confirmation.at);assert.notEqual(functionalHash(s),previous);assert.ok(!caseView(s,actor('ba'),users).blockers.some(x=>x.includes('pregunta Q-1')));assert.equal(s.workflowState,'draft');
});
test('legacy responses retain legacy gate until explicitly managed without inventing a confirmation',()=>{
 let s=seeded();s=applyAction(s,{type:'answer',questionId:'Q-1',answer:'Decisión previa',rationale:'Fundamento previo',expectedRevision:s.revision,clientRequestId:randomUUID()},actor('qa'),users);assert.equal(stateApi.questionStatus(s,s.functional.questions[0]),'legacy-answer');assert.equal(stateApi.questionIsConfirmed(s,s.functional.questions[0]),false);assert.ok(!caseView(s,actor('ba'),users).blockers.some(x=>x.includes('pregunta Q-1')));
 s=act(s,'draft',{answer:'Decisión previa',rationale:'Fundamento previo'},'qa');assert.ok(caseView(s,actor('ba'),users).blockers.some(x=>x.includes('Q-1')));assert.equal(s.functional.questions[0].answer,'Decisión previa');
});
test('first draft activates the managed gate and supersedes prior approval; subsequent drafts preserve its binding',()=>{
 const legacy=(s,type,data={},who='ba')=>applyAction(s,{type,...data,expectedRevision:s.revision,clientRequestId:randomUUID()},actor(who),users);
 let s=legacy(seeded(),'assignments',{functionalOwnerId:'ba',functionalApproverId:'reviewer',criterionReviewers:{'AC-1':'reviewer','AC-2':'qa'}});s=legacy(s,'answer',{questionId:'Q-1',answer:'Decisión previa',rationale:'Fundamento previo'},'qa');s=legacy(s,'submit-review');for(const c of s.functional.criteria)s=legacy(s,'criterion-review',{criterionId:c.id,criterionVersion:c.criterionVersion,subjectHash:criterionHash(s,c.id),decision:'accept'},c.reviewerId);s=legacy(s,'functional-decision',{functionalVersion:s.functionalVersion,functionalHash:functionalHash(s),decision:'accept',reason:'Cita sintética de aprobación.'},'reviewer');assert.equal(s.workflowState,'accepted');
 const fv=s.functionalVersion,fh=functionalHash(s);assert.equal(api().projectQuestionWorkspace(s,actor('qa'),opts()).questions[0].managed,false);s=act(s,'draft',{answer:'Revisión de respuesta previa',rationale:'Pendiente validar'},'qa');assert.equal(s.functionalVersion,fv+1);assert.notEqual(functionalHash(s),fh);assert.equal(s.workflowState,'draft');assert.equal(api().projectQuestionWorkspace(s,actor('qa'),opts()).questions[0].managed,true);const managedHash=functionalHash(s);s=act(s,'draft',{answer:'Otra revisión privada',rationale:'Sigue pendiente'},'qa');assert.equal(s.functionalVersion,fv+1);assert.equal(functionalHash(s),managedHash);
});
test('managed response and owner cannot be forged through legacy functional or answer endpoints',()=>{
 const s=managed(),functional=structuredClone(s.functional);functional.questions[0].ownerId='peer';assert.throws(()=>applyAction(s,{type:'functional',functional,expectedRevision:s.revision,clientRequestId:randomUUID()},actor('ba'),users),e=>e.code==='question-workflow-required');
 assert.throws(()=>applyAction(s,{type:'answer',questionId:'Q-1',answer:'Bypass',rationale:'Bypass',expectedRevision:s.revision,clientRequestId:randomUUID()},actor('qa'),users),e=>e.code==='question-workflow-required');
});
test('question changes invalidate confirmation permanently while unrelated fields do not',()=>{
 let s=confirm(managed()),q=s.functional.questions[0];const oldText=q.text;
 s=applyAction(s,{type:'functional',functional:{initiative:'Iniciativa actualizada'},expectedRevision:s.revision,clientRequestId:randomUUID()},actor('ba'),users);assert.equal(stateApi.questionStatus(s,s.functional.questions[0]),'confirmed');
 for(const text of ['¿Qué otra decisión requiere el alcance?',oldText]){const f=structuredClone(s.functional);f.questions[0].text=text;s=applyAction(s,{type:'functional',functional:f,expectedRevision:s.revision,clientRequestId:randomUUID()},actor('ba'),users);assert.equal(stateApi.questionStatus(s,s.functional.questions[0]),'reconfirmation');}
 assert.ok(s.questionDetails['Q-1'].history.length);s=confirm(s);assert.equal(stateApi.questionStatus(s,s.functional.questions[0]),'confirmed');
});
test('adoption reuses normalized duplicate IDs and manages inherited answers without overwriting them',()=>{
 let s=seeded();s=applyAction(s,{type:'answer',questionId:'Q-1',answer:'Decisión previa',rationale:'Fundamento previo',expectedRevision:s.revision,clientRequestId:randomUUID()},actor('qa'),users);const candidate={id:'DQ-example',text:'¿Qué estado se muestra?',reason:'Aclarar el estado de negocio.',areaId:'qa',blocking:true,suggestion:{text:'Pendiente o finalizada.',basis:'hypothesis',sourceRefs:[]},sourceRefs:[]};
 s=api().applyQuestionAction(s,{type:'adopt',selection:['DQ-example'],expectedRevision:s.revision,clientRequestId:randomUUID()},actor('ba'),opts({analysisId:randomUUID(),proposedQuestions:[candidate]}));assert.equal(s.functional.questions.length,1);assert.equal(s.functional.questions[0].id,'Q-1');assert.equal(s.functional.questions[0].ownerId,'qa');assert.equal(s.functional.questions[0].answer,'Decisión previa');assert.equal(s.questionDetails?.['Q-1']?.areaId,'qa');assert.equal(stateApi.questionStatus(s,s.functional.questions[0]),'legacy-answer');assert.equal(stateApi.questionIsConfirmed(s,s.functional.questions[0]),false);assert.ok(caseView(s,actor('ba'),users).blockers.some(x=>x.includes('Q-1')));
 const novel={...candidate,id:'DQ-new',text:'¿Cómo se informa un fallo de conexión?'};s=api().applyQuestionAction(s,{type:'adopt',selection:['DQ-new'],expectedRevision:s.revision,clientRequestId:randomUUID()},actor('ba'),opts({analysisId:randomUUID(),proposedQuestions:[novel]}));assert.equal(s.functional.questions.length,2);const q=s.functional.questions[1];assert.equal(q.ownerId,'');assert.equal(q.answer,'');assert.equal(s.questionDetails[q.id].suggestion.basis,'hypothesis');assert.equal(stateApi.questionStatus(s,q),'pending-assignment');
 const again=api().applyQuestionAction(s,{type:'adopt',selection:['DQ-new'],expectedRevision:s.revision,clientRequestId:randomUUID()},actor('ba'),opts({analysisId:randomUUID(),proposedQuestions:[novel]}));assert.equal(again.functional.questions.length,2);assert.equal(again.functional.questions[1].id,q.id);
});
test('adopting a duplicate managed question preserves its confirmed decision and metadata',()=>{
 const s=confirm(managed()),candidate={id:'DQ-repeat',text:'¿Qué estado se muestra?',reason:'Otro motivo IA',areaId:'product',blocking:false,suggestion:{text:'Otro estado supuesto.',basis:'hypothesis',sourceRefs:[]},sourceRefs:[]};
 const next=api().applyQuestionAction(s,{type:'adopt',selection:[candidate.id],expectedRevision:s.revision,clientRequestId:randomUUID()},actor('ba'),opts({proposedQuestions:[candidate]}));assert.deepEqual(next.functional,s.functional);assert.deepEqual(next.questionDetails,s.questionDetails);assert.equal(functionalHash(next),functionalHash(s));assert.equal(stateApi.questionIsConfirmed(next,next.functional.questions[0]),true);
});
test('team directory rejects revision rollback and different contents under the same revision',async()=>{
 const dir=await mkdtemp(path.join(os.tmpdir(),'v4-directory-revision-')),file=path.join(dir,'team.json');try{const initial={...team(),revision:5};await writeFile(file,JSON.stringify(initial));const loaded=new directory.TeamDirectory({filePath:file});assert.equal((await loaded.load()).revision,5);await writeFile(file,JSON.stringify({...initial,revision:4}));await assert.rejects(loaded.load(),e=>e.code==='team-directory-invalid');await writeFile(file,JSON.stringify({...initial,memberships:[]}));await assert.rejects(loaded.load(),e=>e.code==='team-directory-invalid');await writeFile(file,JSON.stringify(initial));assert.equal((await loaded.load()).revision,5);await writeFile(file,JSON.stringify({...initial,revision:6,memberships:[]}));assert.equal((await loaded.load()).revision,6);}finally{await rm(dir,{recursive:true,force:true});}
});
test('specific field evidence invalidates only affected confirmations and excludes questions aggregate',()=>{
 let s=managed();const id=s.id,refs=[`case.${id}.businessRules`,`case.${id}.questions`];s.questionDetails['Q-1'].sourceRefs=refs;s.questionDetails['Q-1'].dependencies=stateApi.questionDependencies(s,refs);assert.equal(s.questionDetails['Q-1'].dependencies.length,1);s=confirm(s);assert.equal(stateApi.questionIsConfirmed(s,s.functional.questions[0]),true);
 s=applyAction(s,{type:'functional',functional:{businessRules:['Regla cambiada']},expectedRevision:s.revision,clientRequestId:randomUUID()},actor('ba'),users);assert.equal(stateApi.questionStatus(s,s.functional.questions[0]),'reconfirmation');
});
test('area-first sorting keeps global blockers visible and does not infer membership from qa role',()=>{
 let s=seeded();s.functional.questions.push({id:'Q-2',text:'Pregunta de producto',ownerId:'ba',blocking:true,answer:'',rationale:''});s=act(s,'assign',{areaId:'qa',ownerId:'qa'});s=act(s,'assign',{questionId:'Q-2',areaId:'product',ownerId:'ba'});
 const view=api().projectQuestionWorkspace(s,actor('qa'),opts());assert.deepEqual(view.questions.map(x=>x.id),['Q-1','Q-2']);assert.equal(view.counts.blocking,2);const absent=api().projectQuestionWorkspace(s,actor('qa'),opts({directory:directory.defaultTeamDirectory()}));assert.equal(absent.currentUserArea,null);
});

test('shared question adoption rejects external refs and tracks suggestion-only local evidence',()=>{
 let s=seeded();const candidate={id:'DQ-ref',text:'¿Qué regla aplica al proceso?',reason:'Aclarar regla',areaId:'qa',blocking:true,suggestion:{text:'Usar la regla definida.',basis:'supported',sourceRefs:[`case.${s.id}.businessRules`]},sourceRefs:[]};
 assert.throws(()=>api().applyQuestionAction(s,{type:'adopt',selection:['DQ-ref'],expectedRevision:s.revision,clientRequestId:randomUUID()},actor('ba'),opts({proposedQuestions:[{...candidate,sourceRefs:['foreign-private-source']}]})),e=>e.status===400);
 s=api().applyQuestionAction(s,{type:'adopt',selection:['DQ-ref'],expectedRevision:s.revision,clientRequestId:randomUUID()},actor('ba'),opts({proposedQuestions:[candidate]}));const id=s.functional.questions[1].id;s=act(s,'assign',{questionId:id,areaId:'qa',ownerId:'qa'});s=act(s,'confirm',{questionId:id,answer:'Usar la regla definida.',rationale:'Regla del requerimiento'},'qa');
 assert.equal(s.questionDetails[id].confirmation.dependencies.length,1);s=applyAction(s,{type:'functional',functional:{businessRules:['Regla nueva']},expectedRevision:s.revision,clientRequestId:randomUUID()},actor('ba'),users);assert.equal(stateApi.questionStatus(s,s.functional.questions[1]),'reconfirmation');
});
test('source content changes invalidate only relevant confirmations and A B A cannot revive them',()=>{
 let s=managed();const snapshot=(revision,description,title='Título sintético')=>({id:'source-'+revision,kind:'azure',version:revision,sourceHash:hash({revision,description,title}),retrievedAt:'2026-11-27T00:00:00Z',snapshot:{root:{id:123,rev:revision,fields:{'System.Title':title,'System.Description':description}}},sourceRefs:[`AZ-123-r${revision}:description`]});
 s.sourceSnapshots=[snapshot(1,'Regla A')];s.questionDetails['Q-1'].sourceRefs=['AZ-123-r1:description'];s=confirm(s);
 const add=(source)=>{source.sourceHash=hash(source.snapshot);s=applyAction(s,{type:'source-import',sourceSnapshot:source,initial:false,expectedRevision:s.revision,clientRequestId:randomUUID()},actor('ba'),users);};
 add(snapshot(2,'Regla A','Título diferente'));assert.equal(stateApi.questionStatus(s,s.functional.questions[0]),'confirmed');
 add(snapshot(3,'Regla B'));assert.equal(stateApi.questionStatus(s,s.functional.questions[0]),'reconfirmation');add(snapshot(4,'Regla A'));assert.equal(stateApi.questionStatus(s,s.functional.questions[0]),'reconfirmation');
});
test('editor may update unrelated functional content while a managed question waits in an area queue',()=>{
 const s=act(seeded(),'assign',{areaId:'qa',ownerId:''});const next=applyAction(s,{type:'functional',expectedRevision:s.revision,clientRequestId:randomUUID(),functional:{need:'Aclaración de necesidad sin reasignar preguntas.'}},actor('dev'),users);assert.equal(next.functional.questions[0].ownerId,'');assert.equal(next.questionDetails['Q-1'].areaId,'qa');
});
test('valid legacy IDs matching inherited object names remain distinct question records',()=>{
 let s=seeded();s.functional.questions[0].id='constructor';s.questionDetails={};assert.equal(api().projectQuestionWorkspace(s,actor('qa'),opts()).questions[0].managed,false);s=act(s,'assign',{questionId:'constructor',areaId:'qa',ownerId:'qa'});assert.ok(Object.hasOwn(s.questionDetails,'constructor'));assert.equal(s.questionDetails.constructor.schema,'onboarding.v4.question-detail.v1');s=act(s,'confirm',{questionId:'constructor',answer:'Decisión',rationale:'Validada por la persona responsable'},'qa');assert.equal(stateApi.questionIsConfirmed(s,s.functional.questions[0]),true);
});
test('removing a cited comment in a newer source invalidates the confirmation',()=>{
 let s=managed();const source=(version,items)=>{const snapshot={root:{id:123,rev:version,fields:{'System.Title':'Fuente sintética'},comments:{items}}};return {id:'comments-'+version,kind:'azure',version,sourceHash:hash(snapshot),retrievedAt:'2026-11-27T00:00:00Z',snapshot,sourceRefs:items.map(c=>`AZ-123-r${version}:comment-${c.id}-v${c.version}`)};};s.sourceSnapshots=[source(1,[{id:9,version:1,text:'Regla comentada'}])];s.questionDetails['Q-1'].sourceRefs=['AZ-123-r1:comment-9-v1'];s=confirm(s);assert.equal(stateApi.questionIsConfirmed(s,s.functional.questions[0]),true);s=applyAction(s,{type:'source-import',sourceSnapshot:source(2,[]),initial:false,expectedRevision:s.revision,clientRequestId:randomUUID()},actor('ba'),users);assert.equal(stateApi.questionStatus(s,s.functional.questions[0]),'reconfirmation');
});
