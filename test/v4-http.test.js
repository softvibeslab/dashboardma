import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,writeFile,rm,mkdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {randomUUID,createHmac} from 'node:crypto';
let createV4Server;
try { ({createV4Server}=await import('../src/onboarding-v4/server.js')); }
catch(e) { if(e.code!=='ERR_MODULE_NOT_FOUND')throw e; }
const prefix='/dashboard/onboarding-v4';
const identities=[
 {id:'ba',name:'Analista de prueba',roles:['editor','coordinator'],token:'synthetic-ba-review-token'},
 {id:'reviewer',name:'Responsable funcional',roles:['reviewer'],token:'synthetic-functional-review-token'},
 {id:'qa',name:'QA de prueba',roles:['qa'],token:'synthetic-qa-review-token'},
 {id:'peer',name:'Revisor no asignado',roles:['reviewer'],token:'synthetic-peer-review-token'},
];
async function fixture(t,options={}){
 assert.equal(typeof createV4Server,'function','V4 HTTP contract must be implemented');
 const dir=await mkdtemp(path.join(tmpdir(),'dashboardma-v4-http-'));
 const server=createV4Server({dataDir:path.join(dir,'v4'),users:identities,authMode:'local-review',...options});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const origin=`http://127.0.0.1:${server.address().port}`;const cookies={};
 t.after(async()=>{server.closeAllConnections?.();await new Promise(r=>server.close(r));await rm(dir,{recursive:true,force:true});});
 async function req(route,{actor='ba',method='GET',body,headers={}}={}){
  const r=await fetch(origin+prefix+route,{method,headers:{...(cookies[actor]?{cookie:cookies[actor]}:{}),...(method==='POST'?{origin,'content-type':'application/json'}:{}),...headers},...(body===undefined?{}:{body:JSON.stringify(body)})});
  const text=await r.text();let data;try{data=JSON.parse(text);}catch{data=text;}
  return {status:r.status,data,headers:r.headers};
 }
 async function login(actor){const r=await req('/api/login',{method:'POST',body:{token:identities.find(u=>u.id===actor).token},actor:'none'});assert.equal(r.status,200);cookies[actor]=r.headers.get('set-cookie').split(';')[0];return r;}
 const create=async(title='Funcionalidad de prueba',clientRequestId=randomUUID())=>{const r=await req('/api/cases',{method:'POST',body:{title,clientRequestId}});assert.ok([200,201].includes(r.status),JSON.stringify(r.data));return r.data.case;};
 return {server,dir,origin,req,login,create,cookies};
}
const functional=()=>({title:'Buscar productos',initiative:'Piloto',need:'Encontrar un producto',inScope:['Buscar por nombre'],outOfScope:['Recomendaciones'],actors:['Usuario interno'],processSteps:['Escribir consulta','Leer resultados'],preconditions:['Catálogo disponible'],dependencies:['Catálogo'],businessRules:['Ignorar mayúsculas'],wireframes:['Campo y lista'],criteria:[{id:'C1',text:'PAN encuentra pan',expectedOutcome:'Se muestra pan',sourceRefs:[]}],scenarios:[{id:'S1',criterionId:'C1',preconditions:'Catálogo de prueba',steps:['Buscar PAN'],expectedResult:'pan',testData:'Simulado IA',status:'planned'}],questions:[]});
async function complete(f,c){
 let r=await f.req(`/api/cases/${c.id}/functional`,{method:'POST',body:{expectedRevision:c.revision,clientRequestId:randomUUID(),functional:functional(),sectionDeclarations:{}}});assert.equal(r.status,200,JSON.stringify(r.data));c=r.data.case;
 r=await f.req(`/api/cases/${c.id}/assignments`,{method:'POST',body:{expectedRevision:c.revision,clientRequestId:randomUUID(),functionalOwnerId:'ba',functionalApproverId:'reviewer',criterionReviewers:{C1:'qa'}}});assert.equal(r.status,200,JSON.stringify(r.data));return r.data;
}

test('V4 HTTP isolates sessions, routes, input origins and private exports',async t=>{
 const f=await fixture(t);assert.equal((await f.req('/api/cases')).status,401);assert.equal((await fetch(f.origin+'/dashboard/onboarding-v3/api/state')).status,404);
 assert.equal((await f.req('/api/access',{headers:{cookie:'v3_session=not-v4'}})).status,401);
 const logged=await f.login('ba');assert.match(logged.headers.get('set-cookie'),/v4_session=.*HttpOnly/);
 const access=await f.req('/api/access');assert.equal(access.data.actor.id,'ba');assert.equal(access.data.permissions.canEdit,true);assert.ok(!JSON.stringify(access.data).includes('synthetic-ba-review-token'));
 assert.equal((await f.req('/api/cases',{method:'POST',headers:{origin:'https://untrusted.invalid'},body:{title:'X',clientRequestId:randomUUID()}})).status,403);
 const c=await f.create();assert.equal((await f.req(`/api/cases/${c.id}/functional-export`,{actor:'none'})).status,401);
 const exported=await f.req(`/api/cases/${c.id}/functional-export?format=markdown`);assert.equal(exported.status,200);assert.match(exported.data,/Borrador|pendiente/i);assert.match(exported.headers.get('content-disposition'),/attachment/);
 assert.equal((await f.req('/api/cases',{method:'POST',body:{title:'X',clientRequestId:randomUUID(),actor:'reviewer'}})).status,400);
});

test('V4 HTTP creates independent durable cases with idempotent creation and contextual filters',async t=>{
 const f=await fixture(t);await f.login('ba');await f.login('qa');const key=randomUUID();const a=await f.create('Consultar catálogo',key);const again=await f.create('Consultar catálogo',key);assert.equal(a.id,again.id);
 const b=await f.create('Ver disponibilidad');assert.notEqual(a.id,b.id);
 let listed=await f.req('/api/cases?scope=team');assert.equal(listed.data.total,2);
 assert.equal((await f.req('/api/cases?scope=mine',{actor:'qa'})).data.total,0);
 assert.equal((await f.req('/api/cases?q=cat%C3%A1logo')).data.total,1);
 assert.equal((await f.req('/api/cases?q=sin-coincidencias')).data.total,0);
 assert.equal((await f.req('/api/cases?limit=0')).status,400);
 const disk=JSON.parse(await readFile(path.join(f.dir,'v4/cases',a.id+'.json'),'utf8'));assert.equal(disk.functional.title,'Consultar catálogo');
 assert.equal((await f.req('/api/cases',{method:'POST',body:{title:'Otro contenido',clientRequestId:key}})).status,409);
});

test('V4 HTTP enforces independent reviews and immutable accepted handoff; old acceptance cannot revive',async t=>{
 const f=await fixture(t);for(const id of ['ba','qa','reviewer','peer'])await f.login(id);
 let v=await complete(f,await f.create());const id=v.case.id;
 let r=await f.req(`/api/cases/${id}/submit-review`,{method:'POST',body:{expectedRevision:v.case.revision,clientRequestId:randomUUID()}});assert.equal(r.status,200,JSON.stringify(r.data));v=r.data;
 r=await f.req(`/api/cases/${id}/functional-decision`,{actor:'peer',method:'POST',body:{expectedRevision:v.case.revision,clientRequestId:randomUUID(),functionalVersion:v.case.functionalVersion,functionalHash:v.functionalHash,decision:'accept',reason:''}});assert.equal(r.status,403);
 r=await f.req(`/api/cases/${id}/criteria/C1/review`,{actor:'qa',method:'POST',body:{expectedRevision:v.case.revision,clientRequestId:randomUUID(),criterionVersion:v.case.functional.criteria.find(c=>c.id==='C1').criterionVersion,subjectHash:v.criterionHashes.C1,decision:'accept',reason:'Criterio verificable'}});assert.equal(r.status,200,JSON.stringify(r.data));v=r.data;
 r=await f.req(`/api/cases/${id}/functional-decision`,{actor:'reviewer',method:'POST',body:{expectedRevision:v.case.revision,clientRequestId:randomUUID(),functionalVersion:v.case.functionalVersion,functionalHash:v.functionalHash,decision:'accept',reason:'Alcance confirmado'}});assert.equal(r.status,200,JSON.stringify(r.data));v=r.data;assert.equal(v.case.workflowState,'accepted');
 r=await f.req(`/api/cases/${id}/handoffs`,{method:'POST',body:{expectedRevision:v.case.revision,clientRequestId:randomUUID(),functionalVersion:v.case.functionalVersion,functionalHash:v.functionalHash}});assert.equal(r.status,200,JSON.stringify(r.data));v=r.data;assert.equal(v.case.workflowState,'accepted');
 const handoff=v.case.handoffs.at(-1);const historical=(await f.req(`/api/cases/${id}/handoffs/${handoff.id}`)).data;
 const edited=functional();edited.need='Nueva necesidad';r=await f.req(`/api/cases/${id}/functional`,{method:'POST',body:{expectedRevision:v.case.revision,clientRequestId:randomUUID(),functional:edited,sectionDeclarations:{}}});assert.equal(r.status,200);v=r.data;
 r=await f.req(`/api/cases/${id}/functional`,{method:'POST',body:{expectedRevision:v.case.revision,clientRequestId:randomUUID(),functional:functional(),sectionDeclarations:{}}});assert.equal(r.status,200);v=r.data;assert.notEqual(v.case.workflowState,'accepted');
 assert.equal((await f.req(`/api/cases/${id}/handoffs`,{method:'POST',body:{expectedRevision:v.case.revision,clientRequestId:randomUUID(),functionalVersion:v.case.functionalVersion,functionalHash:v.functionalHash}})).status,409);
 assert.deepEqual((await f.req(`/api/cases/${id}/handoffs/${handoff.id}`)).data,historical);
});

test('V4 HTTP serializes conflicting writes and keeps comments non-authoritative',async t=>{
 const f=await fixture(t);await f.login('ba');await f.login('qa');let v=await complete(f,await f.create());const rev=v.case.revision,id=v.case.id;
 const post=value=>f.req(`/api/cases/${id}/functional`,{method:'POST',body:{expectedRevision:rev,clientRequestId:randomUUID(),functional:{...functional(),need:value},sectionDeclarations:{}}});
 const two=await Promise.all([post('Alcance A'),post('Alcance B')]);assert.deepEqual(two.map(r=>r.status).sort(),[200,409]);
 v=(await f.req(`/api/cases/${id}`)).data;const version=v.case.functionalVersion;
 const c=await f.req(`/api/cases/${id}/comments`,{actor:'qa',method:'POST',body:{expectedRevision:v.case.revision,clientRequestId:randomUUID(),targetType:'criterion',targetId:'C1',subjectHash:v.criterionHashes.C1,text:'Revisar este criterio'}});assert.equal(c.status,200,JSON.stringify(c.data));assert.equal(c.data.case.functionalVersion,version);assert.equal(c.data.case.comments.at(-1).author,'qa');
});

test('V4 HTTP SSO consumes exact signed identities without local fallback',async t=>{
 assert.equal(typeof createV4Server,'function');assert.throws(()=>createV4Server({authMode:'sso'}),/secret|SESSION/i);
 const secret='synthetic-v4-sso-session-secret';const f=await fixture(t,{authMode:'sso',sessionSecret:secret,users:[{id:'ba',tid:'tenant-test',oid:'person-test',roles:['editor']}]});
 const cookie=claims=>{const body=Buffer.from(JSON.stringify({exp:Math.floor(Date.now()/1000)+600,...claims})).toString('base64url');return 'ma_ct_session='+body+'.'+createHmac('sha256',secret).update(body).digest('base64url');};
 assert.equal((await f.req('/api/cases',{headers:{cookie:cookie({tid:'tenant-test',oid:'unassigned'})}})).status,403);
 assert.equal((await f.req('/api/cases',{headers:{cookie:cookie({tid:'tenant-test',oid:'person-test'})}})).status,200);
 assert.equal((await f.req('/api/cases',{headers:{cookie:'ma_ct_session=malformed.x'}})).status,401);
 assert.equal((await f.req('/api/login',{method:'POST',body:{token:'synthetic-ba-review-token'}})).status,403);
});

test('V4 HTTP GET does not infer or read Azure and absent integrations remain explicit',async t=>{
 let reads=0,generations=0;
 const integrations={available:async()=>({azure:false,ai:false}),read:async()=>{reads++;throw Error('should not read');},generate:async()=>{generations++;throw Error('should not generate');},preview:()=>{throw Object.assign(Error('No configurada'),{status:503});}};
 const f=await fixture(t,{integrations});await f.login('ba');const c=await f.create();let r=await f.req(`/api/cases/${c.id}`);assert.equal(r.data.integrations.ai.enabled,false);assert.equal(r.data.integrations.azure.enabled,false);
 await f.req('/api/cases');await f.req(`/api/cases/${c.id}`);assert.equal(reads,0);assert.equal(generations,0);
 r=await f.req(`/api/cases/${c.id}/ai/generate`,{method:'POST',body:{expectedRevision:c.revision,executionId:randomUUID(),purpose:'enrich',includeSummary:false}});assert.equal(r.status,503);assert.equal(generations,0);
});


test('V4 functional export preserves scenarios, declarations and acceptance evidence',async t=>{
 const f=await fixture(t);await f.login('ba');const v=await complete(f,await f.create());
 const doc=await f.req(`/api/cases/${v.case.id}/functional-export?format=markdown`);
 assert.equal(doc.status,200);assert.ok(doc.data.includes(v.functionalHash));assert.match(doc.data,/## Escenarios/);assert.match(doc.data,/Buscar PAN/);assert.match(doc.data,/Simulado IA/);
 const json=await f.req(`/api/cases/${v.case.id}/functional-export?format=json`);
 assert.deepEqual(json.data.sectionDeclarations,{});assert.deepEqual(json.data.criteriaReviews,[]);assert.equal(json.data.functionalHash,v.functionalHash);
});

test('V4 HTTP binds idempotency to decoded question targets',async t=>{
 const f=await fixture(t);await f.login('ba');await f.login('qa');let c=await f.create();
 const draft=functional();draft.questions=[{id:'Q:1',text:'Pregunta uno',ownerId:'qa',blocking:true,answer:'',rationale:''},{id:'Q:2',text:'Pregunta dos',ownerId:'qa',blocking:true,answer:'',rationale:''}];
 let result=await f.req(`/api/cases/${c.id}/functional`,{method:'POST',body:{expectedRevision:c.revision,clientRequestId:randomUUID(),functional:draft,sectionDeclarations:{}}});assert.equal(result.status,200);c=result.data.case;
 const input={expectedRevision:c.revision,clientRequestId:randomUUID(),answer:'Sí',rationale:'Dato sintético confirmado'};
 result=await f.req(`/api/cases/${c.id}/questions/Q%3A1/answer`,{actor:'qa',method:'POST',body:input});assert.equal(result.status,200,JSON.stringify(result.data));assert.equal(result.data.case.functional.questions[0].answer,'Sí');
 assert.equal((await f.req(`/api/cases/${c.id}/questions/Q%3A1/answer`,{actor:'qa',method:'POST',body:input})).status,200);
 assert.equal((await f.req(`/api/cases/${c.id}/questions/Q%3A2/answer`,{actor:'qa',method:'POST',body:input})).status,409);
});
