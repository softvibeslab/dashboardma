import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {mkdir,lstat,readFile,writeFile,rename,rm} from 'node:fs/promises';
import {fail} from './model.js';

// Feature 2026-12-04-v4-accesos-reportes (ADR-014): quién lee un reporte publicado.
// Política por caso: 'org' (por defecto) o 'restricted' (ids V4). Sin correos en disco ni en respuestas.
const SCHEMA='onboarding.v4.report-access.v1',UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const MODES=['org','restricted'],MAX_PEOPLE=200,HISTORY_LIMIT=5000;
const domainOf=email=>{const s=String(email||'').trim().toLowerCase(),at=s.lastIndexOf('@');return at>0&&at<s.length-1?s.slice(at+1):'';};
const plain=v=>v&&typeof v==='object'&&!Array.isArray(v);

export class ReportAccess{
 constructor({dataDir,users=[],tenantId='',domains=[],now=()=>new Date().toISOString()}={}){
  this.root=path.join(dataDir,'report-access');this.file=path.join(this.root,'policies.json');
  this.users=users;this.now=now;this.queue=Promise.resolve();
  this.tenantId=UUID.test(String(tenantId||''))?String(tenantId).toLowerCase():'';
  this.domains=new Set((Array.isArray(domains)?domains:String(domains||'').split(',')).map(d=>String(d).trim().toLowerCase().replace(/^@/,'')).filter(d=>/^[a-z0-9.-]+\.[a-z]{2,}$/.test(d)));
 }
 /** Sesión corporativa de la organización: tenant configurado y dominio corporativo (excluye invitados, Q-04). */
 isOrg(claims){return Boolean(this.tenantId&&this.domains.size&&String(claims?.tid||'').toLowerCase()===this.tenantId&&this.domains.has(domainOf(claims?.email)));}
 canManage(actor){return Boolean(actor&&(actor.admin===true||actor.roles?.includes('coordinator')));}
 serial(fn){const run=this.queue.then(fn);this.queue=run.then(()=>{},()=>{});return run;}
 async #doc(){
  let stat;try{stat=await lstat(this.file);}catch(e){if(e.code==='ENOENT')return {schema:SCHEMA,policies:{},history:[]};throw e;}
  if(stat.isSymbolicLink()||!stat.isFile()||stat.size>16*1024*1024)fail(500,'access-integrity','No se pudo leer la configuración de accesos.');
  let doc;try{doc=JSON.parse(await readFile(this.file,'utf8'));}catch{fail(500,'access-integrity','No se pudo leer la configuración de accesos.');}
  if(doc?.schema!==SCHEMA||!plain(doc.policies)||!Array.isArray(doc.history))fail(500,'access-integrity','La configuración de accesos no es válida.');
  return doc;
 }
 async #save(doc){
  await mkdir(this.root,{recursive:true,mode:0o700});
  const temporary=this.file+'.'+randomUUID()+'.pending';
  try{await writeFile(temporary,JSON.stringify(doc,null,1),{mode:0o600,flag:'wx'});await rename(temporary,this.file);}finally{await rm(temporary,{force:true});}
 }
 static #view(p){return p?{mode:p.mode,actorIds:[...p.actorIds],revision:p.revision,updatedAt:p.updatedAt,updatedBy:p.updatedBy}:{mode:'org',actorIds:[],revision:0,updatedAt:null,updatedBy:null};}
 async policy(caseId){return ReportAccess.#view((await this.#doc()).policies[caseId]);}
 async policies(){const doc=await this.#doc();return Object.fromEntries(Object.entries(doc.policies).map(([k,v])=>[k,ReportAccess.#view(v)]));}
 async history(caseId,limit=50){return (await this.#doc()).history.filter(h=>h.caseId===caseId).slice(-limit).reverse();}
 /** viewer: {user: identidad V4 o null, claims: sesión firmada o null, admin}. */
 async canView(caseId,viewer={}){
  const user=viewer.user||null;
  if(this.canManage({...(user||{}),admin:viewer.admin===true}))return true;
  const p=await this.policy(caseId);
  if(p.mode==='restricted')return Boolean(user&&Array.isArray(p.actorIds)&&p.actorIds.includes(user.id));
  if(p.mode!=='org')return false; // Modo desconocido en disco: nunca abre (TRUST 5 hallazgo 3).
  return Boolean(user)||this.isOrg(viewer.claims);
 }
 async update(caseId,input,actor){
  if(!this.canManage(actor))fail(403,'forbidden','Solo administradores y coordinadores gestionan accesos.');
  if(!UUID.test(String(caseId||'')))fail(404,'not-found','Reporte no encontrado.');
  if(!plain(input)||Object.keys(input).sort().join()!=='actorIds,expectedRevision,mode')fail(400,'invalid-input','Envía mode, actorIds y expectedRevision.');
  if(!MODES.includes(input.mode))fail(400,'invalid-input','Acceso inválido.');
  if(!Number.isSafeInteger(input.expectedRevision)||input.expectedRevision<0)fail(400,'invalid-input','Revisión inválida.');
  if(!Array.isArray(input.actorIds)||input.actorIds.length>MAX_PEOPLE||input.actorIds.some(id=>typeof id!=='string'||!id))fail(400,'invalid-input','Lista de personas inválida.');
  if(new Set(input.actorIds).size!==input.actorIds.length)fail(400,'invalid-input','La lista tiene personas repetidas.');
  if(input.mode==='org'&&input.actorIds.length)fail(400,'invalid-input','«Toda la organización» no lleva lista de personas.');
  const known=new Set(this.users.map(u=>u.id));if(input.actorIds.some(id=>!known.has(id)))fail(400,'unknown-person','Hay personas que no están dadas de alta en V4.');
  return this.serial(async()=>{
   const doc=await this.#doc(),before=doc.policies[caseId]||null,current=before?.revision||0;
   if(input.expectedRevision!==current)throw Object.assign(Error('Otra persona cambió este acceso; recarga para ver la versión vigente.'),{status:409,code:'access-conflict',currentRevision:current});
   const by={id:actor.id,name:actor.name||'Nombre no disponible'},at=this.now();
   const after={mode:input.mode,actorIds:[...input.actorIds].sort(),revision:current+1,updatedAt:at,updatedBy:by};
   doc.policies[caseId]=after;
   doc.history.push({id:randomUUID(),caseId,at,actor:by,before:before?{mode:before.mode,actorIds:before.actorIds}:{mode:'org',actorIds:[]},after:{mode:after.mode,actorIds:after.actorIds}});
   if(doc.history.length>HISTORY_LIMIT)doc.history=doc.history.slice(-HISTORY_LIMIT);
   await this.#save(doc);
   return ReportAccess.#view(after);
  });
 }
}
