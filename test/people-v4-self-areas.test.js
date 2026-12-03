import test from 'node:test';
import assert from 'node:assert/strict';
import {createHmac} from 'node:crypto';
import {mkdtemp,writeFile,readFile,rm,mkdir} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {createPeopleServer} from '../src/people/server.js';

// Historia: work/stories/2026-12-01-onboarding-v4-mis-areas.md (v4, decisión del PO: «todos pueden configurar
// sus areas solo la de ellos»). La persona vinculada configura SUS áreas: agrega o quita cualquier área activa
// y elige principal. Nunca las de otra persona; deshabilitados y sin binding fallan cerrado.
test('self-service areas (v4): configure own areas from all active areas; disabled and unbound fail closed',async()=>{
 const dir=await mkdtemp(path.join(os.tmpdir(),'people-self-areas-')),dataFile=path.join(dir,'people.json'),directoryFile=path.join(dir,'azure.json'),bindingsFile=path.join(dir,'bindings.json'),identitiesFile=path.join(dir,'identities.json'),directoryDir=path.join(dir,'projection');
 const secret='synthetic-self-secret';
 const ana={id:'actor-ana',tid:'tenant-a',oid:'oid-a',roles:['editor']};
 const bruno={id:'actor-bruno',tid:'tenant-b',oid:'oid-b',roles:['editor']};
 const carla={id:'actor-carla',tid:'tenant-c',oid:'oid-c',roles:['editor']};
 const unbound={id:'actor-unbound',tid:'tenant-u',oid:'oid-u',roles:['editor']};
 const cookieFor=who=>{const claims=Buffer.from(JSON.stringify({tid:who.tid,oid:who.oid,name:'Persona Prueba',email:'persona.prueba@example.invalid',exp:Math.floor(Date.now()/1000)+600})).toString('base64url');return 'ma_ct_session='+claims+'.'+createHmac('sha256',secret).update(claims).digest('base64url');};
 await writeFile(directoryFile,JSON.stringify({source:'azure-devops-snapshot',syncedAt:'2026-11-01T00:00:00Z',users:[{id:'azure-a',name:'Ana Prueba',email:'ana.prueba@example.invalid',projects:[]},{id:'azure-b',name:'Bruno Prueba',email:'bruno.prueba@example.invalid',projects:[]},{id:'azure-c',name:'Carla Prueba',email:'carla.prueba@example.invalid',projects:[]}]}));
 await writeFile(bindingsFile,JSON.stringify({schema:'people.v4-bindings.v1',bindings:[{personId:'azure-a',actorId:ana.id,tid:ana.tid,oid:ana.oid},{personId:'azure-b',actorId:bruno.id,tid:bruno.tid,oid:bruno.oid},{personId:'azure-c',actorId:carla.id,tid:carla.tid,oid:carla.oid}]}));
 await writeFile(identitiesFile,JSON.stringify([ana,bruno,carla,unbound]));
 await writeFile(dataFile,JSON.stringify({revision:1,areas:[{id:'product',name:'Producto',active:true},{id:'qa',name:'QA',active:true},{id:'backend',name:'Backend',active:true},{id:'legacy',name:'Legado',active:false}],people:[
  {id:'azure-a',areas:['product','qa'],primaryAreaId:'product',responsibilities:['product'],enabled:true,notes:'Asignada por coordinación'},
  {id:'azure-b',areas:['qa'],primaryAreaId:'qa',responsibilities:[],enabled:false,notes:'Deshabilitado por coordinación'}
 ],history:[]}));
 await mkdir(directoryDir);
 // El archivo de roles de People NO incluye a estas personas: el autoservicio no requiere roles de People.
 const coordinator={id:'coordinator-x',tid:'tenant-x',oid:'oid-x',roles:['coordinator']};
 const people=createPeopleServer({dataFile,directoryFile,users:[coordinator],sessionSecret:secret,v4Directory:{directoryDir,bindingsFile,identitiesFile}});
 await new Promise(r=>people.listen(0,'127.0.0.1',r));
 const origin='http://127.0.0.1:'+people.address().port;
 const request=(cookie,body)=>fetch(origin+'/dashboard/equipo/api/self',{headers:{...(cookie?{cookie}:{}),...(body?{origin,'content-type':'application/json'}:{})},...(body?{method:'POST',body:JSON.stringify(body)}:{})});
 const view=async who=>(await request(cookieFor(who))).json();
 const save=async(who,data,revision)=>request(cookieFor(who),{type:'person.areas.self',revision:revision??(await view(who)).revision,confirm:true,data});
 const stored=async id=>JSON.parse(await readFile(dataFile,'utf8')).people.find(p=>p.id===id);
 try{
  assert.equal((await request(null)).status,401);
  // Ana: el catálogo de autoservicio son TODAS las áreas activas (Legado archivada no aparece).
  let self=await view(ana);
  assert.equal(self.linked,true);assert.equal(self.onboarding,null);
  assert.deepEqual(self.membership,{areas:['product','qa'],primaryAreaId:'product'});
  assert.deepEqual(self.areas.map(a=>a.id),['product','qa','backend']);
  // Sin binding: informativo, sin catálogo.
  const unlinked=await view(unbound);assert.equal(unlinked.linked,false);assert.deepEqual(unlinked.areas,[]);
  // Carla: vinculada y sin áreas: "Ahora no" en el servidor no crea registros (se pospone solo en la sesión);
  // al elegir sus áreas se crea su registro con ellas.
  self=await view(carla);assert.equal(self.linked,true);assert.equal(self.membership,null);assert.deepEqual(self.areas.map(a=>a.id),['product','qa','backend']);
  assert.equal((await save(carla,{defer:true})).status,409);
  assert.equal(await stored('azure-c'),undefined,'no phantom person record');
  let response=await save(carla,{areas:['backend'],primaryAreaId:'backend'});assert.equal(response.status,200);
  assert.deepEqual((await stored('azure-c')).areas,['backend']);assert.equal((await stored('azure-c')).onboarding.status,'completado');
  // "Ahora no" de Ana persiste la posposición sin tocar sus áreas.
  response=await save(ana,{defer:true});assert.equal(response.status,200);
  let saved=await response.json();assert.equal(saved.self.onboarding.status,'pospuesto');assert.deepEqual(saved.self.membership,{areas:['product','qa'],primaryAreaId:'product'});
  // Reglas: vacío 400; área archivada no propia 400; varias sin principal válida 400; campo de persona 400.
  assert.equal((await save(ana,{areas:[],primaryAreaId:null})).status,400);
  assert.equal((await save(ana,{areas:['legacy'],primaryAreaId:'legacy'})).status,400);
  assert.equal((await save(ana,{areas:['product','qa'],primaryAreaId:'backend'})).status,400);
  assert.equal((await request(cookieFor(ana),{type:'person.areas.self',revision:(await view(ana)).revision,confirm:true,id:'azure-b',data:{areas:['qa'],primaryAreaId:'qa'}})).status,400);
  // Confirmar las asignadas eligiendo principal: completa el onboarding y publica.
  response=await save(ana,{areas:['product','qa'],primaryAreaId:'qa'});assert.equal(response.status,200);saved=await response.json();
  assert.equal(saved.self.onboarding.status,'completado');assert.deepEqual(saved.self.membership,{areas:['product','qa'],primaryAreaId:'qa'});
  assert.equal(saved.projection.status,'published');
  const projected=JSON.parse(await readFile(path.join(directoryDir,'team-directory.json'),'utf8'));
  assert.deepEqual(projected.memberships.find(m=>m.actorId===ana.id),{actorId:ana.id,primaryAreaId:'qa',areaIds:['product','qa']});
  let person=await stored('azure-a');assert.deepEqual(person.responsibilities,['product']);assert.equal(person.notes,'Asignada por coordinación');
  const history=JSON.parse(await readFile(dataFile,'utf8')).history.at(-1);assert.equal(history.type,'person.areas.self');assert.equal(history.actor.id,ana.id);
  // Configurar: quitar y agregar cualquier área activa (incluida una que nunca tuvo).
  response=await save(ana,{areas:['product'],primaryAreaId:'product'});assert.equal(response.status,200);
  response=await save(ana,{areas:['product','qa','backend'],primaryAreaId:'backend'});assert.equal(response.status,200);
  assert.deepEqual((await stored('azure-a')).areas,['product','qa','backend']);assert.equal((await stored('azure-a')).primaryAreaId,'backend');
  // "Ahora no" no degrada un onboarding completado; revisión obsoleta: 409 sin éxito falso.
  assert.equal((await save(ana,{defer:true})).status,409);
  assert.equal((await save(ana,{areas:['product'],primaryAreaId:'product'},1)).status,409);
  // Bruno está deshabilitado: el autoservicio no aplica aunque solo confirme lo que ya tiene.
  assert.equal((await save(bruno,{areas:['qa'],primaryAreaId:'qa'})).status,403);
  assert.equal((await save(bruno,{defer:true})).status,403);
  // Sin binding no se escribe.
  assert.equal((await save(unbound,{areas:['product'],primaryAreaId:'product'},(await view(ana)).revision)).status,403);
  // El coordinador conserva su camino (person.areas) y la marca de onboarding se preserva.
  const coordClaims=Buffer.from(JSON.stringify({tid:coordinator.tid,oid:coordinator.oid,exp:Math.floor(Date.now()/1000)+600})).toString('base64url');
  const coordCookie='ma_ct_session='+coordClaims+'.'+createHmac('sha256',secret).update(coordClaims).digest('base64url');
  response=await fetch(origin+'/dashboard/equipo/api/action',{method:'POST',headers:{cookie:coordCookie,origin,'content-type':'application/json'},body:JSON.stringify({type:'person.areas',revision:(await view(ana)).revision,confirm:true,id:'azure-a',data:{areas:['product','qa'],primaryAreaId:'product'}})});
  assert.equal(response.status,200);
  person=await stored('azure-a');assert.equal(person.onboarding.status,'completado');assert.deepEqual(person.areas,['product','qa']);
  assert.equal((await save(ana,{areas:['qa'],primaryAreaId:'qa'})).status,200);
  // Fallo de publicación: lo guardado se conserva y se informa "pending".
  await rm(directoryDir,{recursive:true,force:true});await writeFile(directoryDir,'not a directory');
  response=await save(ana,{areas:['qa'],primaryAreaId:'qa'});assert.equal(response.status,200);saved=await response.json();
  assert.equal(saved.projection.status,'pending');assert.deepEqual(saved.self.membership,{areas:['qa'],primaryAreaId:'qa'});
 }finally{await new Promise(r=>people.close(r));await rm(dir,{recursive:true,force:true});}
});
