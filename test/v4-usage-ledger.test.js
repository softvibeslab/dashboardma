import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm,writeFile} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {CaseStore} from '../src/onboarding-v4/store.js';
import {createCase,hash} from '../src/onboarding-v4/model.js';
import {KnowledgeCatalog} from '../src/onboarding-v4/knowledge-catalog.js';
import {TeamDirectory} from '../src/onboarding-v4/team-directory.js';
import {EcosystemService} from '../src/onboarding-v4/ecosystem-service.js';
import {UsageLedger,withUsageTracking} from '../src/onboarding-v4/usage-ledger.js';
import {createV4Server} from '../src/onboarding-v4/server.js';
import {users,actor} from '../test-support/v4-fixture.js';

// Feature 2026-12-03-v4-azure-import-enriquecimiento-inicial · E3 (REQ-010..012) · T08/T09.
const directory={schema:'onboarding.v4.team-directory.v1',revision:1,areas:[{id:'qa',name:'QA'}],memberships:[{actorId:'ba',areaIds:['qa'],primaryAreaId:'qa'}]};
const method={metadata:()=>({schema:'ecosystem.methodology.v1',version:1,repository:'https://example.test/method',revision:'a'.repeat(40),bundleHash:'b'.repeat(64),resourceHashes:{}}),stageInstructions:s=>'Metodología sintética para '+s,storySectionDefinitions:()=>[]};
function generated(payload){
 const prompt=JSON.parse(payload.documentary?.prompt||payload.diagnosis?.prompt||payload.text),stage=prompt.stage,ref=payload.context.sources[0].id;
 const base={toolTrace:[{status:'executed',sourceIds:payload.context.sources.map(s=>s.id)}],profile:{profileId:'onboarding-v4',profileRevision:'synthetic-native'},coverage:payload.context.coverage};
 if(payload.intent==='diagnose')return {...base,diagnosisOutput:{status:'sufficient',summary:'Contexto suficiente sintético.',findings:[{kind:'known',text:'Dato conocido.',sourceRefs:[ref]}],questions:[]}};
 return {...base,text:'Propuesta sintética '+stage,operations:[{op:'set',field:'need',value:'Necesidad sintética.',evidenceRefs:[ref],explanation:'Sustentada.'}],citations:[ref]};
}
function azureSnapshot(id,attachments=[]){
 return {organization:'https://dev.azure.com/MobileappsAmerica',project:'agileNestCorp',
  root:{id,rev:1,fields:{'System.TeamProject':'agileNestCorp','System.Title':'Ticket sintético '+id},attachments,relations:[]},children:[]};
}

test('runs_record_tokens_duration_stage_origin',async t=>{
 const dataDir=await mkdtemp(path.join(os.tmpdir(),'v4-usage-')),store=new CaseStore({dataDir}),catalog=new KnowledgeCatalog();
 const snapshot=azureSnapshot(8201);
 const state=createCase({id:randomUUID(),title:'Caso consumo',actor:actor('ba'),clientRequestId:randomUUID(),payloadHash:'synthetic'});
 state.sourceSnapshots=[{id:`AZ-8201-r1-${hash(snapshot).slice(0,12)}`,kind:'azure',version:1,sourceHash:hash(snapshot),retrievedAt:new Date().toISOString(),snapshot,sourceRefs:[]}];
 await store.write(state);
 const ledger=new UsageLedger({dataDir});
 const raw={available:async()=>({available:true,capabilities:{diagnose:true}}),generate:async p=>generated(p)};
 const ecosystem=new EcosystemService({caseStore:store,catalog,profile:withUsageTracking(raw,ledger,'ecosystem'),users,teamDirectory:new TeamDirectory({directory}),methodology:method,view:async(s,a)=>({case:s,actor:a})});
 await ecosystem.ready;
 t.after(async()=>{await Promise.allSettled([...ecosystem.running.values()]);await rm(dataDir,{recursive:true,force:true});});
 const started=await ecosystem.start(state.id,actor('ba'),{expectedRevision:(await store.read(state.id)).revision,clientRequestId:randomUUID(),allowPartial:true},{stageIds:['functional-overview','questions']});
 for(let i=0;i<400;i++){const s=await store.read(state.id),job=s.ecosystem?.jobs.find(j=>j.id===started.job.id);if(job&&!['queued','running'].includes(job.status)){assert.equal(job.status,'completed',JSON.stringify(job.error));break;}await new Promise(r=>setTimeout(r,5));}
 await ledger.drain();
 // Una entrada por inferencia con etapa, origen, tokens (estimados al no reportarlos) y duración.
 const entries=await ledger.list();
 assert.equal(entries.length,2);
 assert.deepEqual(entries.map(e=>e.stage),['functional-overview','questions']);
 for(const entry of entries){
  assert.equal(entry.origin,'ecosystem');
  assert.equal(entry.caseId,state.id);
  assert.equal(entry.actorId,'ba');
  assert.equal(entry.result,'ok');
  assert.equal(entry.estimated,true);
  assert.ok(entry.tokensIn>0&&entry.tokensOut>0);
  assert.ok(Number.isSafeInteger(entry.durationMs)&&entry.durationMs>=0);
  assert.ok(entry.at);
 }
 // Si el worker reporta usage, se persiste exacto (sin estimación).
 const exact=withUsageTracking({available:async()=>({available:true}),generate:async()=>({text:'ok',usage:{inputTokens:111,outputTokens:22}})},ledger,'chat');
 await exact.generate({runId:randomUUID(),actorId:'ba',caseId:state.id,intent:'ask',text:'hola'});
 await ledger.drain();
 const reported=(await ledger.list()).at(-1);
 assert.equal(reported.origin,'chat');
 assert.deepEqual([reported.tokensIn,reported.tokensOut,reported.estimated],[111,22,false]);
 // Un fallo también queda contabilizado con su código y relanza el error.
 const failing=withUsageTracking({available:async()=>({available:true}),generate:async()=>{throw Object.assign(Error('privado'),{code:'timeout'});}},ledger,'diagnosis');
 await assert.rejects(failing.generate({runId:randomUUID(),actorId:'ba',caseId:state.id,intent:'diagnose',text:'x'}),e=>e.code==='timeout');
 await ledger.drain();
 const failed=(await ledger.list()).at(-1);
 assert.equal(failed.result,'timeout');
 assert.equal(failed.origin,'diagnosis');
 assert.equal(failed.tokensOut,0);
});

test('usage_api_aggregates_per_import_and_daily_caps',async t=>{
 const httpUsers=users.map(u=>({...u,token:`synthetic-usage-${u.id}-token-2026`}));
 const tickets={901:'Primer ticket consumo',902:'Segundo ticket consumo'};
 const azureIntake={configured:()=>true,
  async search(q){const n=Number(q.trim());return {items:tickets[n]?[{id:n,title:tickets[n],type:'User Story',state:'New',project:'agileNestCorp',importAllowed:true}]:[]};},
  async read(id){const snapshot=azureSnapshot(id,id===902?[{name:'deck.pptx',url:'https://dev.azure.com/MobileappsAmerica/_apis/wit/attachments/11111111-2222-4333-8444-555555555551',status:'metadata-only'}]:[]);snapshot.root.fields['System.Title']=tickets[id];return {schema:'azure-intake.v1',...snapshot,fetchedAt:'2026-12-03T00:00:00Z',warnings:[]};}};
 const dataDir=await mkdtemp(path.join(os.tmpdir(),'v4-usage-http-'));
 const server=createV4Server({dataDir,users:httpUsers,authMode:'local-review',adminAllowlist:['ba'],azureIntake});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const origin=`http://127.0.0.1:${server.address().port}`,base='/dashboard/onboarding-v4',cookies={};
 const req=async(route,{method='GET',body,who='ba'}={})=>{
  if(!cookies[who]){const r=await fetch(origin+base+'/api/login',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify({token:httpUsers.find(u=>u.id===who).token})});cookies[who]=r.headers.get('set-cookie').split(';')[0];}
  const response=await fetch(origin+base+'/api'+route,{method,headers:{origin,'content-type':'application/json',cookie:cookies[who]},...(body?{body:JSON.stringify(body)}:{})});
  return {status:response.status,body:await response.json()};
 };
 t.after(async()=>{server.closeAllConnections();await new Promise(r=>server.close(r));await rm(dataDir,{recursive:true,force:true});});
 const stored=async id=>JSON.parse(await import('node:fs/promises').then(fs=>fs.readFile(path.join(dataDir,'cases',id+'.json'),'utf8')));
 // Primer caso: sin corridas automáticas (flag apagado); su consumo llega por el ledger.
 const first=await req('/cases/import-azure',{method:'POST',who:'dev',body:{clientRequestId:randomUUID(),workItemId:901}});
 const firstId=first.body.case.id;
 // Tope diario de 1 corrida + flag encendido antes del segundo import.
 const cfg=(await req('/admin/enrich-config')).body.config;
 await req('/admin/enrich-config',{method:'PUT',body:{expectedRevision:cfg.revision,flag:{enabled:true},caps:{perImportRuns:8,dailyRuns:1},presets:cfg.presets}});
 const second=await req('/cases/import-azure',{method:'POST',who:'dev',body:{clientRequestId:randomUUID(),workItemId:902}});
 const secondId=second.body.case.id;
 for(let i=0;i<400;i++){const s=await stored(secondId);if((s.autoEnrichRuns||[]).some(r=>r.status!=='running'))break;await new Promise(r=>setTimeout(r,5));}
 // Ledger sembrado como lo escribiría el tracking (2 corridas ok + 1 fallo por etapa).
 const entry=(stage,result,tokensIn,tokensOut)=>JSON.stringify({at:new Date().toISOString(),origin:'ecosystem',caseId:firstId,runId:randomUUID(),actorId:'dev',intent:'propose',stage,tokensIn,tokensOut,durationMs:120,estimated:true,result})+'\n';
 await writeFile(path.join(dataDir,'usage-ledger.jsonl'),entry('functional-overview','ok',1000,200)+entry('scope','ok',800,100)+entry('rules','timeout',500,0));
 // Agregación para administración.
 const report=await req('/admin/usage');
 assert.equal(report.status,200,JSON.stringify(report.body));
 const rows=report.body.items;
 const row=rows.find(r=>r.caseId===firstId);
 assert.ok(row,'fila por importación');
 assert.equal(row.title,'Primer ticket consumo');
 assert.ok(row.importedAt);
 assert.equal(row.tokensIn,2300);
 assert.equal(row.tokensOut,300);
 assert.equal(row.runs.length,3,'detalle colapsable con cada corrida');
 const other=rows.find(r=>r.caseId===secondId);
 assert.ok(other,'el import con bóveda también aparece');
 assert.equal(other.notRead['unsupported-format'],1,'formatos no leídos por motivo');
 const agg=report.body.aggregates;
 assert.equal(agg.totalTokensIn,2300);
 assert.equal(agg.failuresByStage.rules,1);
 assert.equal(agg.notReadByReason['unsupported-format'],1);
 assert.equal(agg.runsToday,1,'la corrida automática de hoy cuenta contra el tope');
 assert.equal(agg.dailyCap,1);
 assert.ok(agg.alerts.length>=1,'alerta al alcanzar el tope diario');
 // Paginación acotada y control de acceso.
 const paged=await req('/admin/usage?limit=1&offset=0');
 assert.equal(paged.body.items.length,1);
 assert.equal(paged.body.hasMore,true);
 assert.equal((await req('/admin/usage?limit=999')).status,400,'límite máximo 200');
 assert.equal((await req('/admin/usage',{who:'dev'})).status,403);
});
