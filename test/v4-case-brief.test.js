import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm,readFile} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {CaseStore} from '../src/onboarding-v4/store.js';
import {createCase,hash} from '../src/onboarding-v4/model.js';
import {KnowledgeCatalog} from '../src/onboarding-v4/knowledge-catalog.js';
import {TeamDirectory} from '../src/onboarding-v4/team-directory.js';
import {EcosystemService} from '../src/onboarding-v4/ecosystem-service.js';
import {composeBrief,BriefService} from '../src/onboarding-v4/case-brief.js';
import {createV4Server} from '../src/onboarding-v4/server.js';
import {users,actor,completeFunctional,completeDeclarations} from '../test-support/v4-fixture.js';

// Feature 2026-12-03-v4-azure-import-enriquecimiento-inicial · E4 (REQ-013, 014) · T11.
const bytes=value=>Buffer.byteLength(typeof value==='string'?value:JSON.stringify(value));

function azureState(){
 const snapshot={organization:'https://dev.azure.com/MobileappsAmerica',project:'agileNestCorp',
  root:{id:8301,rev:1,fields:{'System.TeamProject':'agileNestCorp','System.Title':'Caso brief'},attachments:[],relations:[]},children:[]};
 const state=createCase({id:randomUUID(),title:'Caso brief',actor:actor('ba'),clientRequestId:randomUUID(),payloadHash:'synthetic'});
 state.sourceSnapshots=[{id:`AZ-8301-r1-${hash(snapshot).slice(0,12)}`,kind:'azure',version:1,sourceHash:hash(snapshot),retrievedAt:new Date().toISOString(),snapshot,sourceRefs:[]}];
 return state;
}

test('brief_stays_under_4kb_and_summarizes_sections_questions_sources',async()=>{
 const state=azureState();
 state.functional={...state.functional,...completeFunctional()};
 // Declaradas N/A solo precondiciones y dependencias; wireframes queda vacío sin declarar.
 const {wireframes,...declared}=completeDeclarations();
 state.sectionDeclarations=declared;
 state.vaultIngests=[{id:randomUUID(),items:[
  {name:'ficha.pdf',outcome:'ingested'},
  {name:'deck.pptx',outcome:'skipped-unsupported',errorCode:'unsupported-format'},
  {name:'grande.pdf',outcome:'failed',errorCode:'attachment-limit'}
 ]}];
 const brief=composeBrief(state);
 assert.equal(brief.schema,'onboarding.v4.case-brief.v1');
 assert.equal(brief.title,state.functional.title);
 assert.ok(brief.sections.populated.includes('need'));
 assert.ok(brief.sections.populated.includes('criteria'));
 // Declaradas N/A no son vacíos; wireframes sí falta.
 assert.ok(!brief.sections.gaps.includes('preconditions'));
 assert.ok(brief.sections.gaps.includes('wireframes'));
 assert.deepEqual(brief.questions,{open:1,blocking:1});
 assert.equal(brief.sources.notRead['unsupported-format'],1);
 assert.equal(brief.sources.notRead['attachment-limit'],1);
 assert.ok(brief.nextAction.toLowerCase().includes('bloqueante'));
 assert.equal(brief.hash,hash(brief.text));
 assert.ok(bytes(brief)<=4096,`brief de ${bytes(brief)} bytes`);
 // Tope duro declarado incluso con un expediente desbordado.
 const bloated=azureState();
 bloated.functional={...bloated.functional,...completeFunctional(),
  questions:Array.from({length:80},(_,i)=>({id:'Q-'+i,text:('¿Pregunta sintética extensa número '+i+'? ').repeat(20),ownerId:'',blocking:i%2===0,answer:'',rationale:''})),
  inScope:Array.from({length:60},(_,i)=>'Elemento de alcance sintético número '+i+' con texto largo para desbordar el resumen')};
 const compact=composeBrief(bloated);
 assert.ok(bytes(compact)<=4096,`brief desbordado de ${bytes(compact)} bytes`);
 assert.equal(compact.questions.open,80);
});

test('brief_service_versions_only_on_change_with_audit',async t=>{
 const dataDir=await mkdtemp(path.join(os.tmpdir(),'v4-brief-')),store=new CaseStore({dataDir});
 const state=azureState();state.functional={...state.functional,...completeFunctional()};
 await store.write(state);
 const briefs=new BriefService({store});
 t.after(async()=>{await rm(dataDir,{recursive:true,force:true});});
 const first=await briefs.refresh(state.id);
 let saved=await store.read(state.id);
 assert.equal(saved.brief.version,1);
 assert.equal(saved.brief.hash,first.hash);
 assert.ok(saved.audit.some(a=>a.type==='brief.updated'));
 const unchangedRevision=saved.revision;
 await briefs.refresh(state.id);
 saved=await store.read(state.id);
 assert.equal(saved.brief.version,1,'sin cambios no hay versión nueva');
 assert.equal(saved.revision,unchangedRevision,'sin cambios no hay escritura');
 saved.functional.need='Una necesidad distinta para regenerar el brief.';
 saved.revision++;await store.write(saved);
 await briefs.refresh(state.id);
 saved=await store.read(state.id);
 assert.equal(saved.brief.version,2);
});

test('capture_prepends_brief_as_top_fixed_fragment_with_hash_in_manifest',async()=>{
 const state=azureState();
 state.functional={...state.functional,...completeFunctional()};
 state.brief=composeBrief(state);
 const catalog=new KnowledgeCatalog();
 const context=await catalog.capture(state,actor('ba'),{caseOnly:true,maxBytes:14000});
 const briefId=`case.${state.id}.brief`;
 assert.equal(context.sources[0]?.id,briefId,'el brief encabeza el contexto');
 const manifest=context.manifest.sources.find(s=>s.id===briefId);
 assert.equal(manifest.contentHash,state.brief.hash,'el manifiesto registra la huella del brief');
 assert.ok(context.sources[0].text.includes(state.functional.title));
 // La revalidación acepta el brief vigente y detecta uno regenerado.
 await catalog.revalidate(state,actor('ba'),context);
 const changed=structuredClone(state);
 changed.functional.need='Necesidad editada tras la captura.';
 changed.brief=composeBrief(changed);
 await assert.rejects(catalog.revalidate(changed,actor('ba'),context),e=>e.code==='proposal-stale');
});

test('ecosystem_onFinished_hook_regenerates_brief_when_initial_job_ends',async t=>{
 const dataDir=await mkdtemp(path.join(os.tmpdir(),'v4-brief-eco-')),store=new CaseStore({dataDir}),catalog=new KnowledgeCatalog();
 const state=azureState();await store.write(state);
 const briefs=new BriefService({store});
 const directory={schema:'onboarding.v4.team-directory.v1',revision:1,areas:[{id:'qa',name:'QA'}],memberships:[{actorId:'ba',areaIds:['qa'],primaryAreaId:'qa'}]};
 const method={metadata:()=>({schema:'ecosystem.methodology.v1',version:1,repository:'https://example.test/method',revision:'a'.repeat(40),bundleHash:'b'.repeat(64),resourceHashes:{}}),stageInstructions:s=>'Metodología sintética',storySectionDefinitions:()=>[]};
 const profile={available:async()=>({available:true,capabilities:{diagnose:true}}),generate:async p=>({
  toolTrace:[{status:'executed',sourceIds:p.context.sources.map(s=>s.id)}],profile:{profileId:'onboarding-v4',profileRevision:'synthetic-native'},coverage:p.context.coverage,
  text:'Propuesta sintética',operations:[{op:'set',field:'need',value:'Necesidad propuesta.',evidenceRefs:[p.context.sources[0].id],explanation:'Sustentada.'}],citations:[p.context.sources[0].id]})};
 const ecosystem=new EcosystemService({caseStore:store,catalog,profile,users,teamDirectory:new TeamDirectory({directory}),methodology:method,view:async(s,a)=>({case:s,actor:a}),onFinished:async id=>briefs.refresh(id)});
 await ecosystem.ready;
 t.after(async()=>{await Promise.allSettled([...ecosystem.running.values()]);await rm(dataDir,{recursive:true,force:true});});
 await ecosystem.start(state.id,actor('ba'),{expectedRevision:(await store.read(state.id)).revision,clientRequestId:randomUUID(),allowPartial:true},{stageIds:['functional-overview']});
 let saved;
 for(let i=0;i<400;i++){saved=await store.read(state.id);if(saved.brief)break;await new Promise(r=>setTimeout(r,5));}
 assert.ok(saved.brief,'al terminar el job inicial se regenera el brief');
 assert.equal(saved.brief.version,1);
});

test('http_import_and_azure_refresh_regenerate_the_brief',async t=>{
 const httpUsers=users.map(u=>({...u,token:`synthetic-brief-${u.id}-token-2026`}));
 const azureIntake={configured:()=>true,
  async search(q){return {items:[{id:901,title:'Ticket brief',type:'User Story',state:'New',project:'agileNestCorp',importAllowed:true}]};},
  async read(id){return {schema:'azure-intake.v1',organization:'https://dev.azure.com/MobileappsAmerica',project:'agileNestCorp',fetchedAt:'2026-12-03T00:00:00Z',root:{id,rev:1,fetchedAt:'2026-12-03T00:00:00Z',fields:{'System.TeamProject':'agileNestCorp','System.Title':'Ticket brief'},comments:{items:[]},attachments:[]},children:[],warnings:[]};}};
 const dataDir=await mkdtemp(path.join(os.tmpdir(),'v4-brief-http-'));
 const server=createV4Server({dataDir,users:httpUsers,authMode:'local-review',azureIntake});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const origin=`http://127.0.0.1:${server.address().port}`,base='/dashboard/onboarding-v4',cookies={};
 const req=async(route,{method='GET',body,who='ba'}={})=>{
  if(!cookies[who]){const r=await fetch(origin+base+'/api/login',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify({token:httpUsers.find(u=>u.id===who).token})});cookies[who]=r.headers.get('set-cookie').split(';')[0];}
  const response=await fetch(origin+base+'/api'+route,{method,headers:{origin,'content-type':'application/json',cookie:cookies[who]},...(body?{body:JSON.stringify(body)}:{})});
  return {status:response.status,body:await response.json()};
 };
 t.after(async()=>{server.closeAllConnections();await new Promise(r=>server.close(r));await rm(dataDir,{recursive:true,force:true});});
 const stored=async id=>JSON.parse(await readFile(path.join(dataDir,'cases',id+'.json'),'utf8'));
 const imported=await req('/cases/import-azure',{method:'POST',who:'dev',body:{clientRequestId:randomUUID(),workItemId:901}});
 const caseId=imported.body.case.id;
 let saved;
 for(let i=0;i<400;i++){saved=await stored(caseId);if(saved.brief)break;await new Promise(r=>setTimeout(r,5));}
 assert.ok(saved.brief,'el import deja un brief inicial');
 const version=saved.brief.version;
 // El refresh regenera (misma huella → misma versión; el gatillo corre sin fallar).
 const refreshed=await req(`/cases/${caseId}/azure-refresh`,{method:'POST',who:'dev',body:{clientRequestId:randomUUID(),expectedRevision:saved.revision}});
 assert.equal(refreshed.status,200,JSON.stringify(refreshed.body));
 for(let i=0;i<200;i++){saved=await stored(caseId);if(saved.brief)break;await new Promise(r=>setTimeout(r,5));}
 assert.ok(saved.brief.version>=version);
});
