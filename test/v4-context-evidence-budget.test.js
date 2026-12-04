import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {createCase,hash} from '../src/onboarding-v4/model.js';
import {KnowledgeCatalog} from '../src/onboarding-v4/knowledge-catalog.js';
import {ContextGraphService} from '../src/onboarding-v4/context-graph.js';
import {contextSourceRecords,contextDependencyHash,getContextSelection} from '../src/onboarding-v4/context-state.js';
import {CHAT_FIELDS} from '../src/onboarding-v4/chat-contract.js';

const actor={id:'synthetic-owner',authenticated:true,roles:['editor']};
const length=value=>Buffer.byteLength(JSON.stringify(value));
function fixture(){
 const state=createCase({id:randomUUID(),title:'Synthetic evidence request',actor,clientRequestId:randomUUID(),payloadHash:hash('create')});
 state.functional.need='Synthetic need for catalogue lookup with verifiable evidence. '.repeat(250);
 state.sourceSnapshots=[{id:randomUUID(),version:1,snapshot:{root:{id:9011,rev:26,fields:{'System.Title':'Synthetic source title','System.Description':'Azure evidence for the request. '.repeat(400),'Microsoft.VSTS.Common.AcceptanceCriteria':'Synthetic source acceptance. '.repeat(50)},comments:{items:Array.from({length:36},(_,index)=>({id:18000000+index,version:1,text:'Synthetic recorded context '+index+'. '.repeat(50)}))},attachments:Array.from({length:14},(_,index)=>({name:'synthetic-evidence-'+index+'.md',status:index<5?'extracted':'unsupported',text:index<5?'Synthetic extracted Azure evidence. '.repeat(30):''}))}}}];
 const fileId=randomUUID(),sourceId=`FILE-${fileId}-v1`,originalHash=hash('synthetic original'),extractedHash=hash('synthetic extracted');
 state.contextFiles=[{id:fileId,name:'synthetic-added-evidence.txt',activeVersion:1,versions:[{version:1,sourceId,status:'ready',originalHash,extractedHash,fragmentCount:4}]}];
 const fragments=Array.from({length:4},(_,ordinal)=>{const text=('Synthetic file evidence '+ordinal+' about a verified requirement. ').repeat(25);return {id:sourceId+'-f'+ordinal,sourceId,ordinal,version:1,originalHash,extractedHash,text,textHash:hash(text),locator:{kind:'lines',label:'Synthetic lines '+ordinal,start:ordinal,end:ordinal+1}};});
 const catalog=new KnowledgeCatalog().setContextReader(async()=>fragments);
 return {state,catalog,fragments,sourceId};
}

test('dense metadata retains readable request, Azure and added-file evidence within 14 KB',async()=>{
 const {state,catalog}=fixture(),before=hash(state),selection=getContextSelection(state);
 assert.equal(selection.selectedSourceIds.length,54);assert(state.functional.need.length>10000);
 const context=await catalog.capture(state,actor,{caseOnly:true,section:'title',query:'Necesidad y resultado',maxBytes:14000,allowPartial:true});
 assert.ok(context.sources.some(source=>source.locator.startsWith('functional.need')&&source.text.length>=100),'Readable need must survive metadata pressure');
 assert.ok(context.sources.some(source=>source.kind==='azure'&&source.text.length>=100),'Readable Azure evidence must survive metadata pressure');
 assert.ok(context.sources.some(source=>source.kind==='file'&&source.fragmentId&&source.text.length>=100),'Readable added file must survive metadata pressure');
 assert.ok(length(context)<=14000);assert.equal(context.contextDependencyHash,contextDependencyHash(state));
 assert.equal(hash(state),before);assert.deepEqual(getContextSelection(state),selection);
});

test('dense captures report all omissions and keep bindings for omitted-source invalidation',async()=>{
 const {state,catalog,fragments}=fixture(),context=await catalog.capture(state,actor,{caseOnly:true,maxBytes:14000,allowPartial:true});
 const candidateCount=CHAT_FIELDS.length+53+fragments.length;
 assert.equal(context.manifest.sources.length+(context.coverage.omittedSourceIdsCount??context.coverage.omittedSourceIds.length),candidateCount);
 const trace=context.manifest.retrievalOrder[0];assert.equal(trace.sourceIds.length+(trace.omittedCount||0),candidateCount);
 assert.equal(context.coverage.omittedFragmentCount,fragments.length-context.sources.filter(s=>s.fragmentId).length);
 assert.equal(context.coverage.partialSourceIdsCount??context.coverage.partialSourceIds.length,context.sources.filter(s=>s.coverage==='partial').length);
 assert.ok(context.coverage.partial);assert.ok(length(context)<=14000);await catalog.revalidate(state,actor,context);
 const omitted=contextSourceRecords(state).find(source=>source.id.includes(':comment-')&&!context.manifest.sources.some(s=>s.id===source.id));assert.ok(omitted);
 const changed=structuredClone(state),commentId=Number(omitted.id.match(/:comment-(\d+)-/)[1]);changed.sourceSnapshots[0].snapshot.root.comments.items.find(c=>c.id===commentId).text+=' Changed recorded decision.';
 await assert.rejects(catalog.revalidate(changed,actor,context),{code:'proposal-stale'});
 const deselected=structuredClone(state);deselected.contextSelection={revision:selectionRevision(state)+1,selectedSourceIds:getContextSelection(state).selectedSourceIds.filter(id=>id!==omitted.id)};
 await assert.rejects(catalog.revalidate(deselected,actor,context),{code:'proposal-stale'});
});
const selectionRevision=state=>getContextSelection(state).revision;

test('a complete 2000-character file is retained at 14 KB and 22 KB when final metadata leaves room',async()=>{
 const state=createCase({id:randomUUID(),title:'Synthetic requirement',actor,clientRequestId:randomUUID(),payloadHash:hash('create')}),fileId=randomUUID(),sourceId=`FILE-${fileId}-v1`,originalHash=hash('original'),extractedHash=hash('extracted');
 state.contextFiles=[{id:fileId,name:'synthetic.txt',activeVersion:1,versions:[{version:1,sourceId,status:'ready',originalHash,extractedHash,fragmentCount:1}]}];
 state.contextSelection={revision:1,selectedSourceIds:[sourceId]};
 const text='Synthetic source evidence. '.repeat(100).slice(0,2000),fragment={id:sourceId+'-f1',sourceId,version:1,originalHash,extractedHash,ordinal:1,text,textHash:hash(text),locator:{kind:'lines',label:'Lines 1-20',start:1,end:20}},catalog=new KnowledgeCatalog().setContextReader(async()=>[fragment]);
 for(const maxBytes of [14000,22000]){
  const context=await catalog.capture(state,actor,{caseOnly:true,maxBytes}),source=context.sources.find(source=>source.id===fragment.id),manifest=context.manifest.sources.find(source=>source.id===fragment.id);
  assert.equal(source.text,text,`The complete file fits the ${maxBytes}-byte budget`);assert.equal(source.coverage,'complete');assert.equal(manifest.coverage,'complete');assert.equal(source.locator,fragment.locator.label);
  assert.equal(context.coverage.partial,false);assert.deepEqual(context.coverage.partialSourceIds,[]);assert.equal(context.coverage.omittedFragmentCount,0);assert.equal(context.coverage.omittedSourceIds.length,0);
  assert.equal(context.sources.length,CHAT_FIELDS.length+1);assert.ok(length(context)<=maxBytes);await catalog.revalidate(state,actor,context);
  // At this exact boundary a nearly complete excerpt is larger because it still
  // carries #chars and partial-source metadata; complete text must be tried first.
  const boundary=length(context),exact=await catalog.capture(state,actor,{caseOnly:true,maxBytes:boundary}),full=exact.sources.find(source=>source.id===fragment.id);
  assert.equal(full.text,text);assert.equal(full.coverage,'complete');assert.equal(exact.coverage.partial,false);assert.ok(length(exact)<=boundary);
 }
});

test('graph materializes nullable public hashes before its digest without changing private capture',async()=>{
 const {state,catalog,sourceId}=fixture(),context=await catalog.capture(state,actor,{caseOnly:true,maxBytes:22000,allowPartial:true});
 // A compact private binding still describes the same complete source selection.
 for(const source of context.binding.sources)for(const key of ['originalHash','extractedHash'])if(source[key]===null)delete source[key];
 const privateHash=hash(context),service=new ContextGraphService({caseStore:{read:async()=>state},catalog,users:[actor]});
 const diagnosis={id:randomUUID(),context,readSourceIds:context.sources.map(s=>s.id),output:{findings:[],questions:[]}};diagnosis.outputHash=hash(diagnosis.output);
 const graph=await service.build(state,actor,diagnosis);state.contextGraphs=[graph];
 for(const source of graph.binding.sources){assert.ok(Object.hasOwn(source,'originalHash'));assert.ok(Object.hasOwn(source,'extractedHash'));if(source.id!==sourceId){assert.equal(source.originalHash,null);assert.equal(source.extractedHash,null);}}
 const file=graph.binding.sources.find(source=>source.id===sourceId),original=contextSourceRecords(state).find(source=>source.id===sourceId);assert.equal(file.originalHash,original.originalHash);assert.equal(file.extractedHash,original.extractedHash);
 assert.equal(hash(context),privateHash);const projected=await service.get(state.id,graph.id,actor);assert.equal(projected.graphHash,graph.graphHash);assert.deepEqual(projected.binding,graph.binding);
 const oldHash=hash(graph);await service.build(state,actor,diagnosis);assert.equal(hash(graph),oldHash);
});
