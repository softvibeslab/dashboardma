import http from 'node:http';
import path from 'node:path';

export const HERMES_PROFILE_ID='onboarding-v4';
export const HERMES_RUNTIME_COMMIT='ae2a81ccc00e9b7c06301523e5bb09608397149c';
const isolationKeys=['hostHomeHidden','hostWorkspacesHidden','credentialsHidden','networkDisabled','runtimeReadOnly','profileReadOnly','capabilitiesDropped'];
const error=(code,message='Hermes no pudo completar la tarea. Conserva tu trabajo e inténtalo nuevamente cuando esté disponible.',status=503)=>Object.assign(new Error(message),{code,status});
const validProfile=(p,allowFixture)=>Boolean(p&&p.profileId===HERMES_PROFILE_ID&&/^[a-f0-9]{64}$/.test(p.profileRevision)&&p.hermesCommit===HERMES_RUNTIME_COMMIT&&
  (p.modelMode==='real-provider'||allowFixture&&p.modelMode==='deterministic-fixture')&&isolationKeys.every(key=>p.isolation?.[key]===true));
const allowedCodes=new Set(['busy','capacity','context-limit','request-conflict','interrupted-no-retry','timeout','invalid-output','input-schema','scope-required','source-unbound','capability-denied','profile-changed','provider-unavailable','provider-incomplete','provider-output-limit','native-worker-failed']);

/** Private Unix transport. The browser never receives this mediator key. */
export class HermesProfileClient{
 #socketPath;#key;#timeoutMs;#allowFixture;
 constructor({socketPath='',key='',timeoutMs=65000,allowFixture=false}={}){
  if(socketPath&&(!path.isAbsolute(socketPath)||socketPath.includes('\0')))throw error('profile-config','El socket Hermes debe ser una ruta privada absoluta.',400);
  if(!Number.isSafeInteger(timeoutMs)||timeoutMs<1000||timeoutMs>70000)throw error('profile-config','Tiempo Hermes inválido.',400);
  this.#socketPath=socketPath;this.#key=key;this.#timeoutMs=timeoutMs;this.#allowFixture=allowFixture===true;
 }
 configured(){return Boolean(this.#socketPath&&typeof this.#key==='string'&&this.#key.length>=32);}
 async #request(route,payload,{signal,timeoutMs=this.#timeoutMs}={}){
  if(!this.configured())throw error('profile-unavailable','El perfil Hermes de V4 todavía no está disponible.');
  const body=JSON.stringify(payload);
  if(Buffer.byteLength(body)>120000)throw error('context-limit','El contexto supera el presupuesto del perfil.',413);
  return new Promise((resolve,reject)=>{
   let settled=false;const finish=(err,value)=>{if(settled)return;settled=true;signal?.removeEventListener('abort',abort);err?reject(err):resolve(value);};
   const req=http.request({socketPath:this.#socketPath,path:route,method:'POST',headers:{authorization:'Bearer '+this.#key,'content-type':'application/json','content-length':Buffer.byteLength(body)}},res=>{
    let size=0;const chunks=[];
    res.on('data',chunk=>{size+=chunk.length;if(size>262144){req.destroy();finish(error('invalid-output'));}else chunks.push(chunk);});
    res.on('end',()=>{
     let value;try{value=JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{return finish(error('invalid-output'));}
     if(res.statusCode!==200){const code=allowedCodes.has(value?.error)?value.error:'profile-unavailable';return finish(error(code,undefined,res.statusCode===409?409:503));}
     finish(null,value);
    });
    res.on('error',()=>finish(error('profile-unavailable')));
   });
   const abort=()=>{req.destroy();finish(error('cancelled','La solicitud se canceló. Una inferencia ya admitida puede estar terminando.',409));};
   req.on('error',()=>finish(error('profile-unavailable')));
   req.setTimeout(timeoutMs,()=>{req.destroy();finish(error('timeout','Hermes superó el tiempo disponible. El trabajo no se repetirá automáticamente.'));});
   signal?.addEventListener('abort',abort,{once:true});
   if(signal?.aborted)return abort();
   req.end(body);
  });
 }
 async available(){
  if(!this.configured())return {available:false,profileId:HERMES_PROFILE_ID,code:'profile-unavailable'};
  try{const result=await this.#request('/health',{}, {timeoutMs:5000});return {...result,available:result.available===true&&validProfile(result,this.#allowFixture)};}
  catch{return {available:false,profileId:HERMES_PROFILE_ID,code:'profile-unavailable'};}
 }
 async generate(payload,{signal,onProgress}={}){
  const health=await this.available();
  if(!health.available)throw error('profile-unavailable','El perfil Hermes dedicado no está disponible.');
  if(!payload||!['ask','propose','documentary','diagnose'].includes(payload.intent))throw error('input-schema','Intención Hermes inválida.',400);
  if(payload.intent==='diagnose'&&health.capabilities?.diagnose!==true)throw error('profile-unavailable','El diagnóstico contextual todavía no está disponible en este perfil.');
  await onProgress?.({status:'running',profileId:HERMES_PROFILE_ID});
  const result=await this.#request('/execute',payload,{signal});
  if(!validProfile(result.profile,this.#allowFixture)||result.profile.profileRevision!==health.profileRevision||result.runId!==payload.runId||result.actorId!==payload.actorId||result.caseId!==payload.caseId||result.contextHash!==payload.context?.manifest?.hash)throw error('invalid-output');
  if(payload.intent==='documentary'||payload.intent==='diagnose'){
   const output=result[payload.intent==='diagnose'?'diagnosisOutput':'documentaryOutput'];
   if(!output||typeof output!=='object'||Array.isArray(output))throw error('invalid-output');
  }else if(typeof result.text!=='string'||!result.text.trim()||!Array.isArray(result.operations)||!Array.isArray(result.citations)||payload.intent==='ask'&&result.operations.length)throw error('invalid-output');
  return result;
 }
}
