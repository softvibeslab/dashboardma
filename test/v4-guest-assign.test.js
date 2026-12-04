import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {applyQuestionAction,projectQuestionWorkspace} from '../src/onboarding-v4/question-workflow.js';
import {createCase} from '../src/onboarding-v4/model.js';

const internal={id:'v4-a',roles:['coordinator','editor'],authenticated:true,name:'Interna Ejemplo'};
const guestActorId='guest:'+randomUUID();
const directory={schema:'onboarding.v4.team-directory.v2',revision:5,areas:[{id:'qa',name:'QA'},{id:'backend',name:'Backend'}],externalActors:[{actorId:guestActorId,name:'Elena Externa'}],memberships:[{actorId:internal.id,primaryAreaId:'backend',areaIds:['backend','qa']},{actorId:guestActorId,primaryAreaId:'qa',areaIds:['qa']}]};
const options={users:[internal],directory,eligibleActorIds:[internal.id]};

function fixtureState(){
 const state=createCase({id:randomUUID(),title:'Buscador',actor:internal,clientRequestId:randomUUID(),payloadHash:'synthetic'});
 state.functional.questions=[{id:'Q-area',text:'¿Qué filtros requiere?',ownerId:'',blocking:false,answer:'',rationale:''}];
 state.questionDetails={'Q-area':{schema:'onboarding.v4.question-detail.v1',areaId:'qa',reason:'Alcance',questionVersion:1,decisionVersion:0,sourceRefs:[],dependencies:[],history:[],createdBy:internal.id,createdAt:state.createdAt}};
 return state;
}
const assign=(state,ownerId,areaId='qa')=>applyQuestionAction(state,{type:'assign',expectedRevision:state.revision,clientRequestId:randomUUID(),questionId:'Q-area',areaId,ownerId},internal,options);

// T11 · AC-03/REQ-003: un actor guest declarado en externalActors es asignable como responsable
// dentro de sus áreas; uno no declarado o fuera de su área se rechaza.
test('coordinators can assign questions to declared guest actors within their areas only',()=>{
 const assigned=assign(fixtureState(),guestActorId);
 const q=assigned.functional.questions.find(q=>q.id==='Q-area');
 assert.equal(q.ownerId,guestActorId);
 assert.equal(assigned.questionDetails['Q-area'].areaId,'qa');
 assert.throws(()=>assign(fixtureState(),'guest:'+randomUUID()),/permiso|acceso/i,'undeclared guests are rejected');
 assert.throws(()=>assign(fixtureState(),guestActorId,'backend'),/no pertenece/i,'guests cannot own questions outside their areas');
 // La regla para internos no cambia.
 const internalAssigned=assign(fixtureState(),internal.id);
 assert.equal(internalAssigned.functional.questions[0].ownerId,internal.id);
});

// T11b · AC-10: el borrador del invitado es visible para el equipo interno, atribuido y marcado;
// los externos aparecen como asignables sin correo.
test('the internal workspace exposes attributed guest drafts and lists externals as assignable people',()=>{
 const state=fixtureState();
 state.questionDetails['Q-area'].guestDraft={answer:'Filtros por catálogo',rationale:'Validado con cliente',actorId:guestActorId,name:'Elena Externa',updatedAt:new Date().toISOString()};
 const projection=projectQuestionWorkspace(state,internal,options);
 const q=projection.questions.find(q=>q.id==='Q-area');
 assert.equal(q.guestDraft.answer,'Filtros por catálogo');
 assert.equal(q.guestDraft.name,'Elena Externa');
 assert.equal(q.guestDraft.actorId,guestActorId);
 const external=projection.eligiblePeople.find(p=>p.id===guestActorId);
 assert.ok(external,'externals are assignable from the workspace');
 assert.equal(external.displayName,'Elena Externa');
 assert.equal(external.external,true);
 assert.deepEqual(external.areaIds,['qa']);
 assert.ok(!JSON.stringify(projection.eligiblePeople).includes('@'),'no emails travel with assignable people');
});
