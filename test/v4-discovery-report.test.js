import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm,readFile,mkdir,writeFile} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {randomUUID,createHash} from 'node:crypto';
import {CaseStore} from '../src/onboarding-v4/store.js';
import {createCase,hash} from '../src/onboarding-v4/model.js';
import {KnowledgeCatalog} from '../src/onboarding-v4/knowledge-catalog.js';
import {TeamDirectory} from '../src/onboarding-v4/team-directory.js';
import {EcosystemService} from '../src/onboarding-v4/ecosystem-service.js';
import {DiscoveryReportService} from '../src/onboarding-v4/discovery-report.js';
import {createV4Server} from '../src/onboarding-v4/server.js';
import {users as baseUsers,actor} from '../test-support/v4-fixture.js';
import {syntheticAnalysis,sectionResponses,caseWithAzure,readEmbeddedData} from '../test-support/v4-discovery-fixture.js';

// Feature 2026-12-03-v4-reporte-descubrimiento — agente Hermes que genera y publica el
// Reporte de descubrimiento en /dashboard/enrich/<id azure>/ tras la sesión corporativa.
const users=baseUsers.map(u=>({...u,token:`synthetic-discovery-${u.id}-token-2026`}));
const detailStages={'business-context':['inputs','facts','risks','lane'],'quality-security':['non-functional','security'],'implementation-handoff':['data-contracts','test-strategy','documentation','estimate']};
const method={metadata:()=>({schema:'ecosystem.methodology.v1',version:1,repository:'https://example.test/method',revision:'a'.repeat(40),bundleHash:'b'.repeat(64),resourceHashes:{}}),stageInstructions:s=>'Metodología sintética para '+s,storySectionDefinitions:()=>Object.entries(detailStages).flatMap(([stage,ids])=>ids.map(id=>({id,title:'Sección '+id,stage,fields:[]})))};
const directory={schema:'onboarding.v4.team-directory.v1',revision:1,areas:[{id:'qa',name:'QA'},{id:'product',name:'Producto'}],memberships:[{actorId:'ba',areaIds:['product'],primaryAreaId:'product'},{actorId:'qa',areaIds:['qa'],primaryAreaId:'qa'}]};

function generated(payload){
 if(payload.intent==='ask'){
  const prompt=JSON.parse(payload.text);
  const section=sectionResponses[prompt.seccion];
  assert.ok(section,'sección de análisis conocida: '+prompt.seccion);
  // Contrato real del worker: la salida se corta en 2000 tokens; cada sección debe caber.
  assert.ok(JSON.stringify(section).length<=7000,'sección compacta: '+prompt.seccion);
  assert.ok(JSON.stringify(prompt).length<=2600,'prompt acotado: '+prompt.seccion);
  return {text:JSON.stringify(section),operations:[],citations:[payload.context.sources[0].id],toolTrace:[{status:'executed',sourceIds:payload.context.sources.map(s=>s.id)}],profile:{profileId:'onboarding-v4',profileRevision:'synthetic-native'},coverage:payload.context.coverage};
 }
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
 // Paridad con la plantilla de enrich/sfa: dashboard interactivo de pestañas con DATA embebido.
 assert.ok(html.includes('id="tabs"'),'navegación de pestañas de la plantilla');
 assert.ok(html.includes('Documento de requerimientos'),'pestaña del documento de requerimientos');
 assert.ok(html.includes('<title>Reporte de descubrimiento — Exhibición de productos'),'título renderizado');
 const data=readEmbeddedData(html);
 assert.ok(data.story.summary.includes('Resumen ejecutivo sintético'),'la redacción de Hermes entra al reporte');
 assert.equal(data.story.ac[0]['Estado PO'],'Propuesto IA','criterios marcados como propuesta, no aprobación');
 assert.equal(data.story.esc[0].ID,'ESC-01','escenarios de prueba propuestos');
 assert.ok(data.story.ds.length&&data.story.nfr.length&&data.story.risks.length,'datos de prueba, NFR y riesgos');
 assert.ok(data.story.epics.length&&data.story.roles.length&&data.story.integrations.length,'épicas, roles e integraciones');
 assert.ok(data.story.questions.some(q=>q['Pregunta o supuesto'].includes('¿Qué pasa cuando no hay existencias?')),'preguntas abiertas visibles');
 assert.ok(data.wbs.some(w=>w.leaf&&Number(w.hours)>0),'desglose propuesto con horas');
 assert.ok(data.phases.length&&data.tdd.length,'fases y pares TDD propuestos');
 assert.ok(data.sources.some(s=>/3675/.test(s)),'inventario de fuentes del requerimiento');
 assert.ok(data.cps.length>=3,'ruta del descubrimiento visible');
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
 const data=readEmbeddedData(html);
 assert.ok(/pendiente/i.test(data.story.summary),'resumen marcado pendiente');
 // Sin Hermes la página sale igual con lo que el caso sí tiene (base del expediente).
 assert.ok(data.story.ac.length>=1,'criterios base del caso presentes');
 assert.deepEqual(data.wbs,[],'sin plan inventado cuando no hubo análisis');
});

test('discovery_data_composes_every_field_the_template_needs',async()=>{
 const {composeDiscoveryData,renderDiscoveryPage}=await import('../src/onboarding-v4/discovery-data.js');
 const state=caseWithAzure();
 state.functional.criteria=[{id:'AC-1',text:'Exhibir productos con existencia.',expectedOutcome:'Catálogo visible.',sourceRefs:[]}];
 state.functional.questions=[{id:'Q-1',text:'¿Qué pasa sin existencias?',blocking:true,answer:''}];
 state.functional.businessRules=['Solo productos con existencia'];
 const data=composeDiscoveryData(state,{analysis:{}});
 const S=data.story;
 for(const k of ['id','title','lane','readiness','solicitante','po','fecha','design','summary','statement','role'])assert.equal(typeof S[k],'string',k);
 for(const k of ['epics','excluded','integrations','roles','rules','nfr','risks','ac','esc','ds','coverage','tests','questions','designScreens','revisions'])assert.ok(Array.isArray(S[k]),'story.'+k);
 assert.ok(Array.isArray(S.flow.main)&&Array.isArray(S.flow.alt),'flow');
 assert.ok(S.questionAreas&&typeof S.questionAreas==='object','questionAreas');
 for(const k of ['wbs','cps','tdd','todo','sources'])assert.ok(Array.isArray(data[k]),k);
 assert.ok(Array.isArray(data.fase6.planning)&&Array.isArray(data.fase6.gate)&&typeof data.fase6.status==='string','fase6');
 assert.ok(data.areas&&data.phaseNames&&data.texts&&data.doc&&data.next,'objetos de la plantilla');
 assert.equal(data.verify.ran,false);
 assert.equal(data.board,null);assert.equal(data.docVersions,null);assert.equal(data.v4Case,null);
 assert.ok(data.cps.length>=3&&data.cps.every(c=>Array.isArray(c.gate)),'ruta con gates');
 assert.ok(data.next.items.some(i=>/dev\.azure\.com/.test(i.href||'')),'link al work item de Azure');
 // El funcional del caso llega a la base aunque no haya análisis de Hermes.
 assert.ok(S.ac.some(a=>a['Criterio (Dado / Cuando / Entonces)'].includes('Exhibir productos con existencia')),'base de criterios del caso');
 assert.ok(S.rules.some(r=>r.Regla.includes('Solo productos con existencia')),'reglas base del caso');
 assert.ok(S.questions.some(q=>q.Bloquea==='Sí'&&q.Estado==='Abierta'),'preguntas base del caso');
 // Render: inyección segura — un solo </script> (el de la plantilla) aunque los datos lo traigan.
 state.functional.need='Cierra </script><script>alert(1)</script> la etiqueta.';
 const html=renderDiscoveryPage(composeDiscoveryData(state,{analysis:{}}));
 assert.equal(html.split('</script>').length-1,1,'solo el cierre de script de la plantilla');
 assert.ok(html.includes('__TITLE__')===false&&html.includes('__DOC_HEADER__')===false&&html.includes('__DOC_VERSION__')===false,'placeholders resueltos');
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
 // La plantilla interactiva necesita su script inline; todo lo demás sigue cerrado.
 assert.ok((ok.headers.get('content-security-policy')||'').includes("script-src 'unsafe-inline'"),'CSP permite el script de la plantilla');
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

// ---------------------------------------------------------------------------------------------
// Feature 2026-12-04-v4-reporte-cliente-y-progreso: tablero de responsables en el reporte
// publicado (REQ-01) y link externo para el cliente (REQ-03, ADR-013).
// ---------------------------------------------------------------------------------------------

test('published_report_writes_case_board_manifest_and_enables_board',async t=>{
 const f=await fixture(t);
 await f.runEnrichment();
 await f.reports.generate(f.id,actor('ba'),{clientRequestId:randomUUID()});
 const entry=await f.finishReport();
 assert.equal(entry.status,'published');
 const manifest=JSON.parse(await readFile(path.join(f.dataDir,'assignment-boards','manifests','azure-3675.json'),'utf8'));
 assert.equal(manifest.schema,'onboarding.v4.assignment-board-manifest.v1');
 assert.equal(manifest.boardId,'azure-3675');
 const item=key=>manifest.items.find(i=>i.key===key);
 assert.equal(item('question:Q-01')?.area,'QA','pregunta con su área del análisis');
 assert.equal(item('task:1.1')?.area,'AN','subtarea hoja del WBS');
 assert.equal(item('task:1'),undefined,'solo subtareas hoja');
 assert.equal(manifest.areas.find(a=>a.code==='AN').teamAreaId,'mobile','mapa de áreas de Equipo como en SFA');
 assert.doesNotMatch(JSON.stringify(manifest),/@|actorId|owner/,'el manifiesto no lleva personas');
 const data=readEmbeddedData(await readFile(path.join(f.dataDir,'published-reports','3675','index.html'),'utf8'));
 assert.deepEqual(data.board,{id:'azure-3675',api:'/dashboard/onboarding-v4/api/assignment-boards/azure-3675'});
 // El tablero existente lo acepta; sin acceso propio usa la lista por defecto (privada).
 const {AssignmentBoards}=await import('../src/onboarding-v4/assignment-boards.js');
 const boards=new AssignmentBoards({dataDir:f.dataDir,teamDirectory:new TeamDirectory({directory}),users});
 assert.equal((await boards.view('azure-3675',actor('ba'))).canAssign,false,'sin lista: solo lectura');
 await mkdir(path.join(f.dataDir,'assignment-boards','access'),{recursive:true});
 await writeFile(path.join(f.dataDir,'assignment-boards','access','_default.json'),JSON.stringify({schema:'onboarding.v4.assignment-board-access.v1',boardId:'_default',assigners:['ba']}));
 const view=await boards.view('azure-3675',actor('ba'));
 assert.equal(view.canAssign,true,'la lista por defecto aplica a los tableros por reporte');
 assert.ok(view.items.some(i=>i.key==='task:1.1'));
 assert.equal((await boards.view('azure-3675',actor('qa'))).canAssign,false);
});

/** Servidor con un reporte publicado para el caso 4201 y la lista para compartir indicada. */
async function publishedServer(t,{sharers=['ba']}={}){
 const dataDir=await mkdtemp(path.join(os.tmpdir(),'v4-share-'));
 if(sharers){await mkdir(path.join(dataDir,'discovery-shares'),{recursive:true});await writeFile(path.join(dataDir,'discovery-shares','access.json'),JSON.stringify({schema:'onboarding.v4.discovery-share-access.v1',sharers}));}
 const profile={available:async()=>({available:true,capabilities:{diagnose:true}}),generate:async p=>generated(p)};
 const server=createV4Server({dataDir,users,authMode:'local-review',chatProfile:profile,teamDirectory:directory});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const origin=`http://127.0.0.1:${server.address().port}`,base=origin+'/dashboard/onboarding-v4/api';
 t.after(async()=>{server.closeAllConnections();await new Promise(r=>server.close(r));await rm(dataDir,{recursive:true,force:true});});
 const cookies={};
 const login=async who=>{if(!cookies[who]){const r=await fetch(base+'/login',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify({token:users.find(u=>u.id===who).token})});cookies[who]=r.headers.get('set-cookie').split(';')[0];}return cookies[who];};
 const req=async(route,{method='GET',body,who='ba'}={})=>{
  const headers={origin,'content-type':'application/json',...(who?{cookie:await login(who)}:{})};
  const response=await fetch(base+route,{method,headers,...(body?{body:JSON.stringify(body)}:{})});
  return {status:response.status,body:await response.json().catch(()=>null)};
 };
 const state=caseWithAzure();
 const store=new CaseStore({dataDir});await store.write(state);
 const publish=async()=>{
  const started=await req(`/cases/${state.id}/discovery-report`,{method:'POST',body:{clientRequestId:randomUUID()}});
  assert.equal(started.status,202,JSON.stringify(started.body));
  for(let i=0;i<400;i++){const p=await req(`/cases/${state.id}/discovery-report`);if(!['queued','running'].includes(p.body.report?.status)){assert.equal(p.body.report.status,'published');return p.body.report;}await new Promise(r=>setTimeout(r,5));}
  throw Error('report did not publish');
 };
 return {dataDir,origin,base,req,login,id:state.id,store,publish};
}

test('share_link_serves_frozen_client_copy_without_internal_data',async t=>{
 const s=await publishedServer(t);
 await s.publish();
 // La página interna puede consultar el tablero (connect-src 'self').
 const internal=await fetch(s.origin+'/dashboard/enrich/3675/',{headers:{cookie:await s.login('ba')}});
 assert.match(internal.headers.get('content-security-policy')||'',/connect-src 'self'/);
 const created=await s.req(`/cases/${s.id}/discovery-shares`,{method:'POST',body:{clientRequestId:randomUUID(),days:14}});
 assert.equal(created.status,201,JSON.stringify(created.body));
 const {share,url}=created.body;
 assert.match(url,/^\/dashboard\/onboarding-v4\/compartido\/[A-Za-z0-9_-]{43}$/);
 const token=url.split('/').pop();
 const days=(Date.parse(share.expiresAt)-Date.parse(share.createdAt))/86400000;
 assert.equal(days,14);
 assert.equal(share.status,'active');
 // El servidor guarda solo el hash del token.
 const stored=await readFile(path.join(s.dataDir,'discovery-shares','shares.json'),'utf8');
 assert.ok(!stored.includes(token),'el token no se guarda en claro');
 assert.ok(stored.includes(createHash('sha256').update(token).digest('hex')),'se guarda su SHA-256');
 // El cliente abre sin sesión.
 const page=await fetch(s.origin+url);
 assert.equal(page.status,200);
 assert.equal(page.headers.get('cache-control'),'no-store');
 assert.match(page.headers.get('x-robots-tag')||'',/noindex/);
 assert.equal(page.headers.get('referrer-policy'),'no-referrer');
 const csp=page.headers.get('content-security-policy')||'';
 assert.match(csp,/default-src 'none'/);assert.doesNotMatch(csp,/connect-src/,'sin red en la vista del cliente');
 const html=await page.text(),data=readEmbeddedData(html);
 assert.ok(data.client?.expiresAt,'banda de versión para el cliente');
 assert.equal(data.board,null);assert.equal(data.next,null);assert.equal(data.v4Case,null);
 assert.deepEqual(data.story.questions,[],'sin bloqueantes internos');
 assert.deepEqual(data.story.rules,[],'sin reglas, roles ni riesgos');assert.deepEqual(data.story.risks,[]);assert.deepEqual(data.story.roles,[]);
 assert.ok(data.wbs.length&&data.wbs.every(w=>w.hours===''),'WBS sin horas');
 assert.ok(data.fase6.planning.every(p=>!p['Horas totales (suma manual)']),'planeación sin horas');
 assert.equal(data.story.solicitante,'MobilityApps');
 assert.doesNotMatch(html,/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}|onboarding-v4\/#case|dev\.azure\.com|Caso Onboarding V4|Analista sintético/,'sin correos, enlaces internos ni nombres de personas');
 assert.doesNotMatch(JSON.stringify(data),/@/,'el DATA del cliente no lleva @');
 assert.ok(data.story.ac.length&&data.phases.length,'criterios y fases para el cliente');
 // Versión congelada: regenerar el reporte no cambia el link.
 await s.store.serial(async()=>{const c=await s.store.read(s.id);c.functional.title='Título cambiado después de compartir';c.revision++;await s.store.write(c);});
 await s.publish();
 const again=await (await fetch(s.origin+url)).text();
 assert.equal(again,html,'la copia del cliente no cambia');
 // Lista sin token ni hash, con accesos.
 const listed=await s.req(`/cases/${s.id}/discovery-shares`);
 assert.equal(listed.status,200);
 assert.equal(listed.body.canShare,true);
 assert.equal(listed.body.shares.length,1);
 assert.equal(listed.body.shares[0].accessCount,2);
 assert.doesNotMatch(JSON.stringify(listed.body),new RegExp(token+'|tokenHash|@'));
 // El caso registra la creación en su auditoría.
 assert.ok((await s.store.read(s.id)).audit.some(a=>a.type==='discovery-share.created'));
});

test('expired_revoked_or_tampered_share_returns_generic_page',async t=>{
 const s=await publishedServer(t);
 await s.publish();
 const make=async days=>(await s.req(`/cases/${s.id}/discovery-shares`,{method:'POST',body:{clientRequestId:randomUUID(),days}})).body;
 const revoked=await make(14);
 const r=await s.req(`/cases/${s.id}/discovery-shares/${revoked.share.id}/revoke`,{method:'POST',body:{clientRequestId:randomUUID()}});
 assert.equal(r.status,200);assert.equal(r.body.share.status,'revoked');
 const gone=await fetch(s.origin+revoked.url);
 assert.equal(gone.status,410);
 const genericGone=await gone.text();
 assert.match(genericGone,/Este enlace ya no está disponible/);
 assert.doesNotMatch(genericGone,/Exhibición|3675/,'sin datos del caso');
 // Vencido: se envejece el registro en disco.
 const old=await make(1);
 const file=path.join(s.dataDir,'discovery-shares','shares.json'),doc=JSON.parse(await readFile(file,'utf8'));
 doc.shares.find(x=>x.id===old.share.id).expiresAt=new Date(Date.now()-60000).toISOString();
 await writeFile(file,JSON.stringify(doc));
 const expired=await fetch(s.origin+old.url);
 assert.equal(expired.status,410);
 assert.equal(await expired.text(),genericGone,'misma página para vencido y revocado');
 // Alterado o con formato inválido: 404 con la misma página.
 const live=await make(14),token=live.url.split('/').pop(),tampered=(token[0]==='A'?'B':'A')+token.slice(1);
 const t404=await fetch(s.origin+'/dashboard/onboarding-v4/compartido/'+tampered);
 assert.equal(t404.status,404);
 assert.match(await t404.text(),/Este enlace ya no está disponible/);
 assert.equal((await fetch(s.origin+'/dashboard/onboarding-v4/compartido/%2e%2e%2fapi%2fcases')).status,404);
 assert.equal((await fetch(s.origin+'/dashboard/onboarding-v4/compartido/corto')).status,404);
 // Caso borrado: el link deja de funcionar.
 await s.store.serial(async()=>{const c=await s.store.read(s.id);await s.store.remove(c);});
 assert.equal(await s.store.read(s.id),null);
 assert.equal((await fetch(s.origin+live.url)).status,410);
});

test('sharing_requires_allowlist_session_and_published_report',async t=>{
 const s=await publishedServer(t);
 // Sin reporte publicado: 409.
 const early=await s.req(`/cases/${s.id}/discovery-shares`,{method:'POST',body:{clientRequestId:randomUUID(),days:14}});
 assert.equal(early.status,409);
 await s.publish();
 // Fuera de la lista: 403 para crear y revocar; puede ver la lista.
 const denied=await s.req(`/cases/${s.id}/discovery-shares`,{method:'POST',body:{clientRequestId:randomUUID(),days:14},who:'qa'});
 assert.equal(denied.status,403);
 const seen=await s.req(`/cases/${s.id}/discovery-shares`,{who:'qa'});
 assert.equal(seen.status,200);assert.equal(seen.body.canShare,false);
 const created=await s.req(`/cases/${s.id}/discovery-shares`,{method:'POST',body:{clientRequestId:randomUUID(),days:14}});
 assert.equal((await s.req(`/cases/${s.id}/discovery-shares/${created.body.share.id}/revoke`,{method:'POST',body:{clientRequestId:randomUUID()},who:'qa'})).status,403);
 // Sin sesión: 401.
 assert.equal((await fetch(`${s.base}/cases/${s.id}/discovery-shares`)).status,401);
 // Días fuera de rango: 400.
 for(const days of [0,91,'14',1.5])assert.equal((await s.req(`/cases/${s.id}/discovery-shares`,{method:'POST',body:{clientRequestId:randomUUID(),days}})).status,400,String(days));
 // Reintento idempotente: no crea otro link ni repite el token.
 const id=randomUUID();
 const first=await s.req(`/cases/${s.id}/discovery-shares`,{method:'POST',body:{clientRequestId:id,days:7}});
 const replay=await s.req(`/cases/${s.id}/discovery-shares`,{method:'POST',body:{clientRequestId:id,days:7}});
 assert.equal(first.status,201);assert.equal(replay.status,200);
 assert.equal(replay.body.url,null);assert.equal(replay.body.share.id,first.body.share.id);
 assert.equal((await s.req(`/cases/${s.id}/discovery-shares`)).body.shares.length,2);
 // Sin lista configurada no comparte quien no es admin ni coordinador; los coordinadores sí
 // (feature 2026-12-04-v4-accesos-reportes, decisión D-02 aprobada por el PO; ver D-07).
 const none=await publishedServer(t,{sharers:null});
 await none.publish();
 assert.equal((await none.req(`/cases/${none.id}/discovery-shares`,{method:'POST',body:{clientRequestId:randomUUID(),days:14},who:'qa'})).status,403);
 assert.equal((await none.req(`/cases/${none.id}/discovery-shares`,{method:'POST',body:{clientRequestId:randomUUID(),days:14}})).status,201);
});

test('share_route_is_rate_limited_per_ip',async t=>{
 const s=await publishedServer(t);
 const statuses=[];
 for(let i=0;i<31;i++)statuses.push((await fetch(s.origin+'/dashboard/onboarding-v4/compartido/'+'A'.repeat(43))).status);
 assert.deepEqual(statuses.slice(0,30),Array(30).fill(404));
 assert.equal(statuses[30],429);
});
