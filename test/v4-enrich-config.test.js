import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {createV4Server} from '../src/onboarding-v4/server.js';
import {users as baseUsers} from '../test-support/v4-fixture.js';

// Feature 2026-12-03-v4-azure-import-enriquecimiento-inicial · E2 (REQ-008, 009) · T05/T06.
const base='/dashboard/onboarding-v4';
const users=baseUsers.map(u=>({...u,token:`synthetic-enrichcfg-${u.id}-token-2026`}));
const STAGES=['functional-overview','scope','rules','acceptance','business-context','quality-security','implementation-handoff','questions'];

async function harness(t,{adminAllowlist=['ba']}={}){
 const dataDir=await mkdtemp(path.join(os.tmpdir(),'v4-enrich-config-'));
 const server=createV4Server({dataDir,users,authMode:'local-review',adminAllowlist});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const origin=`http://127.0.0.1:${server.address().port}`,cookies={};
 const req=async(route,{method='GET',body,who='ba'}={})=>{
  if(who&&!cookies[who]){const r=await fetch(origin+base+'/api/login',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify({token:users.find(u=>u.id===who).token})});cookies[who]=r.headers.get('set-cookie').split(';')[0];}
  const response=await fetch(origin+base+'/api'+route,{method,headers:{origin,'content-type':'application/json',...(who?{cookie:cookies[who]}:{})},...(body?{body:JSON.stringify(body)}:{})});
  return {status:response.status,body:await response.json()};
 };
 t.after(async()=>{server.closeAllConnections();await new Promise(r=>server.close(r));await rm(dataDir,{recursive:true,force:true});});
 return {req,dataDir};
}

test('enrich_config_crud_versioned_with_audit',async t=>{
 const f=await harness(t);
 // Valores por defecto: apagado, preset completo activo, topes 8/100.
 const initial=await f.req('/admin/enrich-config');
 assert.equal(initial.status,200,JSON.stringify(initial.body));
 const config=initial.body.config;
 assert.equal(config.revision,0);
 assert.equal(config.flag.enabled,false);
 assert.deepEqual(config.caps,{perImportRuns:8,dailyRuns:100});
 assert.equal(config.presets.length,1);
 assert.equal(config.presets[0].active,true);
 assert.equal(config.presets[0].mode,'full');
 assert.deepEqual(config.presets[0].stages,STAGES);
 // Actualización completa versionada con historial y actor.
 const next={
  expectedRevision:0,
  flag:{enabled:true},
  caps:{perImportRuns:4,dailyRuns:50},
  presets:[
   {...config.presets[0],active:false},
   {id:'inicial',name:'Diagnóstico inicial',stages:['functional-overview','questions'],mode:'diagnose-only',active:true}
  ]
 };
 const updated=await f.req('/admin/enrich-config',{method:'PUT',body:next});
 assert.equal(updated.status,200,JSON.stringify(updated.body));
 assert.equal(updated.body.config.revision,1);
 assert.equal(updated.body.config.flag.enabled,true);
 assert.equal(updated.body.config.updatedBy,'ba');
 assert.equal(updated.body.config.history.length,1);
 assert.equal(updated.body.config.history[0].actor,'ba');
 assert.equal(updated.body.config.history[0].previous.flag.enabled,false);
 // Persistida: una lectura posterior la refleja.
 const persisted=await f.req('/admin/enrich-config');
 assert.equal(persisted.body.config.revision,1);
 assert.equal(persisted.body.config.presets.find(p=>p.active).id,'inicial');
 // Concurrencia optimista: revisión obsoleta → 409.
 const stale=await f.req('/admin/enrich-config',{method:'PUT',body:next});
 assert.equal(stale.status,409);
 // Entradas inválidas → 400 sin modificar nada.
 const current=persisted.body.config;
 const attempt=async presets=>f.req('/admin/enrich-config',{method:'PUT',body:{expectedRevision:current.revision,flag:current.flag,caps:current.caps,presets}});
 assert.equal((await attempt([{id:'x',name:'Etapa inexistente',stages:['no-such-stage'],mode:'full',active:true}])).status,400);
 assert.equal((await attempt(current.presets.map(p=>({...p,active:true})))).status,400,'exactamente un preset activo');
 assert.equal((await f.req('/admin/enrich-config',{method:'PUT',body:{expectedRevision:current.revision,flag:current.flag,caps:{perImportRuns:0,dailyRuns:50},presets:current.presets}})).status,400);
 assert.equal((await f.req('/admin/enrich-config')).body.config.revision,1,'nada cambió tras los rechazos');
});

test('admin_endpoints_403_outside_allowlist',async t=>{
 const f=await harness(t,{adminAllowlist:['ba']});
 // Un editor fuera de la allowlist no lee ni escribe; la UI ni siquiera ofrece la entrada.
 const read=await f.req('/admin/enrich-config',{who:'dev'});
 assert.equal(read.status,403);
 assert.equal(read.body.error.code,'forbidden');
 const write=await f.req('/admin/enrich-config',{method:'PUT',who:'dev',body:{expectedRevision:0,flag:{enabled:true},caps:{perImportRuns:8,dailyRuns:100},presets:[]}});
 assert.equal(write.status,403);
 // El acceso declara quién es administrador para que la UI muestre u oculte la pestaña.
 assert.equal((await f.req('/access')).body.permissions.admin,true);
 assert.equal((await f.req('/access',{who:'dev'})).body.permissions.admin,false);
 // Sin sesión → 401.
 assert.equal((await f.req('/admin/enrich-config',{who:null})).status,401);
});
