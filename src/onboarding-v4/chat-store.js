import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {mkdir,lstat,readdir,readFile,open,rename,rm} from 'node:fs/promises';

const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const kinds=new Set(['sessions','runs','proposals']);
const error=(status,code,message)=>Object.assign(Error(message),{status,code});

/** Private JSON records; callers use serial for read/modify/write transactions. */
export class ChatStore{
 constructor({dataDir}){
  if(typeof dataDir!=='string'||!dataDir)throw error(500,'store-config','Directorio V4 requerido.');
  this.dataDir=path.resolve(dataDir);this.directory=path.join(this.dataDir,'chat');this.queue=Promise.resolve();
 }
 serial(fn){const next=this.queue.then(fn);this.queue=next.catch(()=>{});return next;}
 directoryFor(kind){if(!kinds.has(kind))throw error(400,'invalid-kind','Tipo de registro no admitido.');return path.join(this.directory,kind);}
 file(kind,id){const directory=this.directoryFor(kind);if(typeof id!=='string'||!uuid.test(id))throw error(400,'invalid-id','Identificador de chat inválido.');return path.join(directory,id+'.json');}
 async checkDirectory(kind,{create=false}={}){
  const directory=this.directoryFor(kind);
  for(const value of [this.dataDir,this.directory,directory]){
   try{const stat=await lstat(value);if(stat.isSymbolicLink()||!stat.isDirectory())throw error(500,'store-integrity','Directorio privado de chat inválido.');}
   catch(e){if(e.code!=='ENOENT')throw e;if(!create)return false;await mkdir(value,{recursive:true,mode:0o700});const stat=await lstat(value);if(stat.isSymbolicLink()||!stat.isDirectory())throw error(500,'store-integrity','Directorio privado de chat inválido.');}
  }return true;
 }
 async read(kind,id){
  const file=this.file(kind,id);if(!await this.checkDirectory(kind))return null;
  let stat;try{stat=await lstat(file);}catch(e){if(e.code==='ENOENT')return null;throw e;}
  if(stat.isSymbolicLink()||!stat.isFile()||stat.size>2*1024*1024)throw error(500,'store-integrity','Registro de chat inválido.');
  let record;try{record=JSON.parse(await readFile(file,'utf8'));}catch{throw error(500,'store-integrity','No se pudo leer el registro privado.');}
  if(!record||typeof record!=='object'||Array.isArray(record)||record.id!==id)throw error(500,'store-integrity','La identidad del registro no coincide.');return record;
 }
 async list(kind){
  if(!await this.checkDirectory(kind))return [];
  const names=await readdir(this.directoryFor(kind)),result=[];
  for(const name of names.filter(x=>x.endsWith('.json')&&uuid.test(x.slice(0,-5))).sort()){const record=await this.read(kind,name.slice(0,-5));if(record)result.push(record);}return result;
 }
 async write(kind,record){
  const file=this.file(kind,record?.id),body=JSON.stringify(record);if(!record||Array.isArray(record)||Buffer.byteLength(body)>2*1024*1024)throw error(413,'capacity','Registro de chat demasiado grande.');
  await this.checkDirectory(kind,{create:true});await this.read(kind,record.id);
  const temporary=path.join(this.directoryFor(kind),`${record.id}.${randomUUID()}.pending`);let handle;
  try{handle=await open(temporary,'wx',0o600);await handle.writeFile(body,'utf8');await handle.sync();await handle.close();handle=null;await rename(temporary,file);const directory=await open(this.directoryFor(kind),'r');try{await directory.sync();}finally{await directory.close();}}
  catch(e){if(handle)await handle.close().catch(()=>{});await rm(temporary,{force:true}).catch(()=>{});throw e;}
  return structuredClone(record);
 }
}
