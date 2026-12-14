import test from 'node:test';
import assert from 'node:assert/strict';
import * as ui from '../public/onboarding-v4/app.js';
const {renderCase}=ui;
const view=()=>({case:{id:'synthetic',revision:2,functionalVersion:1,workflowState:'draft',assignments:{},functional:{title:'Caso sintético',questions:[],criteria:[],scenarios:[]},participation:{revision:1,entries:[{areaId:'backend',ownerId:'ba'},{areaId:'qa',ownerId:''}]},reportQuestionAdoptions:[{reportId:'report'}]},permissions:{},identities:[],integrations:{},questionWorkspace:{questions:[{id:'Q1',status:'confirmed',blocking:true},{id:'Q2',status:'open',blocking:true},{id:'Q3',status:'draft',blocking:false}],counts:{total:3,confirmed:1,pending:2}}});
test('context dashboard shows saved participation, unresolved questions and planning entry',()=>{
 const html=renderCase(view(),'context');
 assert.match(html,/data-discovery-dashboard/);
 assert.match(html,/2 equipos/);assert.match(html,/1 sin responsable/);
 assert.match(html,/2 preguntas pendientes/);assert.match(html,/1 bloqueante/);
 assert.match(html,/data-discovery-onboarding-open/);
 assert.match(html,/data-discovery-plan/);assert.match(html,/data-discovery-hermes/);
 assert.doesNotMatch(html,/Planeación aprobada/);
});
test('untouched cases do not claim a prepared team or report questions',()=>{
 const current=view();delete current.case.participation;delete current.case.reportQuestionAdoptions;
 assert.doesNotMatch(renderCase(current,'context'),/data-discovery-dashboard/);
});

test('planning guide contains current participation, actual planning and unresolved external work',()=>{
 const current=view();current.team={areas:[{id:'backend',name:'Backend'}],eligibleActors:[{id:'ba',displayName:'Responsable sintético'}]};
 current.questionWorkspace.questions[1].coordination={invitedPersonIds:['external:test']};
 const planning={status:'needs-review',planning:{revision:3,tasks:[{id:'TASK-1',title:'Validar catálogo sintético',areaId:'backend',ownerId:'ba',estimatedHours:null,dependsOn:['TASK-0']}]}};
 const result=(ui.planningGuideText||(()=>''))(current,planning);
 assert.match(result,/Backend/);assert.match(result,/Responsable sintético/);assert.match(result,/Validar catálogo sintético/);
 assert.match(result,/needs-review/);assert.match(result,/TASK-0/);assert.match(result,/externa/);assert.match(result,/sin estimar/);
 assert.doesNotMatch(result,/Planeación aprobada/);
});
test('planning guide is bounded and honest if planning could not be read',()=>{
 const current=view();current.case.functional.title='t'.repeat(10000);current.case.participation.entries=Array.from({length:50},(_,i)=>({areaId:'area-'+i,ownerId:'p'.repeat(120)}));
 const result=(ui.planningGuideText||(()=>''))(current,null);
 assert.match(result,/No se pudo consultar la planeación/);assert.ok(result.length<=5800);assert.match(result,/resumen parcial/);
});
