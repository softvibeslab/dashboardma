/**
 * Links externos del reporte de descubrimiento para el cliente
 * (feature 2026-12-04-v4-reporte-cliente-y-progreso, REQ-03, ADR-013).
 *
 * - Token de 32 bytes aleatorios (base64url); en disco solo su SHA-256.
 * - Versión congelada: al crear se escribe una copia limpia para el cliente
 *   (`clientDiscoveryData`); regenerar el reporte no la cambia.
 * - Caducidad obligatoria de 1 a 90 días; revocación inmediata.
 * - Solo las personas de `discovery-shares/access.json` (privado) crean o revocan.
 * - Registro de accesos sin token ni IP.
 */
import path from 'node:path';
import {readFile,writeFile,rename,mkdir,lstat,rm} from 'node:fs/promises';
import {randomBytes,randomUUID,createHash} from 'node:crypto';
import {fail} from './model.js';
import {clientDiscoveryData,readPublishedData,renderDiscoveryPage} from './discovery-data.js';

const SCHEMA='onboarding.v4.discovery-shares.v1',ACCESS='onboarding.v4.discovery-share-access.v1';
const TOKEN=/^[A-Za-z0-9_-]{43}$/,REQUEST=/^[A-Za-z0-9-]{8,100}$/,SHARE_ID=/^[0-9a-f-]{36}$/;
const DAY=86400000;
const sha256=value=>createHash('sha256').update(value).digest('hex');
const plain=v=>v&&typeof v==='object'&&!Array.isArray(v);

export class DiscoveryShares{
 constructor({dataDir,store,users=[],basePath='/dashboard/onboarding-v4',now=()=>Date.now(),readReport=null,canShare=()=>false}){
  this.root=path.join(dataDir,'discovery-shares');this.publishRoot=path.join(dataDir,'published-reports');
  this.store=store;this.users=users;this.basePath=basePath;this.now=now;this.queue=Promise.resolve();
  // readReport(caseId,reportId,actor) → html de esa versión exacta (verifica hash y permiso de Azure).
  this.readReport=readReport;
  // canShare(actor): además de la lista privada, admins V4 y coordinadores (feature 2026-12-04-v4-accesos-reportes, D-02).
  this.canShare=canShare;
 }
 serial(fn){const run=this.queue.then(fn);this.queue=run.then(()=>{},()=>{});return run;}
 async #readJson(file){
  let stat;try{stat=await lstat(file);}catch(e){if(e.code==='ENOENT')return undefined;throw e;}
  if(stat.isSymbolicLink()||!stat.isFile()||stat.size>8*1024*1024)fail(500,'share-integrity','No se pudo leer el registro de links.');
  try{return JSON.parse(await readFile(file,'utf8'));}catch{fail(500,'share-integrity','No se pudo leer el registro de links.');}
 }
 async allowed(actor){return Boolean(this.canShare(actor))||(await this.sharers()).includes(actor.id);}
 async sharers(){
  const value=await this.#readJson(path.join(this.root,'access.json'));
  if(value===undefined)return [];
  if(!plain(value)||value.schema!==ACCESS||!Array.isArray(value.sharers)||value.sharers.some(x=>typeof x!=='string'||!x))fail(503,'share-config-invalid','La lista para compartir no es válida.');
  return value.sharers;
 }
 async #doc(){
  const value=await this.#readJson(path.join(this.root,'shares.json'));
  if(value===undefined)return {schema:SCHEMA,shares:[],receipts:[]};
  if(!plain(value)||value.schema!==SCHEMA||!Array.isArray(value.shares)||!Array.isArray(value.receipts))fail(500,'share-integrity','No se pudo leer el registro de links.');
  return value;
 }
 async #save(doc){
  await mkdir(this.root,{recursive:true,mode:0o700});
  const file=path.join(this.root,'shares.json'),tmp=`${file}.${randomUUID()}.pending`;
  try{await writeFile(tmp,JSON.stringify(doc),{mode:0o600,flag:'wx'});await rename(tmp,file);}catch(e){await rm(tmp,{force:true}).catch(()=>{});throw e;}
 }
 #status(record){return record.revokedAt?'revoked':Date.parse(record.expiresAt)<=this.now()?'expired':'active';}
 #public(record){
  const {tokenHash,accessLog,caseId,createdBy,revokedBy,...rest}=record;
  const by=this.users.find(u=>u.id===record.createdBy);
  return {...rest,createdByName:by?.name||'Nombre no disponible',status:this.#status(record)};
 }
 async #audit(caseId,entry){
  await this.store.serial(async()=>{
   const state=await this.store.read(caseId);if(!state)return;
   state.revision++;state.updatedAt=new Date(this.now()).toISOString();state.audit||=[];
   state.audit.push({...entry,at:state.updatedAt,revision:state.revision});
   await this.store.write(state);
  });
 }
 async list(caseId,actor){
  if(!(await this.store.read(caseId)))fail(404,'not-found','Expediente no encontrado.');
  const doc=await this.#doc(),canShare=await this.allowed(actor);
  return {canShare,shares:doc.shares.filter(s=>s.caseId===caseId).map(s=>this.#public(s)).reverse()};
 }
 async create(caseId,actor,input){
  if(!plain(input)||Object.keys(input).some(k=>!['clientRequestId','days'].includes(k)))fail(400,'invalid-input','Envía clientRequestId y days.');
  if(typeof input.clientRequestId!=='string'||!REQUEST.test(input.clientRequestId))fail(400,'invalid-input','clientRequestId inválido.');
  const days=input.days===undefined?14:input.days;
  if(!Number.isSafeInteger(days)||days<1||days>90)fail(400,'invalid-input','La vigencia debe estar entre 1 y 90 días.');
  if(!(await this.allowed(actor)))fail(403,'forbidden','No tienes permiso para compartir este reporte.');
  const created=await this.serial(async()=>{
   const doc=await this.#doc();
   const prior=doc.receipts.find(r=>r.actorId===actor.id&&r.clientRequestId===input.clientRequestId&&r.type==='create');
   if(prior){const record=doc.shares.find(s=>s.id===prior.shareId);if(record)return {share:this.#public(record),url:null,replay:true};}
   const state=await this.store.read(caseId);if(!state)fail(404,'not-found','Expediente no encontrado.');
   const report=(state.discoveryReports||[]).findLast(r=>r.status==='published');
   if(!report)fail(409,'report-required','Primero genera y publica el reporte de descubrimiento.');
   let published;
   if(this.readReport)published=(await this.readReport(caseId,report.id,actor))?.html;
   else{try{published=await readFile(path.join(this.publishRoot,String(report.azureId),'index.html'),'utf8');}catch{}}
   if(!published)fail(409,'report-required','Primero genera y publica el reporte de descubrimiento.');
   const data=readPublishedData(published);if(!data)fail(409,'report-unreadable','El reporte publicado no se puede compartir; vuelve a generarlo.');
   const createdAt=new Date(this.now()).toISOString(),expiresAt=new Date(this.now()+days*DAY).toISOString();
   const token=randomBytes(32).toString('base64url'),id=randomUUID();
   const html=renderDiscoveryPage(clientDiscoveryData(data,{createdAt,expiresAt}));
   await mkdir(path.join(this.root,'copies'),{recursive:true,mode:0o700});
   const copy=path.join(this.root,'copies',id+'.html');
   await writeFile(copy,html,{mode:0o600,flag:'wx'});
   const record={id,caseId,azureId:report.azureId,reportId:report.id,tokenHash:sha256(token),createdAt,createdBy:actor.id,expiresAt,days,revokedAt:null,revokedBy:null,accessCount:0,lastAccessAt:null,accessLog:[]};
   doc.shares.push(record);
   doc.receipts=[...doc.receipts,{type:'create',actorId:actor.id,clientRequestId:input.clientRequestId,shareId:id}].slice(-500);
   try{await this.#save(doc);}catch(e){await rm(copy,{force:true}).catch(()=>{});throw e;}
   return {share:this.#public(record),url:`${this.basePath}/compartido/${token}`,replay:false};
  });
  if(!created.replay)await this.#audit(caseId,{type:'discovery-share.created',actor:actor.id,shareId:created.share.id,expiresAt:created.share.expiresAt});
  return created;
 }
 async revoke(caseId,shareId,actor,input){
  if(!plain(input)||typeof input.clientRequestId!=='string'||!REQUEST.test(input.clientRequestId))fail(400,'invalid-input','clientRequestId inválido.');
  if(typeof shareId!=='string'||!SHARE_ID.test(shareId))fail(404,'not-found','Link no encontrado.');
  if(!(await this.allowed(actor)))fail(403,'forbidden','No tienes permiso para revocar este link.');
  const result=await this.serial(async()=>{
   const doc=await this.#doc(),record=doc.shares.find(s=>s.id===shareId&&s.caseId===caseId);
   if(!record)fail(404,'not-found','Link no encontrado.');
   if(record.revokedAt)return {share:this.#public(record),changed:false};
   record.revokedAt=new Date(this.now()).toISOString();record.revokedBy=actor.id;
   await this.#save(doc);
   return {share:this.#public(record),changed:true};
  });
  if(result.changed)await this.#audit(caseId,{type:'discovery-share.revoked',actor:actor.id,shareId});
  return {share:result.share};
 }
 /** Resuelve un token del link externo: {status:'ok',html} | {status:'gone'} | {status:'not-found'}. */
 async resolve(token){
  if(typeof token!=='string'||!TOKEN.test(token))return {status:'not-found'};
  const hash=sha256(token);
  return this.serial(async()=>{
   const doc=await this.#doc(),record=doc.shares.find(s=>s.tokenHash===hash);
   if(!record)return {status:'not-found'};
   const at=new Date(this.now()).toISOString();
   let outcome=this.#status(record)==='active'?'ok':'gone';
   if(outcome==='ok'&&!(await this.store.read(record.caseId)))outcome='gone';
   let html=null;
   if(outcome==='ok'){try{html=await readFile(path.join(this.root,'copies',record.id+'.html'),'utf8');}catch{outcome='gone';}}
   if(outcome==='ok'){record.accessCount++;record.lastAccessAt=at;}
   record.accessLog=[...(record.accessLog||[]),{at,outcome}].slice(-200);
   await this.#save(doc);
   return outcome==='ok'?{status:'ok',html}:{status:'gone'};
  });
 }
}

/** Página genérica para links vencidos, revocados o desconocidos (no revela si el caso existe). */
export const SHARE_UNAVAILABLE_PAGE='<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Enlace no disponible</title><style>body{font:16px/1.6 system-ui,sans-serif;margin:0;display:grid;place-items:center;min-height:100vh;background:#f4f6fb;color:#1d2433}main{max-width:460px;padding:32px;background:#fff;border-radius:14px;box-shadow:0 10px 30px rgba(20,30,60,.08)}h1{font-size:20px;margin:0 0 8px}</style></head><body><main><h1>Este enlace ya no está disponible</h1><p>Pide uno nuevo a tu contacto.</p></main></body></html>';

/** Límite de solicitudes por IP para la ruta pública (30 por minuto). */
export function rateLimiter({limit=30,windowMs=60000,now=()=>Date.now()}={}){
 const hits=new Map();
 return key=>{
  const t=now(),entry=hits.get(key);
  if(!entry||t-entry.start>=windowMs){hits.set(key,{start:t,count:1});if(hits.size>10000)for(const [k,v] of hits)if(t-v.start>=windowMs)hits.delete(k);return true;}
  entry.count++;return entry.count<=limit;
 };
}
