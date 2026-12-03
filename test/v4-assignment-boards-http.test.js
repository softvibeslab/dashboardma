import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,rm,writeFile,readFile} from 'node:fs/promises';
import {createHash,randomUUID} from 'node:crypto';
import os from 'node:os';
import path from 'node:path';
import {createV4Server} from '../src/onboarding-v4/server.js';
import {TeamDirectory} from '../src/onboarding-v4/team-directory.js';

// Historia: work/stories/2026-12-03-asignacion-responsables-compartida.md (LISTA)
// CP2: REQ-001..REQ-004 · ADR-012. Datos simulados DS-01..DS-04; sin personas reales.
const base='/dashboard/onboarding-v4',BOARD='demo-board';
// DS-03: E1 está en la lista de asignadores; L1 es editor de V4 pero no está en la lista.
const users=[
 {id:'e1',name:'Persona C',email:'e1@example.test',roles:[]},
 {id:'l1',name:'Lector editor',email:'l1@example.test',roles:['editor']},
 {id:'pa',name:'Persona A',email:'pa@example.test',roles:[]},
 {id:'pb',name:'Persona B',email:'pb@example.test',roles:[]},
 {id:'pd',name:'Persona D',email:'pd@example.test',roles:[]},
 {id:'pe@corp.test',name:'Persona E',email:'pe@corp.test',roles:[]},
].map(u=>({...u,token:`synthetic-board-${u.id}-token-2026`}));
// DS-01: directorio simulado.
const directory=(revision=1,memberships)=>({schema:'onboarding.v4.team-directory.v1',revision,
 areas:[{id:'backend',name:'Backend'},{id:'product',name:'Producto'},{id:'qa',name:'QA'},{id:'data',name:'Datos'}],
 memberships:memberships||[
  {actorId:'pa',primaryAreaId:'backend',areaIds:['backend']},
  {actorId:'pb',primaryAreaId:'backend',areaIds:['backend','data']},
  {actorId:'e1',primaryAreaId:'product',areaIds:['product']},
  {actorId:'pd',primaryAreaId:'qa',areaIds:['qa']}]});
// DS-02: manifiesto reducido.
const BE_TASKS=['F0.BE-01','F0.BE-01.1','F0.BE-01.2','F1.BE-02','F1.BE-02.1'],QA_TASKS=['F0.QA-01','F0.QA-01.1'];
const manifest={schema:'onboarding.v4.assignment-board-manifest.v1',boardId:BOARD,title:'Tablero sintético',
 areas:[{code:'PM',label:'PM / Gobierno',teamAreaId:'product'},{code:'BE',label:'Backend',teamAreaId:'backend'},{code:'QA',label:'QA',teamAreaId:'qa'}],
 items:[{key:'question:Q-01',kind:'question',area:'PM',label:'Q-01'},{key:'question:Q-05',kind:'question',area:'BE',label:'Q-05'},{key:'question:Q-12',kind:'question',area:'BE',label:'Q-12'},
  ...BE_TASKS.map(id=>({key:'task:'+id,kind:'task',area:'BE',label:id})),...QA_TASKS.map(id=>({key:'task:'+id,kind:'task',area:'QA',label:id}))]};
const access={schema:'onboarding.v4.assignment-board-access.v1',boardId:BOARD,assigners:['e1']};
const sha=async file=>createHash('sha256').update(await readFile(file)).digest('hex');

async function fixture(t,{withAccess=true,manifestValue=manifest}={}){
 const dataDir=await mkdtemp(path.join(os.tmpdir(),'v4-boards-')),boards=path.join(dataDir,'assignment-boards');
 await mkdir(path.join(boards,'manifests'),{recursive:true});await mkdir(path.join(boards,'access'),{recursive:true});
 const manifestFile=path.join(boards,'manifests',BOARD+'.json'),accessFile=path.join(boards,'access',BOARD+'.json'),directoryFile=path.join(dataDir,'team-directory.json');
 await writeFile(manifestFile,typeof manifestValue==='string'?manifestValue:JSON.stringify(manifestValue));
 if(withAccess)await writeFile(accessFile,JSON.stringify(access));
 await writeFile(directoryFile,JSON.stringify(directory()));
 const server=createV4Server({dataDir,users,authMode:'local-review',teamDirectory:new TeamDirectory({filePath:directoryFile})});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const origin=`http://127.0.0.1:${server.address().port}`,cookies={};
 const req=async(route,{method='GET',body,who='e1',anonymous=false,headers={}}={})=>{
  if(!anonymous&&!cookies[who]){const r=await fetch(origin+base+'/api/login',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify({token:users.find(u=>u.id===who).token})});cookies[who]=r.headers.get('set-cookie').split(';')[0];}
  const response=await fetch(origin+base+'/api'+route,{method,headers:{origin,'content-type':'application/json',...(anonymous?{}:{cookie:cookies[who]}),...headers},...(body?{body:JSON.stringify(body)}:{})});
  return {status:response.status,headers:response.headers,body:await response.json()};
 };
 const board=async(who='e1')=>req(`/assignment-boards/${BOARD}`,{who});
 const action=async(data,{who='e1',clientRequestId=randomUUID(),expectedRevision}={})=>{
  const rev=expectedRevision??(await board(who)).body.revision;
  return req(`/assignment-boards/${BOARD}/actions`,{method:'POST',who,body:{expectedRevision:rev,clientRequestId,...data}});
 };
 const item=(view,key)=>view.items.find(i=>i.key===key);
 const area=(view,code)=>view.areas.find(a=>a.code===code);
 t.after(async()=>{server.closeAllConnections();await new Promise(r=>server.close(r));await rm(dataDir,{recursive:true,force:true});});
 return {req,board,action,item,area,dataDir,manifestFile,accessFile,directoryFile};
}

// T01 · AC-01, AC-02 · REQ-001, REQ-002
test('board_assignment_is_shared_across_users',async t=>{
 const f=await fixture(t);
 const r=await f.action({action:'set-item-owner',itemKey:'question:Q-05',actorId:'pa'});
 assert.equal(r.status,200,JSON.stringify(r.body));
 const seen=await f.board('l1');
 assert.equal(seen.status,200);
 assert.equal(f.item(seen.body,'question:Q-05').owner.actorId,'pa');
 assert.equal(f.item(seen.body,'question:Q-05').owner.name,'Persona A');
 assert.equal(seen.body.title,'Tablero sintético');
 assert.equal(seen.body.revision,1);
});

// T01 · AC-07 · REQ-002 · BR-10
test('assignment_requires_listed_assigner',async t=>{
 const f=await fixture(t);
 assert.equal((await f.board('e1')).body.canAssign,true);
 const reader=await f.board('l1');
 assert.equal(reader.body.canAssign,false,'ser editor de V4 no basta');
 const r=await f.action({action:'set-area-owner',areaCode:'BE',actorId:'pa'},{who:'l1'});
 assert.equal(r.status,403);assert.equal(r.body.error.code,'forbidden');
 assert.match(r.body.error.message,/lista de asignadores/);
 assert.equal((await f.board()).body.revision,0);
});

test('board_without_access_file_is_read_only',async t=>{
 const f=await fixture(t,{withAccess:false});
 assert.equal((await f.board('e1')).body.canAssign,false);
 const r=await f.action({action:'set-area-owner',areaCode:'BE',actorId:'pa'});
 assert.equal(r.status,403);assert.equal(r.body.error.code,'forbidden');
});

// T01 · AC-08 · REQ-001
test('assignments_require_session_and_degrade_gracefully',async t=>{
 const f=await fixture(t);
 const r=await f.req(`/assignment-boards/${BOARD}`,{anonymous:true});
 assert.equal(r.status,401);assert.equal(r.body.error.code,'authentication');
 const missing=await f.req('/assignment-boards/no-existe');
 assert.equal(missing.status,404);assert.equal(missing.body.error.code,'board-not-found');
});

// T02 · AC-03 · BR-04
test('question_owner_defaults_to_area_leader_and_is_editable',async t=>{
 const f=await fixture(t);
 let v=(await f.action({action:'set-area-owner',areaCode:'BE',actorId:'pa'})).body;
 assert.deepEqual({id:f.item(v,'question:Q-05').owner.actorId,source:f.item(v,'question:Q-05').owner.source},{id:'pa',source:'area-leader'});
 assert.equal(f.item(v,'question:Q-01').owner,null,'PM no tiene líder');
 v=(await f.action({action:'set-item-owner',itemKey:'question:Q-05',actorId:'pd'})).body;
 assert.deepEqual({id:f.item(v,'question:Q-05').owner.actorId,source:f.item(v,'question:Q-05').owner.source,inArea:f.item(v,'question:Q-05').owner.inArea},{id:'pd',source:'manual',inArea:false});
 v=(await f.action({action:'set-item-owner',itemKey:'question:Q-05',actorId:null})).body;
 assert.deepEqual({id:f.item(v,'question:Q-05').owner.actorId,source:f.item(v,'question:Q-05').owner.source},{id:'pa',source:'area-leader'},'volver al líder');
 // Personas elegibles: todas las del directorio, con sus áreas, para ordenar las del área primero en la UI.
 assert.deepEqual(v.people.map(p=>p.actorId).sort(),['e1','pa','pb','pd']);
 assert.deepEqual(v.people.find(p=>p.actorId==='pb').areaIds,['backend','data']);
});

// T02 · AC-05 · BR-02
test('area_owner_assigns_every_task_of_the_area',async t=>{
 const f=await fixture(t);
 const v=(await f.action({action:'set-area-owner',areaCode:'BE',actorId:'pa'})).body;
 for(const id of BE_TASKS)assert.equal(f.item(v,'task:'+id).owner.actorId,'pa',id);
 for(const id of QA_TASKS)assert.equal(f.item(v,'task:'+id).owner,null,id);
 assert.equal(f.area(v,'BE').owner.actorId,'pa');
 assert.equal(f.area(v,'BE').teamAreaName,'Backend');
});

// T02 · AC-06 · BR-03
test('changing_or_clearing_area_owner_reassigns_all_tasks',async t=>{
 const f=await fixture(t);
 await f.action({action:'set-area-owner',areaCode:'BE',actorId:'pa'});
 let v=(await f.action({action:'set-area-owner',areaCode:'BE',actorId:'pb'})).body;
 for(const id of BE_TASKS)assert.equal(f.item(v,'task:'+id).owner.actorId,'pb');
 v=(await f.action({action:'set-area-owner',areaCode:'BE',actorId:null})).body;
 for(const id of BE_TASKS)assert.equal(f.item(v,'task:'+id).owner,null);
 assert.equal(f.area(v,'BE').owner,null);
});

// T02 · AC-16 · ESC-15
test('manual_question_owner_survives_area_leader_change',async t=>{
 const f=await fixture(t);
 await f.action({action:'set-area-owner',areaCode:'BE',actorId:'pa'});
 await f.action({action:'set-item-owner',itemKey:'question:Q-05',actorId:'pd'});
 const v=(await f.action({action:'set-area-owner',areaCode:'BE',actorId:'pb'})).body;
 assert.equal(f.item(v,'question:Q-12').owner.actorId,'pb');
 assert.equal(f.item(v,'question:Q-05').owner.actorId,'pd');
});

// T03 · AC-09, AC-13 · REQ-002
test('assignment_rejects_unknown_person_or_item',async t=>{
 const f=await fixture(t);
 const cases=[
  [{action:'set-item-owner',itemKey:'question:Q-05',actorId:'nadie'},'person-not-in-directory'],
  [{action:'set-item-owner',itemKey:'question:Q-99',actorId:'pa'},'item-not-in-board'],
  [{action:'set-area-owner',areaCode:'ZZ',actorId:'pa'},'area-not-in-board'],
  [{action:'set-item-owner',itemKey:'task:F0.BE-01',actorId:'pa'},'item-follows-area'],
  [{action:'borrar-todo'},'invalid-action'],
  [{action:'set-area-owner',areaCode:'BE',actorId:'l1'},'person-not-in-directory'],
 ];
 for(const [body,code] of cases){const r=await f.action(body);assert.equal(r.status,400,code);assert.equal(r.body.error.code,code);}
 assert.equal((await f.board()).body.revision,0);
});

// T03 · AC-10 · NFR-05
test('assignment_rejects_stale_revision',async t=>{
 const f=await fixture(t);
 const [a,b]=await Promise.all([
  f.action({action:'set-area-owner',areaCode:'BE',actorId:'pa'},{expectedRevision:0}),
  f.action({action:'set-area-owner',areaCode:'BE',actorId:'pb'},{expectedRevision:0})]);
 assert.deepEqual([a.status,b.status].sort(),[200,409]);
 assert.equal([a,b].find(r=>r.status===409).body.error.code,'stale-revision');
 assert.equal((await f.board()).body.revision,1);
});

// T03 · AC-11 · BR-08
test('assignment_is_idempotent_per_request',async t=>{
 const f=await fixture(t),clientRequestId=randomUUID();
 const first=await f.action({action:'set-area-owner',areaCode:'BE',actorId:'pa'},{clientRequestId,expectedRevision:0});
 const again=await f.action({action:'set-area-owner',areaCode:'BE',actorId:'pa'},{clientRequestId,expectedRevision:0});
 assert.equal(first.status,200);assert.equal(again.status,200);assert.equal(again.body.revision,1);
 const stored=JSON.parse(await readFile(path.join(f.dataDir,'assignment-boards',BOARD+'.json'),'utf8'));
 assert.equal(stored.audit.length,1);
 const conflict=await f.action({action:'set-area-owner',areaCode:'BE',actorId:'pb'},{clientRequestId,expectedRevision:1});
 assert.equal(conflict.status,409);assert.equal(conflict.body.error.code,'request-conflict');
});

// T03 · AC-12 · NFR-02
test('assignment_changes_are_audited',async t=>{
 const f=await fixture(t);
 await f.action({action:'set-item-owner',itemKey:'question:Q-05',actorId:'pa'});
 const v=(await f.action({action:'set-item-owner',itemKey:'question:Q-05',actorId:'pb'})).body;
 const stored=JSON.parse(await readFile(path.join(f.dataDir,'assignment-boards',BOARD+'.json'),'utf8'));
 assert.deepEqual(stored.audit.map(a=>[a.type,a.actor,a.target,a.before,a.after,a.revision]),[
  ['set-item-owner','e1','question:Q-05',null,'pa',1],['set-item-owner','e1','question:Q-05','pa','pb',2]]);
 assert.ok(stored.audit.every(a=>Number.isFinite(Date.parse(a.at))));
 assert.deepEqual({actor:f.item(v,'question:Q-05').lastChange.actor,name:f.item(v,'question:Q-05').lastChange.actorName},{actor:'e1',name:'Persona C'});
});

// T03 · AC-14 · ESC-12
test('assignment_survives_directory_change_and_is_flagged',async t=>{
 const f=await fixture(t);
 await f.action({action:'set-area-owner',areaCode:'BE',actorId:'pa'});
 const moved=directory(2,[{actorId:'pa',primaryAreaId:'qa',areaIds:['qa']},{actorId:'pb',primaryAreaId:'backend',areaIds:['backend']},{actorId:'e1',primaryAreaId:'product',areaIds:['product']}]);
 await writeFile(f.directoryFile,JSON.stringify(moved));
 let v=(await f.board()).body;
 assert.deepEqual({id:f.area(v,'BE').owner.actorId,inArea:f.area(v,'BE').owner.inArea,inDirectory:f.area(v,'BE').owner.inDirectory},{id:'pa',inArea:false,inDirectory:true});
 await writeFile(f.directoryFile,JSON.stringify(directory(3,[{actorId:'pb',primaryAreaId:'backend',areaIds:['backend']},{actorId:'e1',primaryAreaId:'product',areaIds:['product']}])));
 v=(await f.board()).body;
 assert.deepEqual({id:f.item(v,'task:F0.BE-01').owner.actorId,inDirectory:f.item(v,'task:F0.BE-01').owner.inDirectory},{id:'pa',inDirectory:false});
});

// T03 · AC-15 · BR-09
test('assignment_never_writes_directory_or_manifest',async t=>{
 const f=await fixture(t);
 const before=[await sha(f.manifestFile),await sha(f.accessFile),await sha(f.directoryFile)];
 for(const body of [{action:'set-area-owner',areaCode:'BE',actorId:'pa'},{action:'set-item-owner',itemKey:'question:Q-01',actorId:'pb'},{action:'set-area-owner',areaCode:'BE',actorId:null}])
  assert.equal((await f.action(body)).status,200,JSON.stringify(body));
 assert.deepEqual([await sha(f.manifestFile),await sha(f.accessFile),await sha(f.directoryFile)],before);
});

// T03 · NFR-03, NFR-06 · REQ-003
test('board_response_is_private_and_without_emails',async t=>{
 const f=await fixture(t);
 await f.action({action:'set-area-owner',areaCode:'BE',actorId:'pa'});
 const r=await f.board();
 assert.equal(r.status,200);assert.equal(r.body.areas.find(a=>a.code==='BE').owner.name,'Persona A');
 assert.equal(r.headers.get('cache-control'),'no-store');
 assert.doesNotMatch(JSON.stringify(r.body),/@example\.test/);
 const foreign=await f.req(`/assignment-boards/${BOARD}/actions`,{method:'POST',headers:{origin:'https://evil.example'},body:{expectedRevision:1,clientRequestId:randomUUID(),action:'set-area-owner',areaCode:'BE',actorId:'pb'}});
 assert.equal(foreign.status,403);assert.equal(foreign.body.error.code,'origin');
});

test('invalid_manifest_is_reported_not_guessed',async t=>{
 const f=await fixture(t,{manifestValue:'{"schema":"otro"}'});
 const r=await f.board();
 assert.equal(r.status,503);assert.equal(r.body.error.code,'board-config-invalid');
});

// T06 · hallazgos de TRUST 5 sobre bordes del almacén.
test('corrupt_state_reports_integrity_error',async t=>{
 const f=await fixture(t);
 await writeFile(path.join(f.dataDir,'assignment-boards',BOARD+'.json'),'{no es json');
 const r=await f.board();
 assert.equal(r.status,500);assert.equal(r.body.error.code,'board-integrity');
});
test('area_code_named_like_prototype_key_has_no_owner',async t=>{
 const proto={...manifest,areas:[...manifest.areas,{code:'constructor',label:'Área rara',teamAreaId:'data'}],items:[...manifest.items,{key:'question:Q-99',kind:'question',area:'constructor',label:'Q-99'},{key:'task:X-01',kind:'task',area:'constructor',label:'X-01'}]};
 const f=await fixture(t,{manifestValue:proto});
 const v=(await f.board()).body;
 assert.equal(f.area(v,'constructor').owner,null);
 assert.equal(f.item(v,'question:Q-99').owner,null);
 assert.equal(f.item(v,'task:X-01').owner,null);
 const r=await f.action({action:'set-area-owner',areaCode:'constructor',actorId:'pb'});
 assert.equal(r.status,200,JSON.stringify(r.body));
 assert.equal(f.item(r.body,'task:X-01').owner.actorId,'pb');
});
test('idempotent_retry_survives_person_leaving_directory',async t=>{
 const f=await fixture(t);
 const clientRequestId=randomUUID(),first=await f.action({action:'set-area-owner',areaCode:'BE',actorId:'pa'},{clientRequestId});
 assert.equal(first.status,200);
 await writeFile(f.directoryFile,JSON.stringify(directory(2,[{actorId:'pb',primaryAreaId:'backend',areaIds:['backend']},{actorId:'e1',primaryAreaId:'product',areaIds:['product']}])));
 const retry=await f.action({action:'set-area-owner',areaCode:'BE',actorId:'pa'},{clientRequestId,expectedRevision:0});
 assert.equal(retry.status,200,JSON.stringify(retry.body));
 assert.equal(retry.body.revision,first.body.revision);
});

// T08 · NFR-06 en producción: hay ids de actor que son correos; nunca salen en la respuesta.
test('email_shaped_actor_ids_are_never_exposed',async t=>{
 const f=await fixture(t);
 await writeFile(f.directoryFile,JSON.stringify(directory(2,[...directory().memberships,{actorId:'pe@corp.test',primaryAreaId:'backend',areaIds:['backend']}])));
 const v=(await f.board()).body,pe=v.people.find(p=>p.name==='Persona E');
 assert.ok(pe,'Persona E elegible');
 assert.doesNotMatch(JSON.stringify(v),/@/);
 assert.equal(v.people.find(p=>p.name==='Persona A').actorId,'pa','ids que no son correo no cambian');
 const r=await f.action({action:'set-area-owner',areaCode:'BE',actorId:pe.actorId});
 assert.equal(r.status,200,JSON.stringify(r.body));
 assert.equal(f.area(r.body,'BE').owner.actorId,pe.actorId);
 assert.equal(f.area(r.body,'BE').owner.name,'Persona E');
 assert.equal(f.area(r.body,'BE').owner.inArea,true);
 assert.doesNotMatch(JSON.stringify(r.body),/@/);
 const stored=JSON.parse(await readFile(path.join(f.dataDir,'assignment-boards',BOARD+'.json'),'utf8'));
 assert.equal(stored.areaOwners.BE,'pe@corp.test','el almacén guarda el id real');
 const raw=await f.action({action:'set-area-owner',areaCode:'BE',actorId:'pe@corp.test'});
 assert.equal(raw.status,400);assert.equal(raw.body.error.code,'person-not-in-directory');
 const again=(await f.board('e1')).body;
 assert.equal(again.people.find(p=>p.name==='Persona E').actorId,pe.actorId,'referencia estable');
});

// T03 · NFR-01: tamaño del tablero SFA (16 preguntas, 140 tareas, 9 áreas).
test('board_view_is_fast_for_sfa_size',async t=>{
 const big={...manifest,areas:[...manifest.areas,...['UX','IN','DA','FE','AN','SE'].map(code=>({code,label:code,teamAreaId:'data'}))],
  items:[...Array.from({length:16},(_,i)=>({key:`question:Q-${String(i+1).padStart(2,'0')}`,kind:'question',area:'BE',label:'Q'})),
   ...Array.from({length:140},(_,i)=>({key:`task:F${i%5}.BE-${String(i).padStart(3,'0')}`,kind:'task',area:i%2?'BE':'QA',label:'T'}))]};
 const f=await fixture(t,{manifestValue:big});
 await f.action({action:'set-area-owner',areaCode:'BE',actorId:'pa'});
 const started=performance.now();const r=await f.board();const ms=performance.now()-started;
 assert.equal(r.status,200);assert.equal(r.body.items.length,156);
 assert.ok(ms<300,`GET tardó ${ms.toFixed(1)} ms`);
});
