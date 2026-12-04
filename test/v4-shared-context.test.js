import test from 'node:test';import assert from 'node:assert/strict';import {randomUUID} from 'node:crypto';
import {createCase,hash} from '../src/onboarding-v4/model.js';import {KnowledgeCatalog,emptyKnowledgeCatalog} from '../src/onboarding-v4/knowledge-catalog.js';
test('shared question context filters external material before any connector read',async()=>{
 const actor={id:'editor',roles:['editor'],authenticated:true},state=createCase({id:randomUUID(),title:'Caso sintético',actor,clientRequestId:randomUUID(),payloadHash:'synthetic'}),catalog=emptyKnowledgeCatalog(),reads=[];
 catalog.clients=[{id:'client-a',name:'Cliente sintético'}];catalog.projects=[{id:'project-a',clientId:'client-a',name:'Proyecto sintético',readerActorIds:['editor'],azureBindings:[]}];catalog.caseBindings=[{caseId:state.id,projectId:'project-a'}];catalog.sources=[{id:'restricted-doc',scope:'project',projectId:'project-a',readerActorIds:['editor'],kind:'document',version:1,contentHash:hash('PRIVATE OTHER TEAM'),status:'ready',locatorRoot:'private-document',approvedForReuse:false}];
 const k=new KnowledgeCatalog({catalog,readSource:async s=>{reads.push(s.id);return {text:'PRIVATE OTHER TEAM'};}}),context=await k.capture(state,actor,{caseOnly:true});
 assert.deepEqual(reads,[],'shared capture must not fetch sources merely because originator may read them');assert.ok(!JSON.stringify(context).includes('PRIVATE OTHER TEAM'));assert.ok(context.sources.every(s=>s.kind==='case-field'||s.parentId));assert.equal(context.audience,'case');
});
