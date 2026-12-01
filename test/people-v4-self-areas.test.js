import test from 'node:test';
import assert from 'node:assert/strict';
import {createHmac} from 'node:crypto';
import {mkdtemp,writeFile,readFile,rm,mkdir} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {createPeopleServer} from '../src/people/server.js';

// Historia: work/stories/2026-12-01-onboarding-v4-mis-areas.md (AC-01..AC-04, AC-06, AC-09)
// Autoservicio: una persona autenticada edita SUS áreas vía binding, sin rol de People.
test('self-service areas: first login saves own membership, defer persists, binding and revision rules fail closed',async()=>{
 const dir=await mkdtemp(path.join(os.tmpdir(),'people-self-areas-')),dataFile=path.join(dir,'people.json'),directoryFile=path.join(dir,'azure.json'),bindingsFile=path.join(dir,'bindings.json'),identitiesFile=path.join(dir,'identities.json'),directoryDir=path.join(dir,'projection');
 const secret='synthetic-self-secret';
 const bound={id:'actor-bound',tid:'tenant-a',oid:'oid-a',roles:['editor']};
 const unbound={id:'actor-unbound',tid:'tenant-b',oid:'oid-b',roles:['editor']};
 const cookieFor=who=>{const claims=Buffer.from(JSON.stringify({tid:who.tid,oid:who.oid,name:'Ana Prueba',email:'ana.prueba@example.invalid',exp:Math.floor(Date.now()/1000)+600})).toString('base64url');return 'ma_ct_session='+claims+'.'+createHmac('sha256',secret).update(claims).digest('base64url');};
 await writeFile(directoryFile,JSON.stringify({source:'azure-devops-snapshot',syncedAt:'2026-11-01T00:00:00Z',users:[{id:'azure-a',name:'Ana Prueba',email:'ana.prueba@example.invalid',projects:[]},{id:'azure-b',name:'Bruno Prueba',email:'bruno.prueba@example.invalid',projects:[]}]}));
 await writeFile(bindingsFile,JSON.stringify({schema:'people.v4-bindings.v1',bindings:[{personId:'azure-a',actorId:bound.id,tid:bound.tid,oid:bound.oid}]}));
 await writeFile(identitiesFile,JSON.stringify([bound,unbound]));
 await writeFile(dataFile,JSON.stringify({revision:1,areas:[{id:'product',name:'Producto',active:true},{id:'qa',name:'QA',active:true},{id:'legacy',name:'Legado',active:false}],people:[],history:[]}));
 await mkdir(directoryDir);
 // People roles file does NOT include the self-service actors: self must not require People access roles.
 const people=createPeopleServer({dataFile,directoryFile,users:[{id:'coordinator-x',tid:'tenant-c',oid:'oid-c',roles:['coordinator']}],sessionSecret:secret,v4Directory:{directoryDir,bindingsFile,identitiesFile}});
 await new Promise(r=>people.listen(0,'127.0.0.1',r));
 const origin='http://127.0.0.1:'+people.address().port;
 const request=(cookie,body)=>fetch(origin+'/dashboard/equipo/api/self',{headers:{...(cookie?{cookie}:{}),...(body?{origin,'content-type':'application/json'}:{})},...(body?{method:'POST',body:JSON.stringify(body)}:{})});
 try{
  // Sin sesión: cerrado.
  assert.equal((await request(null)).status,401);
  // Actor vinculado, sin membresía ni marca: catálogo solo con áreas activas.
  let response=await request(cookieFor(bound));assert.equal(response.status,200);let self=await response.json();
  assert.equal(self.linked,true);assert.equal(self.membership,null);assert.equal(self.onboarding,null);assert.equal(self.revision,1);
  assert.deepEqual(self.areas.map(a=>a.id).sort(),['product','qa']);
  // Actor sin binding: informativo, nunca editable.
  response=await request(cookieFor(unbound));assert.equal(response.status,200);const unlinkedView=await response.json();assert.equal(unlinkedView.linked,false);
  // TRUST 5 (obs. 3): sin binding no se expone el catálogo de áreas.
  assert.deepEqual(unlinkedView.areas,[]);
  // "Ahora no" persiste la posposición en la persona (Q-01/Q-02, AC-04).
  response=await request(cookieFor(bound),{type:'person.areas.self',revision:1,confirm:true,data:{defer:true}});
  assert.equal(response.status,200);let saved=await response.json();assert.equal(saved.self.onboarding.status,'pospuesto');assert.equal(saved.self.membership,null);
  response=await request(cookieFor(bound));self=await response.json();assert.equal(self.onboarding.status,'pospuesto');assert.equal(self.revision,2);
  // Reglas: cero áreas no completa; archivada rechazada; varias sin principal rechazada; campo extra rechazado (AC-02, AC-06).
  assert.equal((await request(cookieFor(bound),{type:'person.areas.self',revision:2,confirm:true,data:{areas:[],primaryAreaId:null}})).status,400);
  assert.equal((await request(cookieFor(bound),{type:'person.areas.self',revision:2,confirm:true,data:{areas:['product','legacy'],primaryAreaId:'product'}})).status,400);
  assert.equal((await request(cookieFor(bound),{type:'person.areas.self',revision:2,confirm:true,data:{areas:['product','qa']}})).status,400);
  assert.equal((await request(cookieFor(bound),{type:'person.areas.self',revision:2,confirm:true,id:'azure-b',data:{areas:['product'],primaryAreaId:'product'}})).status,400);
  // Guardado propio: membresía + principal + marca completado + proyección publicada (AC-01, AC-03).
  response=await request(cookieFor(bound),{type:'person.areas.self',revision:2,confirm:true,data:{areas:['product','qa'],primaryAreaId:'qa'}});
  assert.equal(response.status,200);saved=await response.json();
  assert.equal(saved.self.onboarding.status,'completado');assert.deepEqual(saved.self.membership,{areas:['product','qa'],primaryAreaId:'qa'});
  assert.equal(saved.projection.status,'published');
  const projected=JSON.parse(await readFile(path.join(directoryDir,'team-directory.json'),'utf8'));
  assert.deepEqual(projected.memberships,[{actorId:bound.id,primaryAreaId:'qa',areaIds:['product','qa']}]);
  // Persistencia y auditoría en People.
  const stored=JSON.parse(await readFile(dataFile,'utf8'));
  const person=stored.people.find(p=>p.id==='azure-a');
  assert.deepEqual(person.areas,['product','qa']);assert.equal(person.primaryAreaId,'qa');assert.equal(person.onboarding.status,'completado');
  assert.equal(stored.history.at(-1).type,'person.areas.self');assert.equal(stored.history.at(-1).actor.id,bound.id);
  // TRUST 5 (obs. 7): "Ahora no" no degrada un onboarding completado.
  assert.equal((await request(cookieFor(bound),{type:'person.areas.self',revision:3,confirm:true,data:{defer:true}})).status,409);
  assert.equal(JSON.parse(await readFile(dataFile,'utf8')).people.find(p=>p.id==='azure-a').onboarding.status,'completado');
  // Conflicto de revisión: sin éxito falso (AC-09).
  assert.equal((await request(cookieFor(bound),{type:'person.areas.self',revision:2,confirm:true,data:{areas:['product'],primaryAreaId:'product'}})).status,409);
  // Sin binding no se escribe (AC-06).
  assert.equal((await request(cookieFor(unbound),{type:'person.areas.self',revision:3,confirm:true,data:{areas:['product'],primaryAreaId:'product'}})).status,403);
  // El camino del coordinator queda intacto: la persona sigue editable por person.areas.
  const coordClaims=Buffer.from(JSON.stringify({tid:'tenant-c',oid:'oid-c',exp:Math.floor(Date.now()/1000)+600})).toString('base64url');
  const coordCookie='ma_ct_session='+coordClaims+'.'+createHmac('sha256',secret).update(coordClaims).digest('base64url');
  response=await fetch(origin+'/dashboard/equipo/api/action',{method:'POST',headers:{cookie:coordCookie,origin,'content-type':'application/json'},body:JSON.stringify({type:'person.areas',revision:3,confirm:true,id:'azure-a',data:{areas:['product'],primaryAreaId:'product'}})});
  assert.equal(response.status,200);
  const after=JSON.parse(await readFile(dataFile,'utf8')).people.find(p=>p.id==='azure-a');
  assert.equal(after.onboarding.status,'completado');assert.deepEqual(after.areas,['product']);
  // Fallo de publicación (AC-09): lo guardado se conserva y se informa "pending", sin éxito falso.
  await rm(directoryDir,{recursive:true,force:true});await writeFile(directoryDir,'not a directory');
  response=await request(cookieFor(bound),{type:'person.areas.self',revision:4,confirm:true,data:{areas:['qa'],primaryAreaId:'qa'}});
  assert.equal(response.status,200);saved=await response.json();
  assert.equal(saved.projection.status,'pending');assert.deepEqual(saved.self.membership,{areas:['qa'],primaryAreaId:'qa'});
  assert.deepEqual(JSON.parse(await readFile(dataFile,'utf8')).people.find(p=>p.id==='azure-a').areas,['qa']);
 }finally{await new Promise(r=>people.close(r));await rm(dir,{recursive:true,force:true});}
});
