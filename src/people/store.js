import {readFile,mkdir,writeFile,rename,rm} from 'node:fs/promises';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
export const empty=()=>({revision:0,areas:[],people:[],history:[]});
export const fail=(message,status=400)=>{throw Object.assign(Error(message),{status});};
const only=(o,keys)=>{if(!o||typeof o!=='object'||Array.isArray(o)||Object.keys(o).some(k=>!keys.includes(k)))fail('Campo no permitido.');};
const text=(s,max)=>{if(typeof s!=='string'||s.length>max)fail('Texto inválido.');return s.trim();};
const list=(s,allowed)=>{if(!Array.isArray(s)||s.length>100||s.some(x=>!allowed.includes(x))||new Set(s).size!==s.length)fail('Selección inválida.');return [...s];};
const queues=new Map();
const primary=(areas,input,previous)=>{
 if(!areas.length){if(input!==undefined&&input!==null)fail('Sin áreas, el área principal debe quedar vacía.');return null;}
 if(areas.length===1){if(input!==undefined&&input!==null&&input!==areas[0])fail('El área principal debe pertenecer a la selección.');return areas[0];}
 const chosen=input===undefined?previous:input;
 if(typeof chosen!=='string'||!areas.includes(chosen))fail('Elige un área principal entre las áreas seleccionadas.');
 return chosen;
};
const disabledProjection=()=>({status:'disabled',revision:null,contentHash:null,linkedPersonIds:[],unlinkedCount:0});
export class PeopleStore{
 constructor(file,{projection}={}){this.file=path.resolve(file);this.projection=projection;}
 async read(){
  let s;try{s=JSON.parse(await readFile(this.file,'utf8'));}catch(e){if(e.code==='ENOENT')return empty();throw e;}
  if(!s||!Number.isSafeInteger(s.revision)||s.revision<0||!Array.isArray(s.areas)||!Array.isArray(s.people)||!Array.isArray(s.history))fail('Almacenamiento de personas inválido.',503);
  return s;
 }
 // Deployment admits one People writer. This queue also coordinates all stores for
 // the same canonical path within that process; no persistent lease survives a crash.
 serial(fn){const next=(queues.get(this.file)||Promise.resolve()).then(fn);queues.set(this.file,next.catch(()=>{}));return next;}
 async publish(state,directory){return this.projection?this.projection.publish(state,directory):disabledProjection();}
 view(directory){return this.serial(async()=>{const state=await this.read();return {state,projection:await this.publish(state,directory)};});}
 retry(input,actor,directory){
  if(!actor.roles.includes('coordinator'))fail('Rol coordinator requerido.',403);
  only(input,['revision','confirm']);
  return this.serial(async()=>{
   const state=await this.read();if(input.revision!==state.revision)fail('Conflicto de revisión: recarga antes de guardar.',409);
   if(input.confirm!==true)fail('Confirma explícitamente los cambios.');
   return {state,projection:await this.publish(state,directory)};
  });
 }
 // Self-service (historia 2026-12-01-onboarding-v4-mis-areas, decisión del PO «plan a»): la
 // persona vinculada por binding de sesión solo puede quitar áreas que coordinación le asignó o
 // elegir su principal entre ellas. La membresía de área habilita reclamar y confirmar
 // preguntas en V4, así que agregar un área sigue siendo exclusivo del coordinador.
 static approvedAreas(state,person){
  const active=new Set(state.areas.filter(a=>a.active).map(a=>a.id));
  return (person?.areas||[]).filter(id=>active.has(id));
 }
 async selfBinding(session,directory){
  if(!this.projection)fail('Autoservicio no disponible en esta instalación.',503);
  let bindings;try{bindings=await this.projection.links(directory);}catch{fail('Vínculo del equipo no disponible. Intenta más tarde o avisa al coordinator.',503);}
  return bindings.find(b=>b.tid===session.tid&&b.oid===session.oid)||null;
 }
 selfState(state,binding){
  const person=binding?state.people.find(p=>p.id===binding.personId)||null:null;
  return {schema:'people.self.v1',linked:!!binding,revision:state.revision,
   areas:binding&&person?.enabled!==false?(()=>{const approved=PeopleStore.approvedAreas(state,person);return state.areas.filter(a=>approved.includes(a.id)).map(({id,name})=>({id,name}));})():[],
   enabled:person?.enabled!==false,
   membership:person?.areas?.length?{areas:[...person.areas],primaryAreaId:person.primaryAreaId??null}:null,
   onboarding:person?.onboarding??null};
 }
 selfView(session,directory){return this.serial(async()=>this.selfState(await this.read(),await this.selfBinding(session,directory)));}
 selfAct(input,session,directory){
  only(input,['type','revision','confirm','data']);
  if(input.type!=='person.areas.self')fail('Acción no permitida.');
  return this.serial(async()=>{
   await mkdir(path.dirname(this.file),{recursive:true});
   const s=await this.read();if(input.revision!==s.revision)fail('Conflicto de revisión: recarga antes de guardar.',409);
   if(input.confirm!==true)fail('Confirma explícitamente los cambios.');
   const binding=await this.selfBinding(session,directory);
   if(!binding)fail('Tu usuario no está vinculado al directorio del equipo. Pide acceso al coordinator.',403);
   const user=directory.users.find(u=>u.id===binding.personId);if(!user)fail('Identidad ausente de la copia Azure actual.');
   const before=s.people.find(p=>p.id===binding.personId)||null;const d=input.data;
   if(before?.enabled===false)fail('Tu participación en el equipo está deshabilitada. Habla con coordinación.',403);
   const approved=PeopleStore.approvedAreas(s,before);
   const base={id:binding.personId,areas:[],responsibilities:[],enabled:true,notes:'',primaryAreaId:null,...before};
   let after;
   if(d&&typeof d==='object'&&!Array.isArray(d)&&Object.hasOwn(d,'defer')){
    only(d,['defer']);if(d.defer!==true)fail('Posposición inválida.');
    if(!approved.length)fail('Aún no tienes áreas asignadas. Pide a coordinación que te las asigne.',409);
    if(before?.onboarding?.status==='completado')fail('Tus áreas ya están configuradas; edítalas desde Mis áreas.',409);
    after={...base,onboarding:{status:'pospuesto',at:new Date().toISOString()}};
   }else{
    only(d,['areas','primaryAreaId']);
    if(!Array.isArray(d.areas)||d.areas.some(id=>typeof id!=='string'))fail('Selección inválida.');
    if(d.areas.some(id=>!approved.includes(id)))fail('Solo coordinación puede agregarte áreas nuevas. Puedes quitar áreas o elegir tu principal entre las asignadas.',403);
    const areas=list(d.areas,approved);
    if(!areas.length)fail('Elige al menos un área o usa "Ahora no".');
    const primaryAreaId=primary(areas,d.primaryAreaId,before?.primaryAreaId);
    after={...base,areas,primaryAreaId,onboarding:{status:'completado',at:new Date().toISOString()}};
   }
   if(before)s.people[s.people.indexOf(before)]=after;else s.people.push(after);
   s.revision++;s.history.push({id:randomUUID(),type:'person.areas.self',recordId:binding.personId,before,after,actor:{id:binding.actorId,name:session.name||user.name,email:session.email||user.email},at:new Date().toISOString(),revision:s.revision});
   const temporary=this.file+'.'+randomUUID()+'.pending';
   try{await writeFile(temporary,JSON.stringify(s,null,2),{mode:0o600,flag:'wx'});await rename(temporary,this.file);}finally{await rm(temporary,{force:true});}
   const projection=await this.publish(s,directory);
   return {self:this.selfState(s,binding),projection};
  });
 }
 async act(input,actor,directory,{withProjection=false}={}){
  if(!actor.roles.includes('coordinator'))fail('Rol coordinator requerido.',403);
  only(input,['type','revision','confirm','id','data']);
  return this.serial(async()=>{
   await mkdir(path.dirname(this.file),{recursive:true});
   const s=await this.read();if(input.revision!==s.revision)fail('Conflicto de revisión: recarga antes de guardar.',409);
   if(input.confirm!==true)fail('Confirma explícitamente los cambios.');
   let before=null,after=null,id=input.id;const d=input.data;
   if(input.type==='area.save'){
    only(d,['name','active']);const name=text(d.name,120);if(!name||typeof d.active!=='boolean')fail('Nombre y estado del área requeridos.');
    if(s.areas.some(a=>a.id!==id&&a.name.normalize('NFKC').toLocaleLowerCase('es')===name.normalize('NFKC').toLocaleLowerCase('es')))fail('Ya existe un área con ese nombre.',409);
    before=s.areas.find(a=>a.id===id)||null;if(id&&!before)fail('Área no encontrada.',404);
    id=before?.id||randomUUID();after={...before,id,name,active:d.active};if(before)s.areas[s.areas.indexOf(before)]=after;else s.areas.push(after);
   }else if(input.type==='area.delete'){
    before=s.areas.find(a=>a.id===id);if(!before)fail('Área no encontrada.',404);
    if(s.people.some(p=>p.areas.includes(id)))fail('Área asignada: desactívala en lugar de eliminarla.',409);
    if(this.projection&&await this.projection.protectsArea(id))fail('Área publicada en V4: archívala para conservar sus referencias.',409);
    s.areas=s.areas.filter(a=>a.id!==id);
   }else if(input.type==='person.save'||input.type==='person.areas'){
    const areasOnly=input.type==='person.areas';only(d,areasOnly?['areas','primaryAreaId']:['areas','responsibilities','enabled','notes','primaryAreaId']);
    before=s.people.find(p=>p.id===id)||null;const user=directory.users.find(u=>u.id===id);
    if(!user&&!(before&&!areasOnly&&d.enabled===false))fail('Identidad ausente de la copia Azure actual.');
    const areas=list(d.areas,s.areas.filter(a=>a.active||before?.areas.includes(a.id)).map(a=>a.id));
    const primaryAreaId=primary(areas,d.primaryAreaId,before?.primaryAreaId);
    after={id,areas:[],responsibilities:[],enabled:true,notes:'',...before,areas,primaryAreaId};
    if(!areasOnly){if(typeof d.enabled!=='boolean')fail('Habilitación inválida.');after.responsibilities=list(d.responsibilities,['qa','product','business']);after.enabled=d.enabled;after.notes=text(d.notes||'',2000);}
    if(before)s.people[s.people.indexOf(before)]=after;else s.people.push(after);
   }else fail('Acción no permitida. Las identidades solo proceden de Azure.');
   s.revision++;s.history.push({id:randomUUID(),type:input.type,recordId:id,before,after,actor:{id:actor.id,name:actor.name,email:actor.email},at:new Date().toISOString(),revision:s.revision});
   const temporary=this.file+'.'+randomUUID()+'.pending';
   try{await writeFile(temporary,JSON.stringify(s,null,2),{mode:0o600,flag:'wx'});await rename(temporary,this.file);}finally{await rm(temporary,{force:true});}
   const projection=await this.publish(s,directory);
   return withProjection?{state:s,projection}:s;
  });
 }
}
