import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {createCase,hash} from '../src/onboarding-v4/model.js';
import {KnowledgeCatalog} from '../src/onboarding-v4/knowledge-catalog.js';
import {contextDependencyHash} from '../src/onboarding-v4/context-state.js';
import {metadata} from '../src/onboarding-v4/ecosystem-methodology.js';
import {questionDependencies,questionIsConfirmed,questionContentHash,questionAnswerHash} from '../src/onboarding-v4/question-state.js';
import {validateStageResult,ECOSYSTEM_STAGES,assembleEcosystemProposal} from '../src/onboarding-v4/ecosystem-contract.js';
import {storySectionDefinitions} from '../src/onboarding-v4/ecosystem-methodology.js';
import {validateDiagnosisOutput} from '../src/onboarding-v4/diagnosis-contract.js';

const actor={id:'synthetic-owner',authenticated:true,roles:['editor']};
function state(){const s=createCase({id:randomUUID(),title:'Historia sintética',actor,clientRequestId:randomUUID(),payloadHash:'synthetic'});s.ecosystem={schema:'onboarding.v4.ecosystem.v1',jobs:[{context:'PRIVATE_CAPTURE',proposal:{text:'PRIVATE_DRAFT'}}],applyReceipts:[],acceptedDetails:[]};return s;}
function detail(s,id,basis='supported',text='Detalle sintético para revisar.'){return {id,title:id,text,basis,sourceRefs:[`case.${s.id}.need`],version:1,acceptedBy:actor.id,acceptedAt:'2026-01-01T00:00:00Z',methodology:metadata(),contextDependencyHash:contextDependencyHash(s),fieldDependencies:[{field:'need',hash:hash(s.functional.need)}]};}
const details=ctx=>ctx.sources.filter(source=>source.id.startsWith('ecosystem.'));

test('only incorporated current details become case-shared sources with explicit epistemic labels',async()=>{
 const s=state();s.ecosystem.acceptedDetails=['supported','hypothesis','pending'].map((basis,i)=>detail(s,['security','non-functional','estimate'][i],basis));
 const context=await new KnowledgeCatalog().capture(s,actor,{caseOnly:true,maxBytes:22000});assert.equal(details(context).length,3);
 for(const source of details(context)){assert.equal(source.scope,'case');assert.equal(source.kind,'derived-proposal');assert.ok(['supported','hypothesis','pending'].includes(source.basis));assert.match(source.name,/Incorporado/);assert.equal(source.decisionState,'incorporated-not-approved');}
 assert.equal(JSON.stringify(context).includes('PRIVATE_'),false);assert.equal(context.draft,undefined);
});

test('detail sources preserve access checks, newest version and source/methodology validity',async()=>{
 const s=state(),catalog=new KnowledgeCatalog();s.assignments.functionalApproverId='synthetic-reviewer';const old=detail(s,'security');s.ecosystem.acceptedDetails=[old,{...old,version:2,text:'Versión vigente'},{...detail(s,'risks'),contextDependencyHash:'stale'},{...detail(s,'estimate'),methodology:{bundleHash:'stale'}}];
 const context=await catalog.capture(s,{id:'synthetic-reviewer',authenticated:true,roles:['reviewer']},{caseOnly:true});assert.equal(details(context).length,1);assert.equal(details(context)[0].version,2);assert.match(details(context)[0].text,/Versión vigente/);
 await assert.rejects(catalog.capture(s,{id:'outside',authenticated:true,roles:['editor']}),e=>e.code==='forbidden');
 s.functional.need='Cambió el campo sustentante';assert.equal(details(await catalog.capture(s,actor)).length,0);
});

test('changing an incorporated detail invalidates captured evidence even without changing a functional field',async()=>{
 const s=state(),catalog=new KnowledgeCatalog();s.ecosystem.acceptedDetails=[detail(s,'security')];const context=await catalog.capture(s,actor);assert.equal(details(context).length,1);await catalog.revalidate(s,actor,context);
 s.ecosystem.acceptedDetails.push({...detail(s,'security'),version:2,text:'Nuevo control incorporado'});await assert.rejects(catalog.revalidate(s,actor,context),e=>e.code==='proposal-stale');
});

test('large detail text stays inside the existing context budget and retains hypothesis labels',async()=>{
 const s=state();s.ecosystem.acceptedDetails=['inputs','facts','risks','lane','non-functional','security','data-contracts','test-strategy','documentation','estimate'].map(id=>detail(s,id,'hypothesis',('Detalle '+id+' ficticio. ').repeat(200)));
 const context=await new KnowledgeCatalog().capture(s,actor,{caseOnly:true,query:'security',maxBytes:12000});assert.ok(Buffer.byteLength(JSON.stringify(context))<=12000);assert.ok(details(context).some(source=>source.id.endsWith('.security')));assert.ok(details(context).every(source=>source.basis==='hypothesis'));assert.equal(context.coverage.partial,true);
});

test('confirmed questions depend on incorporated detail versions and become stale when it changes',()=>{
 const s=state(),d=detail(s,'security');s.ecosystem.acceptedDetails=[d];const refs=[`ecosystem.${s.id}.security`],dependencies=questionDependencies(s,refs);assert.equal(dependencies.length,1);
 const q={id:'Q-synthetic',text:'¿Qué acceso se permite?',ownerId:actor.id,answer:'Solo propio',rationale:'Detalle revisado',blocking:true};s.functional.questions=[q];s.questionDetails={[q.id]:{questionVersion:1,decisionVersion:1,dependencies,confirmation:{actorId:actor.id,questionVersion:1,decisionVersion:1,questionHash:questionContentHash(q),answerHash:questionAnswerHash(q),dependencies}}};
 assert.equal(questionIsConfirmed(s,q),true);s.ecosystem.acceptedDetails.push({...d,version:2,text:'Nuevo acceso por revisar'});assert.equal(questionIsConfirmed(s,q),false);
});

test('an incorporated hypothesis cannot become supported just by being cited in new enrichment',async()=>{
 const s=state();s.ecosystem.acceptedDetails=[detail(s,'security','hypothesis')];const context=await new KnowledgeCatalog().capture(s,actor),ref=details(context)[0].id,trace={toolTrace:[{status:'executed',sourceIds:context.sources.map(source=>source.id)}]},args={state:s,actor,context,areas:[],definitions:storySectionDefinitions(),jobId:randomUUID()};
 const documentary={...trace,documentaryOutput:{sections:storySectionDefinitions().filter(d=>d.stage==='quality-security').map(d=>({id:d.id,title:d.title,text:'Una hipótesis no es un hecho confirmado.',basis:'supported',sourceRefs:[ref]}))}};
 assert.throws(()=>validateStageResult(ECOSYSTEM_STAGES.find(stage=>stage.id==='quality-security'),documentary,args),e=>e.code==='invalid-output');
 const overview=ECOSYSTEM_STAGES[0],result=validateStageResult(overview,{...trace,text:'Propuesta hipotética',operations:[{op:'set',field:'need',value:'Necesidad por validar',evidenceRefs:[ref]}],citations:[ref]},args);
 const proposal=assembleEcosystemProposal({id:args.jobId,methodology:metadata(),stages:[{id:overview.id,result,context}]},s,actor).proposal;assert.equal(proposal.operations[0].basis,'hypothesis');
 const diagnosis={status:'needs-answers',summary:'Resolver hipótesis.',findings:[],questions:[{text:'¿Se confirma?',reason:'Hipótesis abierta.',areaId:null,blocking:true,sourceRefs:[ref],suggestedAnswer:{text:'Sí, está confirmado',basis:'supported',sourceRefs:[ref]}}]};
 assert.throws(()=>validateDiagnosisOutput(diagnosis,{context,readSourceIds:context.sources.map(source=>source.id)}),e=>e.code==='invalid-output');
});
