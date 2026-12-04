import {randomUUID} from 'node:crypto';
import {applyAction, functionalHash, hash, fail} from './model.js';

export const CHAT_FIELDS=Object.freeze(['title','initiative','need','inScope','outOfScope','actors','processSteps','preconditions','dependencies','businessRules','wireframes','criteria','scenarios','questions']);
const scalar=new Set(['title','initiative','need']);
const lists=new Set(['inScope','outOfScope','actors','processSteps','preconditions','dependencies','businessRules','wireframes']);
const rowFields=new Set(['criteria','scenarios','questions']);
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const identifier=/^[A-Za-z0-9][A-Za-z0-9_.@:-]{0,119}$/;
const plain=value=>value!==null&&typeof value==='object'&&!Array.isArray(value)&&[Object.prototype,null].includes(Object.getPrototypeOf(value));
const clone=value=>structuredClone(value);
const bad=message=>fail(502,'invalid-output',message||'La propuesta no cumple el contrato de cambios.');
const exact=(value,keys,error=bad)=>{if(!plain(value)||Object.keys(value).some(k=>!keys.includes(k)))error('La estructura contiene campos no permitidos.');};
const text=(value,max=20000,error=bad)=>{if(typeof value!=='string'||value.length>max)error('El texto de la propuesta supera el formato permitido.');return value;};
const array=(value,max=200,error=bad)=>{if(!Array.isArray(value)||value.length>max)error('La lista de la propuesta no es válida.');return value;};
const id=(value,error=bad)=>{if(typeof value!=='string'||!identifier.test(value))error('Identificador inválido.');return value;};
const inputError=message=>fail(400,'invalid-input',message);
const authenticated=actor=>{if(!actor?.authenticated||typeof actor.id!=='string')fail(401,'authentication','Identificación requerida.');};
const bytes=value=>Buffer.byteLength(JSON.stringify(value));

export function validateDraft(draft,state){
 exact(draft,['baseFunctionalVersion','baseFunctionalHash','draftHash','values'],inputError);
 if(draft.baseFunctionalVersion!==state.functionalVersion||draft.baseFunctionalHash!==functionalHash(state))fail(409,'stale-revision','El borrador parte de una versión anterior.',state.revision);
 exact(draft.values,CHAT_FIELDS,inputError);
 if(typeof draft.draftHash!=='string'||draft.draftHash!==hash(draft.values))inputError('La huella del borrador no coincide con sus valores.');
 if(bytes(draft)>20000)fail(413,'context-limit','El borrador supera el contexto permitido.');
 for(const [field,value]of Object.entries(draft.values)){
  if(scalar.has(field))text(value,field==='title'?2000:20000,inputError);
  else if(lists.has(field))array(value,200,inputError).forEach(x=>text(x,5000,inputError));
  else if(field==='criteria')for(const row of array(value,200,inputError)){
   exact(row,['id','text','expectedOutcome','sourceRefs'],inputError);if(row.id!==undefined)id(row.id,inputError);text(row.text,20000,inputError);text(row.expectedOutcome,20000,inputError);array(row.sourceRefs||[],200,inputError).forEach(x=>text(x,1000,inputError));
  }else if(field==='scenarios')for(const row of array(value,200,inputError)){
   exact(row,['id','criterionId','preconditions','steps','expectedResult','testData'],inputError);if(row.id!==undefined)id(row.id,inputError);id(row.criterionId,inputError);for(const key of ['preconditions','expectedResult','testData'])text(row[key],20000,inputError);array(row.steps,200,inputError).forEach(x=>text(x,5000,inputError));
  }else if(field==='questions')for(const row of array(value,200,inputError)){
   exact(row,['id','text','blocking'],inputError);if(row.id!==undefined)id(row.id,inputError);text(row.text,20000,inputError);if(typeof row.blocking!=='boolean')inputError('La condición bloqueante debe ser booleana.');
  }
 }
 return {...clone(draft),kind:'unsaved-human-draft'};
}

export function validateMessageInput(input){
 exact(input,['clientRequestId','expectedRevision','intent','text','section','draft','questionId'],inputError);
 if(!uuid.test(input.clientRequestId||''))inputError('Identificador de solicitud inválido.');
 if(!Number.isSafeInteger(input.expectedRevision)||input.expectedRevision<0)inputError('Revisión inválida.');
 if(!['ask','propose'].includes(input.intent))inputError('Intención inválida.');
 text(input.text,6000,inputError);if(!input.text.trim())inputError('Escribe un mensaje.');
 if(input.section!==undefined&&!['functional','context','overview','criteria','scenarios','questions','review','delivery',...CHAT_FIELDS].includes(input.section))inputError('Sección inválida.');
 validateQuestionTargetInput(input);
 return clone(input);
}

/** A focused question may ask or propose a scoped rewording, never carry a private draft. */
export function validateQuestionTargetInput(input){
 if(input.questionId===undefined)return undefined;
 id(input.questionId,inputError);
 if(!['ask','propose'].includes(input.intent)||Object.hasOwn(input,'draft')||input.intent==='propose'&&input.section!=='questions')inputError('La pregunta admite consulta o reformulación dirigida, sin borrador funcional.');
 return input.questionId;
}

function sourceMap(context){
 const map=new Map();for(const source of context?.manifest?.sources||[])if(['complete','partial'].includes(source.coverage))map.set(source.id,source);
 return map;
}

export function validateCitations(citations,context,{readSourceIds}={}){
 const sources=sourceMap(context),read=readSourceIds===undefined?null:new Set(readSourceIds);
 return array(citations||[],200).map(citation=>{
  if(typeof citation==='string')citation={sourceId:citation};
  exact(citation,['sourceId','locator']);
  const source=sources.get(citation.sourceId);if(!source||read&&!read.has(citation.sourceId))bad('La cita no pertenece a las fuentes leídas.');
  if(citation.locator!==undefined&&citation.locator!==source.locator)bad('La cita usa un localizador que no fue recuperado.');
  return {sourceId:source.id,locator:source.locator,version:source.version,contentHash:source.contentHash};
 });
}

function outputValue(operation,state){
 const {field,value}=operation;
 if(scalar.has(field)){if(operation.op!=='set'||operation.targetId!==undefined)bad();return text(value,field==='title'?2000:20000);}
 if(lists.has(field)){if(operation.targetId!==undefined)bad();return array(value).map(x=>text(x,5000));}
 if(!rowFields.has(field))bad();
 if(operation.op==='set'){
  id(operation.targetId);if(!state.functional[field].some(row=>row.id===operation.targetId))bad('El destino de la propuesta no existe.');
 }else if(operation.targetId!==undefined)bad();
 if(field==='criteria'){
  exact(value,['text','expectedOutcome','sourceRefs']);text(value.text);text(value.expectedOutcome);
  const refs=new Set((state.sourceSnapshots||[]).flatMap(source=>[source.id,...(source.sourceRefs||[])]));
  array(value.sourceRefs||[]).forEach(ref=>{text(ref,1000);if(!refs.has(ref))bad('Una referencia Azure no pertenece al expediente.');});
  return {text:value.text,expectedOutcome:value.expectedOutcome,sourceRefs:clone(value.sourceRefs||[])};
 }
 if(field==='scenarios'){
  exact(value,['criterionRef','preconditions','steps','expectedResult','testData']);
  exact(value.criterionRef,['criterionId','operationId']);
  if(Object.keys(value.criterionRef).length!==1)bad('Indica un criterio existente o una operación nueva.');
  if(value.criterionRef.criterionId!==undefined){id(value.criterionRef.criterionId);if(!state.functional.criteria.some(row=>row.id===value.criterionRef.criterionId))bad('Criterio inexistente.');}
  else id(value.criterionRef.operationId);
  for(const key of ['preconditions','expectedResult','testData'])text(value[key]);
  array(value.steps).forEach(x=>text(x,5000));return clone(value);
 }
 exact(value,['text','blocking']);text(value.text);if(typeof value.blocking!=='boolean')bad();return clone(value);
}

/** Mis áreas (historia 2026-12-01-onboarding-v4-mis-areas): propuesta del agente para las
 * áreas del PROPIO interlocutor. Sin campo de persona: no puede referir a terceros. La
 * aplica la persona vía People (person.areas.self); el recibo auditable es el history de
 * People. Las áreas deben existir, estar activas y pertenecer ya a la persona (plan a). */
export function validateTeamAreas(value,{areas=[],allowed}={}){
 if(!areas.length)bad('El directorio de áreas no está disponible para validar la propuesta.');
 exact(value,['areas','primaryAreaId']);
 const active=new Map(areas.filter(a=>a.active!==false&&(!allowed||allowed.includes(a.id))).map(a=>[a.id,a.name]));
 const ids=array(value.areas,20).map(x=>id(x));
 if(!ids.length)bad('La propuesta de áreas debe incluir al menos un área.');
 if(new Set(ids).size!==ids.length)bad('La propuesta repite áreas.');
 for(const areaId of ids)if(!active.has(areaId))bad('La propuesta usa un área inexistente, archivada o no asignada a la persona.');
 const primary=value.primaryAreaId??null;
 if(ids.length===1){if(primary!==null&&primary!==ids[0])bad('El área principal debe pertenecer a la selección.');}
 else if(typeof primary!=='string'||!ids.includes(primary))bad('Elige un área principal entre las áreas propuestas.');
 return {areas:[...ids],primaryAreaId:ids.length===1?ids[0]:primary,areaNames:Object.fromEntries(ids.map(areaId=>[areaId,active.get(areaId)]))};
}

function proposalBasis(proposal){
 return Object.fromEntries(['schema','id','actorId','caseId','sessionId','scope','baseRevision','baseFunctionalVersion','baseFunctionalHash','contextHash','contextManifest','operations','citations','summary','teamAreas','questionId','questionBefore','createdAt'].map(k=>[k,proposal[k]]));
}
export const proposalDigest=proposal=>hash(proposalBasis(proposal));

/** Validate model data and reserve durable server-owned IDs. No case mutation. */
export function validateProposal(output,{state,actor,context,sessionId,directory}){
 authenticated(actor);if(!actor.roles?.includes('editor'))fail(403,'forbidden','Se requiere permiso de edición.');
 if(context?.scope?.actorId!==actor.id||context?.scope?.caseId!==state.id)fail(403,'forbidden','El contexto no corresponde a esta persona y expediente.');
 if(!uuid.test(sessionId||''))inputError('Sesión inválida.');
 exact(output,['summary','operations','citations','teamAreas']);text(output.summary,8000);
 // Plan a: solo áreas que la persona ya tiene en el directorio publicado (quitar o cambiar principal).
 const teamAreas=output.teamAreas===undefined?undefined:validateTeamAreas(output.teamAreas,{areas:directory?.areas||[],allowed:directory?.memberships?.find(m=>m.actorId===actor.id)?.areaIds||[]});
 if(bytes(output)>32000)bad('La propuesta supera el límite de salida.');
 const focused=context.activeQuestion;
 if(focused&&(context.audience!=='case'||context.draft||output.teamAreas||output.operations?.length!==1||output.operations.some(op=>op.op!=='set'||op.field!=='questions'||op.targetId!==focused.id)))bad('La reformulación solo puede modificar la pregunta seleccionada.');
 const sources=sourceMap(context),operations=[],keys=new Map(),targets=new Set();
 for(const raw of array(output.operations,40)){
  exact(raw,['key','op','field','targetId','value','evidenceRefs','explanation']);
  if(!['set','append'].includes(raw.op)||!CHAT_FIELDS.includes(raw.field))bad();
  if(raw.key!==undefined){id(raw.key);if(keys.has(raw.key))bad('Clave de operación duplicada.');}
  const evidenceRefs=array(raw.evidenceRefs||[],200).map(ref=>{if(typeof ref!=='string'||!sources.has(ref))bad('La propuesta cita una fuente no recuperada.');return ref;});
  text(raw.explanation??'',2000);
  const value=outputValue(raw,state);if(raw.field==='criteria'&&value.sourceRefs.some(ref=>!sources.has(ref)))bad('La referencia Azure no fue leída en este contexto.');const operation={id:randomUUID(),op:raw.op,field:raw.field,...(raw.targetId?{targetId:raw.targetId}:{}),value,evidenceRefs,explanation:raw.explanation||''};
  if(rowFields.has(raw.field)&&raw.op==='append')operation.rowId=randomUUID();
  const destination=rowFields.has(raw.field)&&raw.op==='append'?operation.id:`${raw.field}:${raw.targetId||'*'}`;
  if(targets.has(destination))bad('Varias operaciones modifican el mismo destino.');targets.add(destination);
  if(raw.key!==undefined)keys.set(raw.key,operation.id);operations.push(operation);
 }
 if(teamAreas&&operations.length)bad('Una propuesta de áreas no puede mezclar cambios de la ficha.');
 if(!operations.length&&!teamAreas)bad('La propuesta no contiene cambios.');
 for(const field of [...lists,...rowFields]){const ops=operations.filter(op=>op.field===field);const replacements=ops.find(op=>lists.has(field)&&op.op==='set');const count=(replacements?replacements.value.length:state.functional[field].length)+ops.filter(op=>op.op==='append').reduce((sum,op)=>sum+(lists.has(field)?op.value.length:1),0);if(count>200)bad('La colección resultante supera 200 elementos.');}
 for(const operation of operations)if(operation.field==='scenarios'&&operation.value.criterionRef.operationId){
  const ref=keys.get(operation.value.criterionRef.operationId)||operation.value.criterionRef.operationId;
  const criterion=operations.find(x=>x.id===ref&&x.field==='criteria'&&x.op==='append');
  if(!criterion)bad('La dependencia del escenario no corresponde a un criterio nuevo.');operation.value.criterionRef={operationId:criterion.id};
 }
 const proposal={schema:'onboarding.v4.chat-proposal.v1',id:randomUUID(),actorId:actor.id,caseId:state.id,sessionId,scope:clone(context.scope),baseRevision:state.revision,baseFunctionalVersion:state.functionalVersion,baseFunctionalHash:functionalHash(state),contextHash:context.manifest.hash,contextManifest:clone(context.manifest),operations,citations:validateCitations(output.citations,context),summary:output.summary,...(focused?{questionId:focused.id,questionBefore:clone(state.functional.questions.find(q=>q.id===focused.id))}:{}),...(teamAreas?{teamAreas}:{}),createdAt:new Date().toISOString(),status:'pending-review'};
 proposal.proposalHash=proposalDigest(proposal);proposal.hash=proposal.proposalHash;return proposal;
}

function projection(state,proposal,selection,actor){
 const functional=clone(state.functional),selected=new Set(selection),fieldBindings=[];
 for(const operation of proposal.operations.filter(x=>selected.has(x.id))){
  const {field,op,targetId,value,rowId}=operation;
  if(scalar.has(field))functional[field]=value;
  else if(lists.has(field))functional[field]=op==='append'?[...functional[field],...clone(value)]:clone(value);
  else{
   const old=op==='set'?functional[field].find(row=>row.id===targetId):null;let row;
   if(op==='set'&&!old)fail(409,'proposal-stale','El destino de un cambio ya no existe.');
   if(field==='criteria')row={...(old||{id:rowId,reviewerId:''}),...clone(value)};
   else if(field==='questions')row={...(old||{id:rowId,ownerId:actor.id,answer:'',rationale:''}),...clone(value)};
   else{
    const {criterionRef,...contents}=value;let criterionId=criterionRef.criterionId;
    if(criterionRef.operationId){
     if(!selected.has(criterionRef.operationId))throw Object.assign(Error('Selecciona también el criterio del escenario.'),{status:409,code:'selection-required',requiredOperations:[criterionRef.operationId]});
     criterionId=proposal.operations.find(x=>x.id===criterionRef.operationId)?.rowId;
    }
    row={...(old||{id:rowId}),...clone(contents),criterionId,status:'planned'};
   }
   if(op==='set')functional[field][functional[field].findIndex(row=>row.id===targetId)]=row;else functional[field].push(row);
  }
  fieldBindings.push({operationId:operation.id,field,...(rowFields.has(field)?{rowId:targetId||rowId}:{}),evidenceRefs:clone(operation.evidenceRefs)});
 }
 return {functional,fieldBindings};
}

/** Apply an authenticated, exact selection through V4's existing functional mutation. */
export function applyProposal(state,proposal,input,actor,users){
 authenticated(actor);const configured=users?.find(user=>user.id===actor.id);
 if(!configured?.roles?.includes('editor')||proposal.actorId!==actor.id||proposal.caseId!==state.id)fail(403,'forbidden','La propuesta no corresponde a esta persona o expediente.');
 exact(input,['clientRequestId','expectedRevision','proposalHash','selection','userInstruction'],inputError);
 if(!uuid.test(input.clientRequestId||''))inputError('Identificador de solicitud inválido.');
 const payloadHash=hash({proposalId:proposal.id,input});
 const prior=(state.chatApplyReceipts||[]).find(receipt=>receipt.actorId===actor.id&&receipt.clientRequestId===input.clientRequestId);
 if(prior){if(prior.requestHash!==payloadHash)fail(409,'request-conflict','Esta solicitud ya se usó con otro contenido.');return {state:clone(state),receipt:clone(prior),proposal:{...clone(proposal),status:prior.appliedOperations.length===proposal.operations.length?'applied':'partially-applied',applyReceiptId:prior.id}};}
 if((state.requestReceipts||[]).some(receipt=>receipt.actor===actor.id&&receipt.clientRequestId===input.clientRequestId))fail(409,'request-conflict','Esta solicitud ya se usó para otra acción.');
 if(typeof input.userInstruction!=='string'||!input.userInstruction.trim()||input.userInstruction.length>6000)fail(409,'selection-required','Indica explícitamente qué propuesta deseas aplicar.');
 if(!Array.isArray(input.selection)||!input.selection.length||input.selection.length>40||new Set(input.selection).size!==input.selection.length||input.selection.some(id=>!proposal.operations.some(op=>op.id===id)))fail(409,'selection-required','Selecciona cambios existentes de una sola propuesta.');
 if(input.proposalHash!==proposal.proposalHash||proposal.proposalHash!==proposalDigest(proposal))fail(409,'proposal-stale','La propuesta cambió; vuelve a revisarla.');
 if(proposal.status!=='pending-review'||(state.chatApplyReceipts||[]).some(r=>r.proposalId===proposal.id)||proposal.baseFunctionalHash!==functionalHash(state))fail(409,'proposal-stale','La ficha cambió; revisa la propuesta sobre la versión actual.');
 if(!Number.isSafeInteger(input.expectedRevision)||input.expectedRevision!==state.revision)fail(409,'stale-revision','La versión cambió; conserva tus cambios.',state.revision);
 if((state.chatApplyReceipts||[]).length>=1000)fail(409,'capacity','Se alcanzó el límite de recibos; requiere revisión operativa.');
 const {functional,fieldBindings}=projection(state,proposal,input.selection,actor);
 const next=applyAction(state,{type:'functional',expectedRevision:input.expectedRevision,clientRequestId:input.clientRequestId,functional},actor,users);
 if(proposal.questionId){const d=next.questionDetails?.[proposal.questionId],previous=state.functional.questions.find(q=>q.id===proposal.questionId),current=next.functional.questions.find(q=>q.id===proposal.questionId);if(d&&previous.text!==current.text){d.history||=[];if(d.history.length>=100)fail(409,'question-history-full','La pregunta alcanzó el límite de historial.');d.history.push({type:'question-reworded',actorId:actor.id,at:new Date().toISOString(),before:previous.text,after:current.text,proposalId:proposal.id});}}
 const receipt={schema:'onboarding.v4.chat-apply-receipt.v1',id:input.clientRequestId,clientRequestId:input.clientRequestId,actorId:actor.id,caseId:state.id,sessionId:proposal.sessionId,proposalId:proposal.id,proposalHash:proposal.proposalHash,requestHash:payloadHash,userInstruction:input.userInstruction,contextHash:proposal.contextHash,catalogRevision:proposal.scope.catalogRevision,appliedOperations:clone(input.selection),fieldBindings,sourceManifest:clone(proposal.contextManifest),previousRevision:state.revision,resultingRevision:next.revision,revision:next.revision,functionalVersion:next.functionalVersion,at:new Date().toISOString()};
 next.chatApplyReceipts=[...(next.chatApplyReceipts||[]),receipt];
 next.requestReceipts=next.requestReceipts.filter(r=>!(r.actor===actor.id&&r.clientRequestId===input.clientRequestId));
 next.requestReceipts.push({actor:actor.id,clientRequestId:input.clientRequestId,type:'chat-apply',payloadHash,revision:next.revision,resultId:receipt.id});
 next.audit.push({type:'chat.proposal.apply',actor:actor.id,at:receipt.at,revision:next.revision,proposalId:proposal.id,receiptId:receipt.id});
 return {state:next,receipt:clone(receipt),proposal:{...clone(proposal),status:input.selection.length===proposal.operations.length?'applied':'partially-applied',applyReceiptId:receipt.id,appliedOperations:clone(input.selection)}};
}
