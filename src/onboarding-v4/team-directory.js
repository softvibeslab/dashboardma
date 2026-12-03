import path from 'node:path';
import {lstat,readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const SCHEMA='onboarding.v4.team-directory.v1',ID=/^[A-Za-z0-9][A-Za-z0-9_.@:-]{0,119}$/;
const bad=()=>{throw Object.assign(Error('El directorio de áreas requiere una configuración válida.'),{status:503,code:'team-directory-invalid'});};
const plain=value=>value&&typeof value==='object'&&!Array.isArray(value)&&[Object.prototype,null].includes(Object.getPrototypeOf(value));
const exact=(value,keys)=>{if(!plain(value)||Object.keys(value).some(k=>!keys.includes(k)))bad();};
const identifier=value=>{if(typeof value!=='string'||!ID.test(value))bad();};
const list=(value,max)=>{if(!Array.isArray(value)||value.length>max)bad();return value;};
const unique=values=>{if(new Set(values).size!==values.length)bad();};
export const defaultTeamDirectory=()=>({schema:SCHEMA,revision:0,areas:[['product','Producto / BA'],['backend','Backend'],['frontend','Frontend'],['mobile','Móvil'],['qa','QA'],['data','Datos'],['devops','DevOps'],['security','Seguridad']].map(([id,name])=>({id,name})),memberships:[]});
export function validateTeamDirectory(input){
 exact(input,['schema','revision','areas','memberships']);if(input.schema!==SCHEMA||!Number.isSafeInteger(input.revision)||input.revision<0)bad();const value=structuredClone(input);
 for(const area of list(value.areas,100)){exact(area,['id','name','active']);identifier(area.id);if(typeof area.name!=='string'||!area.name.trim()||area.name.length>160||area.active!==undefined&&typeof area.active!=='boolean')bad();}unique(value.areas.map(a=>a.id));const areas=new Set(value.areas.map(a=>a.id));
 for(const member of list(value.memberships,1000)){exact(member,['actorId','primaryAreaId','areaIds']);identifier(member.actorId);identifier(member.primaryAreaId);list(member.areaIds,100).forEach(identifier);unique(member.areaIds);if(!member.areaIds.includes(member.primaryAreaId)||member.areaIds.some(id=>!areas.has(id)))bad();}unique(value.memberships.map(m=>m.actorId));return value;
}
/** Shared producer/consumer fingerprint; revisions and presentation ordering are not content. */
export function teamDirectoryHash(input){
 const value=validateTeamDirectory(input),compare=(a,b)=>a<b?-1:a>b?1:0;
 const areas=value.areas.map(({id,name,active})=>({id,name,active:active!==false})).sort((a,b)=>compare(a.id,b.id));
 const memberships=value.memberships.map(({actorId,primaryAreaId,areaIds})=>({actorId,primaryAreaId,areaIds:[...areaIds].sort()})).sort((a,b)=>compare(a.actorId,b.actorId));
 return createHash('sha256').update(JSON.stringify({areas,memberships})).digest('hex');
}
export const areaProfile=(directory,actorId)=>{const m=directory.memberships.find(x=>x.actorId===actorId);return {primaryAreaId:m?.primaryAreaId||null,areaIds:[...(m?.areaIds||[])]};};
export class TeamDirectory{
 constructor({filePath,directory}={}){if(filePath!==undefined&&(typeof filePath!=='string'||!path.isAbsolute(filePath)))bad();this.filePath=filePath;this.directory=structuredClone(directory??defaultTeamDirectory());}
 async load(){try{let input=this.directory;if(this.filePath){const stat=await lstat(this.filePath);if(stat.isSymbolicLink()||!stat.isFile()||stat.size>1024*1024)bad();input=JSON.parse(await readFile(this.filePath,'utf8'));}const value=validateTeamDirectory(input),contentHash=teamDirectoryHash(value);if(this.lastRevision!==undefined&&(value.revision<this.lastRevision||value.revision===this.lastRevision&&contentHash!==this.lastContentHash))bad();this.lastRevision=value.revision;this.lastContentHash=contentHash;return value;}catch{bad();}}
}
