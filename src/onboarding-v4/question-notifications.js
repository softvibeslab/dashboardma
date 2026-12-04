import {randomUUID} from 'node:crypto';
import {hash,fail} from './model.js';
import {questionIsConfirmed,questionDetail,questionCoordination,questionContentHash} from './question-state.js';
const channels=['email','teams'];
const pending=new Set(['queued','pending-config','failed-safe']);
const snapshot=(s,q)=>({questionVersion:questionDetail(s,q.id)?.questionVersion||0,decisionVersion:questionDetail(s,q.id)?.decisionVersion||0,dueAt:questionCoordination(s,q.id)?.dueAt||null,ownerId:q.ownerId,questionHash:questionContentHash(q)});
const validDestination=d=>d?.authorized===true&&typeof d.ref==='string'&&d.ref.length>0&&d.ref.length<=500&&typeof d.address==='string'&&d.address.length>0&&d.address.length<=500;
const safeOutcome=r=>r&&['accepted','not-sent','unknown'].includes(r.outcome)?r:{outcome:'unknown'};
/** No concrete provider or credentials: callers inject authorized bindings explicitly. */
export class QuestionNotificationService {
 constructor({caseStore,mode='disabled',policy=null,adapters={},resolveDestination=async()=>null,clock=()=>Date.now(),timeoutMs=15000}={}){
  if(!caseStore||!['disabled','dry-run','live'].includes(mode))throw Error('Invalid notification configuration');
  if(policy&&(typeof policy.version!=='number'||!Array.isArray(policy.thresholds)||policy.thresholds.length>10||policy.thresholds.some(t=>typeof t.id!=='string'||!t.id||!Number.isSafeInteger(t.offsetMs)||t.offsetMs<0)||new Set(policy.thresholds.map(t=>t.id)).size!==policy.thresholds.length))throw Error('Invalid notification policy');
  Object.assign(this,{store:caseStore,mode,policy,adapters,resolveDestination,clock,timeoutMs});
 }
 at(){return new Date(this.clock()).toISOString();}
 async state(id){const s=await this.store.read(id);if(!s)fail(404,'not-found','Requerimiento no encontrado.');return s;}
 current(s,row){const q=s.functional.questions.find(q=>q.id===row.questionId);return Boolean(q&&q.ownerId&&!questionIsConfirmed(s,q)&&hash(snapshot(s,q))===row.subjectHash&&this.policy?.approved===true&&this.policy.version===row.policyVersion&&this.policy.thresholds.some(t=>t.id===row.thresholdId&&t.offsetMs===row.offsetMs));}
 record(s,row,status,extra={}){Object.assign(row,{status,...extra});row.history||=[];row.history.push({status,at:this.at()});s.audit.push({type:'question.notification.'+status,questionId:row.questionId,notificationId:row.id,channel:row.channel,at:this.at()});}
 async resolve(s,row){try{const d=await this.resolveDestination({state:s,caseId:s.id,questionId:row.questionId,ownerId:row.ownerId,channel:row.channel});return validDestination(d)?d:null;}catch{return null;}}
 async evaluate(caseId){
  return this.store.serial(async()=>{
   const s=await this.state(caseId);s.questionNotificationOutbox||=[];const rows=s.questionNotificationOutbox;
   for(const row of rows)if(pending.has(row.status)&&!this.current(s,row))this.record(s,row,'cancelled');
   if(this.policy?.approved===true)for(const q of s.functional.questions){
    const subject=snapshot(s,q),due=Date.parse(subject.dueAt);if(!q.ownerId||!Number.isFinite(due)||questionIsConfirmed(s,q))continue;
    for(const threshold of this.policy.thresholds){if(this.clock()<due-threshold.offsetMs)continue;
     for(const channel of channels){const dedupeKey=hash({caseId:s.id,questionId:q.id,...subject,policyVersion:this.policy.version,thresholdId:threshold.id,channel});if(rows.some(r=>r.dedupeKey===dedupeKey))continue;
      const row={id:randomUUID(),dedupeKey,caseId:s.id,questionId:q.id,...subject,subjectHash:hash(subject),policyVersion:this.policy.version,thresholdId:threshold.id,offsetMs:threshold.offsetMs,channel,attempts:0,createdAt:this.at(),history:[]};
      const destination=await this.resolve(s,row);row.destinationRef=destination?.ref||null;row.destinationHash=destination?hash(destination.address):null;
      this.record(s,row,this.mode!=='disabled'&&destination&&(this.mode==='dry-run'||this.adapters[channel]?.send)?'queued':'pending-config');rows.push(row);
     }
    }
   }
   // Reconfigure only unsent rows. Unknown/sending/accepted rows never become queued.
   for(const row of rows)if(row.status==='pending-config'&&this.mode!=='disabled'&&this.current(s,row)){const d=await this.resolve(s,row);if(d&&(this.mode==='dry-run'||this.adapters[row.channel]?.send)){row.destinationRef=d.ref;row.destinationHash=hash(d.address);this.record(s,row,'queued');}}
   await this.store.write(s);return this.project(s);
  });
 }
 async dispatch(caseId){
  if(this.mode==='disabled')return this.project(await this.state(caseId));
  for(const channel of channels){
   const reserved=await this.store.serial(async()=>{const s=await this.state(caseId);let selected;
    for(const row of s.questionNotificationOutbox||[]){if(row.channel!==channel||row.status!=='queued')continue;if(!this.current(s,row)){this.record(s,row,'cancelled');continue;}
     const d=await this.resolve(s,row);if(!d){this.record(s,row,'pending-config');continue;}if(row.destinationHash!==hash(d.address)||row.destinationRef!==d.ref){this.record(s,row,'cancelled',{errorCode:'destination-changed'});continue;}
     if(this.mode==='dry-run'){this.record(s,row,'simulated');continue;}
     if(!this.adapters[channel]?.send){this.record(s,row,'pending-config');continue;}
     row.attempts++;row.attemptedAt=this.at();this.record(s,row,'sending');selected={row:structuredClone(row),destination:d.address};break;
    }await this.store.write(s);return selected;
   });if(!reserved)continue;
   const {row,destination}=reserved;let result,timer;
   try{result=safeOutcome(await Promise.race([this.adapters[channel].send({idempotencyKey:row.dedupeKey,destination,message:{title:'Pregunta pendiente de respuesta',dueAt:row.dueAt,casePath:`/dashboard/onboarding-v4/#case/${caseId}/questions`}}),new Promise(resolve=>{timer=setTimeout(()=>resolve({outcome:'unknown'}),this.timeoutMs);})]));}catch{result={outcome:'unknown'};}finally{clearTimeout(timer);}
   await this.store.serial(async()=>{const s=await this.state(caseId),current=s.questionNotificationOutbox?.find(r=>r.id===row.id);if(!current||current.attempts!==row.attempts||!['sending','unknown'].includes(current.status))return;
    const receipt={...(typeof result.providerMessageId==='string'?{providerMessageId:result.providerMessageId.slice(0,500)}:{}),outcome:result.outcome};
    this.record(s,current,result.outcome==='accepted'?'provider-accepted':result.outcome==='not-sent'?'failed-safe':'unknown',{receipt,...(receipt.providerMessageId?{providerMessageId:receipt.providerMessageId}:{})});await this.store.write(s);
   });
  }
  return this.project(await this.state(caseId));
 }
 async recover(){for(const listed of await this.store.list())await this.store.serial(async()=>{const s=await this.state(listed.id);let changed=false;for(const row of s.questionNotificationOutbox||[])if(row.status==='sending'){this.record(s,row,'unknown',{errorCode:'interrupted-after-reservation'});changed=true;}if(changed)await this.store.write(s);});}
 async retrySafe(caseId,id){return this.store.serial(async()=>{const s=await this.state(caseId),row=s.questionNotificationOutbox?.find(r=>r.id===id);if(!row||row.status!=='failed-safe'||row.receipt?.outcome!=='not-sent')fail(409,'notification-uncertain','Solo puede reintentarse un envío comprobado como no realizado.');if(!this.current(s,row))fail(409,'notification-stale','El pendiente cambió.');this.record(s,row,'queued');await this.store.write(s);return this.project(s);});}
 async reconcile(caseId,id){const s=await this.state(caseId),row=s.questionNotificationOutbox?.find(r=>r.id===id);if(!row||row.status!=='unknown')return null;const adapter=this.adapters[row.channel];if(!adapter?.lookup)return null;let result;try{result=safeOutcome(await adapter.lookup({idempotencyKey:row.dedupeKey,providerMessageId:row.providerMessageId}));}catch{return null;}return this.store.serial(async()=>{const next=await this.state(caseId),r=next.questionNotificationOutbox?.find(r=>r.id===id);if(r?.status!=='unknown')return null;if(result.outcome==='accepted'){this.record(next,r,'provider-accepted',{providerMessageId:typeof result.providerMessageId==='string'?result.providerMessageId.slice(0,500):r.providerMessageId});await this.store.write(next);}return this.project(next);});}
 project(state,questionId){return (state.questionNotificationOutbox||[]).filter(r=>!questionId||r.questionId===questionId).map(({id,questionId,channel,status,attemptedAt,createdAt})=>({id,questionId,channel,status,lastAttemptAt:attemptedAt||null,createdAt}));}
}
