// Supply the private baseline as AUDIT_BASELINE_BASE64; never version its identifiers.
// Run from the deployed application root with AUDIT_CASE_ID supplied externally.
// No case identifier, source text, identity or customer data is emitted.
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const moduleAt = name => import(pathToFileURL(path.join(process.cwd(),'src/onboarding-v4',name)));
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const countBy = (items,fn) => items.reduce((out,item)=>{const key=String(fn(item)??'none');out[key]=(out[key]||0)+1;return out;},{});
const category = requirement => {
 const id=typeof requirement==='string'?requirement:requirement.id;
 if(id.startsWith('functional.scenario.'))return 'functional.scenario';
 if(id.startsWith('questions.proposed.'))return 'questions.proposed';
 if(id.startsWith('question.'))return 'question.saved';
 return id;
};
const baseline=JSON.parse(Buffer.from(process.env.AUDIT_BASELINE_BASE64||'','base64').toString('utf8'));
const output={schema:'onboarding.v4.real-final-readonly-audit.v1',performedAt:new Date().toISOString(),mode:'offline production projection; no HTTP session created',caseAlias:'real-case-under-review',checks:[],errors:[]};
let caseFile,before,writeAttempts=0,generationAttempts=0;
const check=(name,passed,detail)=>output.checks.push({name,status:passed?'PASS':'FAIL',...(detail?{detail}:{})});
try{
 const [{resolveV4Runtime},{caseView,hash},{KnowledgeCatalog},{TeamDirectory},{ContextFileService},{QuestionService},{createDiagnosisService},{EcosystemService},methodology,{buildStageProgress,currentContextReview},{projectCheckpoints,ecosystemArtifacts},{contextSourceRecords,getContextSelection},{questionStatus,questionIsConfirmed,questionDetail,questionValueHash,questionContentHash,questionAnswerHash}]=await Promise.all(['runtime-config.js','model.js','knowledge-catalog.js','team-directory.js','context-files.js','question-service.js','diagnosis-service.js','ecosystem-service.js','ecosystem-methodology.js','stage-progress.js','checkpoint-domain.js','context-state.js','question-state.js'].map(moduleAt));
 const config=resolveV4Runtime(process.env),id=process.env.AUDIT_CASE_ID;
 if(!/^[a-f0-9-]{36}$/.test(id||''))throw Object.assign(Error(),{code:'audit-target-required'});
 caseFile=path.join(config.dataDir,'cases',id+'.json');before=await readFile(caseFile);const state=JSON.parse(before);
 if(state.id!==id)throw Object.assign(Error(),{code:'audit-case-integrity'});
 const initialObjectHash=hash(state),users=JSON.parse(await readFile(config.usersFile,'utf8'));
 const catalog=new KnowledgeCatalog(config.chat.catalogFile?{filePath:config.chat.catalogFile}:{}),directory=new TeamDirectory(config.teamDirectoryFile?{filePath:config.teamDirectoryFile}:{});
 const member=users.find(user=>user.id===state.assignments.functionalOwnerId);
 if(!member)throw Object.assign(Error(),{code:'configured-owner-missing'});
 const actor={...member,authenticated:true};
 // Never construct services: their constructors recover jobs and may persist changes.
 const store={dataDir:config.dataDir,write:()=>{writeAttempts++;throw Object.assign(Error(),{code:'audit-write-forbidden'});}};
 const contextFiles=Object.assign(Object.create(ContextFileService.prototype),{store});
 catalog.setContextReader((s,source)=>contextFiles.readFragments(s,source));
 const profile=config.chat.enabled?{generate:()=>{generationAttempts++;throw Object.assign(Error(),{code:'audit-generation-forbidden'});}}:null;
 const diagnosis=createDiagnosisService({catalog,teamDirectory:directory,profile});
 const questions=Object.assign(Object.create(QuestionService.prototype),{store,catalog,profile,users,directory,diagnosis});
 const ecosystem=Object.assign(Object.create(EcosystemService.prototype),{store,catalog,profile,users,directory,methodology});
 const scope=await catalog.resolve(state,actor),questionProjection=await questions.project(state,actor);
 const view={...caseView(state,actor,users),actor,...questionProjection};
 const progress=buildStageProgress(state,view),checkpoints=projectCheckpoints(state,view),ecosystemProjection=await ecosystem.project(state,actor),artifacts=ecosystemArtifacts(state,view);
 check('Full projection includes question workspace and diagnosis',Boolean(view.questionWorkspace?.enabled));
 check('Five workflow stages projected',progress.stages.length===5);
 check('Six checkpoints projected',checkpoints.length===6);
 check('Export includes all 24 story sections',methodology.storySectionDefinitions().every(section=>artifacts.markdown.includes(`## ${section.number}. ${section.title}`)));
 check('Percentages match saved applicable requirements',progress.stages.every(s=>s.percent===(s.total?Math.floor(s.completed*100/s.total):null)));
 check('No complete stage hides a blocker',progress.stages.every(s=>s.percent!==100||s.blockers.length===0));
 check('Projection did not mutate the in-memory case',hash(state)===initialObjectHash);
 const allSources=contextSourceRecords(state),selection=getContextSelection(state),selectedSet=new Set(selection.selectedSourceIds),chosen=allSources.filter(source=>selectedSet.has(source.id));
 check('Selected source references resolve',chosen.length===selectedSet.size);
 const fragments=[];
 for(const source of chosen.filter(s=>['file','url'].includes(s.kind)&&['ready','partial'].includes(s.status))){try{const read=await contextFiles.readFragments(state,source);fragments.push({kind:source.kind,status:'verified',fragmentCount:read.length});}catch(error){fragments.push({kind:source.kind,status:'failed',errorCode:error.code||'integrity-error'});}}
 check('Selected extracted files retain fragment integrity',fragments.every(f=>f.status==='verified'));
 const rows=view.questionWorkspace.questions||[],analysis=view.questionWorkspace.analysis;
 output.snapshot={revision:state.revision,functionalVersion:state.functionalVersion,workflowState:state.workflowState,scope:scope.coverage,profileEnabled:config.chat.enabled,contextReviewCurrent:currentContextReview(state)};
 output.progress=progress.stages.map(s=>({id:s.id,percent:s.percent,completed:s.completed,total:s.total,status:s.status,blockers:s.blockers.length,blockersByCategory:countBy(s.blockers,category),nextAction:s.nextAction?category(s.nextAction):null}));
 output.criticalPath=progress.criticalPath.map(r=>({category:category(r),status:r.status,blocking:r.blocking,targetTab:r.target?.tab||null}));
 output.checkpoints=checkpoints.map(cp=>({id:cp.id,status:cp.status,blockers:cp.blockers.length,blockersByCategory:countBy(cp.blockers,category),canApproveAsOwner:cp.canApprove}));
 output.sources={selected:chosen.length,available:allSources.length,selectedByKind:countBy(chosen,s=>s.kind),selectedByStatus:countBy(chosen,s=>s.status),selectedPartial:chosen.filter(s=>s.coverage?.partial||s.coverage==='partial').length,selectedNotRead:chosen.filter(s=>s.coverage==='not-read').length,retired:allSources.filter(s=>s.retired).length,fragments,azureAttachments:allSources.filter(s=>s.kind==='azure'&&s.id.includes(':attachment-')).length};
 output.questions={total:rows.length,byStatus:countBy(rows,q=>q.status),blocking:rows.filter(q=>q.blocking).length,blockingUnconfirmed:state.functional.questions.filter(q=>q.blocking&&!questionIsConfirmed(state,q)).length,assignedPerson:rows.filter(q=>q.ownerId).length,assignedArea:rows.filter(q=>q.areaId).length,areaOnly:rows.filter(q=>q.areaId&&!q.ownerId).length,unassigned:rows.filter(q=>!q.ownerId).length,answersPresent:rows.filter(q=>q.answer?.trim()).length,confirmed:state.functional.questions.filter(q=>questionIsConfirmed(state,q)).length,managed:rows.filter(q=>q.managed).length,suggestionBases:countBy(rows,q=>q.suggestion?.basis),draftsPreserved:Object.values(state.questionDetails||{}).filter(d=>d.draft).length,historyEntries:Object.values(state.questionDetails||{}).reduce((sum,d)=>sum+(d.history?.length||0),0),statusFunctionAgrees:state.functional.questions.every(q=>rows.find(row=>row.id===q.id)?.status===questionStatus(state,q))};
 const team=await directory.load(),eligible=new Set((view.team?.eligibleActors||[]).map(u=>u.id));
 output.assignments={configuredOwner:true,independentApproverConfigured:users.some(u=>u.id===state.assignments.functionalApproverId&&u.roles.includes('reviewer')&&![state.assignments.functionalOwnerId,state.functionalAuthorId].includes(u.id)),criteriaWithReviewer:state.functional.criteria.filter(c=>c.reviewerId).length,totalCriteria:state.functional.criteria.length,questionOwnersEligible:rows.filter(q=>q.ownerId).every(q=>eligible.has(q.ownerId)),questionOwnersAreaCompatible:rows.filter(q=>q.ownerId&&q.areaId).every(q=>{const membership=team.memberships.find(m=>m.actorId===q.ownerId);return !membership||membership.areaIds.includes(q.areaId);}),eligiblePeopleCount:eligible.size};
 output.assignments.pendingAreaOptions=[...new Set(rows.filter(q=>q.areaId&&!q.ownerId).map(q=>q.areaId))].map(areaId=>({area:team.areas.find(a=>a.id===areaId)?.name||'Área sin nombre',unassignedQuestions:rows.filter(q=>q.areaId===areaId&&!q.ownerId).length,eligiblePeople:team.memberships.filter(m=>m.areaIds.includes(areaId)&&eligible.has(m.actorId)).length}));
 output.diagnosis=analysis?{present:true,current:analysis.current,status:analysis.status,sourceCounts:analysis.sourceCounts,proposedQuestions:analysis.questions?.length||0,findingsByKind:countBy(analysis.findings||[],f=>f.kind),partial:analysis.coverage?.partial===true}:{present:false,current:false};
 output.existingHistory={diagnosticJobs:countBy(state.contextJobs||[],j=>j.status),diagnoses:(state.contextAnalyses||[]).length,ecosystemJobs:countBy(state.ecosystem?.jobs||[],j=>j.status),visibleEcosystemJobs:ecosystemProjection.jobs.length,acceptedDetails:ecosystemProjection.details.length,ecosystemApplyReceipts:state.ecosystem?.applyReceipts?.length||0,functionalDecisions:state.functionalDecisions?.length||0,criterionReviews:state.criterionReviews?.length||0,handoffs:state.handoffs?.length||0};
 output.permissions={canEdit:view.permissions.canEdit,canAssign:view.permissions.canAssign,canSubmitReview:view.permissions.canSubmitReview,canDecideFunctional:view.permissions.canDecideFunctional,canHandoff:view.permissions.canHandoff};

 const originalQuestions=baseline.questions.map(original=>{const current=state.functional.questions.find(q=>q.id===original.id),detail=current&&state.questionDetails?.[current.id];return {present:Boolean(current),contentPreserved:Boolean(current&&questionContentHash(current)===original.contentHash),answerPreserved:Boolean(current&&questionAnswerHash(current)===original.answerHash),confirmationPreserved:Boolean(detail?.confirmation&&questionValueHash(detail.confirmation)===original.confirmationHash),currentlyConfirmed:Boolean(current&&questionIsConfirmed(state,current))};});
 output.baselineComparison={revisionBefore:baseline.revision,revisionAfter:state.revision,functionalVersionBefore:baseline.functionalVersion,functionalVersionAfter:state.functionalVersion,originalQuestionCount:originalQuestions.length,originalQuestions:originalQuestions.map((q,i)=>({alias:'previous-question-'+(i+1),...q})),originalAnswersPreserved:originalQuestions.every(q=>q.present&&q.contentPreserved&&q.answerPreserved),originalConfirmationsUnchanged:originalQuestions.every(q=>q.confirmationPreserved),originalConfirmationsStillCurrent:originalQuestions.every(q=>q.currentlyConfirmed),azureSnapshotsPreserved:questionValueHash(state.sourceSnapshots)===baseline.sourceSnapshotsHash,contextFilesPreserved:questionValueHash(state.contextFiles)===baseline.contextFilesHash,contextUrlsPreserved:questionValueHash(state.contextUrls)===baseline.contextUrlsHash,contextSelectionPreserved:questionValueHash(state.contextSelection)===baseline.contextSelectionHash,priorDecisionsPreserved:baseline.functionalDecisionHashes.every(h=>state.functionalDecisions.some(v=>questionValueHash(v)===h)),priorCriterionReviewsPreserved:baseline.criterionReviewHashes.every(h=>state.criterionReviews.some(v=>questionValueHash(v)===h))};
 check('Existing human question text and answers preserved',output.baselineComparison.originalAnswersPreserved);
 check('Azure sources and selected added files unchanged',output.baselineComparison.azureSnapshotsPreserved&&output.baselineComparison.contextFilesPreserved&&output.baselineComparison.contextUrlsPreserved&&output.baselineComparison.contextSelectionPreserved);
 check('Previous review decisions preserved',output.baselineComparison.priorDecisionsPreserved&&output.baselineComparison.priorCriterionReviewsPreserved);
 const latestJob=state.ecosystem?.jobs?.at(-1),latestApply=state.ecosystem?.applyReceipts?.at(-1);
 output.latestPipeline=latestJob?{status:latestJob.status,stages:latestJob.stages.map(s=>({id:s.id,status:s.status,attempts:s.attempts,operationCount:s.result?.operations?.length??null,sectionCount:s.result?.sections?.length??null,questionCount:s.result?.questions?.length??null})),appliedReceipts:state.ecosystem.applyReceipts?.length||0,selectiveIncorporation:latestApply?{fields:latestApply.fields.length,sections:latestApply.sections.length,questions:latestApply.questions.length}:null}:null;
 output.pending=[{name:'Authenticated generation and incorporation',status:latestJob?.status==='completed'&&state.ecosystem.applyReceipts.length?'PASS':'PENDING',reason:latestJob?.status==='completed'&&state.ecosystem.applyReceipts.length?'Completed generation and saved incorporation receipt observed.':'Current saved job or incorporation remains incomplete; inspect pipeline status.'},{name:'Current post-incorporation diagnosis',status:analysis?.current?'PASS':'PENDING',reason:analysis?.current?'Current diagnosis observed; any declared partial coverage remains visible.':'Current diagnosis not yet available.'},{name:'Owner answers and independent acceptance',status:'PENDING',reason:'Preserve existing decisions; require actual assigned actors and supported answers.'},{name:'Product repository and CI validation',status:'PENDING',reason:'Portal tests and synthetic Hermes smoke are separate from product implementation evidence.'}];
}catch(error){output.errors.push({code:error.code||'audit-error',status:error.status||null});}
finally{
 if(caseFile&&before){try{const after=await readFile(caseFile);output.integrity={caseBytesBefore:before.length,caseBytesAfter:after.length,sha256Before:digest(before),sha256After:digest(after),unchanged:before.equals(after)};check('Production case bytes unchanged before/after',before.equals(after));}catch(error){output.errors.push({code:'audit-final-read-failed'});}}
 output.guardrails={serviceConstructorsCalled:false,serverStarted:false,generationAttempts,writeAttempts,sessionCreated:false,sourceContentExported:false};
 check('No generation or persistence attempted',generationAttempts===0&&writeAttempts===0);
 output.status=output.errors.length||output.checks.some(c=>c.status==='FAIL')?'FAIL':'PASS';
 console.log(JSON.stringify(output,null,2));
 if(output.status==='FAIL')process.exitCode=1;
}
