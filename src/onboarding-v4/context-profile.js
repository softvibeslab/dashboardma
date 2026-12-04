import {applyAction,functionalHash,fail} from './model.js';
import {contextSourceRecords,getContextSelection} from './context-state.js';
import {contextProfileWarnings} from './context-profile-contract.js';

/** Context labels never modify the knowledge catalog's authoritative ACL bindings. */
export class ContextProfileService{
 constructor({store,catalog,users=[],onChanged}={}){Object.assign(this,{store,catalog,users,onChanged});}
 async state(id,actor){
  const state=await this.store.read(id);if(!state){if(await this.store.isDeleted(id))fail(410,'case-deleted','Este requerimiento fue eliminado.');fail(404,'not-found','Requerimiento no encontrado.');}
  const configured=this.users.find(u=>u.id===actor?.id);if(!actor?.authenticated)fail(401,'authentication','Identificación requerida.');if(!configured)fail(403,'forbidden','No tienes acceso al contexto.');
  const currentActor={...actor,roles:[...(configured.roles||[])]};const scope=await this.catalog.resolve(state,currentActor);return {state,actor:currentActor,scope};
 }
 warnings(state){return contextProfileWarnings(state,contextSourceRecords(state),getContextSelection(state).selectedSourceIds);}
 async project(id,actor){const {state,actor:current,scope}=await this.state(id,actor);return {caseRevision:state.revision,profile:structuredClone(state.contextProfile||null),permissions:{canEdit:current.roles.includes('editor')},catalogScope:{coverage:scope.coverage},warnings:this.warnings(state)};}
 async save(id,actor,input){
  if(!input||Object.keys(input).sort().join(',')!=='clientRequestId,expectedRevision,profile')fail(400,'context-profile-input','Campos de contexto no admitidos.');
  if(Buffer.byteLength(JSON.stringify(input))>16384)fail(413,'context-profile-input','El contexto supera 16 KiB.');
  let changed=false;
  const result=await this.store.serial(async()=>{
   const {state,actor:current}=await this.state(id,actor);if(!current.roles.includes('editor'))fail(403,'forbidden','Se requiere permiso de edición.');
   let next;try{next=applyAction(state,{type:'context-profile',...input},current,this.users);}catch(e){if(e.code==='idempotency-conflict')e.code='request-conflict';throw e;}
   changed=next.contextProfile?.version!==state.contextProfile?.version;
   if(next.requestReceipts.length!==state.requestReceipts.length)await this.store.write(next);
   return {caseRevision:next.revision,profile:structuredClone(next.contextProfile),functionalVersion:next.functionalVersion,functionalHash:functionalHash(next),warnings:this.warnings(next)};
  });
  if(changed)try{await this.onChanged?.(id);}catch{/* Saved declarations survive observer failure. */}return result;
 }
}
