import test from 'node:test';
import assert from 'node:assert/strict';
import {createHmac,createHash} from 'node:crypto';
import {mkdtemp,writeFile,readFile,rm,mkdir} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {createPeopleServer} from '../src/people/server.js';
import {teamDirectoryHash} from '../src/onboarding-v4/team-directory.js';

const actor={id:'fixture-coordinator',tid:'fixture-tenant',oid:'fixture-oid',roles:['coordinator'],name:'Coordinación ejemplo'};
const reader={id:'fixture-reader',tid:'fixture-tenant',oid:'fixture-reader-oid',roles:['reader'],name:'Consulta ejemplo'};
const cookie=user=>{const p=Buffer.from(JSON.stringify({tid:user.tid,oid:user.oid,exp:Math.floor(Date.now()/1000)+600})).toString('base64url');return 'ma_ct_session='+p+'.'+createHmac('sha256','fixture-people-secret').update(p).digest('base64url');};

async function fixture(t){
 const dir=await mkdtemp(path.join(os.tmpdir(),'people-v4-external-'));
 const dataFile=path.join(dir,'people.json'),directoryFile=path.join(dir,'source.json'),bindingsFile=path.join(dir,'bindings.json'),identitiesFile=path.join(dir,'roles.json'),directoryDir=path.join(dir,'derived');
 await writeFile(directoryFile,JSON.stringify({source:'azure-devops-snapshot',syncedAt:'2026-11-01T12:00:00Z',users:[{id:'azure-a',name:'Ana ejemplo',email:'ana@example.invalid',projects:[]}]}));
 await writeFile(bindingsFile,JSON.stringify({schema:'people.v4-bindings.v1',bindings:[{personId:'azure-a',actorId:'v4-a',tid:'fixture-tenant',oid:'fixture-a'}]}));
 await writeFile(identitiesFile,JSON.stringify([{id:'v4-a',tid:'fixture-tenant',oid:'fixture-a',roles:[]}]));
 await writeFile(dataFile,JSON.stringify({revision:4,areas:[{id:'qa',name:'QA',active:true},{id:'mobile',name:'Móvil',active:false}],people:[{id:'azure-a',areas:['qa'],primaryAreaId:'qa',responsibilities:['qa'],notes:'Preservar',enabled:true}],history:[]}));
 await mkdir(directoryDir);
 await writeFile(path.join(directoryDir,'team-directory.json'),JSON.stringify({schema:'onboarding.v4.team-directory.v1',revision:9,areas:[{id:'qa',name:'QA'},{id:'mobile',name:'Móvil',active:false}],memberships:[{actorId:'v4-a',primaryAreaId:'qa',areaIds:['qa']}]}));
 const server=createPeopleServer({directoryFile,dataFile,users:[actor,reader],sessionSecret:'fixture-people-secret',v4Directory:{directoryDir,bindingsFile,identitiesFile}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const origin='http://127.0.0.1:'+server.address().port;
 t.after(async()=>{await new Promise(r=>server.close(r));await rm(dir,{recursive:true,force:true});});
 const request=(route,body,user=actor)=>fetch(origin+route,{headers:{cookie:cookie(user),...(body?{origin,'content-type':'application/json'}:{})},...(body?{method:'POST',body:JSON.stringify(body)}:{})});
 const act=async(body,user=actor)=>{const r=await request('/dashboard/equipo/api/action',body,user);return {status:r.status,payload:await r.json()};};
 const state=async()=>{const r=await request('/dashboard/equipo/api/state');assert.equal(r.status,200);return r.json();};
 return {dir,dataFile,directoryFile,identitiesFile,directoryDir,request,act,state};
}

// T01 · AC-01/REQ-001: alta de persona externa con history, sin tocar los archivos de Azure.
test('external person is created as kind external with history and without touching Azure sources',async t=>{
 const f=await fixture(t);
 const sourceBefore=await readFile(f.directoryFile,'utf8'),identitiesBefore=await readFile(f.identitiesFile,'utf8');
 const denied=await f.act({type:'external.save',revision:4,confirm:true,data:{name:'Elena Externa',email:'elena@cliente.invalid',organization:'Cliente SA'}},reader);
 assert.equal(denied.status,403);
 const created=await f.act({type:'external.save',revision:4,confirm:true,data:{name:'Elena Externa',email:'Elena@Cliente.invalid',organization:'Cliente SA'}});
 assert.equal(created.status,200,JSON.stringify(created.payload));
 const external=created.payload.state.externals[0];
 assert.equal(external.kind,'external');
 assert.equal(external.name,'Elena Externa');
 assert.equal(external.email,'elena@cliente.invalid');
 assert.equal(external.organization,'Cliente SA');
 assert.equal(external.active,true);
 assert.deepEqual(external.areas,[]);
 assert.match(external.id,/^[0-9a-f-]{36}$/);
 const entry=created.payload.state.history.at(-1);
 assert.equal(entry.type,'external.save');
 assert.equal(entry.recordId,external.id);
 assert.equal(entry.actor.id,actor.id);
 assert.equal(await readFile(f.directoryFile,'utf8'),sourceBefore);
 assert.equal(await readFile(f.identitiesFile,'utf8'),identitiesBefore);
 // Edición conserva id y exige confirmación explícita.
 const unconfirmed=await f.act({type:'external.save',revision:5,confirm:false,id:external.id,data:{name:'Elena Externa',email:'elena@cliente.invalid',organization:'Cliente SA',active:true}});
 assert.equal(unconfirmed.status,400);
 const edited=await f.act({type:'external.save',revision:5,confirm:true,id:external.id,data:{name:'Elena E. Externa',email:'elena@cliente.invalid',organization:'Cliente SA',active:true}});
 assert.equal(edited.status,200);
 assert.equal(edited.payload.state.externals.length,1);
 assert.equal(edited.payload.state.externals[0].name,'Elena E. Externa');
});

// T02 · AC-02/REQ-002: correo duplicado (contra externos y contra el directorio Azure) rechazado.
test('duplicate external email against externals or the Azure directory is rejected with a clear message',async t=>{
 const f=await fixture(t);
 const azureDuplicate=await f.act({type:'external.save',revision:4,confirm:true,data:{name:'Clon de Ana',email:'ANA@example.invalid',organization:'Cliente SA'}});
 assert.equal(azureDuplicate.status,409,JSON.stringify(azureDuplicate.payload));
 assert.match(azureDuplicate.payload.error,/correo/i);
 const first=await f.act({type:'external.save',revision:4,confirm:true,data:{name:'Elena Externa',email:'elena@cliente.invalid',organization:'Cliente SA'}});
 assert.equal(first.status,200);
 const duplicate=await f.act({type:'external.save',revision:5,confirm:true,data:{name:'Otra Elena',email:'elena@cliente.invalid',organization:'Otro Cliente'}});
 assert.equal(duplicate.status,409);
 assert.match(duplicate.payload.error,/correo/i);
 // Editarse a sí misma con su propio correo sigue permitido.
 const self=await f.act({type:'external.save',revision:5,confirm:true,id:first.payload.state.externals[0].id,data:{name:'Elena Externa',email:'elena@cliente.invalid',organization:'Cliente SA',active:true}});
 assert.equal(self.status,200);
});

// T03 · AC-03/AC-09/REQ-003: áreas de la externa publicadas como guest:{uuid} en el directorio v2
// sin alterar las membresías Azure; un v2 sin externos conserva el hash del v1.
test('external areas publish as guest actors in directory v2 while Azure memberships and v1 hash semantics stay intact',async t=>{
 const f=await fixture(t);
 const created=await f.act({type:'external.save',revision:4,confirm:true,data:{name:'Elena Externa',email:'elena@cliente.invalid',organization:'Cliente SA'}});
 const id=created.payload.state.externals[0].id;
 const invalidArea=await f.act({type:'external.areas',revision:5,confirm:true,id,data:{areas:['mobile'],primaryAreaId:'mobile'}});
 assert.equal(invalidArea.status,400,'archived areas are not selectable for new external memberships');
 const assigned=await f.act({type:'external.areas',revision:5,confirm:true,id,data:{areas:['qa'],primaryAreaId:'qa'}});
 assert.equal(assigned.status,200,JSON.stringify(assigned.payload));
 assert.equal(assigned.payload.projection.status,'published');
 const published=JSON.parse(await readFile(path.join(f.directoryDir,'team-directory.json'),'utf8'));
 assert.equal(published.schema,'onboarding.v4.team-directory.v2');
 const guest=published.memberships.find(m=>m.actorId==='guest:'+id);
 assert.deepEqual(guest,{actorId:'guest:'+id,primaryAreaId:'qa',areaIds:['qa']});
 assert.deepEqual(published.memberships.find(m=>m.actorId==='v4-a'),{actorId:'v4-a',primaryAreaId:'qa',areaIds:['qa']});
 assert.deepEqual(published.externalActors,[{actorId:'guest:'+id,name:'Elena Externa'}]);
 assert.ok(!JSON.stringify(published).includes('elena@cliente.invalid'),'published directory never carries external emails');
 // Regresión ADR-001: un documento v2 sin externos produce el mismo contenido efectivo que v1.
 const v1={schema:'onboarding.v4.team-directory.v1',revision:9,areas:published.areas,memberships:published.memberships.filter(m=>!m.actorId.startsWith('guest:'))};
 const v2SinExternos={...v1,schema:'onboarding.v4.team-directory.v2',externalActors:[]};
 assert.equal(teamDirectoryHash(v2SinExternos),teamDirectoryHash(v1));
 // Quitar las áreas retira la membresía guest y vuelve a un documento equivalente a v1.
 const cleared=await f.act({type:'external.areas',revision:6,confirm:true,id,data:{areas:[],primaryAreaId:null}});
 assert.equal(cleared.status,200);
 const after=JSON.parse(await readFile(path.join(f.directoryDir,'team-directory.json'),'utf8'));
 assert.ok(!after.memberships.some(m=>m.actorId.startsWith('guest:')));
 assert.equal(teamDirectoryHash(after),teamDirectoryHash({schema:'onboarding.v4.team-directory.v1',revision:after.revision,areas:after.areas,memberships:after.memberships}));
});

// T04 · AC-04/AC-08/REQ-004/REQ-008: ciclo de vida del link (una sola exhibición, hash en reposo,
// 7 días, renovar revoca, revocación y desactivación retiran el acceso publicado).
test('invite lifecycle shows the token once, stores only its hash and withdraws access on renew, revoke and deactivation',async t=>{
 const f=await fixture(t);
 const created=await f.act({type:'external.save',revision:4,confirm:true,data:{name:'Elena Externa',email:'elena@cliente.invalid',organization:'Cliente SA'}});
 const id=created.payload.state.externals[0].id;
 await f.act({type:'external.areas',revision:5,confirm:true,id,data:{areas:['qa'],primaryAreaId:'qa'}});
 const denied=await f.act({type:'external.invite',revision:6,confirm:true,id},reader);
 assert.equal(denied.status,403);
 const issued=await f.act({type:'external.invite',revision:6,confirm:true,id});
 assert.equal(issued.status,200,JSON.stringify(issued.payload));
 const token=issued.payload.issued?.token;
 assert.equal(typeof token,'string');
 assert.ok(token.length>=40,'token encodes at least 256 bits');
 const hash=createHash('sha256').update(token).digest('hex');
 assert.equal(issued.payload.state.externals[0].invite.tokenHash,hash);
 const expiresAt=Date.parse(issued.payload.issued.expiresAt);
 assert.ok(expiresAt-Date.now()>6.9*24*3600*1000&&expiresAt-Date.now()<7.1*24*3600*1000,'7 day validity');
 const persisted=await readFile(f.dataFile,'utf8');
 assert.ok(!persisted.includes(token),'raw token never persists in the people store');
 assert.ok(!JSON.stringify(issued.payload.state).includes(token),'raw token never travels inside state or history');
 const accessFile=path.join(f.directoryDir,'guest-access.json');
 let access=JSON.parse(await readFile(accessFile,'utf8'));
 assert.equal(access.schema,'onboarding.v4.guest-access.v1');
 assert.deepEqual(access.invites.map(i=>i.actorId),['guest:'+id]);
 assert.equal(access.invites[0].tokenHash,hash);
 assert.equal(access.invites[0].name,'Elena Externa');
 assert.ok(!JSON.stringify(access).includes(token)&&!JSON.stringify(access).includes('elena@cliente.invalid'));
 // Renovar: un solo link vigente; el nuevo revoca el anterior.
 const renewed=await f.act({type:'external.invite',revision:7,confirm:true,id});
 assert.equal(renewed.status,200);
 const token2=renewed.payload.issued.token;
 assert.notEqual(token2,token);
 access=JSON.parse(await readFile(accessFile,'utf8'));
 assert.equal(access.invites.length,1);
 assert.equal(access.invites[0].tokenHash,createHash('sha256').update(token2).digest('hex'));
 // Revocar retira el acceso publicado de inmediato.
 const revoked=await f.act({type:'external.invite.revoke',revision:8,confirm:true,id});
 assert.equal(revoked.status,200);
 assert.equal(revoked.payload.state.externals[0].invite,null);
 access=JSON.parse(await readFile(accessFile,'utf8'));
 assert.equal(access.invites.length,0);
 // Desactivación lógica: sin membresía publicada y sin invite aunque exista uno vigente.
 await f.act({type:'external.invite',revision:9,confirm:true,id});
 const deactivated=await f.act({type:'external.save',revision:10,confirm:true,id,data:{name:'Elena Externa',email:'elena@cliente.invalid',organization:'Cliente SA',active:false}});
 assert.equal(deactivated.status,200);
 access=JSON.parse(await readFile(accessFile,'utf8'));
 assert.equal(access.invites.length,0);
 const published=JSON.parse(await readFile(path.join(f.directoryDir,'team-directory.json'),'utf8'));
 assert.ok(!published.memberships.some(m=>m.actorId==='guest:'+id));
 const history=deactivated.payload.state.history.map(h=>h.type);
 assert.ok(history.includes('external.invite')&&history.includes('external.invite.revoke'));
 assert.ok(!JSON.stringify(deactivated.payload.state.history).includes(token2));
});
