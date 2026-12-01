import test from 'node:test';
import assert from 'node:assert/strict';
const ui=await import('../public/onboarding-v4/question-workspace.js').catch(error=>{if(error.code==='ERR_MODULE_NOT_FOUND')return {};throw error;});
const view={actor:{id:'qa-user'},permissions:{canEdit:true,canAssign:true},integrations:{ai:{enabled:true}},team:{currentAreaId:'qa',actorAreaIds:['qa'],areas:[{id:'product',name:'Producto'},{id:'qa',name:'QA'},{id:'backend',name:'Backend'}],eligibleActors:[{id:'qa-user',displayName:'Persona QA',areaIds:['qa']},{id:'product-user',displayName:'Persona Producto',areaIds:['product']}]},case:{id:'case-a',revision:3,functional:{questions:[{id:'Q-P',text:'Regla comercial',blocking:true,ownerId:'product-user',answer:'',rationale:''},{id:'Q-Q',text:'Comportamiento sin conexión',blocking:true,ownerId:'qa-user',answer:'',rationale:''}]}},questionWorkspace:{enabled:true,questions:[{id:'Q-P',text:'Regla comercial',areaId:'product',ownerId:'product-user',status:'pending-answer',blocking:true,permissions:{}},{id:'Q-Q',text:'Comportamiento sin conexión',reason:'Definir el criterio.',areaId:'qa',ownerId:'qa-user',status:'pending-answer',blocking:true,suggestion:{text:'Permitir un reintento manual.',basis:'hypothesis',sourceRefs:[]},permissions:{canAssign:true,canDraft:true,canConfirm:true}}],counts:{blocking:2},jobs:[],analysis:{id:'diagnosis-a',current:true,status:'partial',summary:'Falta procesar un adjunto.',sourceCounts:{read:4,partial:0,unprocessed:1,total:5},coverage:{partial:true},findings:[{kind:'gap',text:'Definir reintentos.',sourceRefs:[]}],questions:[{id:'DQ-1',text:'¿Qué ocurre al reintentar?',reason:'Falta decisión.',areaId:'qa',blocking:true,suggestedAnswer:{text:'Conservar borrador.',basis:'hypothesis',sourceRefs:[]}}]}}};

test('question workspace orders the current area first without deriving it from roles',()=>{
 assert.equal(typeof ui.questionAreas,'function','Question workspace must be implemented');
 assert.equal(ui.questionAreas(view)[0].id,'qa');
 assert.equal(ui.questionRows(view,{area:'all'})[0].id,'Q-Q');
 const unknown=structuredClone(view);unknown.team.currentAreaId='';unknown.team.actorAreaIds=[];unknown.actor.roles=['qa'];
 assert.match(ui.renderQuestionWorkspace(unknown),/Sin área asignada/);
 assert.equal(ui.questionRows(unknown,{area:'all'}).length,2);
});
test('suggestion is distinct from human response and does not confirm or autofill it',()=>{
 assert.equal(typeof ui.renderQuestionWorkspace,'function','Question workspace must be implemented');const html=ui.renderQuestionWorkspace(view);
 assert.match(html,/Respuesta sugerida por Hermes/);assert.match(html,/Propuesta IA · sin confirmar/);assert.match(html,/Usar como borrador/);assert.match(html,/Consultar a Hermes/);
 assert.match(html,/<textarea[^>]*name="answer"[^>]*><\/textarea>/);assert.match(html,/value="confirm"[^>]*disabled/);assert.doesNotMatch(html,/<textarea[^>]*name="answer"[^>]*>Permitir/);
 assert.match(html,/2 preguntas bloqueantes en todo el requerimiento/);
});
test('diagnosis explains incomplete coverage and preserves question proposals for explicit adoption',()=>{
 assert.equal(typeof ui.renderContextDiagnosis,'function','Diagnosis presentation must be implemented');const html=ui.renderContextDiagnosis(view);
 assert.match(html,/Análisis parcial/);assert.match(html,/1 adjunto o fuente sin procesar/);assert.match(html,/data-form="diagnosis-adopt"/);assert.match(html,/name="selection" value="DQ-1"/);assert.match(html,/Incorporar preguntas seleccionadas/);
 const stale=structuredClone(view);stale.questionWorkspace.analysis.current=false;assert.match(ui.renderContextDiagnosis(stale),/Análisis anterior/);assert.doesNotMatch(ui.renderContextDiagnosis(stale),/data-form="diagnosis-adopt"/);
});
test('rendering escapes source/user content and unknown suggestions are honest',()=>{
 assert.equal(typeof ui.renderQuestionWorkspace,'function','Question workspace must be implemented');const malicious=structuredClone(view);malicious.questionWorkspace.questions[1].suggestion={text:'',basis:'unknown',sourceRefs:[]};malicious.case.functional.questions[1].text='<img src=x onerror=alert(1)>';
 const html=ui.renderQuestionWorkspace(malicious);assert.match(html,/&lt;img/);assert.doesNotMatch(html,/<img/);assert.match(html,/Necesita definición del equipo/);
});
test('manual local rows remain editable and do not expose server actions before being saved',()=>{
 assert.equal(typeof ui.renderQuestionWorkspace,'function','Question workspace must be implemented');const draft=structuredClone(view.case.functional);draft.questions.push({id:'Q-NEW',text:'Nueva pregunta local',ownerId:'qa-user',blocking:true,answer:'',rationale:''});
 const html=ui.renderQuestionWorkspace(view,{functionalDraft:draft,filter:{area:'all'}});assert.match(html,/questions\.2\.text/);assert.match(html,/Borrador sin guardar/);assert.doesNotMatch(html,/data-form="question-response" data-id="Q-NEW"/);
});

test('managed questions retain text editing without bypassing assignment or answer actions',()=>{
 const current=structuredClone(view);const q=current.questionWorkspace.questions[1];q.managed=true;q.status='reconfirmation';q.confirmation={actorId:'qa-user',at:'2026-11-27T12:00:00Z'};
 const html=ui.renderQuestionWorkspace(current);assert.match(html,/data-field="questions\.1\.text"/);assert.match(html,/data-field="questions\.1\.blocking"/);assert.doesNotMatch(html,/data-field="questions\.1\.(ownerId|answer|rationale)"/);
 assert.match(html,/Confirmación anterior de/);assert.match(html,/confirmar nuevamente la respuesta/);
});
test('unread sources and server analysis permissions remain explicit',()=>{
 const current=structuredClone(view);current.permissions.canEdit=false;current.questionWorkspace.canAnalyze=true;current.questionWorkspace.canAdopt=false;current.questionWorkspace.analysis.sourceCounts.unread=2;
 const html=ui.renderContextDiagnosis(current);assert.match(html,/2 fuentes disponibles sin consultar/);assert.doesNotMatch(html,/data-action="diagnosis-generate"[^>]*disabled/);assert.match(html,/<button[^>]*disabled[^>]*>Incorporar preguntas seleccionadas/);
});
test('legacy answers disclose first adoption and saved drafts are not confirmations',()=>{
 const current=structuredClone(view);const q=current.questionWorkspace.questions[1];q.managed=false;q.status='legacy-answer';q.draft={answer:'Respuesta humana en preparación',rationale:'Por verificar'};
 const html=ui.renderQuestionWorkspace(current);assert.match(html,/requiere renovar la aceptación/);assert.match(html,/<textarea[^>]*name="answer"[^>]*>Respuesta humana en preparación/);assert.doesNotMatch(html,/class="hint question-confirmation"/);
});

test('new manual questions offer only previously eligible assignees with display-name fallback',()=>{
 const current=structuredClone(view);current.identities=[{id:'qa-user',displayName:'Nombre QA del directorio'},{id:'restricted-user',displayName:'Persona sin acceso al proyecto'}];current.team.eligibleActors=[{id:'qa-user',areaIds:['qa']}];
 const draft=structuredClone(current.case.functional);draft.questions.push({id:'Q-NEW',text:'Pregunta nueva',ownerId:'qa-user',blocking:true,answer:'',rationale:''});
 const html=ui.renderQuestionWorkspace(current,{functionalDraft:draft,filter:{area:'all'}}),select=html.match(/<select data-field="questions\.2\.ownerId"[^>]*>([\s\S]*?)<\/select>/)?.[1];
 assert.ok(select);assert.match(select,/value="qa-user" selected/);assert.match(select,/Nombre QA del directorio/);assert.doesNotMatch(select,/restricted-user|Persona sin acceso/);
});

test('question edit permission overrides generic editor controls without removing assigned response actions',()=>{
 const current=structuredClone(view);current.questionWorkspace.canEditQuestions=false;
 const html=ui.renderQuestionWorkspace(current);assert.doesNotMatch(html,/data-field="questions\./);assert.doesNotMatch(html,/data-action="(?:add-question|save-functional)"/);
 assert.match(html,/data-form="question-response"/);assert.match(html,/data-action="question-ask"/);
 const compatible=structuredClone(current);delete compatible.questionWorkspace.canEditQuestions;assert.match(ui.renderQuestionWorkspace(compatible),/data-action="add-question"/);
});

function assignmentFixture(areaId='qa',ownerId='qa-user'){
 const current=structuredClone(view);
 current.team.areas.push({id:'empty',name:'Área sin integrantes'});
 current.team.eligibleActors.push({id:'unassigned-user',displayName:'Persona sin área',areaIds:[]},{id:'multi-user',displayName:'Persona multiárea',areaIds:['qa','backend']});
 current.case.functional.questions[1].ownerId=ownerId;
 Object.assign(current.questionWorkspace.questions[1],{areaId,ownerId});
 return current;
}
function assignmentForm(current){return ui.renderQuestionWorkspace(current,{filter:{area:'all'}}).match(/<form data-form="question-assign" data-id="Q-Q"[\s\S]*?<\/form>/)?.[0];}
function assignmentOwnerIds(form){const options=form.match(/<select name="ownerId"[^>]*>([\s\S]*?)<\/select>/)?.[1];assert.ok(options,'Assignment exposes a person selector');return [...options.matchAll(/<option value="([^"]*)"/g)].map(m=>m[1]);}

test('area assignees include only eligible members including secondary memberships',()=>{
 assert.deepEqual(assignmentOwnerIds(assignmentForm(assignmentFixture())),['','qa-user','multi-user']);
 assert.deepEqual(assignmentOwnerIds(assignmentForm(assignmentFixture('backend','multi-user'))),['','multi-user']);
});
test('individual assignment without an area preserves every eligible actor',()=>{
 const form=assignmentForm(assignmentFixture('','unassigned-user'));
 assert.deepEqual(assignmentOwnerIds(form),['','qa-user','product-user','unassigned-user','multi-user']);
 assert.match(form,/Sin persona asignada/);
 assert.match(form,/<option value="unassigned-user" selected/);
});
test('area without eligible members offers the area inbox and explains the empty selector',()=>{
 const form=assignmentForm(assignmentFixture('empty',''));
 assert.deepEqual(assignmentOwnerIds(form),['']);
 assert.match(form,/Bandeja del área · sin persona/);
 assert.match(form,/No hay personas disponibles para esta área/);
 assert.doesNotMatch(form,/<button[^>]*disabled[^>]*>Guardar asignación/);
});
test('saved incompatible owner is disclosed outside candidates and cannot be silently removed on load',()=>{
 const current=assignmentFixture('qa','product-user'),before=structuredClone(current),form=assignmentForm(current);
 assert.deepEqual(assignmentOwnerIds(form),['','qa-user','multi-user']);
 assert.match(form,/Responsable guardado: Persona Producto/);
 assert.match(form,/<button[^>]*disabled[^>]*>Guardar asignación/);
 assert.deepEqual(current,before,'Rendering must not change the stored assignment');
});
