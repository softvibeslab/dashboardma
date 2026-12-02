import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {createCase,applyAction,caseView,functionalHash,criterionHash,hash} from '../src/onboarding-v4/model.js';
import {buildStageProgress,currentContextReview,contextReviewHash,detailCurrent} from '../src/onboarding-v4/stage-progress.js';
import {metadata} from '../src/onboarding-v4/ecosystem-methodology.js';
import {getEcosystemDetails} from '../src/onboarding-v4/ecosystem-service.js';
import {contextDependencyHash,applyContextSelection} from '../src/onboarding-v4/context-state.js';
import {applyQuestionAction} from '../src/onboarding-v4/question-workflow.js';
import {questionIsConfirmed} from '../src/onboarding-v4/question-state.js';
import {users,actor,completeFunctional,completeDeclarations} from '../test-support/v4-fixture.js';

const act=(state,type,input={},who='ba')=>applyAction(state,{type,expectedRevision:state.revision,clientRequestId:randomUUID(),...input},actor(who),users);
const view=state=>({...caseView(state,actor('ba'),users),questionWorkspace:{analysis:{current:true,questions:[]}}});
const progress=(state,projection=view(state))=>buildStageProgress(state,projection);
const stage=(state,id,projection)=>progress(state,projection).stages.find(s=>s.id===id);
function seeded({questions=[]}={}){
 let state=createCase({id:randomUUID(),title:'Solicitud sintética',actor:actor('ba'),clientRequestId:randomUUID(),payloadHash:'synthetic'});
 const functional=completeFunctional();functional.questions=questions;
 functional.scenarios.push({id:'SC-2',criterionId:'AC-2',preconditions:'Solicitud inexistente',steps:['Consultar SOL-404'],expectedResult:'Informa que no existe',testData:'SIMULADO IA: SOL-404',status:'planned'});
 state=act(state,'functional',{functional,sectionDeclarations:completeDeclarations()});
 state=act(state,'assignments',{functionalApproverId:'reviewer'});
 state.ecosystem={schema:'onboarding.v4.ecosystem.v1',jobs:[],applyReceipts:[],acceptedDetails:['non-functional','security','risks'].map(id=>({id,text:'Detalle sintético revisado.',basis:'supported',sourceRefs:['case.'+state.id+'.need'],acceptedBy:'ba',acceptedAt:new Date().toISOString(),methodology:metadata(),fieldDependencies:[],contextDependencyHash:contextDependencyHash(state)}))};
 state.ecosystemCheckpoints={contextReview:{actorId:'ba',rationale:'Contexto y límites revisados.',contextHash:contextReviewHash(state)}};
 return state;
}
function accept(state){
 state=act(state,'submit-review');
 for(const c of state.functional.criteria)state=act(state,'criterion-review',{criterionId:c.id,criterionVersion:c.criterionVersion,subjectHash:criterionHash(state,c.id),decision:'accept',reason:'Comprobado en revisión.'},c.reviewerId);
 return act(state,'functional-decision',{functionalVersion:state.functionalVersion,functionalHash:functionalHash(state),decision:'accept',reason:'Acuerdo funcional registrado.'},'reviewer');
}
const directory={schema:'onboarding.v4.team-directory.v1',revision:1,areas:[{id:'qa',name:'QA'}],memberships:[{actorId:'qa',primaryAreaId:'qa',areaIds:['qa']}]};
const questionAct=(state,type,input={},who='ba')=>applyQuestionAction(state,{type,questionId:'Q-1',expectedRevision:state.revision,clientRequestId:randomUUID(),...input},actor(who),{users,directory,eligibleActorIds:users.map(u=>u.id)});
function withConfirmedQuestion(){
 let state=seeded({questions:[{id:'Q-1',text:'¿Qué estado se muestra?',ownerId:'qa',blocking:true,answer:'',rationale:''}]});
 state=questionAct(state,'assign',{areaId:'qa',ownerId:'qa'});
 return questionAct(state,'confirm',{answer:'El estado registrado.',rationale:'Confirmado con la regla de negocio.'},'qa');
}

test('progress excludes justified non-applicable requirements and floors completed applicable checks',()=>{
 let state=seeded();assert.equal(stage(state,'functional').percent,100);
 const base=stage(state,'functional');assert.equal(base.requirements.filter(r=>r.status==='not-applicable').length,3);assert.equal(base.total,base.requirements.length-3);
 state=act(state,'functional',{functional:{actors:[]}});let value=stage(state,'functional');assert.equal(value.percent,Math.floor(100*(value.total-1)/value.total));assert.notEqual(value.percent,100);
 state.sectionDeclarations.preconditions.rationale=' ';value=stage(state,'functional');assert.equal(value.total,base.total+1);assert.equal(value.requirements.find(r=>r.id==='functional.preconditions').status,'pending');
});

test('a manual context can complete without Azure and its review cannot revive after A-B-A',()=>{
 let state=seeded();assert.equal(stage(state,'context').percent,100);assert.equal(state.sourceSnapshots.length,0);
 const original=state.functional.need;
 state=act(state,'functional',{functional:{initiative:'Otra etiqueta interna'}});assert.equal(currentContextReview(state),true,'an unrelated label does not reopen context');
 for(const need of ['Necesidad sintética cambiada.',original]){state=act(state,'functional',{functional:{need}});assert.equal(currentContextReview(state),false);assert.ok(stage(state,'context').percent<100);}
});

test('partial selected sources require a reasoned review and selection A-B-A invalidates it',()=>{
 const state=seeded();state.contextFiles=[{id:'document',name:'Documento sintético',activeVersion:1,versions:[{version:1,sourceId:'FILE-document-v1',status:'partial',originalHash:'a'.repeat(64),extractedHash:'b'.repeat(64),fragmentCount:1,coverage:{partial:true,limitations:['Páginas pendientes']}}]}];
 applyContextSelection(state,['FILE-document-v1'],'ba');assert.ok(stage(state,'context').percent<100);
 state.ecosystemCheckpoints.contextReview={actorId:'ba',rationale:'Acepto trabajar con las páginas leídas; las restantes siguen pendientes.',contextHash:contextReviewHash(state)};
 const context=stage(state,'context');assert.equal(context.percent,100);assert.match(context.requirements.find(r=>r.id==='context.sources').reason,/parcial|no disponible/);
 applyContextSelection(state,[],'ba');applyContextSelection(state,['FILE-document-v1'],'ba');assert.equal(currentContextReview(state),false);assert.ok(stage(state,'context').percent<100);
});

test('question progress distinguishes legacy text, confirmed decisions and invalidation',()=>{
 let state=seeded({questions:[{id:'Q-1',text:'¿Qué estado se muestra?',ownerId:'qa',blocking:true,answer:'',rationale:''}]});
 state=act(state,'answer',{questionId:'Q-1',answer:'Anterior',rationale:'Texto previo'},'qa');
 assert.equal(stage(state,'questions').percent,0,'legacy answer has no recorded confirmation');
 state=withConfirmedQuestion();assert.equal(questionIsConfirmed(state,state.functional.questions[0]),true);assert.equal(stage(state,'questions').percent,100);
 const original=state.functional.questions[0].text;
 for(const text of ['¿Qué otro estado se muestra?',original]){const functional=structuredClone(state.functional);functional.questions[0].text=text;state=act(state,'functional',{functional});assert.equal(stage(state,'questions').percent,0);}
});

test('existing confirmed questions do not conceal an outdated diagnosis',()=>{
 const state=withConfirmedQuestion();
 let projection=view(state);projection.questionWorkspace.analysis={current:false,questions:[]};
 assert.ok(stage(state,'questions',projection).percent<100,'outdated diagnosis must remain visible with existing questions');
});

test('existing confirmed questions do not conceal a new blocking proposal',()=>{
 const state=withConfirmedQuestion(),projection=view(state);projection.questionWorkspace.analysis={current:true,questions:[{id:'DQ-new',text:'¿Qué ocurre si no hay conexión?',blocking:true,areaId:'qa'}]};
 const questions=stage(state,'questions',projection);assert.ok(questions.percent<100,'new blocking proposals cannot disappear behind confirmed questions');assert.ok(questions.blockers.some(r=>r.label.includes('conexión')));
});

test('adopted details require current source, methodology and functional bindings just like the shared projection',()=>{
 const state=seeded(),detail=state.ecosystem.acceptedDetails.find(d=>d.id==='security');
 detail.fieldDependencies=[{field:'need',hash:hash(state.functional.need)}];
 const assertCurrent=expected=>{assert.equal(getEcosystemDetails(state).find(d=>d.id===detail.id).current,expected);assert.equal(detailCurrent(state,detail),expected);assert.equal(stage(state,'functional').requirements.find(r=>r.id==='functional.detail.security').status,expected?'complete':'pending');};
 assertCurrent(true);
 const originalNeed=state.functional.need;state.functional.need='Necesidad que cambia la base del detalle.';assertCurrent(false);state.functional.need=originalNeed;
 const originalMethod=detail.methodology;detail.methodology={...originalMethod,bundleHash:'0'.repeat(64)};assertCurrent(false);detail.methodology=originalMethod;
 const originalContext=detail.contextDependencyHash;delete detail.contextDependencyHash;assertCurrent(false);detail.contextDependencyHash=originalContext;
 delete detail.methodology;assertCurrent(false);detail.methodology=originalMethod;assertCurrent(true);
 detail.basis='pending';assert.equal(detailCurrent(state,detail),false);assert.notEqual(stage(state,'functional').percent,100);
});

test('saved acceptance cannot give review or delivery a complete gate while new functional requirements are missing',()=>{
 let state=seeded();state.functional.scenarios=[];state.ecosystem.acceptedDetails=[];state=accept(state);
 assert.equal(caseView(state,actor('ba'),users).permissions.canHandoff,true,'pre-existing acceptance supports the legacy handoff');
 const result=progress(state);assert.ok(result.stages.find(s=>s.id==='functional').percent<100);
 const review=result.stages.find(s=>s.id==='review');assert.ok(review.percent<100,'review must disclose incomplete required dependencies');assert.notEqual(review.requirements.find(r=>r.id==='review.acceptance').status,'complete');
 assert.notEqual(result.stages.find(s=>s.id==='delivery').requirements.find(r=>r.id==='delivery.accepted').status,'complete');
 assert.ok(result.criticalPath.some(r=>r.id.startsWith('functional.')),'blocking chain must lead through the missing functional work');
});

test('a real current handoff increases delivery completion and becomes pending when the functional changes',()=>{
 let state=accept(seeded());state.ecosystemCheckpoints.closure={handoff:'Equipo receptor sintético',remaining:'Ninguno',functionalHash:functionalHash(state)};
 assert.ok(stage(state,'delivery').percent<100);
 state=act(state,'handoff',{functionalVersion:state.functionalVersion,functionalHash:functionalHash(state)});
 assert.ok(state.handoffs[0].functionalRevision!==undefined);assert.equal(stage(state,'delivery').percent,100,'real model handoff should complete the functional delivery');
 state=act(state,'functional',{functional:{initiative:'Una revisión nueva'}});assert.ok(stage(state,'delivery').percent<100);assert.notEqual(stage(state,'delivery').requirements.find(r=>r.id==='delivery.handoff').status,'complete');
});

test('open criterion observations stay visible and a real resolution clears them',()=>{
 let state=seeded();const criterion=state.functional.criteria[0];
 state=act(state,'comment',{targetType:'criterion',targetId:criterion.id,subjectHash:criterionHash(state,criterion.id),text:'Precisar el resultado observable.'},'reviewer');
 assert.notEqual(stage(state,'review').requirements.find(r=>r.id==='review.comments').status,'complete');
 state=act(state,'resolve-comment',{commentId:state.comments[0].id,resolution:'Resultado revisado y aclarado.'});
 assert.equal(state.comments[0].status,'resolved');assert.equal(stage(state,'review').requirements.find(r=>r.id==='review.comments').status,'complete');
});

test('no question inventory or diagnosis reports unevaluated instead of a fabricated 100 percent',()=>{
 const state=seeded(),projection=caseView(state,actor('ba'),users),questions=stage(state,'questions',projection);
 assert.equal(questions.percent,null);assert.equal(questions.status,'pending');assert.equal(questions.completed,0);assert.equal(questions.total,0);
 assert.equal(questions.nextAction?.id,'questions.analysis');assert.equal(questions.nextAction.target.tab,'questions');assert.equal(questions.nextAction.target.action,'analyze');
});

test('critical guidance follows declared dependencies and never invents an order between independent questions',()=>{
 const questions=[1,2].map(i=>({id:'Q-'+i,text:'Decisión sintética '+i,ownerId:'qa',blocking:true,answer:'',rationale:''}));
 const state=seeded({questions}),result=progress(state),path=result.criticalPath;
 assert.ok(path.length>1);assert.equal(new Set(path.map(r=>r.id)).size,path.length);
 assert.equal(result.nextAction.id,path[0].id);
 for(let i=1;i<path.length;i++)assert.ok(path[i].dependsOn.includes(path[i-1].id),'each step must be a recorded direct dependency');
 const pending=result.stages.find(s=>s.id==='questions').requirements.filter(r=>r.id.startsWith('question.'));
 assert.equal(pending.length,2);for(const q of pending){assert.deepEqual(q.dependsOn,[]);assert.ok(q.target.questionId);}
 assert.ok(path.some(r=>r.target.questionId),'guidance reaches an actionable question');
});
