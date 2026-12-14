import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm,mkdir,writeFile,readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {randomUUID,createHash} from 'node:crypto';
import {createV4Server} from '../src/onboarding-v4/server.js';
import {CaseStore} from '../src/onboarding-v4/store.js';
import {createCase,functionalHash} from '../src/onboarding-v4/model.js';
import {contextDependencyHash} from '../src/onboarding-v4/context-state.js';
import {KnowledgeCatalog,emptyKnowledgeCatalog} from '../src/onboarding-v4/knowledge-catalog.js';
import {defaultTeamDirectory,TeamDirectory} from '../src/onboarding-v4/team-directory.js';

const users=[
 {id:'owner',name:'Coordinador sintético',email:'private@example.test',roles:['editor','coordinator'],token:'synthetic-onboarding-owner-token'},
 {id:'peer',name:'Editor sintético',roles:['editor'],token:'synthetic-onboarding-peer-token'},
 {id:'reader',name:'Lector sintético',roles:['reviewer'],token:'synthetic-onboarding-reader-token'},
 {id:'outsider',name:'Editor sin acceso',roles:['editor','coordinator'],token:'synthetic-onboarding-outsider-token'}
];
const reportQuestion=(label,text,blocking='Sí')=>({ID:label,'Pregunta o supuesto':text,'Impacto si se decide mal':'Define el alcance.','Recomendacion IA':'No es una respuesta confirmada.','Respuesta / decision':'Tampoco es una decisión operativa.',Bloquea:blocking});

async function fixture(t){
 const dataDir=await mkdtemp(path.join(tmpdir(),'v4-discovery-onboarding-')),store=new CaseStore({dataDir});
 const state=createCase({id:randomUUID(),title:'Caso sintético',actor:{...users[0],authenticated:true},clientRequestId:randomUUID(),payloadHash:'synthetic'});
 const config=emptyKnowledgeCatalog();config.caseReaders=[{caseId:state.id,actorIds:['peer','reader']}];
 const catalog=new KnowledgeCatalog({catalog:config}),directory=defaultTeamDirectory();
 directory.memberships=[{actorId:'peer',primaryAreaId:'backend',areaIds:['backend']}];
 const teams=new TeamDirectory({directory});await store.write(state);
 let inferenceCalls=0;
 const server=createV4Server({dataDir,users,authMode:'local-review',knowledgeCatalog:catalog,teamDirectory:teams,chatProfile:{available:async()=>({available:true,capabilities:{diagnose:true}}),generate:async()=>{inferenceCalls++;throw Error('Unexpected inference');}}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const origin=`http://127.0.0.1:${server.address().port}`,base=origin+'/dashboard/onboarding-v4/api',cookies={};
 const request=async(suffix,body,actor='owner')=>{
  if(!cookies[actor]){const r=await fetch(base+'/login',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify({token:users.find(u=>u.id===actor).token})});cookies[actor]=r.headers.get('set-cookie').split(';')[0];}
  const response=await fetch(base+'/cases/'+state.id+suffix,{method:body?'POST':'GET',headers:{origin,'content-type':'application/json',cookie:cookies[actor]},...(body?{body:JSON.stringify(body)}:{})});return {status:response.status,body:await response.json()};
 };
 const change=fn=>store.serial(async()=>{const current=await store.read(state.id);await fn(current);await store.write(current);return current;});
 const publish=async({questions=[reportQuestion('Q-01','¿Qué debe resolver el equipo?'),reportQuestion('Q-02','¿Qué ocurre sin conexión?','No')],status='published',data,contentHash=true}={})=>{
  const current=await store.read(state.id),reportId=randomUUID();
  const payload=data||{story:{summary:'Resumen exacto del reporte sintético.',questions,questionAreas:{'Q-01':{area:'BE'},'Q-02':{area:'AN'}}}};
  const html='<!doctype html>\n<script>\nconst DATA = '+JSON.stringify(payload)+';\n</script>\n';
  const report={schema:'onboarding.v4.discovery-report.v2',id:reportId,caseId:state.id,version:(current.discoveryReports?.length||0)+1,status,source:{functionalHash:functionalHash(current),contextDependencyHash:contextDependencyHash(current)},versionUrl:`/dashboard/enrich/cases/${state.id}/versions/${reportId}/`,...(contentHash?{contentHash:createHash('sha256').update(html).digest('hex')}:{})};
  const folder=path.join(dataDir,'published-reports','cases',state.id,reportId);await mkdir(folder,{recursive:true});const file=path.join(folder,'index.html');await writeFile(file,html);
  await change(s=>{s.discoveryReports=[...(s.discoveryReports||[]),report];s.revision++;});return {report,file,html};
 };
 const snapshot=async(reportId)=>{const result=await request('/discovery-onboarding'+(reportId?'?reportId='+reportId:''));assert.equal(result.status,200,JSON.stringify(result.body));return result.body;};
 const adoptionInput=s=>({clientRequestId:randomUUID(),expectedRevision:s.caseRevision,reportId:s.report.id,contentHash:s.report.contentHash,snapshotHash:s.snapshot.hash,selection:s.snapshot.questions.map(q=>q.id)});
 t.after(async()=>{await server.discoveryReports.drain();await Promise.allSettled([...server.questions.running.values()]);server.closeAllConnections();await new Promise(r=>server.close(r));await rm(dataDir,{recursive:true,force:true});});
 return {state,store,catalog,teams,server,origin,base,request,change,publish,snapshot,adoptionInput,inferenceCalls:()=>inferenceCalls};
}

test('participation_preserves_running_report: independent revision, hashes and durable job progress',async t=>{
 const f=await fixture(t);const {report}=await f.publish({status:'running'}),before=await f.store.read(f.state.id);
 const initial=await f.request('/participation');assert.equal(initial.status,200,JSON.stringify(initial.body));assert.equal(initial.body.revision,0);assert.deepEqual(initial.body.entries,[]);assert.equal(initial.body.canManage,true);assert.equal(JSON.stringify(initial.body).includes('private@example.test'),false);assert.equal(initial.body.people.some(p=>p.id==='outsider'),false);
 await f.change(s=>{s.revision++;s.discoveryReports[0].stages=[{id:'redactar',status:'completed'}];});
 const input={clientRequestId:randomUUID(),expectedParticipationRevision:0,entries:[{areaId:'backend',ownerId:'peer'}]};const result=await f.request('/participation',input);assert.equal(result.status,200,JSON.stringify(result.body));assert.equal(result.body.revision,1);
 const after=await f.store.read(f.state.id);assert.equal(after.functionalVersion,before.functionalVersion);assert.equal(functionalHash(after),functionalHash(before));assert.equal(contextDependencyHash(after),contextDependencyHash(before));assert.equal(after.discoveryReports[0].id,report.id);assert.equal(after.discoveryReports[0].stages[0].status,'completed');
 assert.equal((await f.request('/participation',input)).status,200);assert.equal((await f.store.read(f.state.id)).revision,after.revision);
 assert.equal((await f.request('/participation',{...input,entries:[]})).status,409);
 assert.equal((await f.request('/participation',{...input,clientRequestId:randomUUID()})).status,409);
 const concurrent=await Promise.all([f.request('/participation',{clientRequestId:randomUUID(),expectedParticipationRevision:1,entries:[]}),f.request('/participation',{clientRequestId:randomUUID(),expectedParticipationRevision:1,entries:[{areaId:'qa',ownerId:''}]})]);assert.deepEqual(concurrent.map(r=>r.status).sort(),[200,409]);
});

test('participation requires configured coordinator, current case access and compatible active owners',async t=>{
 const f=await fixture(t),input={clientRequestId:randomUUID(),expectedParticipationRevision:0,entries:[{areaId:'backend',ownerId:'peer'}]};
 for(const actor of ['peer','reader','outsider'])assert.equal((await f.request('/participation',input,actor)).status,403);
 assert.equal((await f.request('/participation',undefined,'outsider')).status,403);
 for(const entries of [[{areaId:'qa',ownerId:'peer'}],[{areaId:'backend',ownerId:'outsider'}],[{areaId:'backend',ownerId:'external:person'}],[{areaId:'backend',ownerId:''},{areaId:'backend',ownerId:''}]])assert.ok([400,403].includes((await f.request('/participation',{...input,entries})).status));
 f.teams.directory.areas.find(a=>a.id==='backend').active=false;f.teams.directory.revision++;assert.equal((await f.request('/participation',input)).status,400);
 assert.equal((await f.store.read(f.state.id)).participation,undefined);
});

test('published_snapshot_is_exact and maps real active TEAM_AREAS without inferring operational answers',async t=>{
 const f=await fixture(t);const {report,html,file}=await f.publish();const before=await f.store.read(f.state.id),snapshot=await f.snapshot();
 assert.equal(snapshot.report.id,report.id);assert.equal(snapshot.report.current,true);assert.equal(snapshot.canAdopt,true);assert.equal(snapshot.snapshot.summary,'Resumen exacto del reporte sintético.');assert.deepEqual(snapshot.snapshot.questions.map(q=>[q.label,q.text,q.areaId,q.blocking]),[['Q-01','¿Qué debe resolver el equipo?','backend',true],['Q-02','¿Qué ocurre sin conexión?','mobile',false]]);assert.equal(new Set(snapshot.snapshot.questions.map(q=>q.id)).size,2);assert.equal(snapshot.snapshot.questions[0].answer,undefined);
 assert.deepEqual(await f.snapshot(report.id),snapshot);assert.deepEqual(await f.store.read(f.state.id),before);assert.equal(await readFile(file,'utf8'),html);
 f.teams.directory.areas.find(a=>a.id==='backend').active=false;f.teams.directory.revision++;const retired=await f.snapshot();assert.equal(retired.snapshot.questions[0].areaId,'');assert.equal(retired.snapshot.hash,snapshot.snapshot.hash);
});

test('snapshot validates immutable content, bounded DATA and report selection without evaluating scripts',async t=>{
 const f=await fixture(t);assert.equal((await f.snapshot()).snapshot,null);const running=await f.publish({status:'running'});assert.equal((await f.snapshot()).snapshot,null);
 const published=await f.publish();assert.equal((await f.snapshot(running.report.id)).report.status,'running');await writeFile(published.file,published.html+'tamper');assert.equal((await f.request('/discovery-onboarding')).status,500);
 await f.publish({contentHash:false});assert.equal((await f.request('/discovery-onboarding')).body.error.code,'report-snapshot-invalid');
 await f.publish({data:{story:{summary:'Invalid',questions:Array.from({length:201},(_,i)=>reportQuestion('Q-'+i,'Pregunta '+i))}}});assert.equal((await f.request('/discovery-onboarding')).body.error.code,'report-snapshot-invalid');
 await f.publish({data:{story:{summary:'Invalid',questions:[reportQuestion('Q-01','x'.repeat(4001))]}}});assert.equal((await f.request('/discovery-onboarding')).body.error.code,'report-snapshot-invalid');
 assert.equal((await f.request('/discovery-onboarding?reportId=bad')).status,400);assert.equal((await f.request('/discovery-onboarding?extra=1')).status,400);assert.equal((await f.request('/discovery-onboarding?reportId='+randomUUID())).status,404);
});

test('report_adoption_is_idempotent, shared and preserves existing answers and owners without inference',async t=>{
 const f=await fixture(t);await f.change(s=>{s.functional.questions=[{id:'Q-existing',text:'¿Qué debe resolver el equipo?',ownerId:'peer',blocking:true,answer:'Respuesta previa.',rationale:'Decisión previa.'}];});
 const {file,html}=await f.publish();const snapshot=await f.snapshot(),input=f.adoptionInput(snapshot),result=await f.request('/discovery-onboarding/adopt',input);assert.equal(result.status,200,JSON.stringify(result.body));assert.equal(result.body.case.functional.questions.length,2);const old=result.body.case.functional.questions.find(q=>q.id==='Q-existing');assert.equal(old.ownerId,'peer');assert.equal(old.answer,'Respuesta previa.');assert.equal(old.rationale,'Decisión previa.');assert.equal(result.body.case.functional.questions.find(q=>q.id!=='Q-existing').answer,'');
 const adopted=await f.snapshot();assert.equal(adopted.report.current,false);assert.equal(adopted.canAdopt,false);assert.deepEqual(adopted.adoption.mapping.map(m=>m.status),['reused','created']);assert.equal((await f.request('/discovery-onboarding',undefined,'peer')).body.adoption.mapping.length,2);
 const beforeReplay=await f.store.read(f.state.id);assert.equal((await f.request('/discovery-onboarding/adopt',input)).status,200);assert.deepEqual(await f.store.read(f.state.id),beforeReplay);
 assert.equal((await f.request('/discovery-onboarding/adopt',{...input,selection:input.selection.slice(0,1)})).status,409);assert.equal((await f.request('/discovery-onboarding/adopt',{...input,clientRequestId:randomUUID(),expectedRevision:beforeReplay.revision})).body.error.code,'report-already-adopted');assert.equal(f.inferenceCalls(),0);assert.equal(await readFile(file,'utf8'),html);
 f.catalog.catalog.caseReaders=[];f.catalog.catalog.revision++;assert.equal((await f.request('/discovery-onboarding',undefined,'reader')).status,403);
});

test('adoption rejects stale reports, forged selections, hash mismatches and concurrent duplicate batches atomically',async t=>{
 const f=await fixture(t);await f.publish();const s=await f.snapshot(),input=f.adoptionInput(s),before=await f.store.read(f.state.id);
 for(const patch of [{selection:['RQ-foreign']},{snapshotHash:'0'.repeat(64)},{contentHash:'0'.repeat(64)},{expectedRevision:s.caseRevision-1}])assert.ok([400,409].includes((await f.request('/discovery-onboarding/adopt',{...input,...patch})).status));
 assert.deepEqual(await f.store.read(f.state.id),before);assert.equal((await f.request('/discovery-onboarding/adopt',input,'reader')).status,403);assert.equal((await f.request('/discovery-onboarding/adopt',input,'outsider')).status,403);
 await f.change(current=>{current.functional.need='Changed after publication';current.revision++;});assert.equal((await f.request('/discovery-onboarding/adopt',{...input,expectedRevision:(await f.store.read(f.state.id)).revision})).body.error.code,'report-stale');
 await f.publish();const current=await f.snapshot(),a=f.adoptionInput(current),b={...a,clientRequestId:randomUUID()};const results=await Promise.all([f.request('/discovery-onboarding/adopt',a),f.request('/discovery-onboarding/adopt',b)]);assert.deepEqual(results.map(r=>r.status).sort(),[200,409]);assert.equal((await f.store.read(f.state.id)).reportQuestionAdoptions.length,1);
});

test('participation saved while the real report worker waits survives publication without making its snapshot stale',async t=>{
 const f=await fixture(t);let entered,release;const waiting=new Promise(r=>entered=r),held=new Promise(r=>release=r);
 f.server.discoveryReports.profile={available:async()=>{entered();await held;return {available:false};}};
 const generated=await f.server.discoveryReports.generate(f.state.id,{...users[0],authenticated:true},{clientRequestId:randomUUID()});await waiting;
 try{const saved=await f.request('/participation',{clientRequestId:randomUUID(),expectedParticipationRevision:0,entries:[{areaId:'backend',ownerId:'peer'}]});assert.equal(saved.status,200);}finally{release();}
 await f.server.discoveryReports.drain();const state=await f.store.read(f.state.id),report=state.discoveryReports.find(r=>r.id===generated.report.id);
 assert.equal(report.status,'published');assert.equal(report.source.functionalHash,functionalHash(state));assert.equal(report.source.contextDependencyHash,contextDependencyHash(state));assert.equal(state.participation.entries[0].ownerId,'peer');assert.equal((await f.snapshot()).report.current,true);
});

test('all managed duplicates keep functional version and existing answers while recording one operational adoption',async t=>{
 const f=await fixture(t);await f.change(s=>{s.functional.questions=[{id:'Q-existing',text:'¿Qué debe resolver el equipo?',ownerId:'owner',blocking:true,answer:'Respuesta previa.',rationale:'Decisión previa.'}];});
 let current=await f.store.read(f.state.id);assert.equal((await f.request('/questions/Q-existing/assign',{clientRequestId:randomUUID(),expectedRevision:current.revision,areaId:'backend',ownerId:'owner'})).status,200);
 // A managed question is sufficient; adopting it must preserve its decision and metadata.
 await f.publish({questions:[reportQuestion('Q-01','¿Qué debe resolver el equipo?')]});const snapshot=await f.snapshot(),before=await f.store.read(f.state.id);
 const result=await f.request('/discovery-onboarding/adopt',f.adoptionInput(snapshot));assert.equal(result.status,200,JSON.stringify(result.body));const after=await f.store.read(f.state.id);
 assert.equal(after.revision,before.revision+1);assert.equal(after.functionalVersion,before.functionalVersion);assert.equal(functionalHash(after),functionalHash(before));assert.deepEqual(after.functional.questions,before.functional.questions);assert.deepEqual(after.questionDetails,before.questionDetails);assert.equal(after.reportQuestionAdoptions.length,1);assert.equal((await f.snapshot()).report.current,true);assert.equal((await f.snapshot()).canAdopt,false);
});

test('unknown area codes preserve their literal labels and cannot resolve inherited object properties',async t=>{
 const f=await fixture(t);await f.publish({data:{story:{summary:'Unknown areas',questions:[reportQuestion('Q-01','Pregunta sin área conocida.'),reportQuestion('constructor','Pregunta sin clasificación.')],questionAreas:{'Q-01':{area:'constructor'}}}}});
 const snapshot=await f.snapshot();assert.equal(snapshot.snapshot.questions[0].areaId,'');assert.equal(snapshot.snapshot.questions[0].areaLabel,'constructor');assert.equal(snapshot.snapshot.questions[1].areaId,'');assert.equal(snapshot.snapshot.questions[1].areaLabel,'');
});
