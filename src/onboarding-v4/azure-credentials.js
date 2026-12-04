import {createCipheriv,createDecipheriv,createHash,createHmac,randomBytes,randomUUID} from 'node:crypto';
import {chmod,mkdir,readFile,rename,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fail} from './model.js';
import {AzureConnections,canonicalOrganization} from './azure-connections.js';
import {ScopedAzureIntake} from './azure-intake.js';

// Feature 2026-12-04-v4-formulario-tokens-azure (ADR-015): tokens Azure cargados por link público de un solo uso.
// Los tokens se guardan cifrados (AES-256-GCM, AAD = organización); los códigos de link, solo como hash.
const MAX_FAILED=5,TOKEN=/^[A-Za-z0-9._~+/=-]{20,256}$/,CODE=/^[A-Za-z0-9_-]{43}$/;
const same=(a,b)=>String(a).toLowerCase()===String(b).toLowerCase();
const sha=value=>createHash('sha256').update(value).digest('hex');
const MESSAGES={
 'token-rejected':'Azure rechazó el token. Revisa que lo copiaste completo, que es de esta organización y que no está vencido.',
 'no-project-permission':'El token no tiene el permiso «Project and Team: Read». Créalo de nuevo con ese permiso.',
 'no-work-items-permission':'El token no tiene el permiso «Work Items: Read». Créalo de nuevo con ese permiso.',
 'missing-required-project':'El token no ve el proyecto {project}. Usa una cuenta con acceso a ese proyecto.',
 'no-projects':'El token no ve ningún proyecto en esta organización.',
 'azure-unavailable':'No pudimos comunicarnos con Azure DevOps. Intenta de nuevo en unos minutos.',
 'invalid-token-format':'El texto pegado no parece un token de Azure DevOps. Cópialo de nuevo.'
};
/** Organizaciones que admite el formulario. `requiredProject`: proyecto que el token debe ver (BR-03). */
export const AZURE_TOKEN_ORGANIZATIONS=Object.freeze([
 {id:'mobilityappsinc',label:'MobilityAppsInc',organization:'https://dev.azure.com/MobilityAppsInc'},
 {id:'mobileappsamerica',label:'MobileappsAmerica',organization:'https://dev.azure.com/MobileappsAmerica',requiredProject:'agileNestCorp'}
]);
class Rejection extends Error{constructor(code,counts=true){super(code);this.code=code;this.counts=counts;}}

export class AzureCredentials{
 constructor({dataDir,key=null,organizations=[],legacy=null,fetcher=globalThis.fetch,now=()=>Date.now(),timeoutMs=20000}={}){
  if(typeof dataDir!=='string'||!dataDir)throw Error('Directorio V4 requerido.');
  this.dir=path.join(path.resolve(dataDir),'azure-credentials');this.key=Buffer.isBuffer(key)&&key.length===32?key:null;
  this.organizations=organizations.map(o=>({...o,url:canonicalOrganization(o.organization)}));
  if(this.organizations.some(o=>!o.url||!/^[a-z0-9-]{1,60}$/.test(o.id)))throw Error('Organización Azure inválida.');
  this.legacy=legacy?.token?legacy:null;this.fetcher=fetcher;this.now=now;this.timeoutMs=timeoutMs;
  this.links=[];this.stored={};this.storageError=false;this.tokens=new Map();this.unreadable=new Set();this.inflight=new Set();this.queue=Promise.resolve();
 }
 get enabled(){return Boolean(this.key);}
 subkey(label){return createHmac('sha256',this.key).update('onboarding-v4/'+label).digest();}
 /** Lee lo guardado y descifra en memoria. Nunca llama a Azure (BR-05). */
 async load(){
  const read=async name=>{try{return JSON.parse(await readFile(path.join(this.dir,name),'utf8'));}catch(e){if(e.code==='ENOENT')return null;throw e;}};
  // Archivos dañados o sin permiso: la función queda apagada y V4 sigue con el registro de archivo o el legacy (TRUST 5 F1).
  this.tokens.clear();this.unreadable.clear();this.storageError=false;
  try{
   const links=await read('links.json'),stored=await read('credentials.json');
   const isLink=l=>l&&typeof l==='object'&&typeof l.id==='string'&&typeof l.codeHash==='string'&&Array.isArray(l.organizations)&&typeof l.status==='string'&&typeof l.expiresAt==='string'&&Number.isInteger(l.failedAttempts)&&Array.isArray(l.audit);
   const isEntry=e=>e&&typeof e==='object'&&['iv','tag','data'].every(k=>typeof e[k]==='string')&&Array.isArray(e.projects)&&e.projects.every(p=>typeof p==='string');
   if(links&&(!Array.isArray(links.links)||!links.links.every(isLink))||stored&&(typeof stored.organizations!=='object'||!stored.organizations||Array.isArray(stored.organizations)||!Object.values(stored.organizations).every(isEntry)))throw Error('Formato inválido.');
   this.links=links?.links||[];this.stored=stored?.organizations||{};
  }catch{this.storageError=true;this.links=[];this.stored={};return;}
  for(const [id,entry] of Object.entries(this.stored)){const token=this.decrypt(id,entry);if(token)this.tokens.set(id,token);else this.unreadable.add(id);}
 }
 encrypt(id,token){const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',this.subkey('credentials'),iv);cipher.setAAD(Buffer.from(id));const data=Buffer.concat([cipher.update(token,'utf8'),cipher.final()]);return {iv:iv.toString('base64'),tag:cipher.getAuthTag().toString('base64'),data:data.toString('base64')};}
 decrypt(id,entry){if(!this.key)return null;try{const d=createDecipheriv('aes-256-gcm',this.subkey('credentials'),Buffer.from(entry.iv,'base64'));d.setAAD(Buffer.from(id));d.setAuthTag(Buffer.from(entry.tag,'base64'));return Buffer.concat([d.update(Buffer.from(entry.data,'base64')),d.final()]).toString('utf8');}catch{return null;}}
 async persist(){
  await mkdir(this.dir,{recursive:true,mode:0o700});await chmod(this.dir,0o700);
  for(const [name,body] of [['links.json',{schema:'onboarding.v4.azure-token-links.v1',links:this.links}],['credentials.json',{schema:'onboarding.v4.azure-credentials.v1',organizations:this.stored}]]){
   const file=path.join(this.dir,name),tmp=`${file}.${randomUUID()}.tmp`;await writeFile(tmp,JSON.stringify(body,null,1),{mode:0o600});await rename(tmp,file);
  }
 }
 /** Cambia el estado en memoria y lo escribe; si la escritura falla, la memoria vuelve a lo que hay en disco (TRUST 5 N1, N2). */
 async transact(fn){
  const snapshot={links:structuredClone(this.links),stored:structuredClone(this.stored),tokens:new Map(this.tokens),unreadable:new Set(this.unreadable)};
  try{const result=await fn();await this.persist();return result;}
  catch(e){Object.assign(this,snapshot);throw e;}
 }
 serial(fn){const run=this.queue.then(fn,fn);this.queue=run.catch(()=>{});return run;}
 requireEnabled(){if(this.enabled&&this.storageError)fail(503,'azure-credentials-unreadable','Los archivos de tokens Azure no se pueden leer. Revisa el volumen de V4 antes de crear links.');if(!this.enabled)fail(503,'azure-credentials-disabled','La carga de tokens Azure no está disponible: falta la llave V4_SECRETS_KEY en la configuración privada.');}
 linkStatus(link){if(link.status!=='active')return link.status;if(link.failedAttempts>=MAX_FAILED)return 'blocked';return Date.parse(link.expiresAt)<=this.now()?'expired':'active';}
 publicLink(link){return {id:link.id,organizations:link.organizations,status:this.linkStatus(link),expiresAt:link.expiresAt,createdAt:link.createdAt,createdByName:link.createdByName,usedAt:link.usedAt||null,failedAttempts:link.failedAttempts};}
 status(){
  return {enabled:this.enabled,storage:this.storageError?'unreadable':'ok',organizations:this.organizations.map(o=>{
   const entry=this.stored[o.id],base={id:o.id,label:o.label,url:o.url};
   if(entry)return this.tokens.has(o.id)?{...base,state:'connected',projects:entry.projects,validatedAt:entry.validatedAt}:{...base,state:'unreadable',projects:[],validatedAt:entry.validatedAt};
   if(this.legacy?.connectionId===o.id)return {...base,state:'legacy',projects:[this.legacy.project],validatedAt:null};
   return {...base,state:'missing',projects:[],validatedAt:null};
  }),links:this.enabled?[...this.links].reverse().map(l=>this.publicLink(l)):[]};
 }
 async createLink(input={},actor){
  this.requireEnabled();
  const hours=input.hours===undefined?48:input.hours,orgs=input.organizations;
  if(!Number.isInteger(hours)||hours<1||hours>168)fail(400,'invalid-link','La vigencia debe estar entre 1 y 168 horas.');
  if(!Array.isArray(orgs)||!orgs.length||new Set(orgs).size!==orgs.length||orgs.some(id=>!this.organizations.some(o=>o.id===id)))fail(400,'invalid-link','Elige al menos una organización válida.');
  if(typeof input.clientRequestId!=='string'||!/^[A-Za-z0-9-]{8,100}$/.test(input.clientRequestId))fail(400,'request-id','Falta el identificador de la solicitud.');
  return this.serial(()=>this.transact(async()=>{
   if(this.links.some(l=>l.createdBy===actor.id&&l.clientRequestId===input.clientRequestId))fail(409,'request-conflict','Este link ya se creó; el código solo se muestra una vez. Revócalo y crea otro.');
   const code=randomBytes(32).toString('base64url'),at=new Date(this.now());
   const link={id:randomUUID(),codeHash:sha(code),organizations:this.organizations.filter(o=>orgs.includes(o.id)).map(o=>o.id),status:'active',createdAt:at.toISOString(),expiresAt:new Date(at.getTime()+hours*3600000).toISOString(),createdBy:actor.id,createdByName:actor.displayName||actor.name||actor.id,clientRequestId:input.clientRequestId,failedAttempts:0,audit:[]};
   this.links.push(link);return {link:this.publicLink(link),code};
  }));
 }
 async revokeLink(id,actor){
  this.requireEnabled();
  return this.serial(()=>this.transact(async()=>{const link=this.links.find(l=>l.id===id);if(!link)fail(404,'not-found','Link no encontrado.');if(link.status==='active'){link.status='revoked';link.revokedAt=new Date(this.now()).toISOString();link.revokedBy=actor.id;}return {link:this.publicLink(link)};}));
 }
 live(code){
  const link=this.enabled&&!this.storageError&&typeof code==='string'&&CODE.test(code)?this.links.find(l=>l.codeHash===sha(code)):null;
  if(!link||this.linkStatus(link)!=='active')fail(404,'link-unavailable','Este link ya no está disponible.');
  return link;
 }
 linkInfo(code){const link=this.live(code);return {organizations:link.organizations.map(id=>{const o=this.organizations.find(x=>x.id===id);return {id,label:o.label,url:o.url};}),expiresAt:link.expiresAt};}
 /** Valida contra Azure: listar proyectos y leer tipos de work item (BR-03). Lanza Rejection con el código concreto. */
 async validate(org,token){
  const headers={authorization:'Basic '+Buffer.from(':'+token).toString('base64'),accept:'application/json'};
  const get=async url=>{let r;try{r=await this.fetcher(url,{headers,redirect:'manual',signal:AbortSignal.timeout(this.timeoutMs)});}catch{throw new Rejection('azure-unavailable',false);}
   if(r.status===401||r.status===203||(r.status>=300&&r.status<400)||String(r.headers.get('content-type')||'').includes('text/html'))throw new Rejection('token-rejected');
   if(r.status>=500||r.status===429)throw new Rejection('azure-unavailable',false);return r;};
  const names=[];let continuation='';
  for(let page=0;page<20;page++){
   const r=await get(`${org.url}/_apis/projects?api-version=7.1&$top=100${continuation?'&continuationToken='+encodeURIComponent(continuation):''}`);
   if(r.status===403)throw new Rejection('no-project-permission');if(!r.ok)throw new Rejection('token-rejected');
   let body;try{body=await r.json();}catch{throw new Rejection('token-rejected');}
   for(const p of body?.value||[])if(typeof p?.name==='string'&&p.name.trim()&&!/[\x00-\x1f/\\]/.test(p.name))names.push(p.name);
   continuation=r.headers.get('x-ms-continuationtoken')||'';if(!continuation)break;
  }
  if(!names.length)throw new Rejection('no-projects');
  if(org.requiredProject&&!names.some(n=>same(n,org.requiredProject)))throw new Rejection('missing-required-project');
  const probe=org.requiredProject?names.find(n=>same(n,org.requiredProject)):names[0];
  const types=await get(`${org.url}/${encodeURIComponent(probe)}/_apis/wit/workitemtypes?api-version=7.1`);
  if(types.status===403||!types.ok)throw new Rejection('no-work-items-permission');
  return [...new Set(names)].sort((a,b)=>a.localeCompare(b,'es'));
 }
 /** Guarda los tokens válidos de un link vigente. Un guardado exitoso consume el link (D-01). */
 async submit(code,input,{ip=''}={}){
  const link=this.live(code);
  if(this.inflight.has(link.id))fail(409,'submit-in-progress','Ya hay un envío en curso con este link. Espera el resultado.');
  const tokens=input?.tokens;
  if(!tokens||typeof tokens!=='object'||Array.isArray(tokens)||Object.keys(tokens).some(id=>!link.organizations.includes(id)))fail(400,'tokens-required','Pega el token de las organizaciones de este link.');
  const provided=link.organizations.filter(id=>typeof tokens[id]==='string'&&tokens[id].trim());
  if(!provided.length)fail(400,'tokens-required','Pega al menos un token.');
  const linkId=link.id;this.inflight.add(linkId);
  try{
   const results=[],accepted=[];
   for(const id of provided){
    const org=this.organizations.find(o=>o.id===id),token=tokens[id].trim();
    try{if(!TOKEN.test(token))throw new Rejection('invalid-token-format');const projects=await this.validate(org,token);accepted.push({id,token,projects});results.push({id,label:org.label,status:'connected',projects});}
    catch(e){if(!(e instanceof Rejection))throw e;results.push({id,label:org.label,status:'error',code:e.code,message:MESSAGES[e.code].replace('{project}',org.requiredProject||''),counts:e.counts});}
   }
   return await this.serial(()=>this.transact(async()=>{
    // El link se vuelve a buscar dentro de la transacción: puede haberse revocado o vencido mientras se validaba.
    const link=this.links.find(l=>l.id===linkId);
    if(!link||this.linkStatus(link)!=='active')fail(404,'link-unavailable','Este link ya no está disponible.');
    const at=new Date(this.now()).toISOString(),ipHash=createHmac('sha256',this.subkey('audit')).update(String(ip)).digest('hex').slice(0,16);
    for(const a of accepted){this.stored[a.id]={...this.encrypt(a.id,a.token),projects:a.projects,validatedAt:at,linkId:link.id};this.tokens.set(a.id,a.token);this.unreadable.delete(a.id);}
    if(accepted.length){link.status='used';link.usedAt=at;}
    else if(results.some(r=>r.counts))link.failedAttempts++;
    link.audit.push(...results.map(r=>({at,organization:r.id,result:r.status==='connected'?'connected':r.code,projects:r.projects?.length||0,ipHash})));
    return {results:results.map(({counts,...r})=>r),completed:accepted.length>0};
   }));
  }finally{this.inflight.delete(linkId);}
 }
 /** Registro Azure desde lo guardado + token actual para el proyecto por defecto (BR-06, BR-07). null si no hay nada guardado. */
 connections(users=[]){
  if(!this.enabled||!this.tokens.size)return null;
  const readers=[...new Set(users.map(u=>u.id).filter(Boolean))].sort(),tokens=new Map(),connections=[];
  for(const o of this.organizations){
   let projects=null;
   if(this.tokens.has(o.id)){projects=this.stored[o.id].projects;tokens.set(o.id,this.tokens.get(o.id));}
   else if(this.legacy?.connectionId===o.id){projects=[this.legacy.project];tokens.set(o.id,this.legacy.token);}
   if(projects)connections.push({id:o.id,label:o.label,organization:o.organization,enabled:true,readerActorIds:readers,writerActorIds:[],projects:projects.map(project=>({project,readerActorIds:readers,writerActorIds:[]}))});
  }
  const def=this.legacy&&connections.find(c=>c.id===this.legacy.connectionId)?.projects.find(p=>same(p.project,this.legacy.project));
  const cache=new Map();
  return new AzureConnections({registry:{schema:'onboarding.v4.azure-connections.v1',revision:1,legacyDefault:def?{connectionId:this.legacy.connectionId,project:def.project}:null,connections},connectorFactory:(c,project)=>{const key=c.id+'|'+project;if(!cache.has(key))cache.set(key,new ScopedAzureIntake({organization:c.organization,project,token:tokens.get(c.id)||'',importPolicy:'project',allowedProject:project,fetcher:this.fetcher}));return cache.get(key);}});
 }
}
