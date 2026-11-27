import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';

const url = new URL('../public/onboarding-v4/app.js', import.meta.url);
const ui = existsSync(url) ? await import(url) : {};
const renderQueue = ui.renderQueue || (() => '');
const renderCase = ui.renderCase || (() => '');
const fixture = () => ({case:{id:'case-one',revision:7,functionalVersion:2,workflowState:'draft',assignments:{functionalOwnerId:'ba',functionalApproverId:'reviewer'},functional:{title:'Buscar <img src=x onerror=alert(1)>',need:'Buscar productos',criteria:[{id:'AC-1',text:'Encontrar una coincidencia',expectedOutcome:'Resultado visible',criterionVersion:1,reviewerId:'reviewer'}],scenarios:[],questions:[{id:'Q-1',text:'¿Coincidencia parcial?',ownerId:'qa',blocking:true,answer:'',rationale:''}]},history:[],comments:[],sourceSnapshots:[],handoffs:[]},permissions:{canEdit:false,canAssign:false,canSubmitReview:false,canComment:true,canDecideFunctional:false,canHandoff:false,answerQuestions:['Q-1'],reviewCriteria:[],resolveComments:[]},blockers:['Responder Q-1'],functionalHash:'exact-functional',criterionHashes:{'AC-1':'exact-criterion'},identities:[{id:'ba',name:'Autor sintético'},{id:'reviewer',name:'Revisor sintético'}],integrations:{ai:{enabled:false},azure:{enabled:false}}});

test('V4 queue renders actionable independent cases and escapes source text', () => {
 const html=renderQueue([{id:'case-one',title:'Buscar <img src=x onerror=alert(1)>',workflowState:'draft',ownerName:'Autor sintético',nextActions:['Resolver pregunta']},{id:'case-two',title:'Ver disponibilidad',workflowState:'in-review',nextActions:['Revisar criterio']}],{total:2});
 assert.match(html,/Buscar &lt;img/,'source text is shown as text');
 assert.doesNotMatch(html,/<img src=x/);
 assert.match(html,/data-open="case-one"/);assert.match(html,/data-open="case-two"/);
 assert.match(html,/Resolver pregunta/);assert.match(html,/Revisar criterio/);
});
test('V4 empty queue is honest and offers creation without seeded examples',()=>{
 const html=renderQueue([],{total:0});assert.match(html,/No hay/);assert.doesNotMatch(html,/HU-DEMO|Buscar productos/);assert.match(html,/data-action="new-case"/);
});
test('V4 question owner can answer without editor privilege',()=>{
 const html=renderCase(fixture(),'questions');assert.match(html,/data-form="answer"/);assert.match(html,/name="rationale"/);assert.match(html,/Bloqueante/);assert.doesNotMatch(html,/data-action="add-question"/);
});
test('V4 review and handoff actions require server permissions',()=>{
 const view=fixture();let html=renderCase(view,'review');assert.doesNotMatch(html,/data-action="accept-functional"/);assert.match(html,/Responder Q-1/);
 view.permissions.canDecideFunctional=true;html=renderCase(view,'review');assert.match(html,/data-action="accept-functional"/);
 assert.doesNotMatch(renderCase(view,'delivery'),/data-action="handoff"/);view.permissions.canHandoff=true;assert.match(renderCase(view,'delivery'),/data-action="handoff"/);
});
test('V4 mutation envelope uses reviewed revision and never grants roles',()=>{
 const payload=ui.revisionPayload?.(fixture(),{decision:'accept',functionalHash:'exact-functional'},'synthetic-request');
 assert.deepEqual(payload,{clientRequestId:'synthetic-request',expectedRevision:7,decision:'accept',functionalHash:'exact-functional'});
});
test('V4 version comparison reports changed human fields, safe URLs reject executable schemes',()=>{
 assert.deepEqual(ui.diffFields?.({need:'Antes',criteria:[{id:'AC-1',text:'Igual'}]},{need:'Después',criteria:[{id:'AC-1',text:'Igual'}]}),['need']);
 assert.equal(ui.safeHref?.('javascript:alert(1)'), '');assert.equal(ui.safeHref?.('https://example.invalid/source'),'https://example.invalid/source');
});
test('V4 inference uses execution ID without an extra mutation receipt field',()=>{
 assert.deepEqual(ui.inferencePayload?.(fixture(),'enrich',true,'execution-fixture'),{expectedRevision:7,executionId:'execution-fixture',purpose:'enrich',includeSummary:true});
});
test('V4 manual case has no inference action even with a configured adapter',()=>{
 const view=fixture();view.permissions.canEdit=true;view.integrations.ai.enabled=true;
 assert.doesNotMatch(renderCase(view,'context'),/data-action="ai-generate"/);
 view.case.sourceSnapshots=[{id:'src-1',snapshot:{root:{id:123}}}];
 assert.match(renderCase(view,'context'),/data-action="ai-generate"/);
});
test('V4 criterion discussion stays current after an unrelated functional edit',()=>{
 const view=fixture();view.case.functionalVersion=3;view.case.comments=[{id:'C-1',targetType:'criterion',targetId:'AC-1',functionalVersion:2,criterionVersion:1,subjectHash:'exact-criterion',text:'Comentario del criterio intacto',author:'ba'}];
 assert.doesNotMatch(renderCase(view,'review'),/Versión anterior/);
 view.case.functional.criteria[0].criterionVersion=2;
 assert.match(renderCase(view,'review'),/Versión anterior/);
});
test('V4 editor without coordination cannot change a question assignee from the form',()=>{
 const view=fixture();view.permissions.canEdit=true;
 assert.match(renderCase(view,'questions'),/<select data-field="questions\.0\.ownerId" disabled>/);
});
