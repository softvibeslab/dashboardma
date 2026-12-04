/**
 * Progreso del análisis de un requerimiento importado de Azure
 * (feature 2026-12-04-v4-reporte-cliente-y-progreso, REQ-02).
 *
 * Arma lo que el popup muestra SOLO con estado guardado del caso: corrida automática,
 * adjuntos en la bóveda y su extracción, etapas del enriquecimiento y publicación del
 * reporte. Nada de texto inventado: lo que no está registrado se muestra como pendiente.
 */
import {syntheticEnrichRequestId} from './auto-enrich.js';

const list=v=>Array.isArray(v)?v:[];
const REPORT_LABELS={recolectar:'Recolectar contexto',redactar:'Redactar con Hermes',renderizar:'Renderizar',publicar:'Publicar el link'};
const FILE_STATUS={queued:'pending',extracting:'running',capturing:'running',ready:'completed',partial:'completed',unsupported:'skipped'};
const JOB_STATUS={queued:'pending',pending:'pending',running:'running',completed:'completed',failed:'failed',interrupted:'failed',cancelled:'failed'};
const STAGE_STATUS={pending:'pending',running:'running',completed:'completed',skipped:'skipped',failed:'failed',cancelled:'cancelled'};
const PAUSE_REASONS=new Set(['daily-cap','per-import-cap']);
const format=name=>{const m=/\.([A-Za-z0-9]{1,8})$/.exec(String(name||''));return m?m[1].toUpperCase():'—';};
const finished=status=>['completed','skipped'].includes(status);

function attachmentCount(snapshot){
 return [snapshot?.root,...list(snapshot?.children)].reduce((n,item)=>n+list(item?.attachments).length,0);
}

export function analysisProgress(state,config={}){
 const source=list(state?.sourceSnapshots).findLast(s=>s.kind==='azure'&&s.snapshot?.root);
 if(!source)return {status:'none',reason:null,azureId:null,steps:[],current:null,url:null,canRetryReport:false,counter:{done:0,total:0}};
 const azureId=source.snapshot.root.id;
 const run=list(state.autoEnrichRuns).findLast(r=>r.sourceSnapshotId===source.id)||null;
 const requestId=syntheticEnrichRequestId(source.id);
 const jobs=list(state.ecosystem?.jobs);
 const job=jobs.findLast(j=>j.requestId===requestId)||jobs.findLast(j=>j.cause==='azure-imported')||null;
 const ingest=list(state.vaultIngests).findLast(i=>i.sourceSnapshotId===source.id)||null;
 const report=list(state.discoveryReports).findLast(r=>r.azureId===azureId)||null;

 // Bóveda: adjuntos que ya entraron y su extracción (el análisis por documento).
 const total=attachmentCount(source.snapshot);
 const docs=list(state.contextFiles).filter(f=>!f.deletedAt&&f.origin?.kind==='azure-attachment'&&f.origin.sourceSnapshotId===source.id).map(f=>{
  const version=list(f.versions).find(v=>v.version===f.activeVersion)||list(f.versions).at(-1)||{};
  return {name:String(f.name||'adjunto'),format:format(f.name),status:FILE_STATUS[version.status]||'failed'};
 });
 const skipped=list(ingest?.items).filter(i=>i.outcome==='skipped-unsupported'||i.outcome==='failed').map(i=>({name:String(i.name||'adjunto'),format:format(i.name),status:i.outcome==='failed'?'failed':'skipped',reason:i.errorCode||null}));
 const vaultItems=[...docs,...skipped];
 const vaultStatus=docs.some(d=>['running','pending'].includes(d.status))?'running':ingest?'completed':run?.status==='running'?'running':run?.status==='failed'?'failed':total===0&&job?'completed':'pending';
 const vault={id:'vault',label:'Adjuntos en la bóveda',status:vaultStatus,detail:`${docs.length} de ${total} en bóveda`,items:vaultItems};

 // Etapas del enriquecimiento (Ecosistema 360).
 const stageItems=list(job?.stages).map(s=>({id:s.id,label:s.label||s.id,status:STAGE_STATUS[s.status]||'pending'}));
 const stagesDone=stageItems.filter(s=>finished(s.status)).length;
 const stagesStatus=job?JOB_STATUS[job.status]||'pending':run?.status==='completed'&&run.mode==='diagnose-only'?'completed':'pending';
 const stages={id:'stages',label:'Análisis de Hermes por etapas',status:stagesStatus,detail:job?`${stagesDone} de ${stageItems.length} etapas`:run?.mode==='diagnose-only'?'Solo diagnóstico':'En espera',items:stageItems};

 // Publicación del reporte de descubrimiento.
 const reportItems=list(report?.stages).map(s=>({id:s.id,label:REPORT_LABELS[s.id]||s.id,status:STAGE_STATUS[s.status]||'pending'}));
 const reportStatus=!report?'pending':report.status==='published'?'completed':report.status==='failed'?'failed':'running';
 const reportStep={id:'report',label:'Reporte de descubrimiento',status:reportStatus,detail:report?.status==='published'?report.url:report?.status==='failed'?`Falló (${report.errorCode||'error'})`:report?'Publicando…':config.discoveryReport?.auto?'Se publica al terminar el análisis':'Se genera desde la pestaña «Reporte ↗»',items:reportItems};

 const steps=[{id:'import',label:'Requerimiento importado',status:'completed',detail:`#${azureId}`,items:[]},vault,stages,reportStep];
 const counter={done:stagesDone+reportItems.filter(s=>finished(s.status)).length,total:stageItems.length+(reportItems.length||4)};

 // Estado general y motivo.
 let status,reason=null;
 const jobFailed=job&&JOB_STATUS[job.status]==='failed';
 if(report?.status==='published')status='done';
 else if(report?.status==='failed'){status='failed';reason=report.errorCode||'report-failed';}
 else if(jobFailed||run?.status==='failed'){status='failed';reason=job?.error?.code||run?.errorCode||'enrichment-failed';}
 else if(run?.status==='skipped'&&PAUSE_REASONS.has(run.reason)&&!job){status='paused';reason=run.reason;}
 else if(!run&&!job&&!report&&!config.flag?.enabled){status='disabled';reason='auto-enrich-disabled';}
 else if([vault,stages,reportStep].some(s=>s.status==='running'))status='running';
 else if(job&&stagesStatus==='completed'&&!report)status=config.discoveryReport?.auto?'running':'enriched';
 else status='waiting';

 const runningDoc=docs.find(d=>d.status==='running');
 const runningStage=stageItems.find(s=>s.status==='running');
 const runningReport=reportItems.find(s=>s.status==='running')||reportItems.find(s=>s.status==='pending');
 const current=status==='running'?runningDoc?`Hermes analiza ${runningDoc.name} (${runningDoc.format})`:runningStage?`Etapa en curso: ${runningStage.label}`:report?`Reporte: ${runningReport?.label||'publicando'}`:'Preparando el siguiente paso…':status==='waiting'?'Esperando…':null;
 return {status,reason,azureId,steps,current,url:report?.status==='published'?report.url:null,canRetryReport:report?.status==='failed',counter};
}
