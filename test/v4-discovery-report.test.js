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

test('report_requires_editor_and_azure_source',async t=>{
 const f=await fixture(t);
 await assert.rejects(f.reports.generate(f.id,actor('qa'),{clientRequestId:randomUUID()}),/403|edit/i);
 const bare=createCase({id:randomUUID(),title:'Sin Azure',actor:actor('ba'),clientRequestId:randomUUID(),payloadHash:'synthetic'});
 await f.store.write(bare);
 await assert.rejects(f.reports.generate(bare.id,actor('ba'),{clientRequestId:randomUUID()}),/source-required|Azure/);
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
 // Sin fuente Azure el endpoint lo dice claro.
 const premature=await req(`/cases/${id}/discovery-report`,{method:'POST',body:{clientRequestId:randomUUID()}});
 assert.equal(premature.status,409);
 const state=await req(`/cases/${id}`);
 const snapshot={organization:'https://dev.azure.com/MobileappsAmerica',project:'agileNestCorp',root:{id:4201,rev:1,fields:{'System.TeamProject':'agileNestCorp','System.Title':'Exhibición HTTP','System.Description':'Descripción del requerimiento.'},attachments:[],relations:[]},children:[]};
 // La fuente Azure se inyecta directo al store (el import real ya está probado aparte).
 const {CaseStore}=await import('../src/onboarding-v4/store.js');
 const store=new CaseStore({dataDir});
 await store.serial(async()=>{const s=await store.read(id);s.sourceSnapshots=[{id:`AZ-4201-r1-${hash(snapshot).slice(0,12)}`,kind:'azure',version:1,sourceHash:hash(snapshot),retrievedAt:new Date().toISOString(),snapshot,sourceRefs:[]}];s.revision++;await store.write(s);});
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
 // Viewer no puede generar, sí puede consultar.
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
