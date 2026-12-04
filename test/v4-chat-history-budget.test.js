import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm,readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {createV4Server} from '../src/onboarding-v4/server.js';

const service=await import('../src/onboarding-v4/chat-service.js');
const bytes=value=>Buffer.byteLength(JSON.stringify(value));
const turn=(number,answer=`Respuesta ${number}`)=>[
 {role:'user',content:`Pregunta ${number}: conserva la instrucción completa.`},
 {role:'assistant',content:answer}
];
function bounded(history,maxBytes){
 assert.equal(typeof service.boundedChatHistory,'function','Chat must select complete recent turns within a serialized byte budget.');
 return service.boundedChatHistory(history,maxBytes);
}

test('chat history keeps at most six recent complete turns without changing saved messages',()=>{
 const history=Array.from({length:9},(_,index)=>turn(index)).flat(),before=structuredClone(history);
 assert.deepEqual(bounded(history),history.slice(-12));
 assert.deepEqual(history,before);
});

test('chat history counts UTF8 and JSON escaping and retains the exact newest turn',()=>{
 const history=[...turn(1,'😀'.repeat(2200)+' "cita" \\ ruta'),...turn(2,'😀'.repeat(2200)+' "otra cita" \\ ruta')],before=structuredClone(history);
 assert.ok(JSON.stringify(history).length<16000,'character count alone would admit both turns');
 assert.ok(bytes(history)>16000,'serialized UTF8 must enforce the actual budget');
 const selected=bounded(history);
 assert.deepEqual(selected,history.slice(-2));
 assert.ok(bytes(selected)<=16000);
 assert.deepEqual(history,before);
});

test('chat history respects the exact serialized boundary without cutting a human instruction',()=>{
 const history=[...turn(1),...turn(2)],limit=bytes(history);
 assert.deepEqual(bounded(history,limit),history);
 assert.deepEqual(bounded(history,limit-1),history.slice(-2));
});

test('an oversized latest turn produces an empty inference window instead of an older or truncated conversation',()=>{
 const history=[...turn(1),...turn(2,'á'.repeat(16000))],before=structuredClone(history);
 assert.deepEqual(bounded(history),[]);
 assert.deepEqual(history,before);
 assert.deepEqual(bounded([]),[]);
});

test('chat history excludes unanswered failed turns before, between and after complete exchanges',()=>{
 const unanswered=text=>({role:'user',content:text});
 const history=[unanswered('Primer intento sin respuesta'),...turn(1),unanswered('Intento intermedio fallido'),...turn(2),unanswered('Último intento fallido')];
 const before=structuredClone(history);
 assert.deepEqual(bounded(history),[...turn(1),...turn(2)]);
 assert.deepEqual(history,before);
});

test('HTTP chat continues after a 32000-byte answer while the complete answer remains readable',async t=>{
 const dataDir=await mkdtemp(path.join(tmpdir(),'v4-chat-history-budget-'));
 const answer='á'.repeat(16000),currentText='¿Qué falta ahora? Conserva exactamente esta instrucción: "á😀".';
 const user={id:'synthetic-budget-editor',name:'Editor sintético',roles:['editor'],token:'synthetic-history-budget-token-2026'};
 const payloads=[];
 const profile={
  available:async()=>({available:true,profileId:'onboarding-v4',profileRevision:'synthetic-budget-v1',modelMode:'deterministic-fixture',capabilities:{ask:true,propose:true}}),
  generate:async payload=>{
   payloads.push(structuredClone(payload));
   if(bytes(payload.history)>16000)throw Object.assign(Error('Synthetic provider history budget exceeded'),{code:'context-limit'});
   return {text:payloads.length===1?answer:'Continuamos con el contexto vigente.',operations:[],citations:[],coverage:payload.context.coverage,profile:{profileId:'onboarding-v4'}};
  }
 };
 const server=createV4Server({dataDir,users:[user],authMode:'local-review',chatProfile:profile});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 t.after(async()=>{server.closeAllConnections();await new Promise(resolve=>server.close(resolve));await rm(dataDir,{recursive:true,force:true});});
 const origin=`http://127.0.0.1:${server.address().port}`,base=origin+'/dashboard/onboarding-v4/api';
 const login=await fetch(base+'/login',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify({token:user.token})});
 assert.equal(login.status,200);
 const cookie=login.headers.get('set-cookie').split(';')[0];
 async function request(route,body){
  const response=await fetch(base+route,{method:body?'POST':'GET',headers:{origin,cookie,'content-type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});
  const value=await response.json();return {status:response.status,value};
 }
 const created=await request('/cases',{clientRequestId:randomUUID(),title:'Requerimiento sintético de presupuesto'});
 assert.equal(created.status,201);
 const state=created.value.case;
 const opened=await request(`/cases/${state.id}/chat/sessions`,{clientRequestId:randomUUID()});
 assert.equal(opened.status,201);
 const sessionPath=`/cases/${state.id}/chat/sessions/${opened.value.session.id}`;
 async function send(text){
  const sent=await request(sessionPath+'/messages',{clientRequestId:randomUUID(),expectedRevision:state.revision,intent:'ask',text,section:'context'});
  assert.equal(sent.status,202);
  for(let index=0;index<200;index++){
   const result=await request(sessionPath+'/runs/'+sent.value.run.id);
   assert.equal(result.status,200);
   if(['completed','failed','obsolete','cancelled','interrupted'].includes(result.value.run.status))return result.value;
   await new Promise(resolve=>setTimeout(resolve,10));
  }
  throw Error('Synthetic history-budget run did not finish.');
 }
 assert.equal(Buffer.byteLength(answer),32000);
 const first=await send('Explica el contexto sintético.');
 assert.equal(first.run.status,'completed');
 const second=await send(currentText);
 assert.equal(second.run.status,'completed','A large saved answer must not overflow the next inference window.');
 assert.equal(payloads.length,2,'No automatic additional inference is needed.');
 assert.deepEqual(payloads[1].history,[],'The newest oversized turn cannot be cut or replaced by older history.');
 assert.equal(payloads[1].text,currentText);
 const saved=await request(sessionPath+'/messages');
 assert.equal(saved.status,200);
 assert.equal(saved.value.items.length,4);
 assert.equal(saved.value.items.find(item=>item.id===first.message.id).text,answer,'Inference compaction must not edit the durable conversation.');
 assert.equal(saved.value.items.find(item=>item.role==='user'&&item.text===currentText).text,currentText);
 const unchanged=await request(`/cases/${state.id}`);
 assert.equal(unchanged.value.case.revision,state.revision);
 assert.deepEqual(unchanged.value.case.functional,state.functional);
 await t.test('HTTP inference discloses its reduced conversation window without modifying the durable context capture',async()=>{
  assert.equal(payloads[1].context.coverage.partial,true,'Omitting prior conversation must disclose partial context to the model.');
  assert.ok(Array.isArray(payloads[1].context.coverage.limitations));
  assert.match(payloads[1].context.coverage.limitations.join(' '),/ventana.*conversaci[oó]n|historial|conversation.*window/i);
  const firstRecord=JSON.parse(await readFile(path.join(dataDir,'chat','runs',first.run.id+'.json'),'utf8'));
  const secondRecord=JSON.parse(await readFile(path.join(dataDir,'chat','runs',second.run.id+'.json'),'utf8'));
  assert.deepEqual(secondRecord.context,firstRecord.context,'The same source capture remains unchanged by the inference-only history window.');
  assert.deepEqual(secondRecord.context.manifest,payloads[1].context.manifest);
  assert.deepEqual(secondRecord.context.sources,payloads[1].context.sources);
  assert.equal(secondRecord.context.coverage.partial,false,'Stored source coverage must not be rewritten as a conversation-window limitation.');
 });
});
