import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm,readdir} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {createV4Server} from '../src/onboarding-v4/server.js';
import {users as baseUsers} from '../test-support/v4-fixture.js';

// Historia: work/stories/2026-12-02-onboarding-v4-editar-eliminar.md (AC-08, AC-09, AC-10; BR-05, BR-06).
const base='/dashboard/onboarding-v4';
const users=baseUsers.map(u=>({...u,token:`synthetic-delete-${u.id}-token-2026`}));
const tickets={901:'Fuente sintética Azure'};
const azureIntake={configured:()=>true,
 async search(q){const t=q.trim();return {items:tickets[t]?[{id:Number(t),title:tickets[t],type:'User Story',state:'New',project:'agileNestCorp',importAllowed:true}]:[]};},
 async read(id){return {schema:'azure-intake.v1',organization:'https://dev.azure.com/MobileappsAmerica',project:'agileNestCorp',fetchedAt:'2026-12-02T00:00:00Z',root:{id,rev:1,fetchedAt:'2026-12-02T00:00:00Z',fields:{'System.TeamProject':'agileNestCorp','System.Title':tickets[id],'System.Description':'<p>Descripción sintética.</p>'},comments:{items:[]},attachments:[]},children:[],warnings:[]};}};

test('case_delete_only_by_creator_and_hidden_everywhere',async t=>{
 const dataDir=await mkdtemp(path.join(os.tmpdir(),'v4-case-delete-'));
 const server=createV4Server({dataDir,users,authMode:'local-review',azureIntake});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const origin=`http://127.0.0.1:${server.address().port}`,cookies={};
 const req=async(route,{method='GET',body,who='ba'}={})=>{
  if(!cookies[who]){const r=await fetch(origin+base+'/api/login',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify({token:users.find(u=>u.id===who).token})});cookies[who]=r.headers.get('set-cookie').split(';')[0];}
  const response=await fetch(origin+base+'/api'+route,{method,headers:{origin,'content-type':'application/json',cookie:cookies[who]},...(body?{body:JSON.stringify(body)}:{})});
  return {status:response.status,body:await response.json()};
 };
 t.after(async()=>{server.closeAllConnections();await new Promise(r=>server.close(r));await rm(dataDir,{recursive:true,force:true});});
 // Ana (ba) crea C1.
 const created=await req('/cases',{method:'POST',body:{clientRequestId:randomUUID(),title:'Buscador sintético'}});assert.equal(created.status,201);
 const c1=created.body.case;
 // canDelete por fila: solo quien lo creó.
 let list=await req('/cases?scope=team');assert.equal(list.body.items.find(i=>i.id===c1.id).canDelete,true);
 list=await req('/cases?scope=team',{who:'dev'});assert.equal(list.body.items.find(i=>i.id===c1.id).canDelete,false);
 const del=(who,body)=>req(`/cases/${c1.id}/delete`,{method:'POST',who,body:{clientRequestId:randomUUID(),expectedRevision:c1.revision,confirmTitle:'Buscador sintético',...body}});
 // Otros (editor que no lo creó, revisor) → 403 y nada cambia.
 assert.equal((await del('dev')).status,403);
 assert.equal((await del('reviewer')).status,403);
 assert.equal((await req(`/cases/${c1.id}`)).status,200,'still there');
 // Confirmación incorrecta → 400; revisión obsoleta → 409.
 assert.equal((await del('ba',{confirmTitle:'Otro título'})).status,400);
 assert.equal((await del('ba',{expectedRevision:c1.revision+5})).status,409);
 // Quien lo creó → elimina.
 const ok=await del('ba');assert.equal(ok.status,200,JSON.stringify(ok.body));assert.equal(ok.body.deleted,true);
 // Desaparece de listados, búsqueda y guía; link directo → 410.
 list=await req('/cases?scope=team');assert.equal(list.body.items.some(i=>i.id===c1.id),false);
 assert.equal((await req('/cases?scope=team&q=Buscador')).body.total,0);
 const gone=await req(`/cases/${c1.id}`);assert.equal(gone.status,410);assert.equal(gone.body.error.code,'case-deleted');
 assert.equal((await req(`/cases/${c1.id}/context`)).status,410,'subroutes also gone');
 const guide=await req('/guide/state');assert.ok(!JSON.stringify(guide.body).includes(c1.id));
 assert.equal((await del('ba')).status,410,'already deleted');
 // Borrado lógico: se conserva fuera del almacén activo (recuperable por operación).
 assert.deepEqual(await readdir(path.join(dataDir,'cases-deleted')),[c1.id+'.json']);
 // AC-10: un requerimiento importado de Azure y eliminado se puede volver a importar como nuevo.
 const imported=await req('/cases/import-azure',{method:'POST',who:'dev',body:{clientRequestId:randomUUID(),workItemId:901}});assert.equal(imported.status,200);
 const x=imported.body.case;
 assert.equal((await req(`/cases/${x.id}/delete`,{method:'POST',who:'dev',body:{clientRequestId:randomUUID(),expectedRevision:x.revision,confirmTitle:x.functional.title}})).status,200);
 const lookup=await req('/guide/azure/lookup',{method:'POST',who:'dev',body:{input:'901'}});assert.equal(lookup.body.items[0].existingCaseId,null);
 const again=await req('/cases/import-azure',{method:'POST',who:'dev',body:{clientRequestId:randomUUID(),workItemId:901}});
 assert.equal(again.status,200);assert.notEqual(again.body.case.id,x.id,'new case after delete');
});
