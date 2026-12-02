// Operator-only: temporary local HTTP store; never opens a production case.
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {createV4Server} from '../src/onboarding-v4/server.js';
import {resolveV4Runtime} from '../src/onboarding-v4/runtime-config.js';
import {HermesProfileClient} from '../src/onboarding-v4/hermes-profile-client.js';

const runtime=resolveV4Runtime(process.env),native=new HermesProfileClient({socketPath:runtime.chat.socketPath,key:runtime.chat.key});
const health=await native.available();assert.equal(health.available,true);
const directory=await mkdtemp(path.join(tmpdir(),'v4-budget-real-')),token=randomUUID()+randomUUID(),largeAnswer='á'.repeat(16000);
let calls=0,historyBytes=null,windowDisclosed=false;
const profile={available:()=>native.available(),generate:async(payload,options)=>{
 calls++;
 if(calls===1)return {text:largeAnswer,operations:[],citations:[],coverage:payload.context.coverage};
 historyBytes=Buffer.byteLength(JSON.stringify(payload.history));
 windowDisclosed=payload.context.coverage.partial&&payload.context.coverage.limitations.some(text=>text.includes('Ventana de conversación'));
 assert.equal(historyBytes,2);assert.equal(windowDisclosed,true);
 return native.generate(payload,options);
}};
const server=createV4Server({dataDir:directory,authMode:'local-review',users:[{id:'synthetic-budget-editor',name:'Editor sintético',roles:['editor'],token}],chatProfile:profile});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const origin=`http://127.0.0.1:${server.address().port}`,base=origin+'/dashboard/onboarding-v4/api';let cookie;
const request=async(route,body)=>{
 const response=await fetch(base+route,{method:body?'POST':'GET',headers:{origin,'content-type':'application/json',...(cookie?{cookie}:{})},...(body?{body:JSON.stringify(body)}:{})});
 if(route==='/login')cookie=response.headers.get('set-cookie').split(';')[0];
 const result=await response.json();assert.ok(response.ok,JSON.stringify({status:response.status,code:result.error?.code}));return result;
};
try{
 await request('/login',{token});let state=(await request('/cases',{clientRequestId:randomUUID(),title:'Validación sintética de revisión antes de publicar'})).case;
 state=(await request(`/cases/${state.id}/functional`,{clientRequestId:randomUUID(),expectedRevision:state.revision,functional:{need:'Antes de publicar se requiere una revisión humana de la propuesta.'}})).case;
 const session=(await request(`/cases/${state.id}/chat/sessions`,{clientRequestId:randomUUID()})).session,root=`/cases/${state.id}/chat/sessions/${session.id}`;
 const send=async text=>{
  const created=await request(root+'/messages',{clientRequestId:randomUUID(),expectedRevision:state.revision,intent:'ask',text,section:'context'});
  for(let n=0;n<160;n++){
   const result=await request(root+'/runs/'+created.run.id);
   if(!['queued','preparing-context','running'].includes(result.run.status)){assert.equal(result.run.status,'completed',JSON.stringify(result.run.error));return result;}
   await new Promise(resolve=>setTimeout(resolve,500));
  }
  throw Error('Synthetic chat deadline');
 };
 const first=await send('Respuesta sintética larga para reproducir la ventana previa.');
 const second=await send('Lee authorized_context. ¿Qué falta antes de publicar? Responde brevemente con una cita a la evidencia leída; no inventes decisiones.');
 assert.ok(second.message.text&&second.message.citations.length);
 const saved=await request(root+'/messages');assert.equal(saved.items.find(item=>item.id===first.message.id).text,largeAnswer);
 assert.equal((await request('/cases/'+state.id)).case.revision,state.revision);
 console.log(JSON.stringify({result:'PASS',productionCaseWrites:0,syntheticStoredAnswerBytes:Buffer.byteLength(largeAnswer),inferenceHistoryBytes:historyBytes,windowDisclosed,originalConversationPreserved:true,realAnswerCompleted:true,profileRevision:health.profileRevision}));
}finally{server.closeAllConnections();await new Promise(resolve=>server.close(resolve));await rm(directory,{recursive:true,force:true});}
