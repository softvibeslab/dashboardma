import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {CaseStore} from '../src/onboarding-v4/store.js';
import {createCase,hash} from '../src/onboarding-v4/model.js';
import {KnowledgeCatalog} from '../src/onboarding-v4/knowledge-catalog.js';
import {ContextFileService} from '../src/onboarding-v4/context-files.js';
import {AttachmentService} from '../src/onboarding-v4/attachments.js';
import {AzureIntake} from '../src/onboarding-v2/azure-intake.js';
import {VaultIngestService} from '../src/onboarding-v4/vault-ingest.js';
import {getContextSelection} from '../src/onboarding-v4/context-state.js';

// Feature 2026-12-03-v4-azure-import-enriquecimiento-inicial · E1 (REQ-001..003, 020).
const actor={id:'synthetic-owner',authenticated:true,roles:['editor','coordinator']};
const coverage={unit:'character',discoveredUnits:12,processedUnits:12,omittedUnits:0,limitations:[],ocr:{engineId:null,engineVersion:null,configuredLanguages:[],processedUnits:0,failedUnits:0,omittedUnits:0,units:[]}};
const extracted=()=>({status:'ready',mediaType:'application/pdf',extractor:{id:'fixture',version:'1',configHash:'1'.repeat(64)},coverage,fragments:[{text:'contenido pdf',ocrUnitOrdinal:null,locator:{kind:'pdf-page',label:'p1',start:0,end:12,box:null}}]});
const attachmentUrl=suffix=>`https://dev.azure.com/MobileappsAmerica/_apis/wit/attachments/11111111-2222-4333-8444-55555555555${suffix}`;
const PDF=Buffer.from('%PDF-1.4 synthetic vault fixture');

function snapshotWith(attachments){
 return {organization:'https://dev.azure.com/MobileappsAmerica',project:'agileNestCorp',
  root:{id:8101,rev:1,fields:{'System.TeamProject':'agileNestCorp','System.Title':'Caso bóveda'},attachments,relations:attachments.map(a=>({rel:'AttachedFile',url:a.url}))},children:[]};
}
async function fixture(t,{attachments,fetcher}={}){
 const dataDir=await mkdtemp(path.join(tmpdir(),'v4-vault-')),store=new CaseStore({dataDir}),catalog=new KnowledgeCatalog();
 const snapshot=snapshotWith(attachments);
 const state=createCase({id:randomUUID(),title:'Caso bóveda',actor,clientRequestId:randomUUID(),payloadHash:'synthetic'});
 state.sourceSnapshots=[{id:`AZ-8101-r1-${hash(snapshot).slice(0,12)}`,kind:'azure',version:1,sourceHash:hash(snapshot),retrievedAt:new Date().toISOString(),snapshot,sourceRefs:[]}];
 await store.write(state);
 const contextFiles=new ContextFileService({store,catalog,users:[actor],extractor:{available:async()=>({available:true,extractor:extracted().extractor}),extract:async()=>extracted()}});
 const azureIntake=new AzureIntake({token:'synthetic-private-token',allowedIds:[8101],fetcher:fetcher||(async()=>new Response(PDF))});
 const attachmentService=new AttachmentService({azureIntake,catalog,readCase:async()=>store.read(state.id)});
 const vault=new VaultIngestService({store,contextFiles,attachments:attachmentService,users:[actor]});
 t.after(async()=>{await contextFiles.drain();await rm(dataDir,{recursive:true,force:true});});
 return {vault,contextFiles,store,id:state.id,sourceId:state.sourceSnapshots[0].id};
}

test('vault ingest stores binary attachments as immutable context files with provenance and queues extraction',async t=>{
 const f=await fixture(t,{attachments:[
  {name:'ficha.pdf',url:attachmentUrl(1),status:'metadata-only'},
  {name:'notas.txt',url:attachmentUrl(2),status:'extracted',text:'ya extraído'},
  {name:'deck.pptx',url:attachmentUrl(3),status:'metadata-only'}
 ]});
 const result=await f.vault.ingest(f.id,actor);
 const by=name=>result.items.find(i=>i.name===name);
 assert.equal(by('ficha.pdf').outcome,'ingested');
 assert.equal(by('notas.txt').outcome,'skipped-extracted');
 assert.equal(by('deck.pptx').outcome,'skipped-unsupported');
 const state=await f.store.read(f.id);
 assert.equal(state.contextFiles.length,1);
 const entity=state.contextFiles[0];
 assert.equal(entity.origin.kind,'azure-attachment');
 assert.equal(entity.origin.attachmentUrl,attachmentUrl(1));
 assert.equal(entity.origin.sourceRef,'AZ-8101-r1:attachment-0');
 assert.equal(entity.origin.workItemId,8101);
 // El original queda inmutable en la bóveda del caso y es descargable con su huella.
 const blob=await f.contextFiles.content(f.id,actor,{kind:'file',id:entity.id,version:1,mode:'download'});
 assert.equal(blob.body.toString(),PDF.toString());
 // La fuente nueva entra a la selección para que el enriquecimiento la use.
 const selection=getContextSelection(state);
 assert(selection.selectedSourceIds.includes(entity.versions[0].sourceId));
 // El resumen de la ingesta queda registrado en el expediente con motivo por adjunto.
 const ingest=state.vaultIngests.at(-1);
 assert.equal(ingest.items.length,3);
 assert.equal(ingest.items.find(i=>i.name==='deck.pptx').outcome,'skipped-unsupported');
 await f.contextFiles.drain();
 const project=await f.contextFiles.project(f.id,actor);
 assert.equal(project.files[0].versions[0].status,'ready');
});

test('vault ingest is idempotent per attachment across repeated runs',async t=>{
 const f=await fixture(t,{attachments:[{name:'ficha.pdf',url:attachmentUrl(1),status:'metadata-only'}]});
 await f.vault.ingest(f.id,actor);await f.contextFiles.drain();
 const second=await f.vault.ingest(f.id,actor);
 assert.equal(second.items[0].outcome,'skipped-existing');
 const state=await f.store.read(f.id);
 assert.equal(state.contextFiles.length,1);
 assert.equal(state.vaultIngests.length,2);
});

test('a failing download is recorded with its reason and does not stop the remaining attachments',async t=>{
 const f=await fixture(t,{attachments:[
  {name:'grande.pdf',url:attachmentUrl(1),status:'metadata-only'},
  {name:'ficha.pdf',url:attachmentUrl(2),status:'metadata-only'}
 ],fetcher:async url=>String(url).includes('5555551')
  ?new Response(PDF,{headers:{'content-length':String(30*1024*1024)}})
  :new Response(PDF)});
 const result=await f.vault.ingest(f.id,actor);
 const failed=result.items.find(i=>i.name==='grande.pdf');
 assert.equal(failed.outcome,'failed');
 assert.equal(failed.errorCode,'attachment-limit');
 assert.equal(result.items.find(i=>i.name==='ficha.pdf').outcome,'ingested');
 const state=await f.store.read(f.id);
 assert.equal(state.contextFiles.length,1);
 assert.equal(state.vaultIngests.at(-1).items.find(i=>i.name==='grande.pdf').errorCode,'attachment-limit');
});

test('ingest requires an editor identity and an azure source on the case',async t=>{
 const f=await fixture(t,{attachments:[{name:'ficha.pdf',url:attachmentUrl(1),status:'metadata-only'}]});
 await assert.rejects(f.vault.ingest(f.id,{...actor,roles:['qa']}),{status:403});
 const bare=createCase({id:randomUUID(),title:'Sin fuente',actor,clientRequestId:randomUUID(),payloadHash:'synthetic'});
 await f.store.write(bare);
 await assert.rejects(f.vault.ingest(bare.id,actor),{status:409,code:'source-required'});
});
