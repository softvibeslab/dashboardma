import path from 'node:path';
import {randomUUID,randomBytes,createHash,createHmac} from 'node:crypto';
import {lstat,mkdir,readFile,rename,rm,writeFile} from 'node:fs/promises';

/**
 * Tableros de asignación (historia 2026-12-03-asignacion-responsables-compartida, ADR-012).
 * - Manifiesto `assignment-boards/manifests/{boardId}.json`: ítems y áreas; solo lectura.
 * - Acceso `assignment-boards/access/{boardId}.json`: lista privada de asignadores; solo lectura.
 * - Estado `assignment-boards/{boardId}.json`: dueños por área, cambios manuales por pregunta,
 *   auditoría y recibos. Escritura atómica y serializada.
 * El directorio de equipo (áreas y membresías) se lee del TeamDirectory de V4; nunca se escribe.
 * NFR-06: algunos ids de actor son correos. La API los sustituye por una referencia opaca y estable
 * (HMAC con la llave local `assignment-boards/.ref-key`) y la resuelve en el servidor al guardar.
 */
const MANIFEST='onboarding.v4.assignment-board-manifest.v1',ACCESS='onboarding.v4.assignment-board-access.v1',STATE='onboarding.v4.assignment-board.v1';
const BOARD_ID=/^[a-z0-9][a-z0-9-]{0,63}$/,CODE=/^[A-Za-z0-9][A-Za-z0-9_-]{0,31}$/,KEY=/^(question|task):[A-Za-z0-9][A-Za-z0-9._-]{0,79}$/,REQUEST=/^[A-Za-z0-9-]{8,100}$/;
const ACTIONS=['set-area-owner','set-item-owner'];
const fail=(status,code,message,extra={})=>{throw Object.assign(new Error(message),{status,code,...extra});};
const invalidConfig=()=>fail(503,'board-config-invalid','La configuración del tablero no es válida.');
const plain=v=>v&&typeof v==='object'&&!Array.isArray(v);
const text=(v,max)=>typeof v==='string'&&v.trim().length>0&&v.length<=max;
const own=(o,k)=>Object.hasOwn(o,k)?o[k]:undefined; // códigos como `constructor` no leen el prototipo
const hash=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex');

const brokenState=()=>fail(500,'board-integrity','No se pudo leer el tablero.');
async function readJson(file,limit,invalid=invalidConfig){
 let stat;try{stat=await lstat(file);}catch(e){if(e.code==='ENOENT')return undefined;throw e;}
 if(stat.isSymbolicLink()||!stat.isFile()||stat.size>limit)invalid();
 try{return JSON.parse(await readFile(file,'utf8'));}catch{invalid();}
}
function validManifest(m,boardId){
 if(!plain(m)||m.schema!==MANIFEST||m.boardId!==boardId||!text(m.title,200)||!Array.isArray(m.areas)||m.areas.length>100||!Array.isArray(m.items)||m.items.length>2000)invalidConfig();
 const codes=new Set();
 for(const a of m.areas){if(!plain(a)||!CODE.test(a.code||'')||!text(a.label,120)||typeof a.teamAreaId!=='string'||!a.teamAreaId||a.teamAreaId.length>120||codes.has(a.code))invalidConfig();codes.add(a.code);}
 const keys=new Set();
 for(const i of m.items){if(!plain(i)||!KEY.test(i.key||'')||!['question','task'].includes(i.kind)||!i.key.startsWith(i.kind+':')||!codes.has(i.area)||keys.has(i.key)||(i.label!==undefined&&typeof i.label!=='string'))invalidConfig();keys.add(i.key);}
 return m;
}
function validAccess(a,boardId,{optional=false}={}){
 if(a===undefined)return optional?undefined:{assigners:[]};
 if(!plain(a)||a.schema!==ACCESS||a.boardId!==boardId||!Array.isArray(a.assigners)||a.assigners.length>200||a.assigners.some(x=>typeof x!=='string'||!x||x.length>500))invalidConfig();
 return a;
}
const emptyState=boardId=>({schema:STATE,boardId,revision:0,updatedAt:null,areaOwners:{},itemOwners:{},lastChanges:{},audit:[],requestReceipts:[]});

export class AssignmentBoards{
 constructor({dataDir,teamDirectory,users=[],now=()=>new Date().toISOString()}){
  if(typeof dataDir!=='string'||!dataDir)throw Error('AssignmentBoards requiere dataDir.');
  this.root=path.join(path.resolve(dataDir),'assignment-boards');this.directory=teamDirectory;this.users=users;this.now=now;this.queues=new Map();
 }
 id(boardId){if(typeof boardId!=='string'||!BOARD_ID.test(boardId))fail(404,'board-not-found','Tablero no encontrado.');return boardId;}
 async ensureKey(){
  if(this.key)return;
  const file=path.join(this.root,'.ref-key');
  await mkdir(this.root,{recursive:true,mode:0o700});
  try{await writeFile(file,randomBytes(32).toString('hex'),{mode:0o600,flag:'wx'});}catch(e){if(e.code!=='EEXIST')throw e;}
  const key=(await readFile(file,'utf8')).trim();
  if(!/^[0-9a-f]{64}$/.test(key))fail(500,'board-integrity','No se pudo leer el tablero.');
  this.key=key;
 }
 pub(actorId){return typeof actorId==='string'&&actorId.includes('@')?'P-'+createHmac('sha256',this.key).update(actorId).digest('hex').slice(0,20):actorId;}
 serial(boardId,fn){const prev=this.queues.get(boardId)||Promise.resolve(),next=prev.then(fn);this.queues.set(boardId,next.catch(()=>{}));return next;}
 async config(boardId){
  const manifest=await readJson(path.join(this.root,'manifests',boardId+'.json'),2*1024*1024);
  if(manifest===undefined)fail(404,'board-not-found','Tablero no encontrado.');
  // Tableros por reporte (feature 2026-12-04): sin acceso propio usan la lista privada por defecto.
  let access=validAccess(await readJson(path.join(this.root,'access',boardId+'.json'),256*1024),boardId,{optional:true});
  if(access===undefined)access=validAccess(await readJson(path.join(this.root,'access','_default.json'),256*1024),'_default');
  return {manifest:validManifest(manifest,boardId),access};
 }
 async state(boardId){
  const value=await readJson(path.join(this.root,boardId+'.json'),8*1024*1024,brokenState);
  if(value===undefined)return emptyState(boardId);
  if(!plain(value)||value.schema!==STATE||value.boardId!==boardId||!Number.isSafeInteger(value.revision)||!['areaOwners','itemOwners','lastChanges'].every(k=>plain(value[k]))||!Array.isArray(value.audit)||!Array.isArray(value.requestReceipts))brokenState();
  return value;
 }
 async write(state){
  await mkdir(this.root,{recursive:true,mode:0o700});
  const file=path.join(this.root,state.boardId+'.json'),temp=`${file}.${randomUUID()}.pending`;
  try{await writeFile(temp,JSON.stringify(state,null,1),{mode:0o600,flag:'wx'});await rename(temp,file);}catch(e){await rm(temp,{force:true}).catch(()=>{});throw e;}
 }
 name(actorId){const u=this.users.find(x=>x.id===actorId);return u?.name||u?.displayName||'Nombre no disponible';}
 async people(){
  const dir=await this.directory.load();
  return {areas:dir.areas,people:dir.memberships.map(m=>({actorId:m.actorId,name:this.name(m.actorId),areaIds:[...m.areaIds]})).sort((a,b)=>a.name.localeCompare(b.name,'es'))};
 }
 owner(actorId,source,teamAreaId,people){
  if(!actorId)return null;const p=people.find(x=>x.actorId===actorId);
  return {actorId:this.pub(actorId),name:this.name(actorId),source,inArea:Boolean(p?.areaIds.includes(teamAreaId)),inDirectory:Boolean(p)};
 }
 change(state,target){const c=own(state.lastChanges,target);return c?{actor:this.pub(c.actor),actorName:this.name(c.actor),at:c.at}:null;}
 project(state,{manifest,access},{areas:teamAreas,people},actor){
  const byCode=Object.fromEntries(manifest.areas.map(a=>[a.code,a]));
  return {boardId:manifest.boardId,title:manifest.title,revision:state.revision,updatedAt:state.updatedAt,canAssign:access.assigners.includes(actor.id),
   areas:manifest.areas.map(a=>({code:a.code,label:a.label,teamAreaId:a.teamAreaId,teamAreaName:teamAreas.find(t=>t.id===a.teamAreaId)?.name??null,
    owner:this.owner(own(state.areaOwners,a.code),'area-leader',a.teamAreaId,people),lastChange:this.change(state,'area:'+a.code)})),
   people:people.map(p=>({...p,actorId:this.pub(p.actorId)})),
   items:manifest.items.map(i=>{
    const area=byCode[i.area],manual=i.kind==='question'?own(state.itemOwners,i.key):undefined;
    return {key:i.key,kind:i.kind,area:i.area,label:i.label??null,
     owner:manual?this.owner(manual,'manual',area.teamAreaId,people):this.owner(own(state.areaOwners,i.area),'area-leader',area.teamAreaId,people),
     lastChange:manual?this.change(state,i.key):this.change(state,'area:'+i.area)};
   })};
 }
 async view(boardId,actor){
  boardId=this.id(boardId);const config=await this.config(boardId);await this.ensureKey();
  return this.project(await this.state(boardId),config,await this.people(),actor);
 }
 async act(boardId,input,actor){
  boardId=this.id(boardId);
  return this.serial(boardId,async()=>{
   const config=await this.config(boardId);
   if(!config.access.assigners.includes(actor.id))fail(403,'forbidden','Solo lectura: no estás en la lista de asignadores de este tablero.');
   if(!plain(input)||Object.keys(input).some(k=>!['expectedRevision','clientRequestId','action','areaCode','itemKey','actorId'].includes(k))||!ACTIONS.includes(input.action))fail(400,'invalid-action','Acción de asignación inválida.');
   if(typeof input.clientRequestId!=='string'||!REQUEST.test(input.clientRequestId))fail(400,'invalid-action','clientRequestId inválido.');
   if(!Number.isSafeInteger(input.expectedRevision))fail(400,'invalid-action','expectedRevision inválida.');
   if(input.actorId!==null&&typeof input.actorId!=='string')fail(400,'invalid-action','actorId inválido.');
   await this.ensureKey();
   const directory=await this.people(),{manifest}=config;let target,field,key;
   if(input.action==='set-area-owner'){
    if(input.itemKey!==undefined||!manifest.areas.some(a=>a.code===input.areaCode))fail(400,'area-not-in-board','El área no pertenece a este tablero.');
    target='area:'+input.areaCode;field='areaOwners';key=input.areaCode;
   }else{
    const item=input.areaCode===undefined&&manifest.items.find(i=>i.key===input.itemKey);
    if(!item)fail(400,'item-not-in-board','El elemento no pertenece a este tablero.');
    if(item.kind!=='question')fail(400,'item-follows-area','Las tareas toman la persona de su área.');
    target=item.key;field='itemOwners';key=item.key;
   }
   const state=await this.state(boardId),payloadHash=hash({type:input.action,target,actorId:input.actorId,expectedRevision:input.expectedRevision});
   const prev=state.requestReceipts.find(r=>r.actor===actor.id&&r.clientRequestId===input.clientRequestId);
   if(prev){if(prev.payloadHash!==payloadHash)fail(409,'request-conflict','Esta solicitud ya se usó con otro contenido.');return this.project(state,config,directory,actor);}
   // La persona se valida después del recibo: un reintento idéntico es idempotente aunque ya no esté en Equipo.
   // input.actorId es el id público que entregó la vista; se resuelve al id real del directorio.
   const person=input.actorId===null?null:directory.people.find(p=>this.pub(p.actorId)===input.actorId);
   if(input.actorId!==null&&!person)fail(400,'person-not-in-directory','La persona no está en Equipo.');
   if(input.expectedRevision!==state.revision)fail(409,'stale-revision','Alguien actualizó las asignaciones; revisa y vuelve a intentar.',{currentRevision:state.revision});
   const next=structuredClone(state),at=this.now(),before=own(next[field],key)??null,after=person?person.actorId:null;
   if(after===null)delete next[field][key];else next[field][key]=after;
   next.revision++;next.updatedAt=at;next.lastChanges[target]={actor:actor.id,at};
   next.audit.push({type:input.action,actor:actor.id,at,revision:next.revision,target,before,after});
   if(next.audit.length>5000)next.audit=next.audit.slice(-5000);
   next.requestReceipts.push({actor:actor.id,clientRequestId:input.clientRequestId,payloadHash,revision:next.revision});
   if(next.requestReceipts.length>1000)next.requestReceipts=next.requestReceipts.slice(-1000);
   await this.write(next);
   return this.project(next,config,directory,actor);
  });
 }
}
