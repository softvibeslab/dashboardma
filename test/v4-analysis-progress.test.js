import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {createV4Server} from '../src/onboarding-v4/server.js';
import {CaseStore} from '../src/onboarding-v4/store.js';
import {users as baseUsers} from '../test-support/v4-fixture.js';
import {caseWithAzure} from '../test-support/v4-discovery-fixture.js';

// Feature 2026-12-04-v4-reporte-cliente-y-progreso · REQ-02 (AC-01..AC-06, DS-01):
// el popup al importar muestra el progreso REAL del análisis, armado solo con estado guardado.
const on={flag:{enabled:true},discoveryReport:{auto:true}};
const off={flag:{enabled:false},discoveryReport:{auto:false}};

function withAttachments(){
 const state=caseWithAzure(),source=state.sourceSnapshots[0];
 source.snapshot.root.attachments=[{name:'ficha.pdf',url:'https://example.test/a1'},{name:'catalogo.xlsx',url:'https://example.test/a2'}];
 return {state,source};
}
const file=(source,name,status)=>({id:randomUUID(),name,origin:{kind:'azure-attachment',sourceSnapshotId:source.id},activeVersion:1,versions:[{version:1,status}]});
const job=(statuses,extra={})=>({id:randomUUID(),cause:'azure-imported',status:'running',stages:statuses.map((status,i)=>({id:'s'+i,label:'Etapa '+(i+1),status})),...extra});

test('analysis_progress_reflects_case_state',async()=>{
 const {analysisProgress}=await import('../src/onboarding-v4/analysis-progress.js');
 // Sin fuente Azure no hay análisis que mostrar.
 const bare=caseWithAzure();bare.sourceSnapshots=[];
 assert.equal(analysisProgress(bare,on).status,'none');
 // Configuración apagada y sin corridas: el popup lo dice.
 const {state:disabled}=withAttachments();
 const d=analysisProgress(disabled,off);
 assert.equal(d.status,'disabled');
 assert.equal(d.azureId,3675);
 // En pausa por tope diario.
 const {state:paused,source:ps}=withAttachments();
 paused.autoEnrichRuns=[{id:'r1',sourceSnapshotId:ps.id,status:'skipped',reason:'daily-cap'}];
 const p=analysisProgress(paused,on);
 assert.equal(p.status,'paused');assert.equal(p.reason,'daily-cap');
 // Bóveda: 1 de 2 adjuntos, el PDF en extracción → Hermes analiza ese documento.
 const {state:vault,source:vs}=withAttachments();
 vault.autoEnrichRuns=[{id:'r1',sourceSnapshotId:vs.id,status:'running'}];
 vault.contextFiles=[file(vs,'ficha.pdf','extracting')];
 const v=analysisProgress(vault,on);
 assert.equal(v.status,'running');
 const vaultStep=v.steps.find(s=>s.id==='vault');
 assert.equal(vaultStep.status,'running');
 assert.match(vaultStep.detail,/1 de 2/);
 assert.deepEqual(vaultStep.items.map(i=>[i.name,i.format,i.status]),[['ficha.pdf','PDF','running']]);
 assert.match(v.current,/ficha\.pdf/);
 // Etapa 3 de 8 en curso.
 const {state:stages,source:ss}=withAttachments();
 stages.autoEnrichRuns=[{id:'r1',sourceSnapshotId:ss.id,status:'completed'}];
 stages.vaultIngests=[{sourceSnapshotId:ss.id,items:[{name:'ficha.pdf',outcome:'ingested'},{name:'catalogo.xlsx',outcome:'ingested'}]}];
 stages.contextFiles=[file(ss,'ficha.pdf','ready'),file(ss,'catalogo.xlsx','ready')];
 stages.ecosystem={jobs:[job(['completed','completed','running','pending','pending','pending','pending','pending'])]};
 const s=analysisProgress(stages,on);
 assert.equal(s.status,'running');
 const stageStep=s.steps.find(x=>x.id==='stages');
 assert.equal(stageStep.status,'running');
 assert.match(stageStep.detail,/2 de 8/);
 assert.match(s.current,/Etapa 3/);
 assert.equal(s.steps.find(x=>x.id==='vault').status,'completed');
 // Reporte fallido: se puede reintentar.
 stages.ecosystem.jobs[0]=job(Array(8).fill('completed'),{status:'completed'});
 stages.discoveryReports=[{id:'d1',azureId:3675,status:'failed',errorCode:'internal',stages:[{id:'recolectar',status:'completed'},{id:'redactar',status:'cancelled'}]}];
 const f=analysisProgress(stages,on);
 assert.equal(f.status,'failed');assert.equal(f.canRetryReport,true);
 assert.equal(f.steps.find(x=>x.id==='report').status,'failed');
 // Reporte publicado: listo con el link.
 stages.discoveryReports.push({id:'d2',azureId:3675,status:'published',url:'/dashboard/enrich/3675/',stages:['recolectar','redactar','renderizar','publicar'].map(id=>({id,status:'completed'}))});
 const done=analysisProgress(stages,on);
 assert.equal(done.status,'done');assert.equal(done.url,'/dashboard/enrich/3675/');
 assert.equal(done.canRetryReport,false);
 assert.deepEqual(done.counter,{done:12,total:12});
 // Enriquecido sin reporte automático: el popup indica generarlo a mano.
 stages.discoveryReports=[];
 assert.equal(analysisProgress(stages,{flag:{enabled:true},discoveryReport:{auto:false}}).status,'enriched');
 // Job fallido del enriquecimiento.
 stages.ecosystem.jobs[0]=job(['completed','failed','cancelled','pending','pending','pending','pending','pending'],{status:'failed'});
 const jf=analysisProgress(stages,on);
 assert.equal(jf.status,'failed');assert.equal(jf.canRetryReport,false);
 assert.doesNotMatch(JSON.stringify([d,p,v,s,f,done,jf]),/@/,'sin correos');
});

test('analysis_progress_route_requires_session_and_returns_progress',async t=>{
 const users=baseUsers.map(u=>({...u,token:`synthetic-progress-${u.id}-token-2026`}));
 const dataDir=await mkdtemp(path.join(os.tmpdir(),'v4-progress-'));
 const server=createV4Server({dataDir,users,authMode:'local-review'});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const origin=`http://127.0.0.1:${server.address().port}`,base=origin+'/dashboard/onboarding-v4/api';
 t.after(async()=>{server.closeAllConnections();await new Promise(r=>server.close(r));await rm(dataDir,{recursive:true,force:true});});
 const state=caseWithAzure();await new CaseStore({dataDir}).write(state);
 assert.equal((await fetch(`${base}/cases/${state.id}/analysis-progress`)).status,401);
 const login=await fetch(base+'/login',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify({token:users.find(u=>u.id==='qa').token})});
 const cookie=login.headers.get('set-cookie').split(';')[0];
 const res=await fetch(`${base}/cases/${state.id}/analysis-progress`,{headers:{cookie}});
 assert.equal(res.status,200);
 const {progress}=await res.json();
 assert.equal(progress.status,'disabled','configuración por defecto apagada');
 assert.equal(progress.azureId,3675);
 assert.equal((await fetch(`${base}/cases/${randomUUID()}/analysis-progress`,{headers:{cookie}})).status,404);
});
