import test from 'node:test';
import assert from 'node:assert/strict';
import * as chat from '../public/onboarding-v4/chat.js';

test('chat draft selection excludes assignments, answers and server metadata before hashing',()=>{
 const input={title:'Fixture',need:'Cambio humano',assignments:{functionalOwnerId:'another-actor'},criteria:[{id:'c1',text:'Verificar',expectedOutcome:'Cumple',sourceRefs:['source-a'],reviewerId:'reviewer',authorId:'author',criterionVersion:7}],scenarios:[{id:'s1',criterionId:'c1',preconditions:'Base',steps:['Consultar'],expectedResult:'Disponible',testData:'Simulado',status:'planned'}],questions:[{id:'q1',text:'¿Qué falta?',blocking:true,ownerId:'other',answer:'Respuesta privada',rationale:'Privado',answeredBy:'other'}]};
 const select=chat.chatDraftValues||((value)=>value),result=select(input);
 assert.equal(result.assignments,undefined);
 assert.deepEqual(result.criteria,[{id:'c1',text:'Verificar',expectedOutcome:'Cumple',sourceRefs:['source-a']}]);
 assert.deepEqual(result.questions,[{id:'q1',text:'¿Qué falta?',blocking:true}]);
 assert.equal(result.scenarios[0].status,undefined);
 assert.equal(input.questions[0].answer,'Respuesta privada','input is never mutated');
});

test('chat draft digest is canonical and measures the submitted snapshot',async()=>{
 assert.equal(await chat.draftDigest({need:'á 😀',title:'A'}),await chat.draftDigest({title:'A',need:'á 😀'}));
 assert.notEqual(await chat.draftDigest({need:'Antes'}),await chat.draftDigest({need:'Después'}));
});
