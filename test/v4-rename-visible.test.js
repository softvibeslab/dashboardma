import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {createCase,hash} from '../src/onboarding-v4/model.js';
import {contextSourceRecords,contextDependencyHash} from '../src/onboarding-v4/context-state.js';
import {KnowledgeCatalog} from '../src/onboarding-v4/knowledge-catalog.js';
import {TeamDirectory} from '../src/onboarding-v4/team-directory.js';
import {diagnosisInputHash} from '../src/onboarding-v4/diagnosis-contract.js';
import {ContextGraphService} from '../src/onboarding-v4/context-graph.js';
import {CaseStore} from '../src/onboarding-v4/store.js';
import {createV4Server} from '../src/onboarding-v4/server.js';

// FTD work/features/2026-12-02-onboarding-v4-renombrar-visible/ftd.md (D-02; historia editar/eliminar AC-02, NFR-03).
const actor={id:'editor',authenticated:true,roles:['editor']};
function synthetic(displayName){
 const state=createCase({id:randomUUID(),title:'Renombrar sintético',actor,clientRequestId:randomUUID(),payloadHash:'create'});
 const fileId='00000000-0000-4000-8000-0000000000aa',sourceId=`FILE-${fileId}-v1`,originalHash=hash('original'),extractedHash=hash('text');
 state.contextFiles=[{id:fileId,name:'requisitos.txt',...(displayName?{displayName}:{}),activeVersion:1,versions:[{sourceId,version:1,status:'ready',originalHash,extractedHash,fragmentCount:1}]}];
 state.contextSelection={revision:1,selectedSourceIds:[sourceId]};
 const fragments=[{id:sourceId+'-f0',sourceId,ordinal:0,version:1,originalHash,extractedHash,text:'Fragmento sintético',textHash:hash('Fragmento sintético'),locator:{kind:'lines',label:'Línea 1',start:1,end:1}}];
 return {state,sourceId,fragments};
}

test('renamed source shows its visible name in records and new graphs without changing any hash',async()=>{
 const before=synthetic(),after=synthetic('requisitos-v2.txt');after.state.id=before.state.id;after.state.createdAt=before.state.createdAt;
 const [a]=contextSourceRecords(after.state),[b]=contextSourceRecords(before.state);
 assert.equal(a.displayName,'requisitos-v2.txt','visible name exposed');
 assert.equal(a.name,'requisitos.txt','original name kept for the catalog');
 assert.equal(a.contentHash,b.contentHash);
 assert.equal(contextDependencyHash(after.state),contextDependencyHash(before.state));
 const capture=async f=>new KnowledgeCatalog().setContextReader(async()=>f.fragments).capture(f.state,actor,{caseOnly:true,maxBytes:16000});
 const ctxBefore=await capture(before),ctxAfter=await capture(after);
 assert.equal(ctxAfter.manifest.hash,ctxBefore.manifest.hash,'catalog manifest hash unchanged (diagnoses stay current)');
 // Grafo nuevo: el nodo de la fuente usa el nombre visible.
 const record={id:randomUUID(),inputHash:diagnosisInputHash(after.state),context:ctxAfter,readSourceIds:ctxAfter.sources.map(s=>s.id),output:{findings:[{kind:'known',text:'Evidencia sintética',sourceRefs:[after.fragments[0].id]}],questions:[]}};record.outputHash=hash(record.output);
 const store={read:async()=>after.state,write:async()=>{},serial:async f=>f()};
 const service=new ContextGraphService({caseStore:store,catalog:new KnowledgeCatalog().setContextReader(async()=>after.fragments),teamDirectory:new TeamDirectory(),users:[actor]});
 const graph=await service.build(after.state,actor,record);
 assert.equal(graph.nodes.find(n=>n.id===after.sourceId).label,'requisitos-v2.txt');
});

test('context projection lists the renamed source with its visible name',async t=>{
 const dataDir=await mkdtemp(path.join(tmpdir(),'v4-rename-visible-'));
 const users=[{id:'owner',roles:['editor'],name:'Owner synthetic',token:'synthetic-rename-owner-token-2026'}];
 const {state,sourceId}=synthetic('requisitos-v2.txt');state.createdBy='owner';
 const owner={...users[0],authenticated:true};const fresh=createCase({id:state.id,title:'Renombrar sintético',actor:owner,clientRequestId:randomUUID(),payloadHash:'create'});
 await new CaseStore({dataDir}).write({...fresh,contextFiles:state.contextFiles,contextSelection:state.contextSelection});
 const server=createV4Server({dataDir,users,authMode:'local-review'});await new Promise(r=>server.listen(0,'127.0.0.1',r));
 t.after(async()=>{server.closeAllConnections();await new Promise(r=>server.close(r));await rm(dataDir,{recursive:true,force:true});});
 const origin=`http://127.0.0.1:${server.address().port}`,base=origin+'/dashboard/onboarding-v4/api';
 const login=await fetch(base+'/login',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify({token:users[0].token})});
 const cookie=login.headers.get('set-cookie').split(';')[0];
 const r=await fetch(`${base}/cases/${state.id}/context`,{headers:{cookie}});const body=await r.json();
 assert.equal(r.status,200,JSON.stringify(body));
 assert.equal(body.sources.find(s=>s.id===sourceId).name,'requisitos-v2.txt');
});
