import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {mkdir,lstat,readdir,readFile,writeFile,rename,rm} from 'node:fs/promises';

const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const error=(status,code,message)=>Object.assign(Error(message),{status,code});
export class CaseStore{
 constructor({dataDir}){if(typeof dataDir!=='string'||!dataDir)throw error(500,'store-config','Directorio V4 requerido.');this.dataDir=path.resolve(dataDir);this.directory=path.join(this.dataDir,'cases');this.queue=Promise.resolve();}
 serial(fn){const next=this.queue.then(fn);this.queue=next.catch(()=>{});return next;}
 file(id){if(typeof id!=='string'||!UUID.test(id))throw error(400,'invalid-id','UUID de expediente inválido.');return path.join(this.directory,id+'.json');}
 async checkDirectory(){try{const stat=await lstat(this.directory);if(stat.isSymbolicLink()||!stat.isDirectory())throw error(500,'store-integrity','Directorio V4 inválido.');return true;}catch(e){if(e.code==='ENOENT')return false;throw e;}}
 async read(id){const file=this.file(id);if(!await this.checkDirectory())return null;let stat;try{stat=await lstat(file);}catch(e){if(e.code==='ENOENT')return null;throw e;}if(stat.isSymbolicLink()||!stat.isFile())throw error(500,'store-integrity','Archivo de expediente inválido.');let state;try{state=JSON.parse(await readFile(file,'utf8'));}catch{throw error(500,'store-integrity','No se pudo leer el expediente.');}if(state.id!==id||state.schema!=='mobilityapps.onboarding.v4.case'||!Number.isSafeInteger(state.revision))throw error(500,'store-integrity','Identidad o esquema de expediente inválido.');return state;}
 async list(){if(!await this.checkDirectory())return [];const entries=await readdir(this.directory);const ids=entries.filter(name=>name.endsWith('.json')&&UUID.test(name.slice(0,-5))).map(name=>name.slice(0,-5));const values=[];for(const id of ids){const value=await this.read(id);if(value)values.push(value);}return values;}
 deletedFile(id){return path.join(this.dataDir,'cases-deleted',path.basename(this.file(id)));}
 async isDeleted(id){try{const stat=await lstat(this.deletedFile(id));return stat.isFile()&&!stat.isSymbolicLink();}catch(e){if(e.code==='ENOENT')return false;throw e;}}
 /** Borrado lógico (historia 2026-12-02-onboarding-v4-editar-eliminar): mueve el expediente fuera del almacén activo; recuperable por operación. */
 async remove(state){
  const target=this.deletedFile(state.id);await mkdir(path.dirname(target),{recursive:true,mode:0o700});
  const temp=target+'.'+randomUUID()+'.pending';
  try{await writeFile(temp,JSON.stringify(state,null,2),{mode:0o600,flag:'wx'});await rename(temp,target);}catch(e){await rm(temp,{force:true}).catch(()=>{});throw e;}
  await rm(this.file(state.id),{force:true});
 }
 async write(state){
  const file=this.file(state?.id);if(state.schema!=='mobilityapps.onboarding.v4.case'||!Number.isSafeInteger(state.revision)||state.revision<0)throw error(400,'invalid-state','Esquema o revisión de expediente inválidos.');
  if(!await this.checkDirectory()){await mkdir(this.directory,{recursive:true,mode:0o700});await this.checkDirectory();}
  const existing=await this.read(state.id);if(!existing&&(await this.list()).length>=200)throw error(409,'case-limit','Se alcanzó el límite de 200 expedientes.');
  const temp=path.join(this.directory,`${state.id}.${randomUUID()}.pending`);
  try{await writeFile(temp,JSON.stringify(state,null,2),{mode:0o600,flag:'wx'});await rename(temp,file);}catch(e){await rm(temp,{force:true}).catch(()=>{});throw e;}return structuredClone(state);
 }
}
