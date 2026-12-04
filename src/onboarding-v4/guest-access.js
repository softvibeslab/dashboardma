import path from 'node:path';
import {lstat,readFile,appendFile,mkdir} from 'node:fs/promises';
import {createHash,createHmac,timingSafeEqual} from 'node:crypto';

/**
 * Acceso de invitados (feature 2026-12-04-guest-access-external-people, ADR-001).
 * Consume la proyección `guest-access.json` que publica People: solo hashes de token y nombres
 * sin correo. Superficie propia: ningún handler compartido con las APIs internas (NFR-003).
 */
const SCHEMA='onboarding.v4.guest-access.v1';
const HEX64=/^[a-f0-9]{64}$/;
const bad=()=>{throw Object.assign(Error('El acceso de invitados requiere una configuración válida.'),{status:503,code:'guest-access-invalid'});};
const plain=value=>value&&typeof value==='object'&&!Array.isArray(value)&&[Object.prototype,null].includes(Object.getPrototypeOf(value));
const hashToken=token=>createHash('sha256').update(token).digest('hex');
const sameHash=(a,b)=>{const x=Buffer.from(a,'hex'),y=Buffer.from(b,'hex');return x.length===y.length&&timingSafeEqual(x,y);};

export function validateGuestAccess(input){
 if(!plain(input)||input.schema!==SCHEMA||!Array.isArray(input.invites)||input.invites.length>200)bad();
 const value=structuredClone(input);
 for(const invite of value.invites){
  if(!plain(invite)||Object.keys(invite).some(k=>!['actorId','name','tokenHash','expiresAt'].includes(k)))bad();
  if(typeof invite.actorId!=='string'||!invite.actorId.startsWith('guest:')||invite.actorId.length>120)bad();
  if(typeof invite.name!=='string'||!invite.name.trim()||invite.name.length>160)bad();
  if(typeof invite.tokenHash!=='string'||!HEX64.test(invite.tokenHash)||!Number.isFinite(Date.parse(invite.expiresAt)))bad();
 }
 if(new Set(value.invites.map(i=>i.actorId)).size!==value.invites.length)bad();
 return value;
}

export class GuestAccess{
 constructor({filePath,sessionSecret,auditFile}={}){
  if(filePath!==undefined&&(typeof filePath!=='string'||!path.isAbsolute(filePath)))bad();
  if(!sessionSecret||typeof sessionSecret!=='string')bad();
  this.filePath=filePath;this.sessionSecret=sessionSecret;
  this.auditFile=auditFile||(filePath?path.join(path.dirname(filePath),'guest-audit.jsonl'):undefined);
 }
 async load(){
  if(!this.filePath)return {schema:SCHEMA,invites:[]};
  let raw;
  try{
   const stat=await lstat(this.filePath);if(stat.isSymbolicLink()||!stat.isFile()||stat.size>1024*1024)bad();
   raw=JSON.parse(await readFile(this.filePath,'utf8'));
  }catch(e){
   if(e.code==='ENOENT')return {schema:SCHEMA,invites:[]};
   bad();
  }
  return validateGuestAccess(raw);
 }
 /** Canje: una sola causa observable (null) para ausente, revocado o expirado (AC-06). */
 async redeem(token,{now=Date.now}={}){
  if(typeof token!=='string'||token.length<20||token.length>200)return null;
  const value=await this.load(),tokenHash=hashToken(token);
  // Se compara contra TODOS los invites en tiempo constante por entrada; sin cortos circuitos por causa.
  let found=null;
  for(const invite of value.invites)if(sameHash(invite.tokenHash,tokenHash))found=invite;
  if(!found||Date.parse(found.expiresAt)<=now())return null;
  return {actorId:found.actorId,name:found.name,tokenHash:found.tokenHash,expiresAt:found.expiresAt};
 }
 sign(body){return createHmac('sha256',this.sessionSecret).update('v4-guest:'+body).digest('base64url');}
 issueSession(invite,{now=Date.now}={}){
  const exp=Math.floor(Date.parse(invite.expiresAt)/1000);
  const body=Buffer.from(JSON.stringify({actorId:invite.actorId,tokenHash:invite.tokenHash,exp})).toString('base64url');
  return {cookieValue:body+'.'+this.sign(body),maxAge:Math.max(1,exp-Math.floor(now()/1000)),expiresAt:invite.expiresAt};
 }
 /** Cada request re-verifica contra el archivo vigente: revocar, renovar o desactivar corta ya (AC-08/D-08). */
 async verifySession(cookieValue,{now=Date.now}={}){
  if(typeof cookieValue!=='string'||!cookieValue.includes('.')||cookieValue.length>2048)return null;
  const [body,signature]=cookieValue.split('.');
  const expected=this.sign(body);
  const given=Buffer.from(signature||'','base64url');
  if(given.length!==Buffer.from(expected,'base64url').length||!timingSafeEqual(given,Buffer.from(expected,'base64url')))return null;
  let payload;try{payload=JSON.parse(Buffer.from(body,'base64url').toString('utf8'));}catch{return null;}
  if(!plain(payload)||typeof payload.actorId!=='string'||typeof payload.tokenHash!=='string'||!HEX64.test(payload.tokenHash)||Number(payload.exp||0)*1000<=now())return null;
  const value=await this.load();
  const invite=value.invites.find(i=>i.actorId===payload.actorId);
  if(!invite||!sameHash(invite.tokenHash,payload.tokenHash)||Date.parse(invite.expiresAt)<=now())return null;
  return {actorId:invite.actorId,name:invite.name,expiresAt:invite.expiresAt};
 }
 /** Auditoría JSONL (NFR-005/AC-07): evento, actor y ruta; jamás el token ni su hash completo. */
 async audit(entry){
  if(!this.auditFile)return;
  const record={at:new Date().toISOString(),...Object.fromEntries(Object.entries(entry).filter(([k])=>['event','actorId','route','ip'].includes(k)))};
  await mkdir(path.dirname(this.auditFile),{recursive:true});
  await appendFile(this.auditFile,JSON.stringify(record)+'\n',{mode:0o600});
 }
}
