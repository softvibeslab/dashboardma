import test from 'node:test';
import assert from 'node:assert/strict';
import {validHandoffReport,safeHandoffReportUrl,buildHandoffSteps,selectHandoffProposal} from '../public/onboarding-v4/enrich-handoff.js';

const caseId='00000000-0000-4000-8000-000000000001';
const reportId='10000000-0000-4000-8000-000000000001';
const report={id:reportId,caseId,status:'published',current:true,url:`/dashboard/enrich/cases/${caseId}/`};
const view=()=>({case:{id:caseId,revision:1,functional:{title:'Entrega sintética',questions:[],criteria:[],scenarios:[]},sourceSnapshots:[]},permissions:{canEdit:true,canAssign:false,canHandoff:false,answerQuestions:[],reviewCriteria:[]},stageProgress:{stages:[{id:'context',requirements:[{id:'context.review',label:'Revisar fuentes',status:'pending',target:{tab:'context',action:'context-review'}}]},{id:'questions',requirements:[]},{id:'functional',requirements:[]},{id:'review',requirements:[{id:'review.assignments',label:'Aprobador independiente',status:'pending',target:{tab:'review',action:'assign'}}]}]}});

test('handoff requires confirmed current publication for the same case',()=>{
 assert.equal(validHandoffReport(report,caseId),true);
 for(const patch of [{current:false},{current:undefined},{status:'running'},{status:'failed'},{caseId:'00000000-0000-4000-8000-000000000002'},{id:'not-a-uuid'}])assert.equal(validHandoffReport({...report,...patch},caseId),false);
 assert.equal(validHandoffReport(null,caseId),false);
});

test('handoff report links stay in the known report routes',()=>{
 assert.equal(safeHandoffReportUrl(report.url),report.url);
 const immutable=`/dashboard/enrich/cases/${caseId}/versions/${reportId}/`;
 assert.equal(safeHandoffReportUrl(immutable),immutable);
 assert.equal(safeHandoffReportUrl('/dashboard/enrich/1234/'),'/dashboard/enrich/1234/');
 for(const url of ['javascript:alert(1)','https://evil.test','//evil.test','/dashboard/enrich/../admin','/dashboard/enrich/cases/not-a-case/','/dashboard/enrich/0/',null])assert.equal(safeHandoffReportUrl(url),null);
});

test('handoff uses operational requirements and permissions, not report proposal counts',()=>{
 const input=view(),original=structuredClone(input),steps=buildHandoffSteps(input,{id:'demo-editor'});
 assert.equal(steps.length,4);
 assert.equal(steps[1].items.length,0,'no fabricated operational questions from a report');
 assert.equal(steps[0].items[0].label,'Revisar fuentes');
 assert.equal(steps[3].actions.some(a=>a.target.action==='assign'),false,'no assignment operation without its permission');
 assert.equal(steps[3].actions.some(a=>a.target.action==='handoff'),false,'no automatic handoff');
 assert.deepEqual(input,original,'projection is read-only');
 input.permissions.canAssign=true;
 assert.equal(buildHandoffSteps(input,{id:'demo-editor'})[3].actions.some(a=>a.target.action==='assign'),true);
 input.stageProgress.stages[1].requirements=[{id:'question.Q-01',label:'Confirmar evidencia',status:'pending',blocking:true,ownerId:'demo-editor',target:{tab:'questions',questionId:'Q-01'}}];
 assert.equal(buildHandoffSteps(input,{id:'demo-editor'})[1].items[0].label,'Confirmar evidencia');
 input.stageProgress.stages[1].requirements[0].status='complete';
 assert.equal(buildHandoffSteps(input,{id:'demo-editor'})[1].items.length,0,'completed requirements leave the pending list');
});

test('handoff offers incorporation only for an existing proposal and an editor',()=>{
 const input=view();
 assert.deepEqual(buildHandoffSteps(input)[0].actions[1].target,{tab:'functional'},'a report alone does not create an incorporable proposal');
 input.ecosystem={jobs:[{id:'demo-job',status:'completed',proposal:{status:'pending-review'}}]};
 assert.deepEqual(buildHandoffSteps(input)[0].actions[1].target,{tab:'context',action:'proposal'});
 input.permissions.canEdit=false;
 assert.deepEqual(buildHandoffSteps(input)[0].actions[1].target,{tab:'functional'},'reader receives no incorporation promise');
 delete input.ecosystem;input.permissions.canEdit=true;input.case.proposals=[{id:'demo-proposal',schema:'onboarding.v4.profile-documentary.v2',current:true,canAdopt:true}];
 assert.equal(buildHandoffSteps(input)[0].actions[1].target.action,'proposal','existing functional proposals use the same review entry point');
});

test('handoff selects the current actionable proposal instead of an old applied result',()=>{
 const input=view(),documentary={id:'new-documentary',schema:'onboarding.v4.profile-documentary.v2',current:true,canAdopt:true,createdAt:'2026-12-08T12:00:00Z'};
 input.ecosystem={jobs:[{id:'old-ecosystem',status:'completed',canApply:false,createdAt:'2026-12-08T10:00:00Z',proposal:{status:'applied',canApply:false}}]};
 input.case.proposals=[documentary];
 assert.deepEqual(selectHandoffProposal(input),{kind:'documentary',id:'new-documentary',canIncorporate:true});
 assert.equal(buildHandoffSteps(input)[0].actions[1].target.action,'proposal');
 documentary.canAdopt=false;
 assert.equal(selectHandoffProposal(input),null,'an explicit adoption denial takes priority over current=true');
 assert.deepEqual(buildHandoffSteps(input)[0].actions[1].target,{tab:'functional'},'no incorporation promise for applied or denied results');
 documentary.canAdopt=true;
 for(const receipts of ['proposalReviewAdoptions','documentaryApplyReceipts']){
  input.case[receipts]=[{proposalId:documentary.id}];
  assert.equal(selectHandoffProposal(input),null,'an existing '+receipts+' receipt consumes the proposal');
  delete input.case[receipts];
 }
 delete documentary.canAdopt;
 assert.equal(selectHandoffProposal(input).id,documentary.id,'explicit current=true is a valid compatibility signal');
 documentary.current=false;
 assert.equal(selectHandoffProposal(input),null);
 input.ecosystem.jobs.push({id:'current-ecosystem',status:'completed',canApply:true,proposal:{status:'generated-pending-review',canApply:true}});
 assert.deepEqual(selectHandoffProposal(input),{kind:'ecosystem',id:'current-ecosystem',canIncorporate:true});
 input.permissions.canEdit=false;
 assert.equal(selectHandoffProposal(input).canIncorporate,false);
 assert.deepEqual(buildHandoffSteps(input)[0].actions[1].target,{tab:'functional'});
 input.permissions.canEdit=true;input.ecosystem.jobs.at(-1).proposal.canApply=false;
 assert.equal(selectHandoffProposal(input),null,'nested ecosystem permission denial is decisive');
});
