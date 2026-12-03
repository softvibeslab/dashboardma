import path from 'node:path';
import {appendFile,readFile,mkdir} from 'node:fs/promises';

/**
 * Indicadores de consumo (feature 2026-12-03-v4-azure-import-enriquecimiento-inicial,
 * E3 · REQ-010..012).
 *
 * Cada inferencia del perfil Hermes queda contabilizada en un ledger local
 * (`data/onboarding-v4/usage-ledger.jsonl`, un escritor, solo-agregar): tokens de
 * entrada/salida (los reportados por el worker o, si el transporte no los trae,
 * estimados en bytes/4 y marcados `estimated`), duración, etapa, origen y resultado.
 * El ledger alimenta `GET /api/admin/usage`; nunca contiene el contenido de las
 * fuentes, solo métricas.
 */
const now=()=>new Date().toISOString();
const bytes=value=>{try{return Buffer.byteLength(JSON.stringify(value)||'');}catch{return 0;}};
const estimateTokens=value=>Math.max(1,Math.ceil(bytes(value)/4));
const stageOf=payload=>{
 try{return JSON.parse(payload.documentary?.prompt||payload.diagnosis?.prompt||payload.text).stage||null;}catch{return null;}
};

export class UsageLedger{
 constructor({dataDir}={}){
  if(!dataDir)throw Error('UsageLedger requiere dataDir.');
  this.dataDir=dataDir;this.file=path.join(dataDir,'usage-ledger.jsonl');this.queue=Promise.resolve();
 }
 append(entry){
  const run=this.queue.then(async()=>{
   await mkdir(this.dataDir,{recursive:true});
   await appendFile(this.file,JSON.stringify(entry)+'\n',{mode:0o600});
  });
  this.queue=run.catch(()=>{});return run;
 }
 async list(){
  try{
   const text=await readFile(this.file,'utf8');
   // Presupuesto de memoria: solo las últimas 20 000 corridas participan en los reportes.
   return text.split('\n').filter(Boolean).slice(-20000).map(line=>{try{return JSON.parse(line);}catch{return null;}}).filter(Boolean);
  }catch(e){if(e.code==='ENOENT')return [];throw e;}
 }
 async drain(){await this.queue;}
}

/** Decora el perfil por consumidor; la cola de admisión compartida queda intacta. */
export function withUsageTracking(profile,ledger,origin){
 if(!profile)return profile;
 const record=(payload,patch)=>{
  const entry={at:now(),origin,caseId:payload?.caseId||null,runId:payload?.runId||null,actorId:payload?.actorId||null,
   intent:payload?.intent||null,stage:stageOf(payload||{}),...patch};
  void ledger.append(entry);
 };
 return {
  available:(...args)=>profile.available(...args),
  get pending(){return profile.pending;},
  async generate(payload,options){
   const startedAt=Date.now();
   try{
    const result=await profile.generate(payload,options);
    const reported=result?.usage;
    const exact=reported&&Number.isSafeInteger(reported.inputTokens)&&reported.inputTokens>=0&&Number.isSafeInteger(reported.outputTokens)&&reported.outputTokens>=0;
    record(payload,{tokensIn:exact?reported.inputTokens:estimateTokens(payload),tokensOut:exact?reported.outputTokens:estimateTokens(result),
     estimated:!exact,durationMs:Date.now()-startedAt,result:'ok'});
    return result;
   }catch(error){
    record(payload,{tokensIn:estimateTokens(payload),tokensOut:0,estimated:true,durationMs:Date.now()-startedAt,
     result:typeof error?.code==='string'?error.code:'failed'});
    throw error;
   }
  }
 };
}

const INGEST_REASON={'skipped-unsupported':'unsupported-format','skipped-extracted':null,'skipped-existing':null,'ingested':null};
function notReadOf(state){
 const reasons={};
 for(const ingest of state.vaultIngests||[])for(const item of ingest.items||[]){
  const reason=item.outcome==='failed'?item.errorCode||'error':INGEST_REASON[item.outcome]??null;
  if(reason)reasons[reason]=(reasons[reason]||0)+1;
 }
 return reasons;
}

/** Agregación por importación + tarjetas para la UI de indicadores (paginado ≤ 200). */
export function usageReport(entries,cases,config,{limit=50,offset=0}={}){
 const byCase=new Map();
 for(const entry of entries){
  if(!entry?.caseId)continue;
  if(!byCase.has(entry.caseId))byCase.set(entry.caseId,[]);
  byCase.get(entry.caseId).push(entry);
 }
 const imported=cases.filter(c=>!c.deletedAt&&(c.sourceSnapshots||[]).some(s=>s.kind==='azure'||s.snapshot?.root))
  .map(state=>{
   const source=state.sourceSnapshots.find(s=>s.kind==='azure'||s.snapshot?.root);
   const runs=byCase.get(state.id)||[];
   return {caseId:state.id,title:state.functional?.title||'Sin título',importedAt:source?.retrievedAt||state.createdAt||null,
    tokensIn:runs.reduce((n,r)=>n+(r.tokensIn||0),0),tokensOut:runs.reduce((n,r)=>n+(r.tokensOut||0),0),
    runs:runs.slice(-50),autoRuns:(state.autoEnrichRuns||[]).map(({id,cause,presetId,mode,status,reason,errorCode,jobId,startedAt,finishedAt})=>({id,cause,presetId,mode,status,...(reason?{reason}:{}),...(errorCode?{errorCode}:{}),jobId:jobId||null,startedAt,finishedAt:finishedAt||null})),
    notRead:notReadOf(state)};
  })
  .sort((a,b)=>String(b.importedAt).localeCompare(String(a.importedAt))||a.caseId.localeCompare(b.caseId));
 const failuresByStage={},notReadByReason={};
 for(const entry of entries)if(entry?.result&&entry.result!=='ok'){const key=entry.stage||entry.intent||'desconocida';failuresByStage[key]=(failuresByStage[key]||0)+1;}
 for(const row of imported)for(const [reason,count] of Object.entries(row.notRead))notReadByReason[reason]=(notReadByReason[reason]||0)+count;
 const today=now().slice(0,10);
 const runsToday=cases.reduce((n,c)=>n+((c.autoEnrichRuns||[]).filter(r=>!['skipped','disabled'].includes(r.status)&&String(r.startedAt||'').startsWith(today)).length),0);
 const dailyCap=config?.caps?.dailyRuns??null;
 const totalTokensIn=entries.reduce((n,e)=>n+(e?.tokensIn||0),0),totalTokensOut=entries.reduce((n,e)=>n+(e?.tokensOut||0),0);
 const alerts=[];
 if(dailyCap!==null&&runsToday>=dailyCap)alerts.push(`Tope diario alcanzado (${runsToday}/${dailyCap}): el enriquecimiento automático está en pausa hasta mañana.`);
 return {items:imported.slice(offset,offset+limit),total:imported.length,hasMore:offset+limit<imported.length,
  aggregates:{cases:imported.length,totalTokensIn,totalTokensOut,
   avgTokensPerCase:imported.length?Math.round((totalTokensIn+totalTokensOut)/imported.length):0,
   failuresByStage,notReadByReason,runsToday,dailyCap,alerts}};
}
