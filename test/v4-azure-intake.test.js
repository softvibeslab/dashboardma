import test from 'node:test';import assert from 'node:assert/strict';
import {ScopedAzureIntake} from '../src/onboarding-v4/azure-intake.js';
import {AttachmentService} from '../src/onboarding-v4/attachments.js';import {importSnapshot} from '../src/onboarding-v4/integrations.js';
import {hash} from '../src/onboarding-v4/model.js';
test('configured connector reads only its registered organization and project',async()=>{
 const urls=[];const c=new ScopedAzureIntake({organization:'https://dev.azure.com/second',project:'Demo Project',token:'synthetic-test-token',importPolicy:'project',allowedProject:'Demo Project',fetcher:async(url,options)=>{urls.push(String(url));assert.equal(options.redirect,'error');return new Response(JSON.stringify(String(url).includes('/comments')?{comments:[]}:{id:42,rev:1,fields:{'System.TeamProject':'Demo Project'},relations:[]}),{status:200});}});
 assert.equal(c.configured(),true);const s=await c.read(42);assert.equal(s.organization,'https://dev.azure.com/second');assert.equal(s.project,'Demo Project');assert.ok(urls.every(u=>u.startsWith('https://dev.azure.com/second/Demo%20Project/_apis/')));
 assert.ok(c.safeUrl('https://dev.azure.com/second/Demo%20Project/_apis/wit/attachments/abc'));
 for(const url of ['https://dev.azure.com/other/Demo%20Project/_apis/wit/attachments/abc','https://dev.azure.com/second/Other/_apis/wit/attachments/abc','https://evil.example/second/_apis/wit/attachments/abc','https://dev.azure.com/second/Demo%20Project/_apis/wit/attachments/abc/extra'])assert.equal(c.safeUrl(url),null);
});
test('attachment retrieval selects the source connection and rechecks revoked access before releasing bytes',async()=>{
 const url='https://dev.azure.com/second/Demo/_apis/wit/attachments/abc',snapshot={organization:'https://dev.azure.com/second',project:'Demo',root:{id:42,fields:{'System.TeamProject':'Demo'},attachments:[{name:'synthetic.txt',url}],relations:[{rel:'AttachedFile',url}]},children:[]};const state={id:'synthetic',sourceSnapshots:[{id:'source',kind:'azure',sourceHash:hash(snapshot),snapshot,azureConnectionId:'two'}]};let revoked=false;
 const connector=new ScopedAzureIntake({organization:snapshot.organization,project:'Demo',token:'synthetic',importPolicy:'project',allowedProject:'Demo',fetcher:async()=>new Response('Approved document')});
 const service=new AttachmentService({catalog:{resolve:async()=>{}},resolveConnector:async(s,a,source)=>{assert.equal(source.azureConnectionId,'two');if(revoked)throw Object.assign(Error('Denied'),{status:403});return connector;}}),reference={sourceId:'source',workItemId:42,attachmentIndex:0,mode:'preview'};
 assert.equal((await service.read(state,{id:'reader'},reference)).body.toString(),'Approved document');connector.fetcher=async()=>{revoked=true;return new Response('Must not disclose');};await assert.rejects(service.read(state,{id:'reader'},reference),e=>e.status===403);
});

test('scoped Azure preserves a missing work item as 404 without exposing upstream content',async()=>{
 const c=new ScopedAzureIntake({organization:'https://dev.azure.com/second',project:'Demo',token:'synthetic',importPolicy:'project',allowedProject:'Demo',fetcher:async()=>new Response('PRIVATE-UPSTREAM',{status:404})});
 await assert.rejects(c.read(42),e=>e.status===404&&e.code==='work-item-not-found'&&!e.message.includes('PRIVATE-UPSTREAM'));
});
test('an explicit mismatched Azure target never falls back to legacy import validation',()=>{
 const snapshot={organization:'https://dev.azure.com/MobileappsAmerica',project:'agileNestCorp',root:{id:42,rev:1,fields:{'System.TeamProject':'agileNestCorp','System.Title':'Synthetic'},comments:{items:[]},attachments:[]},children:[]};
 assert.throws(()=>importSnapshot({functional:{title:'',need:''},sourceSnapshots:[]},snapshot,{id:'reader',authenticated:true,roles:['editor']},{connectionId:'wrong',organization:'https://dev.azure.com/other',project:'Other',workItemId:999}),e=>e.code==='source-scope');
});
