// Operator-only integration probe. All case data is synthetic in a new OS temp directory.
// It reads only the existing profile transport environment; it never opens /app/data.
import assert from 'node:assert/strict';
import {mkdtemp,rm,readFile,writeFile,lstat,realpath} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {resolveV4Runtime} from '../src/onboarding-v4/runtime-config.js';
import {HermesProfileClient} from '../src/onboarding-v4/hermes-profile-client.js';
import {EcosystemService} from '../src/onboarding-v4/ecosystem-service.js';
import {KnowledgeCatalog} from '../src/onboarding-v4/knowledge-catalog.js';
import {CaseStore} from '../src/onboarding-v4/store.js';
import {createCase,hash} from '../src/onboarding-v4/model.js';

async function resumeDirectory(value){
 assert.equal(typeof value,'string');assert.ok(path.isAbsolute(value)&&/^v4-ecosystem-real-[A-Za-z0-9]+$/.test(path.basename(value)),'Resume accepts only a synthetic smoke temporary directory');
 assert.equal(await realpath(path.dirname(value)),await realpath(tmpdir()),'Resume must stay under the operating system temporary directory');
 const stat=await lstat(value);assert.ok(stat.isDirectory()&&!stat.isSymbolicLink());const marker=await lstat(path.join(value,'probe-state.json'));assert.ok(marker.isFile()&&!marker.isSymbolicLink()&&marker.size<1000000);if(process.getuid)assert.equal(marker.uid,process.getuid());return value;
}
export async function runEcosystemSmoke(profile,{emit=value=>console.log(JSON.stringify(value)),resumeStatePath}={}){
 const health=await profile.available();assert.equal(health.available,true,'Dedicated profile must be available');assert.equal(health.modelMode,'real-provider','Real provider is required');assert.equal(health.capabilities?.diagnose,true);
 const dataDir=resumeStatePath?await resumeDirectory(resumeStatePath):await mkdtemp(path.join(tmpdir(),'v4-ecosystem-real-')),store=new CaseStore({dataDir}),actor={id:'synthetic-ecosystem-smoke',name:'Editor sintético',authenticated:true,roles:['editor','coordinator'],mode:'local-review'},users=[actor],calls=[];
 let service,marker,state,success=false;
 try{
  if(resumeStatePath){
   marker=JSON.parse(await readFile(path.join(dataDir,'probe-state.json'),'utf8'));assert.equal(marker.schema,'onboarding.v4.ecosystem-smoke.v1');state=await store.read(marker.caseId);assert.equal((await store.list()).length,1);assert.equal(state?.createdBy,actor.id);assert.ok(state.sourceSnapshots.every(s=>s.snapshot?.organization==='synthetic-organization'));assert.ok(state.contextFiles.every(f=>f.versions.every(v=>v.extractor?.id==='synthetic-text-fixture')));assert.equal(hash(state.functional),marker.beforeFunctionalHash);
  }else{
  state=createCase({id:randomUUID(),title:'Consulta sintética de solicitudes por estado',actor,clientRequestId:randomUUID(),payloadHash:'synthetic-ecosystem-smoke'});const fileId=randomUUID(),sourceId=`FILE-${fileId}-v1`;
  const snapshot={organization:'synthetic-organization',project:'synthetic-project',root:{id:900001,rev:1,fields:{'System.Title':'Consulta sintética de solicitudes por estado','System.Description':'Un solicitante autenticado necesita consultar una solicitud propia por identificador. Iniciativa: piloto sintético. Solo consulta, nunca modifica. Se muestran identificador y estado: pendiente, en revisión o terminada. El flujo abre formulario, introduce identificador y muestra resultado. Una solicitud ausente muestra Sin resultados. Una solicitud ajena no muestra datos. El sistema existente aporta autenticación y catálogo de solicitudes. No se ha elegido repositorio ni tecnología.','Microsoft.VSTS.Common.AcceptanceCriteria':'Al consultar SOL-001 del usuario sintético se muestra pendiente. SOL-404 informa Sin resultados. SOL-OTRO no revela información. Datos simulados, sin clientes reales.'},comments:{items:[]},attachments:[]},children:[]};
  state.sourceSnapshots.push({id:'AZ-SYNTHETIC-900001',kind:'azure',version:1,sourceHash:hash(snapshot),retrievedAt:new Date().toISOString(),snapshot,sourceRefs:['AZ-900001-r1:title','AZ-900001-r1:description','AZ-900001-r1:acceptanceCriteria']});
  const fileText='Fuente agregada sintética. Wireframe propuesto para revisión: campo Identificador, botón Consultar, resultado y mensaje sin resultados. Hipótesis pendiente: responder en menos de dos segundos; no existe medición. Seguridad esperada: una persona solo consulta sus solicitudes. Pregunta pendiente al área Producto: ¿se permite buscar por texto además del identificador? No se solicitó cotización y no hay código ni evidencias de pruebas.';
  const originalHash=hash(fileText),extractedHash=hash([fileText]);
  state.contextFiles=[{id:fileId,name:'synthetic-added-context.txt',activeVersion:1,versions:[{version:1,sourceId,status:'ready',originalHash,extractedHash,extractor:{id:'synthetic-text-fixture',version:'1',configHash:hash('synthetic-text-fixture')},fragmentCount:1,coverage:{partial:false,limitations:[]}}]}];
  const fragments=[{id:sourceId+'-f0',sourceId,version:1,originalHash,extractedHash,textHash:hash(fileText),text:fileText,ordinal:0,locator:{kind:'lines',label:'L1',start:1,end:1}}];
  await store.write(state);marker={schema:'onboarding.v4.ecosystem-smoke.v1',caseId:state.id,sourceId,fragments,beforeFunctionalHash:hash(state.functional)};await writeFile(path.join(dataDir,'probe-state.json'),JSON.stringify(marker),{mode:0o600});
  }
  const catalog=new KnowledgeCatalog({readContextSource:async(_state,source)=>source.id===marker.sourceId?marker.fragments:[]});
  const before=marker.beforeFunctionalHash,measured={available:()=>profile.available(),generate:async(payload,options)=>{
   const stage=JSON.parse(payload.documentary?.prompt||payload.diagnosis?.prompt||payload.text).stage,start=Date.now(),record={stage,intent:payload.intent,inputBytes:Buffer.byteLength(JSON.stringify(payload)),contextBytes:Buffer.byteLength(JSON.stringify(payload.context))};calls.push(record);assert.ok(record.inputBytes<=34000);
   await writeFile(path.join(dataDir,'last-native-request.json'),JSON.stringify(payload),{mode:0o600});
   emit({event:'stage-start',...record});
   try{const result=await profile.generate(payload,options);Object.assign(record,{status:'returned',milliseconds:Date.now()-start,readSources:[...new Set((result.toolTrace||[]).flatMap(trace=>trace.status==='executed'?trace.sourceIds||[]:[]))].length,operations:result.operations?.length||0,sections:result.documentaryOutput?.sections?.length||0,questions:result.diagnosisOutput?.questions?.length||0,evidenceRefTypes:[...new Set((result.operations||[]).flatMap(op=>(op.evidenceRefs||[]).map(ref=>ref===null?'null':typeof ref)))]});emit({event:'stage-returned',...record});return result;}
   catch(error){Object.assign(record,{status:'failed',milliseconds:Date.now()-start,code:error.code||'native-failure'});emit({event:'stage-failed',...record});throw error;}
  }};
  const directory={schema:'onboarding.v4.team-directory.v1',revision:1,areas:[{id:'product',name:'Producto'},{id:'qa',name:'QA'},{id:'backend',name:'Backend'}],memberships:[{actorId:actor.id,areaIds:['product'],primaryAreaId:'product'}]};
  service=new EcosystemService({caseStore:store,catalog,profile:measured,users,teamDirectory:directory});await service.ready;
  state=await store.read(state.id);const previous=resumeStatePath?state.ecosystem?.jobs.find(j=>j.id===marker.jobId):null,completedBeforeResume=previous?.stages.filter(s=>s.status==='completed').length||0,completedIds=new Set(previous?.stages.filter(s=>s.status==='completed').map(s=>s.id)||[]);
  if(resumeStatePath)assert.ok(previous&&['failed','interrupted'].includes(previous.status),'Only an explicitly interrupted or failed synthetic job can be resumed');
  const request={expectedRevision:state.revision,clientRequestId:randomUUID(),...(!resumeStatePath?{allowPartial:true}:{})},admitted=resumeStatePath?await service.resume(state.id,actor,marker.jobId,request):await service.start(state.id,actor,request);marker.jobId=admitted.job.id;await writeFile(path.join(dataDir,'probe-state.json'),JSON.stringify(marker),{mode:0o600});await service.running.get(admitted.job.id);
  const saved=await store.read(state.id),job=saved.ecosystem.jobs.find(j=>j.id===admitted.job.id);emit({event:'job-finished',status:job.status,error:job.error?.code||null,stages:job.stages.map(s=>({id:s.id,status:s.status,attempts:s.attempts,error:s.error?.code||null}))});
  assert.equal(job.status,'completed','All eight stages must pass the V4 contract');assert.equal(calls.length,8-completedBeforeResume);assert.ok(calls.every(call=>!completedIds.has(call.stage)));assert.ok(job.stages.every(s=>s.status==='completed'));assert.equal(hash(saved.functional),before,'Inference must preserve the functional');assert.equal(job.proposal.sections.length,10);
  const replay=resumeStatePath?await service.resume(state.id,actor,job.id,request):await service.start(state.id,actor,request);assert.equal(replay.replay,true);assert.equal(calls.length,8-completedBeforeResume);
  const section=job.proposal.sections[0],applyInput={expectedRevision:saved.revision,clientRequestId:randomUUID(),proposalHash:job.proposal.proposalHash,selection:['section:'+section.id],userInstruction:'Incorporar este apartado sintético únicamente para validar el recibo de la prueba.'};
  const applied=await service.apply(state.id,actor,job.id,applyInput),replayApply=await service.apply(state.id,actor,job.id,applyInput);assert.equal(applied.receipt.id,replayApply.receipt.id);assert.equal(applied.receipt.resultingRevision,replayApply.receipt.resultingRevision);
  const final=await store.read(state.id);assert.equal(final.ecosystem.acceptedDetails.length,1);assert.equal(hash(final.functional),before);assert.equal(final.functionalDecisions.length,0);
  const report={result:'PASS',productionCaseWrites:0,identity:'synthetic',sourceFixtures:['azure-snapshot','added-text-file'],realExtraction:false,realInference:true,profileId:health.profileId,profileRevision:health.profileRevision,hermesCommit:health.hermesCommit,methodologyRevision:job.methodology.revision,stages:8,resumed:Boolean(resumeStatePath),completedBeforeResume,operations:job.proposal.operations.length,details:job.proposal.sections.length,questions:job.proposal.questions.length,explicitSyntheticApply:true,idempotentReplay:true,automaticApprovals:0,calls};emit(report);success=true;return report;
 }finally{if(service)await Promise.allSettled([...service.running.values()]);if(success||!marker&&!resumeStatePath)await rm(dataDir,{recursive:true,force:true});else emit({event:'probe-preserved',statePath:dataDir,lastPayload:'last-native-request.json',resumeVariable:'V4_SMOKE_RESUME_STATE',automaticRetries:0,productionCaseWrites:0});}
}

if(import.meta.url===pathToFileURL(process.argv[1]||'').href){
 const config=resolveV4Runtime(process.env);
 const key=process.env.V4_SMOKE_KEY_FILE?(await readFile(process.env.V4_SMOKE_KEY_FILE,'utf8')).trim():config.chat.key||'';
 const profile=new HermesProfileClient({socketPath:process.env.V4_SMOKE_SOCKET||config.chat.socketPath||'',key});
 try{await runEcosystemSmoke(profile,{resumeStatePath:process.env.V4_SMOKE_RESUME_STATE||undefined});}catch(error){console.error(JSON.stringify({result:'FAIL',code:error.code||'assertion',message:error.code==='ERR_ASSERTION'?error.message.split('\n')[0]:'El smoke no se completó; revisar los estados de etapa.'}));process.exitCode=1;}
}
