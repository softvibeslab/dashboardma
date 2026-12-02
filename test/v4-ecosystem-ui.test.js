import test from 'node:test';
import assert from 'node:assert/strict';
import {createHermesActivity} from '../public/onboarding-v4/chat.js';
const ui=await import('../public/onboarding-v4/ecosystem-ui.js').catch(()=>({}));
const requirement={id:'functional.scenario',label:'Completar escenarios',status:'pending',blocking:true,reason:'Falta el resultado esperado.',dependsOn:['question.Q1'],target:{tab:'functional',field:'scenarios'},ownerId:'editor'};
const view={case:{id:'case-a',revision:7,functional:{title:'Synthetic story',need:'Original',questions:[]}},actor:{id:'editor',roles:['editor']},identities:[{id:'editor',name:'Synthetic editor'}],permissions:{canEdit:true},ecosystem:{schema:'onboarding.v4.ecosystem.v1',methodology:{revision:'a0d4f9f',name:'Ecosistema 360'},canEnrich:true,jobs:[],checkpoints:[]},stageProgress:{stages:[{id:'functional',label:'Funcional',percent:65,completed:13,total:20,status:'blocked',requirements:[requirement],blockers:[requirement],nextAction:requirement}],criticalPath:[requirement],nextAction:requirement}};

test('ecosystem stage control renders server percentage, requirements and direct next action',()=>{
 assert.equal(typeof ui.renderStageProgress,'function','stage control is implemented');
 const html=ui.renderStageProgress(view,'functional');
 assert.match(html,/65%/);assert.match(html,/13 de 20/);assert.match(html,/Completar escenarios/);assert.match(html,/Falta el resultado esperado/);assert.match(html,/Synthetic editor/);assert.match(html,/data-ecosystem-target/);assert.match(html,/Cadena de bloqueo/);
 assert.doesNotMatch(html,/100%/,'UI does not infer a percentage from its one visible requirement');
});
test('ecosystem percentage remains unevaluated when server has no evaluable requirements',()=>{
 assert.equal(typeof ui.renderJourneyProgress,'function');
 const html=ui.renderJourneyProgress({...view,stageProgress:{stages:[{id:'questions',percent:null,completed:0,total:0,status:'pending'}]}},'questions');
 assert.match(html,/Pendiente de evaluar/);assert.doesNotMatch(html,/0%|100%/);
 assert.equal(ui.renderJourneyProgress({...view,stageProgress:undefined},'questions'),'','legacy views retain their layout');
});
test('ecosystem content escapes source text and checkpoint approval follows server capability',()=>{
 assert.equal(typeof ui.renderCheckpointPanel,'function');
 const cp={id:'cp2',title:'SPEC <img src=x onerror=alert(1)>',status:'draft',content:'# Draft <script>bad()</script>',artifactHash:'a'.repeat(64),requirements:[],blockers:[],canApprove:false,canEdit:true};
 const html=ui.renderCheckpointPanel({...view,ecosystem:{...view.ecosystem,checkpoints:[cp]}},'cp2');
 assert.match(html,/&lt;script&gt;/);assert.doesNotMatch(html,/<script>|<img/);assert.match(html,/data-ecosystem-decision="approve"[^>]*disabled/);
 const ready=ui.renderCheckpointPanel({...view,ecosystem:{...view.ecosystem,checkpoints:[{...cp,canApprove:true}]}},'cp2');
 assert.match(ready,/data-ecosystem-decision="approve"/);assert.doesNotMatch(ready,/data-ecosystem-decision="approve"[^>]*disabled/);
});
test('proposal review exposes exact selections, prior values, evidence and pending sources',()=>{
 assert.equal(typeof ui.renderEnrichmentProposal,'function');
 const proposal={proposalHash:'b'.repeat(64),status:'pending-review',summary:'A proposal',operations:[{id:'op-1',field:'need',op:'set',value:'<img src=x>',previousValue:'Original',explanation:'Explicit source',basis:'supported',evidenceRefs:['source-a']}],sections:[{id:'quality',title:'Calidad',text:'Pending constraints',basis:'pending',sourceRefs:[]}],questions:[{id:'DQ-1',text:'What happens?',areaId:'product',blocking:true,reason:'Unknown',sourceRefs:[]}],sourceManifest:{sources:[{id:'source-a',name:'Document',version:2,coverage:'partial'}]},coverage:{partial:true}};
 const html=ui.renderEnrichmentProposal(proposal,view,new Set(['op-1']));
 assert.match(html,/data-ecosystem-selection="op-1"[^>]*checked/);assert.match(html,/section:quality/);assert.match(html,/DQ-1/);assert.match(html,/Original/);assert.match(html,/&lt;img src=x&gt;/);assert.match(html,/Contexto parcial/);assert.match(html,/source-a/);
});
test('Hermes activity follows ecosystem stages and explains application only after a receipt',()=>{
 const activity=createHermesActivity(),token=activity.begin('/cases/case-a/ecosystem/enrich',{method:'POST',body:{clientRequestId:'request-a'}},view);
 assert.equal(activity.snapshot('case-a').status,'running');activity.succeed(token,{job:{id:'job-a',status:'running',stageId:'scope'}});
 activity.observe('case-a',{case:view.case,ecosystem:{jobs:[{id:'job-a',status:'completed',stageId:'questions'}]}});
 assert.equal(activity.snapshot('case-a').status,'completed');assert.match(activity.snapshot('case-a').selected.summary,/revisar/);
 const apply=activity.begin('/cases/case-a/ecosystem/jobs/job-a/apply',{method:'POST',body:{clientRequestId:'apply-a'}},view);
 activity.succeed(apply,{view:{...view,case:{...view.case,revision:8,functional:{...view.case.functional,need:'Saved requirement'}}},receipt:{id:'receipt-a'},summary:'Saved'});
 assert.match(activity.snapshot('case-a').selected.summary,/Necesidad/);assert.match(activity.snapshot('case-a').selected.summary,/8/);
});
test('Hermes explains ecosystem-only details from persisted receipt without claiming functional edits',()=>{
 const activity=createHermesActivity(),token=activity.begin('/cases/case-a/ecosystem/jobs/job-a/apply',{method:'POST',body:{clientRequestId:'detail-a'}},view);
 activity.succeed(token,{view:{...view,case:{...view.case,revision:8},ecosystem:{...view.ecosystem,details:[{id:'security',title:'Seguridad y privacidad',text:'Review controls'}]}},receipt:{id:'detail-a',sections:['security'],questions:[]}});
 assert.match(activity.snapshot('case-a').selected.summary,/Seguridad y privacidad/);
 assert.match(activity.snapshot('case-a').selected.summary,/8/);
 assert.doesNotMatch(activity.snapshot('case-a').selected.summary,/Se actualizó: Necesidad/);
});
test('observed ecosystem request resolves an uncertain start without retaining a false unknown status',()=>{
 const activity=createHermesActivity(),token=activity.begin('/cases/case-a/ecosystem/enrich',{method:'POST',body:{clientRequestId:'lost-start'}},view);
 activity.fail(token,Error('Connection lost'));
 activity.observe('case-a',{jobs:[{id:'job-lost',requestId:'lost-start',status:'running',stages:[]}]});
 activity.observe('case-a',{jobs:[{id:'job-lost',requestId:'lost-start',status:'completed',stages:[]}]});
 assert.equal(activity.snapshot('case-a').status,'completed');
 assert.equal(activity.snapshot('case-a').tasks.length,1);
});
test('accepted ecosystem detail distinguishes a stale version from its evidence basis',()=>{
 assert.equal(typeof ui.renderAcceptedDetails,'function');
 const markup=ui.renderAcceptedDetails({...view,ecosystem:{...view.ecosystem,details:[{id:'security',title:'Seguridad',text:'Contenido anterior',basis:'supported',sourceRefs:['S1'],current:false}]}});
 assert.match(markup,/Requiere actualización/);assert.match(markup,/Contenido anterior/);assert.match(markup,/Sustentado/);assert.match(markup,/S1/);
});
test('Hermes recognizes a confirmed resume after its POST response was lost',()=>{
 const activity=createHermesActivity(),first=activity.begin('/cases/case-a/ecosystem/enrich',{method:'POST',body:{clientRequestId:'start-a'}},view);
 activity.succeed(first,{job:{id:'recover-job',requestId:'start-a',status:'failed',stages:[]}});
 const resume=activity.begin('/cases/case-a/ecosystem/jobs/recover-job/resume',{method:'POST',body:{clientRequestId:'resume-a'}},view);
 activity.fail(resume,Error('Connection lost'));
 activity.observe('case-a',{jobs:[{id:'recover-job',requestId:'start-a',resumeRequestIds:['resume-a'],status:'running',stages:[]}]});
 assert.equal(activity.snapshot('case-a').status,'running');
 assert.equal(activity.snapshot('case-a').tasks.length,1);
});
