import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {createV4Server} from '../src/onboarding-v4/server.js';
import {users as baseUsers} from '../test-support/v4-fixture.js';

// Feature 2026-12-03-v4-azure-import-enriquecimiento-inicial · E6 (REQ-018) · T16 · ESC-08.
const base='/dashboard/onboarding-v4';
const users=baseUsers.map(u=>({...u,token:`synthetic-artifact-${u.id}-token-2026`}));

test('ecosystem_artifact_renders_self_contained_html_behind_session',async t=>{
 const dataDir=await mkdtemp(path.join(os.tmpdir(),'v4-artifact-'));
 const server=createV4Server({dataDir,users,authMode:'local-review'});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const origin=`http://127.0.0.1:${server.address().port}`,cookies={};
 const req=async(route,{method='GET',body,who='ba',raw=false}={})=>{
  if(who&&!cookies[who]){const r=await fetch(origin+base+'/api/login',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify({token:users.find(u=>u.id===who).token})});cookies[who]=r.headers.get('set-cookie').split(';')[0];}
  const response=await fetch(origin+base+'/api'+route,{method,headers:{origin,'content-type':'application/json',...(who?{cookie:cookies[who]}:{})},...(body?{body:JSON.stringify(body)}:{})});
  return raw?response:{status:response.status,body:await response.json()};
 };
 t.after(async()=>{server.closeAllConnections();await new Promise(r=>server.close(r));await rm(dataDir,{recursive:true,force:true});});
 // Caso con título hostil: el HTML debe escaparlo.
 const created=await req('/cases',{method:'POST',body:{clientRequestId:randomUUID(),title:'Expediente <script>alert(1)</script> sintético'}});
 assert.equal(created.status,201);
 const id=created.body.case.id;
 // Sin sesión → 401 (el artefacto solo existe tras el SSO/sesión).
 const anonymous=await fetch(origin+base+`/api/cases/${id}/ecosystem/artifacts/html`);
 assert.equal(anonymous.status,401);
 // Con sesión → HTML autocontenido imprimible.
 const response=await req(`/cases/${id}/ecosystem/artifacts/html`,{raw:true});
 assert.equal(response.status,200);
 assert.ok(response.headers.get('content-type').startsWith('text/html'));
 const html=await response.text();
 assert.ok(html.startsWith('<!doctype html'),'documento HTML completo');
 assert.ok(html.includes('<style>'),'estilos embebidos (patrón build.py/template.html)');
 assert.ok(html.includes('Historia enriquecida'),'proyección del expediente');
 assert.ok(html.includes('Resumen ejecutivo'),'las 24 secciones del expediente');
 assert.ok(!html.includes('<script'),'sin scripts: documento imprimible');
 assert.ok(!/\b(src|href)\s*=\s*"https?:/.test(html),'sin requests externos');
 assert.ok(html.includes('&lt;script&gt;alert(1)&lt;/script&gt;'),'contenido del caso escapado');
 // El PDF es la impresión del navegador: el documento declara estilos de impresión.
 assert.ok(html.includes('@media print'),'estilos de impresión para exportar a PDF');
});
