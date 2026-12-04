import path from 'node:path';
import {lstat,readFile,mkdir,open,rename,rm} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import {validateTeamDirectory,teamDirectoryHash} from '../onboarding-v4/team-directory.js';
const plain=value=>value&&typeof value==='object'&&!Array.isArray(value);
const unique=values=>new Set(values).size===values.length;
const exact=(value,keys)=>plain(value)&&Object.keys(value).every(key=>keys.includes(key));
const identifier=value=>typeof value==='string'&&value.length>0&&value.length<=500;
const compare=(a,b)=>a<b?-1:a>b?1:0;
const invalid=()=>{throw Error('invalid-projection-input');};
async function readJson(file,limit){
 if(typeof file!=='string'||!path.isAbsolute(file))invalid();
 const stat=await lstat(file);if(!stat.isFile()||stat.isSymbolicLink()||stat.size>limit)invalid();
 return JSON.parse(await readFile(file,'utf8'));
}
/** Called only inside the canonical People writer's process queue. */
export class PeopleV4Directory{
 constructor({directoryDir,bindingsFile,identitiesFile}){
  this.directoryDir=directoryDir;this.bindingsFile=bindingsFile;this.identitiesFile=identitiesFile;
  this.knownAreaIds=new Set();this.lastRevision=-1;
 }
 async previous(){
  if(typeof this.directoryDir!=='string'||!path.isAbsolute(this.directoryDir))invalid();
  try{const stat=await lstat(this.directoryDir);if(!stat.isDirectory()||stat.isSymbolicLink())invalid();}catch(e){if(e.code==='ENOENT')return null;throw e;}
  let raw;try{raw=await readJson(path.join(this.directoryDir,'team-directory.json'),1024*1024);}catch(e){if(e.code==='ENOENT')return null;throw e;}
  const previous=validateTeamDirectory(raw);if(previous.revision<this.lastRevision)invalid();
  this.lastRevision=previous.revision;for(const area of previous.areas)this.knownAreaIds.add(area.id);
  return previous;
 }
 async protectsArea(id){
  try{await this.previous();return this.knownAreaIds.has(id);}catch{throw Object.assign(Error('No se puede verificar el historial de V4; archiva el área en lugar de eliminarla.'),{status:409});}
 }
 async links(directory){
  const config=await readJson(this.bindingsFile,1024*1024),identities=await readJson(this.identitiesFile,8*1024*1024);
  if(!exact(config,['schema','bindings'])||config.schema!=='people.v4-bindings.v1'||!Array.isArray(config.bindings)||config.bindings.length>1000)invalid();
  if(!Array.isArray(identities)||identities.length>10000||identities.some(u=>!plain(u)||!identifier(u.id)||!identifier(u.tid)||!identifier(u.oid)||!Array.isArray(u.roles)))invalid();
  if(!unique(identities.map(u=>u.id))||!unique(identities.map(u=>JSON.stringify([u.tid,u.oid]))))invalid();
  if(!directory||!Array.isArray(directory.users)||!unique(directory.users.map(u=>u.id)))invalid();
  for(const b of config.bindings){
   if(!exact(b,['personId','actorId','tid','oid'])||![b.personId,b.actorId,b.tid,b.oid].every(identifier))invalid();
   if(!directory.users.some(u=>u.id===b.personId)||!identities.some(u=>u.id===b.actorId&&u.tid===b.tid&&u.oid===b.oid))invalid();
  }
  if(!unique(config.bindings.map(b=>b.personId))||!unique(config.bindings.map(b=>b.actorId)))invalid();
  return config.bindings;
 }
 async write(value,name='team-directory.json'){
  const body=JSON.stringify(value,null,2)+'\n';if(Buffer.byteLength(body)>1024*1024)invalid();
  await mkdir(this.directoryDir,{recursive:true,mode:0o750});const stat=await lstat(this.directoryDir);if(!stat.isDirectory()||stat.isSymbolicLink())invalid();
  const target=path.join(this.directoryDir,name),temporary=path.join(this.directoryDir,randomUUID()+'.pending');let file;
  try{
   file=await open(temporary,'wx',0o640);await file.writeFile(body);await file.sync();await file.close();file=null;
   await rename(temporary,target);const dir=await open(this.directoryDir,'r');try{await dir.sync();}finally{await dir.close();}
  }finally{if(file)await file.close();await rm(temporary,{force:true});}
 }
 /** Acceso de invitados (ADR-001): solo hashes de token, nombres sin correo; nunca el token. */
 externalProjection(state){
  const externals=Array.isArray(state.externals)?state.externals:[];
  if(!unique(externals.map(x=>x?.id)))invalid();
  const memberships=[],externalActors=[],invites=[];
  for(const x of externals){
   if(!plain(x)||x.kind!=='external'||!identifier(x.id)||typeof x.name!=='string'||!x.name.trim()||x.name.length>160||!Array.isArray(x.areas))invalid();
   if(x.active===false)continue;
   if(x.areas.length){
    memberships.push({actorId:'guest:'+x.id,primaryAreaId:x.primaryAreaId,areaIds:[...x.areas].sort(compare)});
    externalActors.push({actorId:'guest:'+x.id,name:x.name});
   }
   if(x.invite!=null){
    if(!plain(x.invite)||typeof x.invite.tokenHash!=='string'||!/^[a-f0-9]{64}$/.test(x.invite.tokenHash)||!Number.isFinite(Date.parse(x.invite.expiresAt)))invalid();
    invites.push({actorId:'guest:'+x.id,name:x.name,tokenHash:x.invite.tokenHash,expiresAt:x.invite.expiresAt});
   }
  }
  externalActors.sort((a,b)=>compare(a.actorId,b.actorId));invites.sort((a,b)=>compare(a.actorId,b.actorId));
  return {memberships,externalActors,access:{schema:'onboarding.v4.guest-access.v1',invites}};
 }
 async writeIfChanged(value,name){
  const body=JSON.stringify(value,null,2)+'\n';
  let current=null;try{current=await readFile(path.join(this.directoryDir,name),'utf8');}catch(e){if(e.code!=='ENOENT')throw e;}
  if(current!==body)await this.write(value,name);
 }
 async publish(state,directory){
  let previous=null,linkedPersonIds=[],contentHash=null;
  try{
   previous=await this.previous();if(previous)contentHash=teamDirectoryHash(previous);
   const bindings=await this.links(directory);linkedPersonIds=bindings.map(b=>b.personId).sort(compare);
   if(!plain(state)||!Array.isArray(state.areas)||!Array.isArray(state.people)||!unique(state.people.map(p=>p.id)))invalid();
   if(state.revision===0&&!state.areas.length&&!state.people.length&&(previous?.areas.length||previous?.memberships.length))invalid();
   const areas=state.areas.map(({id,name,active})=>({id,name,active:active!==false})).sort((a,b)=>compare(a.id,b.id));
   const memberships=[];
   for(const p of state.people){
    const binding=bindings.find(b=>b.personId===p.id);if(!binding)continue;
    if(!Array.isArray(p.areas))invalid();if(!p.areas.length)continue;
    memberships.push({actorId:binding.actorId,primaryAreaId:p.primaryAreaId,areaIds:[...p.areas].sort(compare)});
   }
   const external=this.externalProjection(state);
   memberships.push(...external.memberships);
   memberships.sort((a,b)=>compare(a.actorId,b.actorId));
   await this.writeIfChanged(external.access,'guest-access.json');
   const next=validateTeamDirectory({schema:external.externalActors.length?'onboarding.v4.team-directory.v2':'onboarding.v4.team-directory.v1',revision:previous?.revision??Math.max(0,this.lastRevision),areas,memberships,...(external.externalActors.length?{externalActors:external.externalActors}:{})});
   const nextHash=teamDirectoryHash(next);
   if(!previous||contentHash!==nextHash){next.revision=Math.max(previous?.revision??0,this.lastRevision)+1;validateTeamDirectory(next);await this.write(next);}
   this.lastRevision=next.revision;for(const area of next.areas)this.knownAreaIds.add(area.id);
   return {status:'published',revision:next.revision,contentHash:nextHash,linkedPersonIds,unlinkedCount:directory.users.length-linkedPersonIds.length};
  }catch{
   return {status:'pending',revision:previous?.revision??null,contentHash,linkedPersonIds,unlinkedCount:Math.max(0,(directory?.users?.length??0)-linkedPersonIds.length),message:'Guardado en Personas; pendiente de publicar en V4. Revisa el vínculo o la disponibilidad y vuelve a intentar.'};
  }
 }
}
