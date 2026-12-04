import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {users,actor,caseId,completeFunctional,completeDeclarations} from '../test-support/v4-fixture.js';
const model=await import('../src/onboarding-v4/model.js').catch(error=>{if(error.code==='ERR_MODULE_NOT_FOUND')return {};throw error;});
const api=()=>{for(const name of ['createCase','applyAction','caseView','functionalHash','criterionHash','hash'])assert.equal(typeof model[name],'function',`V4 must implement ${name}`);return model;};
const create=()=>api().createCase({id:caseId(1),title:'Caso sintético',actor:actor('ba'),clientRequestId:randomUUID(),payloadHash:'synthetic-create'});
const act=(s,type,data={},who='ba',requestId=randomUUID())=>api().applyAction(s,{type,expectedRevision:s.revision,clientRequestId:requestId,...data},actor(who),users);
const rejects=(fn,status,code)=>assert.throws(fn,e=>e.status===status&&(!code||e.code===code));
const ready=()=>{
 let s=act(create(),'functional',{functional:completeFunctional(),sectionDeclarations:completeDeclarations()});
 s=act(s,'assignments',{functionalOwnerId:'ba',functionalApproverId:'reviewer',criterionReviewers:{'AC-1':'reviewer','AC-2':'qa'}});
 return act(s,'answer',{questionId:'Q-1',answer:'Pendiente o finalizada.',rationale:'Decisión sintética.'},'qa');
};
const reviewed=()=>{
 let s=act(ready(),'submit-review');
 for(const criterion of s.functional.criteria)s=act(s,'criterion-review',{criterionId:criterion.id,criterionVersion:criterion.criterionVersion,subjectHash:api().criterionHash(s,criterion.id),decision:'accept'},criterion.reviewerId);
 return s;
};
const accepted=()=>{const s=reviewed();return act(s,'functional-decision',{functionalVersion:s.functionalVersion,functionalHash:api().functionalHash(s),decision:'accept',reason:'Cita sintética de aprobación.'},'reviewer');};

test('v4 creates independent authenticated drafts and validates strict payloads',()=>{
 const s=create();assert.equal(s.schema,'mobilityapps.onboarding.v4.case');assert.equal(s.workflowState,'draft');assert.equal(s.revision,0);assert.equal(s.assignments.functionalOwnerId,'ba');
 const before=structuredClone(s);rejects(()=>act(s,'functional',{functional:{...completeFunctional(),workflowState:'accepted'},sectionDeclarations:completeDeclarations()}),400);assert.deepEqual(s,before);
 rejects(()=>api().createCase({id:'../outside',title:'Invalid',actor:actor('ba'),clientRequestId:randomUUID(),payloadHash:'x'}),400);
 rejects(()=>api().createCase({id:caseId(2),title:'Invalid',actor:actor('reviewer'),clientRequestId:randomUUID(),payloadHash:'x'}),403);
 rejects(()=>act(s,'functional',{functional:completeFunctional(),sectionDeclarations:completeDeclarations()},'qa'),403);
});

test('v4 requires assigned owners and lets only the exact question owner answer',()=>{
 let s=act(create(),'functional',{functional:completeFunctional(),sectionDeclarations:completeDeclarations()});
 rejects(()=>act(s,'submit-review'),409);
 rejects(()=>act(s,'answer',{questionId:'Q-1',answer:'Inventada',rationale:'No asignado'},'reviewer'),403);
 const scope=s.functionalAuthorId;
 s=act(s,'answer',{questionId:'Q-1',answer:'Aceptada',rationale:'Dato sintético'},'qa');
 assert.equal(s.functional.questions[0].answeredBy,'qa');assert.equal(s.functionalAuthorId,scope);assert.equal(s.functional.questions[0].blocking,true);
 rejects(()=>act(s,'answer',{questionId:'Q-1',answer:'Otra',rationale:'Dato',blocking:false},'qa'),400);
 rejects(()=>act(s,'assignments',{functionalOwnerId:'ba',functionalApproverId:'dev',criterionReviewers:{}}),400);
 rejects(()=>act(s,'assignments',{functionalOwnerId:'ba',functionalApproverId:'reviewer',criterionReviewers:{}},'dev'),403);
 s=act(s,'assignments',{functionalOwnerId:'ba',functionalApproverId:'reviewer',criterionReviewers:{'AC-1':'reviewer','AC-2':'qa'}});
 assert.deepEqual(api().caseView(s,actor('ba'),users).blockers,[]);
 assert.equal(act(s,'submit-review').workflowState,'in-review');
});

test('v4 accepts functional scope independently before technical work and enforces assigned reviewers',()=>{
 let s=act(ready(),'submit-review');
 const decision={functionalVersion:s.functionalVersion,functionalHash:api().functionalHash(s),decision:'accept',reason:'Cita sintética de aprobación.'};
 rejects(()=>act(s,'functional-decision',decision,'reviewer'),409);
 const c=s.functional.criteria[0];
 rejects(()=>act(s,'criterion-review',{criterionId:c.id,criterionVersion:c.criterionVersion,subjectHash:api().criterionHash(s,c.id),decision:'accept'},'peer'),403);
 s=reviewed();rejects(()=>act(s,'functional-decision',{...decision,functionalHash:'wrong'},'reviewer'),409);
 s=act(s,'functional-decision',{functionalVersion:s.functionalVersion,functionalHash:api().functionalHash(s),decision:'accept',reason:'Cita sintética de aprobación.'},'reviewer');
 assert.equal(s.workflowState,'accepted');assert.equal(s.functionalDecisions.at(-1).actor,'reviewer');assert.equal(s.functionalDecisions.at(-1).mode,'local-review');assert.equal(s.phases,undefined);
 const spoof={...actor('ba'),roles:['reviewer','editor']};
 rejects(()=>api().applyAction(s,{type:'functional-decision',expectedRevision:s.revision,clientRequestId:randomUUID(),functionalVersion:s.functionalVersion,functionalHash:api().functionalHash(s),decision:'accept',reason:'Cita sintética de aprobación.'},spoof,users),403);
});

test('v4 binds criterion reviews to exact versions and never revives A B A decisions',()=>{
 let s=accepted();const old=structuredClone(s),initial=api().caseView(s,actor('reviewer'),users);
 const changed=structuredClone(s.functional);changed.criteria[0].text+=' Más detalle.';
 s=act(s,'functional',{functional:changed,sectionDeclarations:s.sectionDeclarations});
 assert.equal(s.workflowState,'draft');assert.ok(s.functionalVersion>old.functionalVersion);assert.ok(s.functional.criteria[0].criterionVersion>old.functional.criteria[0].criterionVersion);assert.equal(s.functional.criteria[1].criterionVersion,old.functional.criteria[1].criterionVersion);
 let restored=structuredClone(s.functional);restored.criteria[0].text=old.functional.criteria[0].text;
 s=act(s,'functional',{functional:restored,sectionDeclarations:s.sectionDeclarations});
 assert.notEqual(api().functionalHash(s),initial.functionalHash);assert.notEqual(api().criterionHash(s,'AC-1'),initial.criterionHashes['AC-1']);
 rejects(()=>act(s,'handoff',{functionalVersion:s.functionalVersion,functionalHash:api().functionalHash(s)}),409);
 rejects(()=>act(s,'criterion-review',{criterionId:'AC-1',criterionVersion:old.functional.criteria[0].criterionVersion,subjectHash:initial.criterionHashes['AC-1'],decision:'accept'},'reviewer'),409);
 const beforeChange=s.functional.criteria[0].criterionVersion;
 s=act(s,'assignments',{functionalOwnerId:'ba',functionalApproverId:'reviewer',criterionReviewers:{'AC-1':'peer','AC-2':'qa'}});
 s=act(s,'assignments',{functionalOwnerId:'ba',functionalApproverId:'reviewer',criterionReviewers:{'AC-1':'reviewer','AC-2':'qa'}});
 assert.equal(s.functional.criteria[0].criterionVersion,beforeChange+2);
});

test('v4 comments preserve exact subject versions without invalidating acceptance',()=>{
 let s=accepted();const fv=s.functionalVersion,fh=api().functionalHash(s),revision=s.revision;
 s=act(s,'comment',{targetType:'criterion',targetId:'AC-1',subjectHash:api().criterionHash(s,'AC-1'),text:'Comentario informativo sintético.'},'dev');
 const comment=s.comments[0];assert.equal(comment.author,'dev');assert.equal(comment.revision,revision+1);assert.equal(comment.functionalVersion,fv);assert.equal(comment.criterionVersion,s.functional.criteria[0].criterionVersion);assert.equal(s.workflowState,'accepted');assert.equal(api().functionalHash(s),fh);
 rejects(()=>act(s,'resolve-comment',{commentId:comment.id,resolution:'Sin asignación'},'dev'),403);
 s=act(s,'resolve-comment',{commentId:comment.id,resolution:'Revisado sin cambio de alcance.'},'reviewer');
 assert.equal(s.comments[0].status,'resolved');assert.equal(s.comments[0].resolvedBy,'reviewer');assert.equal(s.functionalVersion,fv);
 s=act(s,'handoff',{functionalVersion:fv,functionalHash:fh});const handoff=structuredClone(s.handoffs[0]);
 assert.equal(handoff.functionalHash,fh);assert.equal(handoff.functionalDecision.actor,'reviewer');assert.ok(handoff.packageHash);assert.equal(s.functionalVersion,fv);
 const changed=structuredClone(s.functional);changed.need+=' Alcance posterior.';
 s=act(s,'functional',{functional:changed,sectionDeclarations:s.sectionDeclarations});assert.deepEqual(s.handoffs[0],handoff);
});

test('v4 rejects stale writes and forged server fields with exact idempotent replay',()=>{
 const base=create(),request={type:'functional',expectedRevision:base.revision,clientRequestId:randomUUID(),functional:completeFunctional(),sectionDeclarations:completeDeclarations()};
 const s=api().applyAction(base,request,actor('ba'),users);assert.deepEqual(api().applyAction(s,request,actor('ba'),users),s);
 rejects(()=>api().applyAction(s,{...request,functional:{...request.functional,title:'Changed'}},actor('ba'),users),409);
 rejects(()=>api().applyAction(s,{...request,clientRequestId:randomUUID()},actor('ba'),users),409);
 const forged=structuredClone(s.functional);forged.criteria[0].criterionVersion=999;
 rejects(()=>act(s,'functional',{functional:forged,sectionDeclarations:s.sectionDeclarations}),400);
 const stolen=structuredClone(s.functional);stolen.questions[0].answer='Not assigned';stolen.questions[0].rationale='Not authorized';
 rejects(()=>act(s,'functional',{functional:stolen,sectionDeclarations:s.sectionDeclarations}),403);
 const noop=act(s,'functional',{functional:structuredClone(s.functional),sectionDeclarations:s.sectionDeclarations});assert.equal(noop.functionalVersion,s.functionalVersion);assert.equal(noop.history.length,s.history.length);
});

test('v4 rejects invalid criteria references, fake executed QA and unsafe IDs',()=>{
 for(const patch of [f=>f.scenarios[0].status='executed',f=>f.scenarios[0].criterionId='MISSING',f=>f.criteria[0].sourceRefs=['UNKNOWN'],f=>f.criteria[1].id=f.criteria[0].id,f=>f.criteria[0].id='../escape',f=>f.questions[0].ownerId='unknown']){
  const f=completeFunctional();patch(f);rejects(()=>act(create(),'functional',{functional:f,sectionDeclarations:completeDeclarations()}),400);
 }
 const s=ready(),before=structuredClone(s);const bad=structuredClone(s.functional);bad.criteria=Array.from({length:201},(_,i)=>({id:`C-${i}`,text:'x',expectedOutcome:'y',sourceRefs:[],reviewerId:''}));
 rejects(()=>act(s,'functional',{functional:bad,sectionDeclarations:s.sectionDeclarations}),400);assert.deepEqual(s,before);
});

test('v4 source refresh preserves human scope and blocks until explicit reconciliation',()=>{
 let s=accepted();const original=structuredClone(s.functional);
 const snapshot={root:{id:17,rev:1,fields:{'System.Title':'Synthetic'}}};const source={id:'AZ-17-r1',kind:'azure',version:1,sourceHash:api().hash(snapshot),snapshot,retrievedAt:'2026-11-26T00:00:00.000Z',sourceRefs:['workitem:17:r1']};
 s=act(s,'source-import',{sourceSnapshot:source});assert.deepEqual(s.functional,original);assert.equal(s.sourceReconciliationRequired,true);assert.equal(s.workflowState,'draft');
 rejects(()=>act(s,'submit-review'),409);const fv=s.functionalVersion;
 const repeated=act(s,'source-import',{sourceSnapshot:source});assert.equal(repeated.sourceSnapshots.length,1);assert.equal(repeated.functionalVersion,fv);
 s=act(s,'functional',{functional:structuredClone(s.functional),sectionDeclarations:s.sectionDeclarations});assert.equal(s.sourceReconciliationRequired,false);assert.ok(s.functionalVersion>fv);assert.deepEqual(s.sourceSnapshots[0],source);
 assert.equal(act(s,'submit-review').workflowState,'in-review');
});

test('v4 capabilities derive from configured actor and exact assignments without leaking private identity fields',()=>{
 const s=ready(),qa=api().caseView(s,actor('qa'),users.map(u=>({...u,token:'synthetic-secret',tid:'private-tenant',oid:'private-oid'})));
 assert.equal(qa.permissions.canEdit,false);assert.deepEqual(qa.permissions.answerQuestions,['Q-1']);assert.deepEqual(qa.permissions.reviewCriteria,['AC-2']);assert.equal(qa.permissions.canDecideFunctional,false);
 assert.equal(JSON.stringify(qa.identities).includes('synthetic-secret'),false);assert.equal(JSON.stringify(qa.identities).includes('private-tenant'),false);
 const before=structuredClone(s);api().caseView(s,actor('ba'),users);assert.deepEqual(s,before);
 rejects(()=>api().caseView(s,{authenticated:true,id:'unknown',roles:['coordinator','editor']},users),403);
});

test('v4 no-op source imports remain idempotent after later case activity',()=>{
 const snapshot={root:{id:9,rev:1}},source={id:'AZ-9-r1',kind:'azure',version:1,sourceHash:api().hash(snapshot),snapshot,retrievedAt:'2026-11-26T00:00:00.000Z',sourceRefs:[]};
 let s=act(create(),'source-import',{sourceSnapshot:source,initial:true});
 const request={type:'source-import',expectedRevision:s.revision,clientRequestId:randomUUID(),sourceSnapshot:source};s=api().applyAction(s,request,actor('ba'),users);
 s=act(s,'comment',{targetType:'section',targetId:'need',subjectHash:api().functionalHash(s),text:'Actividad informativa.'});
 assert.deepEqual(api().applyAction(s,request,actor('ba'),users),s);assert.equal(s.sourceSnapshots.length,1);
});

test('v4 criterion epochs support valid IDs that coincide with object property names',()=>{
 let f=completeFunctional();f.criteria[0].id='constructor';f.scenarios[0].criterionId='constructor';
 let s=act(create(),'functional',{functional:f,sectionDeclarations:completeDeclarations()});assert.equal(s.functional.criteria[0].criterionVersion,1);
 f=structuredClone(s.functional);f.criteria[0].text+=' Detalle.';s=act(s,'functional',{functional:f,sectionDeclarations:s.sectionDeclarations});assert.equal(s.functional.criteria[0].criterionVersion,2);
});

test('v4 initial import preserves the exact pre-import history subject',()=>{
 const original=create(),beforeHash=api().functionalHash(original),snapshot={root:{id:1,rev:1}};
 const s=act(original,'source-import',{initial:true,sourceSnapshot:{id:'AZ-1-r1',kind:'azure',version:1,sourceHash:api().hash(snapshot),snapshot,retrievedAt:'2026-11-26T00:00:00.000Z',sourceRefs:[]}});
 assert.equal(s.history[0].functionalHash,beforeHash);assert.deepEqual(s.history[0].sourceReferences,[]);assert.equal(s.sourceSnapshots.length,1);
});

test('v4 advances only affected criterion versions when their source binding changes',()=>{
 let s=ready();const snapshot={root:{id:1,rev:1,title:'Original'}};
 const source={id:'AZ-1-r1-a',kind:'azure',version:1,sourceHash:api().hash(snapshot),snapshot,retrievedAt:'2026-11-26T00:00:00.000Z',sourceRefs:['AZ-1-r1:title']};
 s=act(s,'source-import',{sourceSnapshot:source});const f=structuredClone(s.functional);f.criteria[0].sourceRefs=['AZ-1-r1:title'];s=act(s,'functional',{functional:f,sectionDeclarations:s.sectionDeclarations});
 const first=s.functional.criteria[0].criterionVersion,second=s.functional.criteria[1].criterionVersion,author=s.functional.criteria[0].authorId;
 const changed={root:{id:1,rev:1,title:'Source changed'}};
 s=act(s,'source-import',{sourceSnapshot:{...source,id:'AZ-1-r1-b',snapshot:changed,sourceHash:api().hash(changed)}});
 assert.equal(s.functional.criteria[0].criterionVersion,first+1);assert.equal(s.functional.criteria[1].criterionVersion,second);assert.equal(s.functional.criteria[0].authorId,author);assert.equal(s.sourceReconciliationRequired,true);
});

test('v4 records server answer authorship when an editor saves their own answer in the functional form',()=>{
 const f=completeFunctional();f.questions[0].ownerId='ba';let s=act(create(),'functional',{functional:f,sectionDeclarations:completeDeclarations()});
 const edited=structuredClone(s.functional);edited.questions[0].answer='Respuesta humana';edited.questions[0].rationale='Fuente sintética';s=act(s,'functional',{functional:edited,sectionDeclarations:s.sectionDeclarations});
 assert.equal(s.functional.questions[0].answeredBy,'ba');assert.match(s.functional.questions[0].answeredAt,/^\d{4}-\d{2}-\d{2}T/);
});
