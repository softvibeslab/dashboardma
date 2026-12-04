/** Reviewed WBS, explicit manual planning, verified DEV subtotal and local Azure previews. */
import {randomUUID} from 'node:crypto';
import {fail,hash,functionalHash,caseView} from './model.js';
import {KnowledgeCatalog} from './knowledge-catalog.js';
import {contextSourceRecords} from './context-state.js';
import {calculateDevelopmentEstimate} from './calculator.js';

const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const ID=/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,119}$/;
const bad=message=>fail(400,'invalid-input',message||'Datos de planeación inválidos.');
const plain=o=>o&&typeof o==='object'&&!Array.isArray(o);
const exact=(o,keys)=>{if(!plain(o)||Object.keys(o).some(k=>!keys.includes(k)))bad();};
const string=(v,max=4000,required=false)=>{if(typeof v!=='string'||v.length>max||required&&!v.trim())bad();return v;};
const list=(v,max=1000)=>{if(!Array.isArray(v)||v.length>max)bad();return v;};
const identifier=v=>{if(typeof v!=='string'||!ID.test(v))bad();return v;};
const unique=values=>{if(new Set(values).size!==values.length)bad('Identificadores duplicados.');};
const fresh=()=>({schema:'onboarding.v4.planning.v1',revision:0,tasks:[],wbsReview:null,updatedAt:null});
const structure=t=>Object.fromEntries(['id','parentId','title','areaId','ownerId','sourceRefs','dependsOn','basis'].map(k=>[k,t[k]]));
export const planningWbsHash=planning=>hash(planning.tasks.map(structure).sort((a,b)=>a.id.localeCompare(b.id)));
const leafTasks=planning=>planning.tasks.filter(t=>!planning.tasks.some(child=>child.parentId===t.id));
function reviewStatus(state,p){if(!p.tasks.length)return 'empty';if(!p.wbsReview||p.wbsReview.decision!=='accept')return 'needs-review';return p.wbsReview.wbsHash===planningWbsHash(p)&&p.wbsReview.functionalHash===functionalHash(state)?'reviewed':'stale';}
const reviewed=(state,p)=>{if(reviewStatus(state,p)!=='reviewed')fail(409,'wbs-review-required','Revisa y acepta la WBS vigente antes de estimar o programar.');};
function metrics(p){const leaves=leafTasks(p),estimated=leaves.filter(t=>t.estimatedHours!==null);return {leafCount:leaves.length,estimatedLeafCount:estimated.length,knownHours:Number(estimated.reduce((n,t)=>n+t.estimatedHours,0).toFixed(6)),complete:leaves.length>0&&estimated.length===leaves.length};}
function date(value){if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))bad('Fecha inválida.');const d=new Date(value+'T00:00:00.000Z');if(!Number.isFinite(d.valueOf())||d.toISOString().slice(0,10)!==value)bad('Fecha inválida.');return value;}
function cycle(tasks,key){const done=new Set(),visiting=new Set(),byId=new Map(tasks.map(t=>[t.id,t]));const visit=id=>{if(visiting.has(id))bad('La WBS contiene un ciclo.');if(done.has(id))return;visiting.add(id);const row=byId.get(id),next=key==='parentId'?(row.parentId?[row.parentId]:[]):row.dependsOn;for(const n of next)visit(n);visiting.delete(id);done.add(id);};for(const task of tasks)visit(task.id);}

export class PlanningService{
 constructor({store,catalog,users=[],teamDirectory,authorizeAzure=null}){this.store=store;this.catalog=catalog||new KnowledgeCatalog();this.users=users;this.directory=teamDirectory;this.authorizeAzure=authorizeAzure;}
 async state(id){if(!UUID.test(id||''))fail(404,'not-found','Expediente no encontrado.');const state=await this.store.read(id);if(!state){if(await this.store.isDeleted?.(id))fail(410,'case-deleted','El expediente fue eliminado.');fail(404,'not-found','Expediente no encontrado.');}return state;}
 async authorize(state,actor,edit=false){await this.catalog.resolve(state,actor);await this.authorizeAzure?.(state,actor);if(edit&&!actor.roles?.includes('editor'))fail(403,'forbidden','Se requiere permiso de edición.');}
 async project(state,actor){
  const p=structuredClone(state.planning||fresh()),dir=await this.directory?.load?.()||{areas:[],memberships:[]},people=[];
  for(const user of this.users){if(!dir.memberships.some(m=>m.actorId===user.id))continue;try{await this.catalog.resolve(state,{...user,authenticated:true});people.push({id:user.id,name:user.name||user.displayName||user.id,areaIds:dir.memberships.find(m=>m.actorId===user.id).areaIds});}catch(e){if(e.status!==403)throw e;}}
  const estimate=state.developmentEstimate?{...structuredClone(state.developmentEstimate),stale:state.developmentEstimate.functionalHash!==functionalHash(state)||state.developmentEstimate.wbsHash!==planningWbsHash(p)}:null;
  return {planning:p,caseRevision:state.revision,canEdit:actor.roles?.includes('editor')===true,status:reviewStatus(state,p),wbsHash:planningWbsHash(p),functionalHash:functionalHash(state),metrics:metrics(p),calculatorStatus:{effort:'verified-subtotal',schedule:'not-configured'},developmentEstimate:estimate,areas:dir.areas.map(a=>({id:a.id,name:a.name})),people,azureDrafts:(state.azureDeliveryDrafts||[]).map(d=>({id:d.id,status:d.status,createdAt:d.createdAt,target:d.target,previewHash:d.previewHash,stale:d.source.functionalHash!==functionalHash(state)||d.source.planningRevision!==p.revision})),handoffs:(state.handoffs||[]).map(h=>({id:h.id,preparedAt:h.preparedAt,current:h.functionalHash===functionalHash(state)}))};
 }
 async view(caseId,actor){const state=await this.state(caseId);await this.authorize(state,actor);return this.project(state,actor);}
 async validateTasks(state,tasks){
  list(tasks);unique(tasks.map(t=>t?.id));const ids=new Set(tasks.map(t=>t.id)),dir=await this.directory?.load?.()||{areas:[],memberships:[]};
  const refs=new Set([...(state.sourceSnapshots||[]).flatMap(s=>[s.id,...(s.sourceRefs||[])]),...contextSourceRecords(state).map(s=>s.id),...(state.ecosystem?.details||[]).map(d=>d.id)]);
  for(const t of tasks){exact(t,['id','parentId','title','areaId','ownerId','sourceRefs','dependsOn','basis']);identifier(t.id);string(t.title,2000,true);identifier(t.areaId);if(!dir.areas.some(a=>a.id===t.areaId))bad('Área inexistente.');if(t.parentId!==null&&(!ids.has(t.parentId)||t.parentId===t.id))bad('Padre inválido.');if(!['human','ai-proposed'].includes(t.basis))bad();
   list(t.sourceRefs,100).forEach(r=>{string(r,1000,true);if(!refs.has(r))bad('Referencia ajena al expediente.');});unique(t.sourceRefs);list(t.dependsOn,100).forEach(id=>{if(!ids.has(id)||id===t.id)bad('Dependencia inexistente.');});unique(t.dependsOn);
   if(t.ownerId!==null){const user=this.users.find(u=>u.id===t.ownerId);if(!user||!dir.memberships.some(m=>m.actorId===user.id))bad('Responsable inexistente en Equipo.');await this.catalog.resolve(state,{...user,authenticated:true});}
  }cycle(tasks,'parentId');cycle(tasks,'dependsOn');
 }
 async act(caseId,actor,input){
  const allowed={
   'replace-wbs':['tasks'],'review-wbs':['decision','reason','wbsHash','functionalHash'],
   'set-estimates':['items'],'set-calendar':['items'],'set-development-estimate':['rows','explicitUnitTestingTaskIds']
  };if(!plain(input)||!Object.hasOwn(allowed,input.action))bad('Acción de planeación inválida.');exact(input,['expectedRevision','clientRequestId','action',...allowed[input.action]]);
  if(!UUID.test(input.clientRequestId||'')||!Number.isSafeInteger(input.expectedRevision))bad();
  return this.store.serial(async()=>{
   const state=await this.state(caseId);await this.authorize(state,actor,true);const payloadHash=hash(input),receipts=state.planningReceipts||[],receipt=receipts.find(r=>r.actorId===actor.id&&r.requestId===input.clientRequestId);
   if(receipt){if(receipt.payloadHash!==payloadHash)fail(409,'request-conflict','La solicitud ya se utilizó con otros datos.');return this.project(state,actor);}
   if(input.expectedRevision!==state.revision)fail(409,'stale-revision','La planeación cambió; recarga antes de guardar.',state.revision);
   const p=structuredClone(state.planning||fresh()),at=new Date().toISOString();
   if(input.action==='replace-wbs'){
    await this.validateTasks(state,input.tasks);
    p.tasks=input.tasks.map(t=>{const old=p.tasks.find(x=>x.id===t.id),unchanged=old&&hash(structure(old))===hash(t);return {...structuredClone(t),estimatedHours:unchanged?old.estimatedHours:null,estimateNote:unchanged?old.estimateNote:'',startDate:unchanged?old.startDate:null,endDate:unchanged?old.endDate:null,sprintLabel:unchanged?old.sprintLabel:null};});p.wbsReview=null;
   }else if(input.action==='review-wbs'){
    if(!p.tasks.length)bad('Agrega tareas antes de revisar.');if(!['accept','return'].includes(input.decision))bad();string(input.reason,4000,true);
    if(input.wbsHash!==planningWbsHash(p)||input.functionalHash!==functionalHash(state))fail(409,'stale-subject','Cambió el alcance o la estructura de tareas.');
    p.wbsReview={decision:input.decision,reason:input.reason,actorId:actor.id,at,wbsHash:input.wbsHash,functionalHash:input.functionalHash};
   }else{
    reviewed(state,p);
    if(input.action==='set-development-estimate'){
     list(input.rows);const leaves=new Map(leafTasks(p).map(t=>[t.id,t]));for(const row of input.rows){const task=leaves.get(row?.taskId);if(!task||task.areaId!==row.areaId)bad('Cada fila DEV debe corresponder a una tarea hoja de su área.');}
     const estimate=calculateDevelopmentEstimate(input.rows,{functionalVersion:state.functionalVersion,functionalHash:functionalHash(state),preparedBy:actor.id,now:at,explicitUnitTestingTaskIds:input.explicitUnitTestingTaskIds});state.developmentEstimate={...estimate,wbsHash:planningWbsHash(p)};
    }else{
     list(input.items);unique(input.items.map(i=>i?.taskId));const leaves=new Set(leafTasks(p).map(t=>t.id));
     if(input.action==='set-calendar'&&!metrics(p).complete)fail(409,'estimates-incomplete','Completa las horas de todas las tareas hoja antes de programar fechas.');
     for(const item of input.items){exact(item,input.action==='set-estimates'?['taskId','estimatedHours','estimateNote']:['taskId','startDate','endDate','sprintLabel']);const task=p.tasks.find(t=>t.id===item.taskId);if(!task||!leaves.has(task.id))bad('Solo se estima o programa una tarea hoja.');
      if(input.action==='set-estimates'){
       if(item.estimatedHours!==null&&(typeof item.estimatedHours!=='number'||!Number.isFinite(item.estimatedHours)||item.estimatedHours<0||item.estimatedHours>1000000))bad('Horas inválidas.');string(item.estimateNote,4000);
       if(task.estimatedHours!==item.estimatedHours){task.startDate=null;task.endDate=null;task.sprintLabel=null;}task.estimatedHours=item.estimatedHours;task.estimateNote=item.estimateNote;
      }else{
       if(item.startDate===null||item.endDate===null){if(item.startDate!==null||item.endDate!==null)bad('Captura ambas fechas o deja ambas vacías.');}
       else if(date(item.endDate)<date(item.startDate))bad('El fin no puede preceder al inicio.');
       if(item.sprintLabel!==null)string(item.sprintLabel,120);task.startDate=item.startDate;task.endDate=item.endDate;task.sprintLabel=item.sprintLabel;
      }
     }
    }
   }
   p.revision++;p.updatedAt=at;state.planning=p;state.revision++;state.updatedAt=at;state.planningReceipts=[...receipts,{actorId:actor.id,requestId:input.clientRequestId,payloadHash,revision:state.revision}];state.audit.push({type:'planning.'+input.action,actor:actor.id,at,revision:state.revision,planningRevision:p.revision});await this.store.write(state);return this.project(state,actor);
  });
 }
 async createAzureDraft(caseId,actor,input){
  exact(input,['expectedRevision','clientRequestId','handoffId','planningRevision']);if(!UUID.test(input.clientRequestId||'')||!UUID.test(input.handoffId||'')||!Number.isSafeInteger(input.expectedRevision)||!Number.isSafeInteger(input.planningRevision))bad();
  return this.store.serial(async()=>{
   const state=await this.state(caseId);await this.authorize(state,actor,true);const requestHash=hash(input),existing=(state.azureDeliveryDrafts||[]).find(d=>d.requestId===input.clientRequestId&&d.actorId===actor.id);
   if(existing){if(existing.requestHash!==requestHash)fail(409,'request-conflict','La solicitud de entrega ya se utilizó.');return {draft:structuredClone(existing),replay:true};}
   if(input.expectedRevision!==state.revision)fail(409,'stale-revision','El expediente cambió.',state.revision);
   if(!caseView(state,actor,this.users).permissions.canHandoff)fail(409,'approval-required','Se requiere aceptación funcional vigente para preparar entrega.');
   const handoff=state.handoffs?.find(h=>h.id===input.handoffId);if(!handoff||handoff.functionalHash!==functionalHash(state))fail(409,'stale-handoff','Prepara un paquete de entrega del funcional vigente.');
   const source=state.sourceSnapshots?.findLast(s=>s.snapshot?.root?.id);if(!source)fail(409,'azure-link-required','Vincula primero un ticket Azure al expediente.');
   const p=state.planning||fresh();reviewed(state,p);if(p.revision!==input.planningRevision)fail(409,'stale-delivery','La planeación cambió.');
   const target={connectionId:source.azureConnectionId||null,organization:source.snapshot.organization,project:source.snapshot.project,parentWorkItemId:source.snapshot.root.id};
   const items=p.tasks.map(t=>({localTaskId:t.id,parentLocalTaskId:t.parentId,title:t.title,areaId:t.areaId,ownerId:t.ownerId,estimatedHours:t.estimatedHours,startDate:t.startDate,endDate:t.endDate,dependsOn:[...t.dependsOn]}));
   const blockers=[];for(const task of leafTasks(p)){if(!task.ownerId)blockers.push({code:'owner-required',taskId:task.id,message:'Asigna responsable.'});if(task.estimatedHours===null)blockers.push({code:'estimate-required',taskId:task.id,message:'Captura horas.'});}
   const at=new Date().toISOString(),draft={schema:'onboarding.v4.azure-delivery-draft.v1',id:randomUUID(),caseId,status:'draft',actorId:actor.id,createdAt:at,handoffId:handoff.id,source:{functionalHash:functionalHash(state),planningRevision:p.revision,planningHash:hash(p)},target,items,previewHash:hash({target,items,handoffId:handoff.id,planningHash:hash(p)}),blockers,results:[],requestId:input.clientRequestId,requestHash};
   state.azureDeliveryDrafts=[...(state.azureDeliveryDrafts||[]),draft];state.revision++;state.updatedAt=at;state.audit.push({type:'azure-delivery.draft-prepared',actor:actor.id,at,revision:state.revision,draftId:draft.id});await this.store.write(state);return {draft:structuredClone(draft),replay:false};
  });
 }
 async azureDraft(caseId,draftId,actor){const state=await this.state(caseId);await this.authorize(state,actor);const draft=state.azureDeliveryDrafts?.find(d=>d.id===draftId);if(!draft)fail(404,'draft-not-found','Borrador no encontrado.');return {draft:structuredClone(draft),canPublish:false,stale:draft.source.functionalHash!==functionalHash(state)||draft.source.planningRevision!==(state.planning?.revision||0)};}
}
