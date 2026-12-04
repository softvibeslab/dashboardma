import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash,createHmac,randomUUID} from 'node:crypto';
import {mkdtemp,writeFile,readFile,rm,mkdir} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {createV4Server} from '../src/onboarding-v4/server.js';
import {TeamDirectory} from '../src/onboarding-v4/team-directory.js';
import {CaseStore} from '../src/onboarding-v4/store.js';
import {createCase} from '../src/onboarding-v4/model.js';

const secret='synthetic-guest-http-secret';
const internal={id:'v4-a',tid:'fixture-tenant',oid:'fixture-a',name:'Interna Ejemplo',email:'interna@example.invalid',roles:['editor','coordinator']};
const token='synthetic-guest-token-0123456789abcdef0123456789abcdef';
const expiredToken='synthetic-expired-token-0123456789abcdef0123456789ab';
const hashOf=value=>createHash('sha256').update(value).digest('hex');
const ssoCookie=()=>{const p=Buffer.from(JSON.stringify({tid:internal.tid,oid:internal.oid,name:internal.name,email:internal.email,exp:Math.floor(Date.now()/1000)+600})).toString('base64url');return 'ma_ct_session='+p+'.'+createHmac('sha256',secret).update(p).digest('base64url');};

async function fixture(t){
 const dir=await mkdtemp(path.join(os.tmpdir(),'v4-guest-http-'));
 t.after(()=>rm(dir,{recursive:true,force:true}));
 const derived=path.join(dir,'derived');await mkdir(derived);
 const externalId=randomUUID(),guestActorId='guest:'+externalId;
 const directoryFile=path.join(derived,'team-directory.json'),guestAccessFile=path.join(derived,'guest-access.json');
 await writeFile(directoryFile,JSON.stringify({schema:'onboarding.v4.team-directory.v2',revision:3,areas:[{id:'qa',name:'QA'},{id:'backend',name:'Backend'}],externalActors:[{actorId:guestActorId,name:'Elena Externa'}],memberships:[{actorId:internal.id,primaryAreaId:'backend',areaIds:['backend']},{actorId:guestActorId,primaryAreaId:'qa',areaIds:['qa']}]}));
 const writeAccess=invites=>writeFile(guestAccessFile,JSON.stringify({schema:'onboarding.v4.guest-access.v1',invites}));
 await writeAccess([{actorId:guestActorId,name:'Elena Externa',tokenHash:hashOf(token),expiresAt:new Date(Date.now()+6*24*3600*1000).toISOString()},{actorId:'guest:'+randomUUID(),name:'Expirado Ejemplo',tokenHash:hashOf(expiredToken),expiresAt:new Date(Date.now()-1000).toISOString()}]);
 // Expediente con tres preguntas: Q1 del área del invitado, Q2 asignada directamente al invitado,
 // Q3 de otra área y responsable interno (fuera de alcance).
 const dataDir=path.join(dir,'v4-data');
 const store=new CaseStore({dataDir});
 const state=createCase({id:randomUUID(),title:'Buscador de la demo',actor:{...internal,authenticated:true},clientRequestId:randomUUID(),payloadHash:'synthetic'});
 state.functional.initiative='Onboarding demo';
 const detail=(areaId,extra={})=>({schema:'onboarding.v4.question-detail.v1',areaId,reason:'Definir el alcance con el cliente',questionVersion:1,decisionVersion:0,sourceRefs:[],dependencies:[],history:[],createdBy:internal.id,createdAt:state.createdAt,...extra});
 state.functional.questions=[
  {id:'Q-area',text:'¿Qué filtros requiere el buscador?',ownerId:'',blocking:true,answer:'',rationale:''},
  {id:'Q-mine',text:'¿Qué catálogo consulta la persona externa?',ownerId:guestActorId,blocking:false,answer:'',rationale:''},
  {id:'Q-ajena',text:'¿Qué índice usa el backend?',ownerId:internal.id,blocking:false,answer:'',rationale:''}
 ];
 state.questionDetails={'Q-area':detail('qa'),'Q-mine':detail('qa'),'Q-ajena':detail('backend')};
 await store.write(state);
 const server=createV4Server({dataDir,users:[internal],sessionSecret:secret,teamDirectory:new TeamDirectory({filePath:directoryFile}),guestAccessFile});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 t.after(()=>new Promise(r=>server.close(r)));
 const origin='http://127.0.0.1:'+server.address().port;
 const api=origin+'/dashboard/onboarding-v4/api';
 const redeem=value=>fetch(api+'/guest/session',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify({token:value})});
 const guestCookie=async()=>{
  const response=await redeem(token);
  assert.equal(response.status,200);
  const setCookie=response.headers.get('set-cookie');
  return {setCookie,cookie:setCookie.split(';')[0]};
 };
 return {dir,origin,api,redeem,guestCookie,writeAccess,guestActorId,externalId,caseId:state.id,dataDir,derived,store};
}

// T06 · AC-06/AC-11/NFR-001..003: canje con cookie endurecida, página única y rate-limit.
test('token redemption hardens the cookie, hides every failure cause behind one page and rate-limits by IP',async t=>{
 const f=await fixture(t);
 const ok=await f.redeem(token);
 assert.equal(ok.status,200);
 const body=await ok.json();
 assert.equal(body.name,'Elena Externa');
 const setCookie=ok.headers.get('set-cookie');
 assert.match(setCookie,/^v4_guest=/);
 assert.match(setCookie,/HttpOnly/);
 assert.match(setCookie,/SameSite=Strict/);
 assert.match(setCookie,/Path=\/dashboard\/onboarding-v4\/api\/guest/);
 const maxAge=Number(setCookie.match(/Max-Age=(\d+)/)[1]);
 assert.ok(maxAge>0&&maxAge<=7*24*3600,'cookie life never exceeds the invite');
 assert.ok(!setCookie.includes(token),'cookie never carries the raw token');
 // Página única: ausente, expirado y revocado responden idéntico.
 const wrong=await f.redeem('token-desconocido-0123456789abcdef0123456789abcd');
 const expired=await f.redeem(expiredToken);
 assert.equal(wrong.status,404);
 assert.equal(expired.status,404);
 assert.deepEqual(await wrong.json(),await expired.json(),'indistinguishable causes');
 // CSRF: sin origen exacto no hay canje.
 const foreign=await fetch(f.api+'/guest/session',{method:'POST',headers:{origin:'https://evil.invalid','content-type':'application/json'},body:JSON.stringify({token})});
 assert.equal(foreign.status,403);
 // Rate-limit ≤10 canjes/min/IP.
 let limited=null;
 for(let i=0;i<12;i++){const r=await f.redeem('fuerza-bruta-'+i+'-0123456789abcdef01234567');if(r.status===429){limited=r;break;}}
 assert.ok(limited,'brute force hits the rate limit');
 // El intento inválido queda auditado sin token.
 const audit=await readFile(path.join(f.derived,'guest-audit.jsonl'),'utf8');
 assert.match(audit,/redeem-invalid/);
 assert.ok(!audit.includes(token));
});

// T13 · NFR-003/RSK-006: detrás de un proxy (Traefik) el rate-limit del canje aplica por IP de
// cliente (última entrada de X-Forwarded-For, la que escribe el proxy), no por la IP del proxy.
test('redemption rate-limit buckets by the proxied client IP so one attacker cannot starve every guest',async t=>{
 const f=await fixture(t);
 const attempt=(xff,i)=>fetch(f.api+'/guest/session',{method:'POST',headers:{origin:f.origin,'content-type':'application/json','x-forwarded-for':xff},body:JSON.stringify({token:'fuerza-bruta-'+i+'-0123456789abcdef01234567'})});
 let limited=false;
 for(let i=0;i<11;i++){const r=await attempt('203.0.113.5',i);if(r.status===429){limited=true;break;}}
 assert.ok(limited,'one client IP exhausts only its own bucket');
 // Otro cliente detrás del mismo proxy (mismo socket) conserva su propio bucket.
 const other=await attempt('203.0.113.99',99);
 assert.equal(other.status,404,'a different forwarded client is not starved by the attacker');
 // La última entrada (escrita por el proxy) gobierna: anteponer IPs falsas no crea un bucket nuevo.
 const spoofed=await attempt('198.51.100.7, 203.0.113.5',100);
 assert.equal(spoofed.status,429,'client-prepended X-Forwarded-For values cannot escape the bucket');
});

// T07 · AC-05/REQ-005/NFR-004: vista filtrada con contexto mínimo y sin correos internos.
test('guest view returns only the questions of the guest person or areas with minimal context and no internal emails',async t=>{
 const f=await fixture(t);
 assert.equal((await fetch(f.api+'/guest/view')).status,401,'no cookie, no view');
 const {cookie}=await f.guestCookie();
 const response=await fetch(f.api+'/guest/view',{headers:{cookie}});
 assert.equal(response.status,200);
 const view=await response.json();
 assert.equal(view.actor.label,'Invitado');
 assert.equal(view.actor.name,'Elena Externa');
 assert.equal(view.cases.length,1);
 assert.equal(view.cases[0].id,f.caseId);
 assert.equal(view.cases[0].title,'Buscador de la demo');
 assert.deepEqual(view.cases[0].questions.map(q=>q.id).sort(),['Q-area','Q-mine']);
 const area=view.cases[0].questions.find(q=>q.id==='Q-area');
 assert.equal(area.areaName,'QA');
 assert.equal(area.status,'pendiente');
 assert.equal(area.reason,'Definir el alcance con el cliente');
 const raw=JSON.stringify(view);
 assert.ok(!raw.includes('interna@example.invalid'),'no internal emails');
 assert.ok(!raw.includes('Q-ajena'),'out-of-scope questions never travel');
 assert.ok(!raw.includes('questionDetails')&&!raw.includes('sourceRefs'),'minimal context only');
});

// T08 · AC-07/REQ-007/NFR-003: la cookie de invitado no abre APIs internas; fuera de alcance
// responde genérico y queda auditado.
test('guest sessions never reach internal APIs and out-of-scope requests answer generically and audited',async t=>{
 const f=await fixture(t);
 const {cookie}=await f.guestCookie();
 for(const route of ['/cases','/access','/guide/state','/admin/usage']){
  const response=await fetch(f.api+route,{headers:{cookie}});
  assert.equal(response.status,401,'internal API '+route+' demands SSO');
 }
 const foreignCase=await fetch(f.api+'/guest/questions/draft',{method:'POST',headers:{cookie,origin:f.origin,'content-type':'application/json'},body:JSON.stringify({caseId:f.caseId,questionId:'Q-ajena',answer:'intento',rationale:'',clientRequestId:randomUUID()})});
 assert.equal(foreignCase.status,403);
 const generic=await foreignCase.json();
 assert.ok(!JSON.stringify(generic).includes('Q-ajena')&&!JSON.stringify(generic).includes('backend'),'denial reveals nothing');
 const missing=await fetch(f.api+'/guest/questions/draft',{method:'POST',headers:{cookie,origin:f.origin,'content-type':'application/json'},body:JSON.stringify({caseId:randomUUID(),questionId:'Q-x',answer:'intento',rationale:'',clientRequestId:randomUUID()})});
 assert.equal(missing.status,403,'nonexistent and out-of-scope answer identically');
 assert.equal((await fetch(f.api+'/guest/anything',{headers:{cookie}})).status,404);
 const audit=await readFile(path.join(f.derived,'guest-audit.jsonl'),'utf8');
 assert.match(audit,/scope-denied/);
 assert.match(audit,new RegExp(f.guestActorId));
});

// T09 · AC-08/REQ-008: revocación, renovación o desactivación cortan la sesión ya emitida.
test('an issued guest session dies immediately when the invite is revoked or replaced',async t=>{
 const f=await fixture(t);
 const {cookie}=await f.guestCookie();
 assert.equal((await fetch(f.api+'/guest/view',{headers:{cookie}})).status,200);
 await f.writeAccess([{actorId:f.guestActorId,name:'Elena Externa',tokenHash:hashOf('token-nuevo-0123456789abcdef0123456789abcdef'),expiresAt:new Date(Date.now()+86400000).toISOString()}]);
 assert.equal((await fetch(f.api+'/guest/view',{headers:{cookie}})).status,401,'renewal kills the previous session');
 await f.writeAccess([]);
 assert.equal((await fetch(f.api+'/guest/view',{headers:{cookie}})).status,401,'revocation is immediate');
});

// T10 · AC-10/REQ-009: borrador atribuido al invitado, idempotente y auditado; nunca confirmación.
test('guest drafts persist attributed to the external identity, idempotent by clientRequestId and audited',async t=>{
 const f=await fixture(t);
 const {cookie}=await f.guestCookie();
 const clientRequestId=randomUUID();
 const draft=body=>fetch(f.api+'/guest/questions/draft',{method:'POST',headers:{cookie,origin:f.origin,'content-type':'application/json'},body:JSON.stringify(body)});
 const first=await draft({caseId:f.caseId,questionId:'Q-area',answer:'Filtros por catálogo y fecha',rationale:'Lo validamos con el cliente',clientRequestId});
 assert.equal(first.status,200,JSON.stringify(await first.clone().json()));
 const result=await first.json();
 assert.equal(result.question.id,'Q-area');
 assert.equal(result.question.status,'borrador-enviado');
 let state=JSON.parse(await readFile(path.join(f.dataDir,'cases',f.caseId+'.json'),'utf8'));
 const saved=state.questionDetails['Q-area'].guestDraft;
 assert.equal(saved.answer,'Filtros por catálogo y fecha');
 assert.equal(saved.actorId,f.guestActorId);
 assert.equal(saved.name,'Elena Externa');
 assert.equal(state.functional.questions.find(q=>q.id==='Q-area').answer,'','a guest draft never becomes the confirmed answer');
 const auditEntry=state.audit.at(-1);
 assert.equal(auditEntry.type,'question.guest-draft');
 assert.equal(auditEntry.actor,f.guestActorId);
 const revisionAfterFirst=state.revision;
 // Replay idéntico: sin duplicar auditoría ni revisión.
 const replay=await draft({caseId:f.caseId,questionId:'Q-area',answer:'Filtros por catálogo y fecha',rationale:'Lo validamos con el cliente',clientRequestId});
 assert.equal(replay.status,200);
 state=JSON.parse(await readFile(path.join(f.dataDir,'cases',f.caseId+'.json'),'utf8'));
 assert.equal(state.revision,revisionAfterFirst,'replay does not advance the case');
 // Mismo id con otro contenido: conflicto.
 const conflict=await draft({caseId:f.caseId,questionId:'Q-area',answer:'Otra respuesta',rationale:'',clientRequestId});
 assert.equal(conflict.status,409);
 // El invitado puede actualizar con una solicitud nueva (último borrador propio gana).
 const second=await draft({caseId:f.caseId,questionId:'Q-mine',answer:'El catálogo maestro de productos',rationale:'',clientRequestId:randomUUID()});
 assert.equal(second.status,200);
 state=JSON.parse(await readFile(path.join(f.dataDir,'cases',f.caseId+'.json'),'utf8'));
 assert.equal(state.questionDetails['Q-mine'].guestDraft.answer,'El catálogo maestro de productos');
 assert.ok(!JSON.stringify(state).includes(token),'the raw token never reaches the case store');
 // La vista del invitado refleja su borrador.
 const view=await (await fetch(f.api+'/guest/view',{headers:{cookie}})).json();
 assert.equal(view.cases[0].questions.find(q=>q.id==='Q-area').myDraft.answer,'Filtros por catálogo y fecha');
 // Campos fuera de contrato se rechazan.
 const extra=await draft({caseId:f.caseId,questionId:'Q-area',answer:'x',rationale:'',clientRequestId:randomUUID(),confirm:true});
 assert.equal(extra.status,400);
});
