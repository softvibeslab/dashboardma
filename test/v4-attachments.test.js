import test from 'node:test';
import assert from 'node:assert/strict';
import {AttachmentService} from '../src/onboarding-v4/attachments.js';
import {AzureIntake} from '../src/onboarding-v2/azure-intake.js';
import {KnowledgeCatalog,emptyKnowledgeCatalog} from '../src/onboarding-v4/knowledge-catalog.js';
import {hash} from '../src/onboarding-v4/model.js';

function fixture({name='fixture.txt',fetcher,timeoutMs=40}={}){
 const url='https://dev.azure.com/MobileappsAmerica/_apis/wit/attachments/11111111-2222-4333-8444-555555555555';
 const snapshot={organization:'https://dev.azure.com/MobileappsAmerica',project:'agileNestCorp',root:{id:8101,rev:1,fields:{'System.TeamProject':'agileNestCorp'},attachments:[{name,url,status:'metadata-only'}],relations:[{rel:'AttachedFile',url}]},children:[]};
 const state={id:'00000000-0000-4000-8000-000000000001',createdBy:'owner',functional:{},sourceSnapshots:[{id:'source-1',kind:'azure',sourceHash:hash(snapshot),snapshot}]};
 const actor={id:'owner',authenticated:true},catalog=new KnowledgeCatalog({catalog:emptyKnowledgeCatalog()}),azureIntake=new AzureIntake({token:'synthetic-private-token',allowedIds:[8101],fetcher:fetcher||(()=>new Response('hello'))});
 const service=new AttachmentService({azureIntake,catalog,readCase:async()=>state,timeoutMs});
 const input={sourceId:'source-1',workItemId:8101,attachmentIndex:0,mode:'preview'};
 return {service,state,actor,catalog,azureIntake,read:(fields={},options={})=>service.read(state,actor,{...input,...fields},options)};
}

test('attachment service enforces deadline even when the source does not settle',async t=>{
 const alive=setInterval(()=>{},1000);t.after(()=>clearInterval(alive));
 const f=fixture({fetcher:()=>new Promise(()=>{}),timeoutMs:15}),started=Date.now();
 await assert.rejects(f.read(),e=>e.status===502&&e.code==='attachment-timeout');assert.ok(Date.now()-started<500);
});

test('attachment service cancels an in-progress response when the browser abandons reading',async t=>{
 const alive=setInterval(()=>{},1000);t.after(()=>clearInterval(alive));let canceled=false,started;
 const ready=new Promise(resolve=>{started=resolve;});
 const f=fixture({fetcher:async()=>new Response(new ReadableStream({start(controller){controller.enqueue(new TextEncoder().encode('prefix'));started();},cancel(){canceled=true;}})),timeoutMs:1000});
 const controller=new AbortController(),reading=f.read({}, {signal:controller.signal});await ready;await new Promise(resolve=>setImmediate(resolve));controller.abort();
 await assert.rejects(reading,e=>e.status===502&&e.code==='attachment-interrupted');assert.equal(canceled,true,'The source stream must be canceled, not left locked');
});

test('attachment service rejects truncated streams without disclosing their partial bytes',async()=>{
 const f=fixture({fetcher:async()=>new Response(new ReadableStream({start(controller){controller.enqueue(new TextEncoder().encode('SECRET_PARTIAL_CONTENT'));controller.error(new Error('SECRET_STREAM_DETAIL'));}}))});
 await assert.rejects(f.read(),e=>e.status===502&&!/SECRET/.test(e.message));
});

test('attachment service safely encodes a long Unicode download name without splitting a codepoint',async()=>{
 const f=fixture({name:'a'+'😀'.repeat(100)+'.txt'});
 assert.equal((await f.read()).contentType,'text/plain; charset=utf-8');
 const r=await f.read({mode:'download'});
 assert.match(r.disposition,/^attachment;/);assert.ok(r.disposition.includes('filename*=UTF-8'));assert.doesNotThrow(()=>decodeURIComponent(r.disposition.split("UTF-8''")[1]));assert.equal(r.body.toString(),'hello');
});

test('attachment service rechecks a source removed during retrieval',async()=>{
 let f;f=fixture({fetcher:async()=>{f.state.sourceSnapshots=[];return new Response('not delivered');}});
 await assert.rejects(f.read(),e=>e.status===404);
});

test('attachment service rejects an upstream redirect without returning its payload',async()=>{
 const response=new Response('not delivered');Object.defineProperty(response,'redirected',{value:true});
 const f=fixture({fetcher:async()=>response});await assert.rejects(f.read(),e=>e.status===502&&e.code==='attachment-source');
});
