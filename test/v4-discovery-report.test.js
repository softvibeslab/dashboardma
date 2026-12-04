import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm,readFile,mkdir,writeFile} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {CaseStore} from '../src/onboarding-v4/store.js';
import {createCase,hash} from '../src/onboarding-v4/model.js';
import {KnowledgeCatalog} from '../src/onboarding-v4/knowledge-catalog.js';
import {TeamDirectory} from '../src/onboarding-v4/team-directory.js';
import {EcosystemService} from '../src/onboarding-v4/ecosystem-service.js';
import {DiscoveryReportService} from '../src/onboarding-v4/discovery-report.js';
import {createV4Server} from '../src/onboarding-v4/server.js';
import {users as baseUsers,actor} from '../test-support/v4-fixture.js';

// Feature 2026-12-03-v4-reporte-descubrimiento — agente Hermes que genera y publica el
// Reporte de descubrimiento en /dashboard/enrich/<id azure>/ tras la sesión corporativa.
const users=baseUsers.map(u=>({...u,token:`synthetic-discovery-${u.id}-token-2026`}));
const detailStages={'business-context':['inputs','facts','risks','lane'],'quality-security':['non-functional','security'],'implementation-handoff':['data-contracts','test-strategy','documentation','estimate']};
const method={metadata:()=>({schema:'ecosystem.methodology.v1',version:1,repository:'https://example.test/method',revision:'a'.repeat(40),bundleHash:'b'.repeat(64),resourceHashes:{}}),stageInstructions:s=>'Metodología sintética para '+s,storySectionDefinitions:()=>Object.entries(detailStages).flatMap(([stage,ids])=>ids.map(id=>({id,title:'Sección '+id,stage,fields:[]})))};
const directory={schema:'onboarding.v4.team-directory.v1',revision:1,areas:[{id:'qa',name:'QA'},{id:'product',name:'Producto'}],memberships:[{actorId:'ba',areaIds:['product'],primaryAreaId:'product'},{actorId:'qa',areaIds:['qa'],primaryAreaId:'qa'}]};

function generated(payload){
 if(payload.intent==='ask')return {text:'Resumen ejecutivo sintético: la exhibición de productos ordena el catálogo del promotor.',operations:[],citations:[payload.context.sources[0].id],toolTrace:[{status:'executed',sourceIds:payload.context.sources.map(s=>s.id)}],profile:{profileId:'onboarding-v4',profileRevision:'synthetic-native'},coverage:payload.context.coverage};
 const prompt=JSON.parse(payload.documentary?.prompt||payload.diagnosis?.prompt||payload.text),stage=prompt.stage,ref=payload.context.sources[0].id,operations=[];
 const op=(field,value,extra={})=>operations.push({op:'set',field,value,evidenceRefs:[ref],explanation:'Propuesta sintética sustentada.',...extra});
 if(stage==='functional-overview'){op('title','Exhibición de productos enriquecida');op('initiative','Piloto retail');op('need','Exhibir productos del catálogo con existencias.');}
 if(stage==='scope')for(const field of ['inScope','outOfScope','actors','processSteps'])op(field,['Elemento propuesto de '+field]);
 if(stage==='rules')for(const field of ['businessRules','preconditions','dependencies','wireframes'])op(field,['Referencia propuesta de '+field]);
 if(stage==='acceptance'){
  op('criteria',{text:'Filtrar catálogo por existencia.',expectedOutcome:'Se listan productos disponibles.',sourceRefs:[]},{key:'criterion-main',op:'append'});
  op('scenarios',{criterionRef:{operationId:'criterion-main'},preconditions:'Existe producto EXH-001.',steps:['Filtrar por disponibilidad.'],expectedResult:'EXH-001 visible.',testData:'Simulado IA: EXH-001.'},{op:'append'});
 }
 const base={toolTrace:[{status:'executed',sourceIds:payload.context.sources.map(s=>s.id)}],profile:{profileId:'onboarding-v4',profileRevision:'synthetic-native'},coverage:payload.context.coverage};
 if(payload.intent==='documentary')return {...base,documentaryOutput:{sections:(detailStages[stage]||[]).map(id=>({id,title:'Sección '+id,text:'Detalle sintético de '+id,sourceRefs:[ref],basis:'supported'}))}};
 if(payload.intent==='diagnose')return {...base,diagnosisOutput:{status:'needs-answers',summary:'Falta definir el flujo sin existencias.',findings:[{kind:'gap',text:'Confirmar comportamiento sin existencias.',sourceRefs:[]}],questions:[{text:'¿Qué pasa cuando no hay existencias?',reason:'Define el escenario vacío.',areaId:'qa',blocking:true,suggestedAnswer:{text:'',basis:'unknown',sourceRefs:[]},sourceRefs:[ref]}]}};
 return {...base,text:'Propuesta sintética '+stage,operations,citations:[ref]};
}

function caseWithAzure(){
 const snapshot={organization:'https://dev.azure.com/MobileappsAmerica',project:'agileNestCorp',root:{id:3675,rev:2,fields:{'System.TeamProject':'agileNestCorp','System.Title':'Exhibición de productos','System.Description':'Como promotor quiero exhibir productos del catálogo con existencias visibles para decidir el acomodo.'},comments:{items:[{id:1,version:1,text:'El acomodo cambia por temporada.'}]},attachments:[],relations:[]},children:[]};
 const state=createCase({id:randomUUID(),title:'Exhibición de productos',actor:actor('ba'),clientRequestId:randomUUID(),payloadHash:'synthetic'});
 state.functional.title='Exhibición de productos';state.functional.need='Exhibir productos del catálogo.';
 state.sourceSnapshots=[{id:`AZ-3675-r2-${hash(snapshot).slice(0,12)}`,kind:'azure',version:1,sourceHash:hash(snapshot),retrievedAt:new Date().toISOString(),snapshot,sourceRefs:[]}];
 return state;
}

async function fixture(t,{profileAvailable=true}={}){
 const dataDir=await mkdtemp(path.join(os.tmpdir(),'v4-discovery-')),store=new CaseStore({dataDir}),catalog=new KnowledgeCatalog();
 const state=caseWithAzure();await store.write(state);
 const availability={value:profileAvailable};
 const profile={available:async()=>({available:availability.value,capabilities:{diagnose:true}}),generate:async p=>{if(!availability.value)throw Object.assign(Error('El perfil Hermes no está disponible.'),{code:'profile-unavailable',status:503});return generated(p);}};
 const ecosystem=new EcosystemService({caseStore:store,catalog,profile,users,teamDirectory:new TeamDirectory({directory}),methodology:method,view:async(s,a)=>({case:s,actor:a})});
 await ecosystem.ready;
 const reports=new DiscoveryReportService({store,users,catalog,profile,publishRoot:path.join(dataDir,'published-reports')});
 t.after(async()=>{await Promise.allSettled([...ecosystem.running.values()]);await reports.drain?.();await rm(dataDir,{recursive:true,force:true});});
 const read=()=>store.read(state.id);
 const runEnrichment=async()=>{
  const s=await read();
  const started=await ecosystem.start(state.id,actor('ba'),{expectedRevision:s.revision,clientRequestId:randomUUID(),allowPartial:true});
  for(let i=0;i<400;i++){const c=await read(),job=c.ecosystem.jobs.find(j=>j.id===started.job.id);if(job&&!['queued','running'].includes(job.status)){assert.equal(job.status,'completed',JSON.stringify(job.error));return job;}await new Promise(r=>setTimeout(r,5));}
  throw Error('enrichment did not finish');
 };
 const finishReport=async()=>{for(let i=0;i<400;i++){const s=await read(),entry=(s.discoveryReports||[]).at(-1);if(entry&&!['queued','running'].includes(entry.status))return entry;await new Promise(r=>setTimeout(r,5));}throw Error('report did not finish');};
 return {id:state.id,dataDir,store,read,reports,runEnrichment,finishReport,availability};
}

test('discovery_report_generates_publishes_and_records_visible_stages',async t=>{
 const f=await fixture(t);
 await f.runEnrichment();
 const started=await f.reports.generate(f.id,actor('ba'),{clientRequestId:randomUUID()});
 assert.equal(started.replay,false);
 const entry=await f.finishReport();
 assert.equal(entry.status,'published',JSON.stringify(entry));
 assert.equal(entry.azureId,3675);
 assert.equal(entry.url,'/dashboard/enrich/3675/');
 // Avisa lo que está haciendo: etapas con nombre y estado, todas completadas.
 assert.deepEqual(entry.stages.map(s=>s.id),['recolectar','redactar','renderizar','publicar']);
 for(const stage of entry.stages)assert.equal(stage.status,'completed',stage.id);
 const html=await readFile(path.join(f.dataDir,'published-reports','3675','index.html'),'utf8');
 assert.ok(html.startsWith('<!doctype html'),'HTML autocontenido');
 assert.ok(html.includes('Resumen ejecutivo'),'resumen ejecutivo presente');
 assert.ok(html.includes('Resumen ejecutivo sintético'),'la redacción de Hermes entra al reporte');
 assert.ok(html.includes('Propuesto IA'),'el contenido propuesto queda marcado, no aprobado');
 assert.ok(html.includes('Filtrar catálogo por existencia.'),'criterios propuestos del ecosistema');
 assert.ok(html.includes('¿Qué pasa cuando no hay existencias?'),'preguntas abiertas visibles');
 assert.ok(html.includes('Fuentes'),'inventario de fuentes');
 assert.ok(!html.includes('<script'),'sin scripts');
 // Idempotencia: el mismo clientRequestId no duplica ni re-publica.
 const replay=await f.reports.generate(f.id,actor('ba'),{clientRequestId:started.report.requestId});
 assert.equal(replay.replay,true);
 assert.equal((await f.read()).discoveryReports.length,1);
});

test('discovery_report_publishes_with_pending_summary_when_hermes_down',async t=>{
 const f=await fixture(t);
 await f.runEnrichment();
 f.availability.value=false;
 await f.reports.generate(f.id,actor('ba'),{clientRequestId:randomUUID()});
 const entry=await f.finishReport();
 assert.equal(entry.status,'published','el reporte no depende de Hermes para publicarse');
 const redactar=entry.stages.find(s=>s.id==='redactar');
 assert.equal(redactar.status,'skipped');
 assert.equal(redactar.reason,'profile-unavailable');
 const html=await readFile(path.join(f.dataDir,'published-reports','3675','index.html'),'utf8');
 assert.ok(/Resumen ejecutivo[\s\S]{0,400}pendiente/i.test(html),'resumen marcado pendiente');
});

test('report_requires_editor_and_supports_discovery_without_azure',async t=>{
 const f=await fixture(t);
 await assert.rejects(f.reports.generate(f.id,actor('qa'),{clientRequestId:randomUUID()}),/403|edit/i);
 const bare=createCase({id:randomUUID(),title:'Sin Azure',actor:actor('ba'),clientRequestId:randomUUID(),payloadHash:'synthetic'});
 await f.store.write(bare);
 // CP2 meeting-contributions R1 explicitly removes the Azure prerequisite.
 const started=await f.reports.generate(bare.id,actor('ba'),{clientRequestId:randomUUID()});
 assert.equal(started.report.azureId,null);await f.reports.drain();
 assert.equal((await f.store.read(bare.id)).discoveryReports[0].status,'published');
});

test('published_report_is_served_behind_session_with_exact_ids',async t=>{
 const dataDir=await mkdtemp(path.join(os.tmpdir(),'v4-discovery-http-'));
 const server=createV4Server({dataDir,users,authMode:'local-review'});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const origin=`http://127.0.0.1:${server.address().port}`;
 t.after(async()=>{server.closeAllConnections();await new Promise(r=>server.close(r));await rm(dataDir,{recursive:true,force:true});});
 await mkdir(path.join(dataDir,'published-reports','3675'),{recursive:true});
 await writeFile(path.join(dataDir,'published-reports','3675','index.html'),'<!doctype html><title>Reporte sintético 3675</title>');
 const login=await fetch(origin+'/dashboard/onboarding-v4/api/login',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify({token:users.find(u=>u.id==='ba').token})});
 const cookie=login.headers.get('set-cookie').split(';')[0];
 // Sin sesión no hay reporte: los datos del cliente nunca quedan públicos.
 assert.equal((await fetch(origin+'/dashboard/enrich/3675/')).status,401);
 // CP2 R1: a legacy file must resolve to an authorized case; an orphan is not public.
 assert.equal((await fetch(origin+'/dashboard/enrich/3675/',{headers:{cookie}})).status,404);
 await new CaseStore({dataDir}).write(caseWithAzure());
 const ok=await fetch(origin+'/dashboard/enrich/3675/',{headers:{cookie}});
 assert.equal(ok.status,200);
 assert.ok((ok.headers.get('content-type')||'').startsWith('text/html'));
 assert.ok((await ok.text()).includes('Reporte sintético 3675'));
 // Solo ids numéricos exactos y publicados; nada de recorrer el disco.
 assert.equal((await fetch(origin+'/dashboard/enrich/9999/',{headers:{cookie}})).status,404);
 assert.equal((await fetch(origin+'/dashboard/enrich/3675/../secreto',{headers:{cookie}})).status,404);
 assert.equal((await fetch(origin+'/dashboard/enrich/sfa/',{headers:{cookie}})).status,404);
});

test('http_flow_starts_report_shows_progress_and_auto_runs_after_enrichment',async t=>{
 const dataDir=await mkdtemp(path.join(os.tmpdir(),'v4-discovery-flow-'));
 const profile={available:async()=>({available:true,capabilities:{diagnose:true}}),generate:async p=>generated(p)};
 const server=createV4Server({dataDir,users,authMode:'local-review',chatProfile:profile,teamDirectory:directory});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const origin=`http://127.0.0.1:${server.address().port}`,base=origin+'/dashboard/onboarding-v4/api';
 t.after(async()=>{server.closeAllConnections();await new Promise(r=>server.close(r));await rm(dataDir,{recursive:true,force:true});});
 const cookies={};
 const req=async(route,{method='GET',body,who='ba'}={})=>{
  if(!cookies[who]){const r=await fetch(base+'/login',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify({token:users.find(u=>u.id===who).token})});cookies[who]=r.headers.get('set-cookie').split(';')[0];}
  const response=await fetch(base+route,{method,headers:{origin,'content-type':'application/json',cookie:cookies[who]},...(body?{body:JSON.stringify(body)}:{})});
  return {status:response.status,body:await response.json().catch(()=>null)};
 };
 const created=await req('/cases',{method:'POST',body:{clientRequestId:randomUUID(),title:'Exhibición HTTP'}});
 assert.equal(created.status,201);
 const id=created.body.case.id;
 // CP2 R1: a document-only case can publish before being linked to Azure.
 const premature=await req(`/cases/${id}/discovery-report`,{method:'POST',body:{clientRequestId:randomUUID()}});
 assert.equal(premature.status,202);
 for(let i=0;i<400;i++){const p=await req(`/cases/${id}/discovery-report`);if(p.body.report?.status!=='running')break;await new Promise(r=>setTimeout(r,5));}
 const state=await req(`/cases/${id}`);
 const snapshot={organization:'https://dev.azure.com/MobileappsAmerica',project:'agileNestCorp',root:{id:4201,rev:1,fields:{'System.TeamProject':'agileNestCorp','System.Title':'Exhibición HTTP','System.Description':'Descripción del requerimiento.'},attachments:[],relations:[]},children:[]};
 // La fuente Azure se inyecta directo al store (el import real ya está probado aparte).
 const {CaseStore}=await import('../src/onboarding-v4/store.js');
 const store=new CaseStore({dataDir});
 await store.serial(async()=>{const s=await store.read(id);s.sourceSnapshots=[{id:`AZ-4201-r1-${hash(snapshot).slice(0,12)}`,kind:'azure',version:1,sourceHash:hash(snapshot),retrievedAt:new Date().toISOString(),snapshot,sourceRefs:[]}];s.assignments.functionalApproverId='qa';s.revision++;await store.write(s);});
 const started=await req(`/cases/${id}/discovery-report`,{method:'POST',body:{clientRequestId:randomUUID()}});
 assert.equal(started.status,202,JSON.stringify(started.body));
 assert.equal(started.body.report.status,'running');
 let progress;
 for(let i=0;i<400;i++){progress=await req(`/cases/${id}/discovery-report`);if(!['queued','running'].includes(progress.body.report?.status))break;await new Promise(r=>setTimeout(r,5));}
 assert.equal(progress.body.report.status,'published',JSON.stringify(progress.body));
 assert.equal(progress.body.report.url,'/dashboard/enrich/4201/');
 assert.ok(progress.body.report.stages.every(s=>['completed','skipped'].includes(s.status)));
 // El popup usa esta URL: servida tras sesión en este mismo server.
 const page=await fetch(origin+'/dashboard/enrich/4201/',{headers:{cookie:cookies.ba}});
 assert.equal(page.status,200);
 // Explicitly assigned viewer cannot generate, but can read this case.
 const denied=await req(`/cases/${id}/discovery-report`,{method:'POST',body:{clientRequestId:randomUUID()},who:'qa'});
 assert.equal(denied.status,403);
 const seen=await req(`/cases/${id}/discovery-report`,{who:'qa'});
 assert.equal(seen.status,200);
});

test('auto_publishes_once_after_azure_enrichment_when_toggle_is_on',async t=>{
 const f=await fixture(t);
 // El job automático real lleva cause azure-imported; lo reproducimos con la opción interna.
 const s=await f.read();
 const {EcosystemService}=await import('../src/onboarding-v4/ecosystem-service.js');
 const eco=new EcosystemService({caseStore:f.store,catalog:new KnowledgeCatalog(),profile:{available:async()=>({available:true,capabilities:{diagnose:true}}),generate:async p=>generated(p)},users,teamDirectory:new TeamDirectory({directory}),methodology:method,view:async(x,a)=>({case:x,actor:a})});
 await eco.ready;
 const job=await eco.start(f.id,actor('ba'),{expectedRevision:s.revision,clientRequestId:randomUUID(),allowPartial:true},{cause:'azure-imported'});
 for(let i=0;i<400;i++){const c=await f.read(),j=c.ecosystem.jobs.find(x=>x.id===job.job.id);if(j&&!['queued','running'].includes(j.status)){assert.equal(j.status,'completed');break;}await new Promise(r=>setTimeout(r,5));}
 const config={read:async()=>({discoveryReport:{auto:false}})};
 assert.deepEqual(await f.reports.autoAfterEnrichment(f.id,config),{status:'disabled'},'apagado por defecto: no publica');
 const enabled={read:async()=>({discoveryReport:{auto:true}})};
 const first=await f.reports.autoAfterEnrichment(f.id,enabled);
 assert.equal(first.replay,false);
 const entry=await f.finishReport();
 assert.equal(entry.status,'published');
 // Reintento del hook (otro onFinished del mismo job): no duplica.
 const again=await f.reports.autoAfterEnrichment(f.id,enabled);
 assert.equal(again.replay,true);
 assert.equal((await f.read()).discoveryReports.length,1);
});

test('enrich_config_accepts_discovery_report_toggle_with_safe_default',async t=>{
 const dataDir=await mkdtemp(path.join(os.tmpdir(),'v4-discovery-config-'));
 t.after(()=>rm(dataDir,{recursive:true,force:true}));
 const {EnrichConfigService}=await import('../src/onboarding-v4/enrich-config.js');
 const config=new EnrichConfigService({dataDir});
 const initial=await config.read();
 assert.deepEqual(initial.discoveryReport,{auto:false},'default apagado');
 const next=await config.update({...actor('ba')},{expectedRevision:initial.revision,flag:initial.flag,caps:initial.caps,presets:initial.presets,discoveryReport:{auto:true}});
 assert.deepEqual(next.discoveryReport,{auto:true});
 // Un cliente viejo que no manda el campo no lo apaga por accidente.
 const older=await config.update({...actor('ba')},{expectedRevision:next.revision,flag:next.flag,caps:next.caps,presets:next.presets});
 assert.deepEqual(older.discoveryReport,{auto:true},'el valor vigente se conserva');
});
