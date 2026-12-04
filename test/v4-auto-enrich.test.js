import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm,readFile} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {CaseStore} from '../src/onboarding-v4/store.js';
import {createCase,hash} from '../src/onboarding-v4/model.js';
import {KnowledgeCatalog} from '../src/onboarding-v4/knowledge-catalog.js';
import {ContextFileService} from '../src/onboarding-v4/context-files.js';
import {AttachmentService} from '../src/onboarding-v4/attachments.js';
import {AzureIntake} from '../src/onboarding-v2/azure-intake.js';
import {TeamDirectory} from '../src/onboarding-v4/team-directory.js';
import {EcosystemService} from '../src/onboarding-v4/ecosystem-service.js';
import {QuestionService} from '../src/onboarding-v4/question-service.js';
import {diagnosisInputHash} from '../src/onboarding-v4/diagnosis-service.js';
import {VaultIngestService} from '../src/onboarding-v4/vault-ingest.js';
import {EnrichConfigService} from '../src/onboarding-v4/enrich-config.js';
import {AutoEnrichService,syntheticEnrichRequestId} from '../src/onboarding-v4/auto-enrich.js';
import {createV4Server} from '../src/onboarding-v4/server.js';
import {users,actor} from '../test-support/v4-fixture.js';

// Feature 2026-12-03-v4-azure-import-enriquecimiento-inicial · E2 (REQ-004..007, 012, 017) · T03/T04.
const coverage={unit:'character',discoveredUnits:12,processedUnits:12,omittedUnits:0,limitations:[],ocr:{engineId:null,engineVersion:null,configuredLanguages:[],processedUnits:0,failedUnits:0,omittedUnits:0,units:[]}};
const extracted=()=>({status:'ready',mediaType:'application/pdf',extractor:{id:'fixture',version:'1',configHash:'1'.repeat(64)},coverage,fragments:[{text:'contenido pdf',ocrUnitOrdinal:null,locator:{kind:'pdf-page',label:'p1',start:0,end:12,box:null}}]});
const attachmentUrl=suffix=>`https://dev.azure.com/MobileappsAmerica/_apis/wit/attachments/11111111-2222-4333-8444-55555555555${suffix}`;
const PDF=Buffer.from('%PDF-1.4 synthetic auto enrich fixture');
const detailStages={'business-context':['inputs','facts','risks','lane'],'quality-security':['non-functional','security'],'implementation-handoff':['data-contracts','test-strategy','documentation','estimate']};
const method={metadata:()=>({schema:'ecosystem.methodology.v1',version:1,repository:'https://example.test/method',revision:'a'.repeat(40),bundleHash:'b'.repeat(64),resourceHashes:{}}),stageInstructions:s=>'Metodología sintética para '+s,storySectionDefinitions:()=>Object.entries(detailStages).flatMap(([stage,ids])=>ids.map(id=>({id,title:id,stage,fields:[]})))};
const directory={schema:'onboarding.v4.team-directory.v1',revision:1,areas:[{id:'qa',name:'QA'},{id:'product',name:'Producto'}],memberships:[{actorId:'ba',areaIds:['product'],primaryAreaId:'product'},{actorId:'qa',areaIds:['qa'],primaryAreaId:'qa'}]};

function generated(payload){
 const prompt=JSON.parse(payload.documentary?.prompt||payload.diagnosis?.prompt||payload.text),stage=prompt.stage,ref=payload.context.sources[0].id,operations=[];
 const op=(field,value,extra={})=>operations.push({op:'set',field,value,evidenceRefs:[ref],explanation:'Propuesta sintética sustentada.',...extra});
 if(stage==='functional-overview'){op('title','Solicitud sintética enriquecida');op('initiative','Piloto sintético');op('need','Consultar solicitudes sintéticas con su estado.');}
 if(stage==='scope')for(const field of ['inScope','outOfScope','actors','processSteps'])op(field,['Dato sintético para '+field]);
 if(stage==='rules')for(const field of ['businessRules','preconditions','dependencies','wireframes'])op(field,['Referencia sintética para '+field]);
 if(stage==='acceptance'){
  op('criteria',{text:'Consultar solicitud existente.',expectedOutcome:'Se muestra el estado.',sourceRefs:[]},{key:'criterion-main',op:'append'});
  op('scenarios',{criterionRef:{operationId:'criterion-main'},preconditions:'Existe SIM-001.',steps:['Consultar SIM-001.'],expectedResult:'Muestra pendiente.',testData:'Simulado IA: SIM-001.'},{op:'append'});
 }
 const base={toolTrace:[{status:'executed',sourceIds:payload.context.sources.map(s=>s.id)}],profile:{profileId:'onboarding-v4',profileRevision:'synthetic-native'},coverage:payload.context.coverage};
 if(payload.intent==='documentary')return {...base,documentaryOutput:{sections:(detailStages[stage]||[]).map(id=>({id,title:id,text:'Detalle sintético '+id,sourceRefs:[ref],basis:'supported'}))}};
 if(payload.intent==='diagnose')return {...base,diagnosisOutput:{status:'needs-answers',summary:'Falta una decisión sintética.',findings:[{kind:'gap',text:'Confirmar tratamiento sin resultados.',sourceRefs:[]}],questions:[{text:'¿Qué ocurre sin resultados?',reason:'Define el escenario negativo.',areaId:'qa',blocking:true,suggestedAnswer:{text:'',basis:'unknown',sourceRefs:[]},sourceRefs:[ref]}]}};
 return {...base,text:'Propuesta sintética '+stage,operations,citations:[ref]};
}

function snapshotWith(attachments){
 return {organization:'https://dev.azure.com/MobileappsAmerica',project:'agileNestCorp',
  root:{id:8101,rev:1,fields:{'System.TeamProject':'agileNestCorp','System.Title':'Caso auto enriquecido'},attachments,relations:attachments.map(a=>({rel:'AttachedFile',url:a.url}))},children:[]};
}

async function fixture(t,{profileAvailable=true,presets,caps={perImportRuns:8,dailyRuns:100},enabled=true}={}){
 const dataDir=await mkdtemp(path.join(os.tmpdir(),'v4-auto-enrich-')),store=new CaseStore({dataDir}),catalog=new KnowledgeCatalog(),calls=[];
 const snapshot=snapshotWith([{name:'ficha.pdf',url:attachmentUrl(1),status:'metadata-only'}]);
 const state=createCase({id:randomUUID(),title:'Caso auto enriquecido',actor:actor('ba'),clientRequestId:randomUUID(),payloadHash:'synthetic'});
 state.sourceSnapshots=[{id:`AZ-8101-r1-${hash(snapshot).slice(0,12)}`,kind:'azure',version:1,sourceHash:hash(snapshot),retrievedAt:new Date().toISOString(),snapshot,sourceRefs:[]}];
 await store.write(state);
 const contextFiles=new ContextFileService({store,catalog,users,extractor:{available:async()=>({available:true,extractor:extracted().extractor}),extract:async()=>extracted()}});
 const azureIntake=new AzureIntake({token:'synthetic-private-token',allowedIds:[8101],fetcher:async()=>new Response(PDF)});
 const attachments=new AttachmentService({azureIntake,catalog,readCase:async()=>store.read(state.id)});
 const vault=new VaultIngestService({store,contextFiles,attachments,users});
 const availability={value:profileAvailable};
 const profile={available:async()=>({available:availability.value,capabilities:{diagnose:true}}),generate:async p=>{calls.push(structuredClone(p));return generated(p);}};
 const ecosystem=new EcosystemService({caseStore:store,catalog,profile,users,teamDirectory:new TeamDirectory({directory}),methodology:method,view:async(s,a)=>({case:s,actor:a})});
 await ecosystem.ready;
 const config=new EnrichConfigService({dataDir});
 const initial=await config.read();
 await config.update(actor('ba'),{expectedRevision:initial.revision,flag:{enabled},caps,presets:presets||[
  {...initial.presets[0],active:false},
  {id:'inicial',name:'Arranque inicial',stages:['functional-overview','questions'],mode:'full',active:true}
 ]});
 const questions={scheduled:[],async schedule(id,a,cause){this.scheduled.push(cause);}};
 const auto=new AutoEnrichService({store,config,vault,ecosystem,questions,contextFiles});
 t.after(async()=>{await Promise.allSettled([...ecosystem.running.values()]);await contextFiles.drain();await rm(dataDir,{recursive:true,force:true});});
 const read=()=>store.read(state.id);
 const finish=async jobId=>{for(let i=0;i<400;i++){const s=await read(),job=s.ecosystem?.jobs.find(j=>j.id===jobId);if(job&&!['queued','running'].includes(job.status))return job;await new Promise(r=>setTimeout(r,5));}throw Error('Synthetic auto enrichment job did not finish');};
 return {id:state.id,store,read,finish,auto,config,questions,ecosystem,availability,calls};
}

test('import_with_flag_on_queues_initial_enrichment_idempotent',async t=>{
 const f=await fixture(t);
 await f.auto.trigger(f.id,actor('ba'));
 let state=await f.read();
 // Bóveda ingestada y corrida registrada con preset y causa.
 assert.equal(state.vaultIngests.length,1);
 assert.equal(state.vaultIngests[0].items[0].outcome,'ingested');
 const run=state.autoEnrichRuns.at(-1);
 assert.equal(run.status,'completed',JSON.stringify(run));
 assert.equal(run.cause,'azure-imported');
 assert.equal(run.presetId,'inicial');
 assert.equal(run.requestId,syntheticEnrichRequestId(state.sourceSnapshots[0].id));
 assert.ok(run.jobId);
 // El job usa SOLO las etapas del preset vigente y termina en propuesta revisable.
 const job=await f.finish(run.jobId);
 assert.equal(job.status,'completed',JSON.stringify(job.error));
 assert.deepEqual(job.stages.map(s=>s.id),['functional-overview','questions']);
 assert.equal(job.cause,'azure-imported');
 assert.equal(job.proposal.status,'pending-review');
 state=await f.read();
 assert.equal(state.functionalVersion,0,'nada se aplica sin humano');
 // Idempotencia: un redisparo con el mismo snapshot no crea otro job ni re-descarga.
 await f.auto.trigger(f.id,actor('ba'));
 state=await f.read();
 assert.equal(state.ecosystem.jobs.length,1);
 assert.equal(state.vaultIngests.length,1,'no vuelve a ingestar');
 const latest=state.autoEnrichRuns.at(-1);
 assert.equal(latest.status,'skipped');
 assert.equal(latest.reason,'already-enriched');
 assert.equal(latest.jobId,run.jobId);
});

test('import_succeeds_when_hermes_down_job_failed_with_manual_retry',async t=>{
 const f=await fixture(t,{profileAvailable:false});
 await f.auto.trigger(f.id,actor('ba'));
 let state=await f.read();
 const run=state.autoEnrichRuns.at(-1);
 assert.equal(run.status,'failed');
 assert.equal(run.errorCode,'profile-unavailable');
 // La bóveda sí quedó lista y el expediente sigue usable; no se reservó ningún job.
 assert.equal(state.vaultIngests.length,1);
 assert.equal(state.ecosystem?.jobs?.length||0,0);
 // Reintento manual cuando Hermes vuelve: el humano arranca el enriquecimiento normal.
 f.availability.value=true;
 state=await f.read();
 const started=await f.ecosystem.start(f.id,actor('ba'),{expectedRevision:state.revision,clientRequestId:randomUUID(),allowPartial:true});
 const job=await f.finish(started.job.id);
 assert.equal(job.status,'completed',JSON.stringify(job.error));
 assert.equal(job.stages.length,8,'el reintento manual usa el flujo completo');
});

test('caps_per_import_and_daily_skip_with_visible_reason',async t=>{
 const f=await fixture(t,{caps:{perImportRuns:8,dailyRuns:1}});
 await f.auto.trigger(f.id,actor('ba'));
 assert.equal((await f.read()).autoEnrichRuns.at(-1).status,'completed');
 // Tope diario alcanzado: se registra la pausa sin ingestar ni crear jobs. Usa otra
 // fuente (snapshot nuevo) para no caer en la idempotencia por requestId.
 // Dentro de serial: una escritura directa competiría con los commits en segundo plano
 // (drenado de extracciones/brief) y podría perder el snapshot nuevo.
 await f.store.serial(async()=>{
  const withNewSource=await f.read();
  const snapshot=structuredClone(withNewSource.sourceSnapshots[0].snapshot);snapshot.root.rev=2;
  withNewSource.sourceSnapshots.push({id:`AZ-8101-r2-${hash(snapshot).slice(0,12)}`,kind:'azure',version:2,sourceHash:hash(snapshot),retrievedAt:new Date().toISOString(),snapshot,sourceRefs:[]});
  withNewSource.revision++;await f.store.write(withNewSource);
 });
 await f.auto.trigger(f.id,actor('ba'));
 let latest=(await f.read()).autoEnrichRuns.at(-1);
 assert.equal(latest.status,'skipped');
 assert.equal(latest.reason,'daily-cap');
 // Tope por importación: con 0 corridas permitidas ni siquiera la primera pasa.
 const current=await f.config.read();
 await f.config.update(actor('ba'),{expectedRevision:current.revision,flag:current.flag,caps:{perImportRuns:1,dailyRuns:100},presets:current.presets});
 await f.auto.trigger(f.id,actor('ba'));
 latest=(await f.read()).autoEnrichRuns.at(-1);
 assert.equal(latest.status,'skipped');
 assert.equal(latest.reason,'per-import-cap');
 assert.equal((await f.read()).ecosystem.jobs.length,1,'solo la corrida inicial creó job');
});

test('diagnose_only_preset_schedules_azure_imported_cause_without_full_job',async t=>{
 const f=await fixture(t,{presets:[
  {id:'full',name:'Enriquecimiento completo',stages:['functional-overview','scope','rules','acceptance','business-context','quality-security','implementation-handoff','questions'],mode:'full',active:false},
  {id:'solo-diagnostico',name:'Solo diagnóstico',stages:['questions'],mode:'diagnose-only',active:true}
 ]});
 await f.auto.trigger(f.id,actor('ba'));
 assert.deepEqual(f.questions.scheduled,['azure-imported']);
 const state=await f.read();
 assert.equal(state.ecosystem?.jobs?.length||0,0);
 assert.equal(state.autoEnrichRuns.at(-1).status,'completed');
 assert.equal(state.autoEnrichRuns.at(-1).mode,'diagnose-only');
});

test('question_service_accepts_and_dedupes_the_azure_imported_cause',async t=>{
 const dataDir=await mkdtemp(path.join(os.tmpdir(),'v4-auto-cause-')),store=new CaseStore({dataDir}),catalog=new KnowledgeCatalog();
 const state=createCase({id:randomUUID(),title:'Caso causa nueva',actor:actor('ba'),clientRequestId:randomUUID(),payloadHash:'synthetic'});
 await store.write(state);
 const profile={available:async()=>({available:true,capabilities:{diagnose:true}})};
 const qs=new QuestionService({caseStore:store,catalog,profile,users,teamDirectory:new TeamDirectory({directory}),view:async(s,a)=>({case:s,actor:a})});
 await qs.ready;
 let called=0;qs.runDiagnostic=async()=>{called++;return {job:{id:'synthetic'}};};
 t.after(async()=>{await rm(dataDir,{recursive:true,force:true});});
 // Con un análisis previo de la misma causa y el mismo contexto, no repite inferencia.
 const withJob=await store.read(state.id);
 withJob.contextJobs=[{id:randomUUID(),actorId:'ba',inputHash:diagnosisInputHash(withJob),status:'completed',cause:'azure-imported',createdAt:new Date().toISOString()}];
 withJob.revision++;await store.write(withJob);
 await qs.schedule(state.id,actor('ba'),'azure-imported');
 assert.equal(called,0,'la causa azure-imported participa en la deduplicación');
 // Sin análisis previo, la causa nueva sí dispara el diagnóstico interno.
 const clean=await store.read(state.id);clean.contextJobs=[];clean.revision++;await store.write(clean);
 await qs.schedule(state.id,actor('ba'),'azure-imported');
 assert.equal(called,1);
});

test('http_import_triggers_auto_enrichment_only_for_new_cases',async t=>{
 const httpUsers=users.map(u=>({...u,token:`synthetic-auto-${u.id}-token-2026`}));
 const tickets={901:'Primer ticket sintético',902:'Segundo ticket sintético'};
 const azureIntake={configured:()=>true,
  async search(q){const n=Number(q.trim());return {items:tickets[n]?[{id:n,title:tickets[n],type:'User Story',state:'New',project:'agileNestCorp',importAllowed:true}]:[]};},
  async read(id){return {schema:'azure-intake.v1',organization:'https://dev.azure.com/MobileappsAmerica',project:'agileNestCorp',fetchedAt:'2026-12-03T00:00:00Z',root:{id,rev:1,fetchedAt:'2026-12-03T00:00:00Z',fields:{'System.TeamProject':'agileNestCorp','System.Title':tickets[id]},comments:{items:[]},attachments:[]},children:[],warnings:[]};}};
 const dataDir=await mkdtemp(path.join(os.tmpdir(),'v4-auto-http-'));
 const server=createV4Server({dataDir,users:httpUsers,authMode:'local-review',adminAllowlist:['ba'],azureIntake});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const origin=`http://127.0.0.1:${server.address().port}`,base='/dashboard/onboarding-v4',cookies={};
 const req=async(route,{method='GET',body,who='ba'}={})=>{
  if(!cookies[who]){const r=await fetch(origin+base+'/api/login',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify({token:httpUsers.find(u=>u.id===who).token})});cookies[who]=r.headers.get('set-cookie').split(';')[0];}
  const response=await fetch(origin+base+'/api'+route,{method,headers:{origin,'content-type':'application/json',cookie:cookies[who]},...(body?{body:JSON.stringify(body)}:{})});
  return {status:response.status,body:await response.json()};
 };
 t.after(async()=>{server.closeAllConnections();await new Promise(r=>server.close(r));await rm(dataDir,{recursive:true,force:true});});
 const stored=async id=>JSON.parse(await readFile(path.join(dataDir,'cases',id+'.json'),'utf8'));
 const waitRuns=async(id,count)=>{for(let i=0;i<400;i++){const s=await stored(id);if((s.autoEnrichRuns||[]).length>=count&&s.autoEnrichRuns.slice(0,count).every(r=>r.status!=='running'))return s;await new Promise(r=>setTimeout(r,5));}throw Error('auto enrichment run did not settle');};
 // Flag apagado por defecto: importar no dispara nada.
 const first=await req('/cases/import-azure',{method:'POST',who:'dev',body:{clientRequestId:randomUUID(),workItemId:901}});
 assert.equal(first.status,200);
 await new Promise(r=>setTimeout(r,50));
 assert.equal(((await stored(first.body.case.id)).autoEnrichRuns||[]).length,0);
 // El administrador enciende el flag.
 const cfg=(await req('/admin/enrich-config')).body.config;
 const on=await req('/admin/enrich-config',{method:'PUT',body:{expectedRevision:cfg.revision,flag:{enabled:true},caps:cfg.caps,presets:cfg.presets}});
 assert.equal(on.status,200,JSON.stringify(on.body));
 // Import nuevo → corrida registrada; sin Hermes el job queda failed y el import NO se bloquea.
 const second=await req('/cases/import-azure',{method:'POST',who:'dev',body:{clientRequestId:randomUUID(),workItemId:902}});
 assert.equal(second.status,200);
 const caseId=second.body.case.id;
 let state=await waitRuns(caseId,1);
 assert.equal(state.autoEnrichRuns[0].status,'failed');
 assert.equal(state.autoEnrichRuns[0].errorCode,'profile-unavailable');
 assert.equal(state.vaultIngests.length,1,'la bóveda corre aunque Hermes no esté');
 assert.equal((await req(`/cases/${caseId}`)).status,200,'el expediente queda usable');
 // Retoma autorizada (mismo creador): NO re-dispara. Otro actor sin grant se prueba en v4-discovery-azure-http.
 const retoma=await req('/cases/import-azure',{method:'POST',who:'dev',body:{clientRequestId:randomUUID(),workItemId:902}});
 assert.equal(retoma.status,200,JSON.stringify(retoma.body));assert.equal(retoma.body.case.id,caseId);
 await new Promise(r=>setTimeout(r,50));
 assert.equal((await stored(caseId)).autoEnrichRuns.length,1,'una retoma no vuelve a disparar');
 // azure-refresh re-analiza la bóveda sin duplicar ni crear corridas nuevas de enriquecimiento.
 state=await stored(caseId);
 const refreshed=await req(`/cases/${caseId}/azure-refresh`,{method:'POST',who:'dev',body:{clientRequestId:randomUUID(),expectedRevision:state.revision}});
 assert.equal(refreshed.status,200,JSON.stringify(refreshed.body));
 for(let i=0;i<400;i++){state=await stored(caseId);if(state.vaultIngests.length>=2)break;await new Promise(r=>setTimeout(r,5));}
 assert.equal(state.vaultIngests.length,2,'el refresh vuelve a revisar adjuntos');
 assert.equal(state.autoEnrichRuns.length,1,'el refresh no crea otra corrida automática');
});
