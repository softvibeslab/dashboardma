import {SELF_URL} from './my-areas.js';
const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const array = value => Array.isArray(value) ? value : [];
const copy = value => structuredClone(value);
const activeStates = new Set(['queued','preparing-context','running']);
const labels = {title:'Título',initiative:'Iniciativa',need:'Necesidad',inScope:'Incluye',outOfScope:'Fuera de alcance',actors:'Actores',processSteps:'Proceso',preconditions:'Precondiciones',dependencies:'Dependencias',businessRules:'Reglas',wireframes:'Referencias',criteria:'Criterio',scenarios:'Escenario',questions:'Pregunta'};
const states = {queued:'En cola', 'preparing-context':'Preparando contexto', running:'Hermes está trabajando…',completed:'Respuesta disponible',failed:'No se pudo completar la tarea',cancelled:'Tarea cancelada',obsolete:'El contexto cambió; revisa la versión vigente',interrupted:'Tarea interrumpida; no se repetirá automáticamente'};
const canonical = value => Array.isArray(value) ? value.map(canonical) : value && typeof value === 'object' ? Object.fromEntries(Object.keys(value).sort().filter(key=>value[key]!==undefined).map(key=>[key,canonical(value[key])])) : value;
export function chatDraftValues(values={}) {
 const fields=['title','initiative','need','inScope','outOfScope','actors','processSteps','preconditions','dependencies','businessRules','wireframes','criteria','scenarios','questions'];
 const rowFields={criteria:['id','text','expectedOutcome','sourceRefs'],scenarios:['id','criterionId','preconditions','steps','expectedResult','testData'],questions:['id','text','blocking']};
 return Object.fromEntries(Object.entries(values).filter(([key])=>fields.includes(key)).map(([key,value])=>[key,rowFields[key]?array(value).map(row=>Object.fromEntries(Object.entries(row).filter(([name])=>rowFields[key].includes(name)).map(([name,item])=>[name,copy(item)]))):copy(value)]));
}
export async function draftDigest(values) {
 const bytes = new TextEncoder().encode(JSON.stringify(canonical(values)));
 return [...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(byte=>byte.toString(16).padStart(2,'0')).join('');
}
function describeValue(value) {
 if(typeof value === 'string')return value;
 if(Array.isArray(value))return value.map(describeValue).join('\n');
 if(value&&typeof value === 'object')return Object.entries(value).filter(([key])=>!['sourceRefs','criterionRef'].includes(key)).map(([key,item])=>`${({text:'Texto',expectedOutcome:'Resultado esperado',expectedResult:'Resultado esperado',preconditions:'Precondiciones',steps:'Pasos',testData:'Datos de prueba',blocking:'Bloqueante'}[key]||key)}: ${typeof item==='boolean'?(item?'Sí':'No'):describeValue(item)}`).join('\n');
 return String(value??'');
}
function scopeLabel(coverage) {
 const status=typeof coverage==='string'?coverage:coverage?.status;
 if(status==='project-unmapped')return 'Ficha actual · proyecto pendiente de clasificación';
 if(status==='partial'||coverage?.partial)return 'Fuentes parcialmente disponibles';
 return 'Ficha guardada y fuentes autorizadas';
}

const activityActive=new Set(['queued','preparing-context','running','in-progress','loading']);
const activityState=value=>activityActive.has(value)?'running':['completed','failed','cancelled','obsolete','interrupted'].includes(value)?value:'unknown';
const activityLabels={chat:'Conversación',diagnosis:'Diagnóstico',summary:'Resumen',enrich:'Enriquecimiento',graph:'Mapa de contexto',extract:'Extracción de archivo',capture:'Lectura de enlace',apply:'Incorporación de cambios',ecosystem:'Enriquecimiento completo'};
function activityRoute(path,options={}){
 const match=path.match(/^\/cases\/([^/?]+)(\/[^?]*)?(?:\?.*)?$/);if(!match)return null;
 const caseId=decodeURIComponent(match[1]),tail=match[2]||'',body=options.body||{};let kind;
 if(options.method==='POST'){
  if(tail==='/ai/generate')kind=body.purpose==='summary'?'summary':'enrich';
  else if(tail==='/ecosystem/enrich'||/^\/ecosystem\/jobs\/[^/]+\/resume$/.test(tail))kind='ecosystem';
  else if(/^\/ecosystem\/jobs\/[^/]+\/apply$/.test(tail))kind='apply';
  else if(tail==='/diagnosis')kind='diagnosis';
  else if(tail==='/context/analyze')kind='graph';
  else if(/^\/chat\/sessions\/[^/]+\/messages$/.test(tail))kind='chat';
  else if(tail==='/ai/adopt'||tail==='/ai/review-points/adopt'||/^\/diagnoses\/[^/]+\/adopt$/.test(tail)||/^\/chat\/sessions\/[^/]+\/proposals\/[^/]+\/apply$/.test(tail))kind='apply';
 }
 return {caseId,tail,body,kind};
}
function activityChanges(before,after,receipt){
 if(!before?.case||!after?.case)return 'La operación fue confirmada. Consulta la ficha actualizada para revisar su contenido.';
 const old=before.case.functional||{},next=after.case.functional||{};
 const changes=[];
 for(const [key,label]of Object.entries(labels)){
  if(JSON.stringify(old[key])===JSON.stringify(next[key]))continue;
  if(key==='questions'){
   const previous=new Set(array(old.questions).map(q=>q.id)),added=array(next.questions).filter(q=>!previous.has(q.id));
   changes.push(added.length?`Se agregaron ${added.length} pregunta${added.length===1?'':'s'}: ${added.slice(0,3).map(q=>String(q.text||q.id).slice(0,160)).join(' · ')}${added.length>3?' · y '+(added.length-3)+' más':''}.`:'Se actualizaron las preguntas.');
  }else changes.push(`Se actualizó: ${label}.`);
 }
 if(receipt?.id)for(const id of array(receipt.sections)){const detail=array(after.ecosystem?.details).find(d=>d.id===id);if(detail)changes.push(`Se incorporó el detalle: ${String(detail.title||id).slice(0,160)}.`);}
 return changes.length?`${changes.join(' ')} Revisión ${after.case.revision}.`:'La operación fue confirmada; no hay campos funcionales nuevos en esta respuesta.';
}
/** Activity comes only from existing API results. It never starts an inference. */
export function createHermesActivity(){
 const cases=new Map(),unverified=new Set();let sequence=0,epoch=0;
 const entries=id=>{if(!cases.has(id))cases.set(id,new Map());return cases.get(id);};
 const api={onChange:null,get epoch(){return epoch;}};
 const changed=()=>api.onChange?.();
 function put(id,key,record){
  const rows=entries(id),old=rows.get(key),next={...old,...record,key,caseId:id};
  if(old?.status===next.status&&old?.summary===next.summary)return old;
  next.serial=++sequence;next.opened=false;rows.set(key,next);
  if(rows.size>50)for(const [k,r]of rows)if(r.status!=='running'&&k!==key){rows.delete(k);break;}
  changed();return next;
 }
 function job(id,kind,value,force=false){
  const jobId=value.executionId||value.id;if(!jobId)return;
  const rows=entries(id);for(const requestId of [value.requestId,...array(value.resumeRequestIds)])if(requestId&&requestId!==jobId){const request=rows.get(kind+':'+requestId);if(request&&['running','unknown'].includes(request.status))force=true;rows.delete(kind+':'+requestId);}
  const existing=[...rows.values()].find(row=>row.key.endsWith(':'+jobId));
  if(existing)kind=existing.kind;
  const key=kind+':'+jobId,prior=rows.get(key),status=activityState(value.status);
  if(prior&&!force&&!['running','unknown'].includes(prior.status)&&status==='running')return prior;
  if(!prior&&!force&&status!=='running')return;
  const summaries={ecosystem:'Hermes terminó el enriquecimiento completo. Las secciones, preguntas y checkpoints están disponibles para revisar antes de incorporar.',chat:'Hermes terminó la respuesta. Puedes leerla en la conversación.',diagnosis:'El diagnóstico está disponible; revisa los hallazgos y las preguntas propuestas.',summary:'Se generó un resumen para revisar.',enrich:'Se generó una propuesta para revisar. Todavía no se incorporó a la ficha.',graph:'Se actualizó el mapa de evidencia del contexto.',extract:'Finalizó la extracción del archivo. Revisa su cobertura antes de agregarlo al contexto.',capture:'Finalizó la lectura del enlace. Revisa su cobertura antes de agregarlo al contexto.'};
  const summary=status==='completed'?summaries[kind]:status==='running'?'La tarea continúa. Puedes seguir trabajando.':status==='unknown'?'No pudimos confirmar el estado. No se repetirá la solicitud automáticamente.':status==='failed'?'La tarea no se completó. Revisa el resultado antes de volver a intentarlo.':status==='obsolete'?'El contexto cambió; el resultado anterior requiere revisión.':status==='cancelled'?'La tarea fue cancelada.':'La tarea se interrumpió; no se repitió automáticamente.';
  return put(id,key,{kind,label:activityLabels[kind],status,summary,questionId:value.questionId||prior?.questionId,stage:value.stage||value.status});
 }
 api.begin=(path,options,before)=>{
  const route=activityRoute(path,options);if(!route?.kind)return null;
  const id=route.body.executionId||route.body.clientRequestId||'request-'+(++sequence),key=route.kind+':'+id;
  const token={...route,key,epoch,before:before?.case?.id===route.caseId?copy(before):null};
  put(route.caseId,key,{kind:route.kind,label:activityLabels[route.kind],status:'running',summary:'Enviando la solicitud…',questionId:route.body.questionId});return token;
 };
 api.observe=(id,value,requestEpoch=epoch)=>{
  if(!id||!value||requestEpoch!==epoch)return;
  const view=value.view||value,c=view.case;
  if(c||value.run||value.jobs)unverified.delete(id);
  for(const j of array(c?.aiExecutions))job(id,j.purpose==='summary'?'summary':'enrich',j);
  for(const j of array(view.questionWorkspace?.jobs))job(id,j.cause==='context-analyze'?'graph':'diagnosis',j);
  for(const j of array(value.jobs))job(id,Array.isArray(j.stages)?'ecosystem':j.kind==='analyze'?'graph':j.kind==='capture'?'capture':'extract',j);
  for(const j of array(view.ecosystem?.jobs))job(id,'ecosystem',j);
  for(const j of array(c?.contextFileJobs))job(id,j.kind==='capture'?'capture':'extract',j);
  for(const j of array(c?.contextJobs))job(id,'graph',j);
  if(value.run)job(id,'chat',value.run);
  changed();
 };
 api.succeed=(token,value)=>{
  if(!token||token.epoch!==epoch)return;
  const {caseId,kind,key}=token;
  const j=value.execution||value.run||value.job;
  if(j&&(j.id||j.executionId)){
   entries(caseId).delete(key);job(caseId,kind,j,true);
  }else if(kind==='apply')put(caseId,key,{kind,label:activityLabels[kind],status:'completed',summary:activityChanges(token.before,value.view||value,value.receipt)});
  else put(caseId,key,{kind,label:activityLabels[kind],status:'unknown',summary:'Solicitud recibida; esperando el estado registrado de la tarea.'});
  api.observe(caseId,value);
 };
 api.fail=(token,error)=>{if(!token||token.epoch!==epoch)return;put(token.caseId,token.key,{status:error.status&&error.status<500?'failed':'unknown',summary:error.status&&error.status<500?'La solicitud no fue aceptada. '+(error.message||'Revisa los datos y permisos.'):'No pudimos confirmar el resultado. Consulta el estado antes de repetir la solicitud.'});};
 api.snapshot=id=>{
  const tasks=[...(cases.get(id)?.values()||[])].sort((a,b)=>a.serial-b.serial),active=tasks.filter(t=>t.status==='running'),uncertain=tasks.filter(t=>t.status==='unknown');
  const selected=active.at(-1)||uncertain.at(-1)||tasks.at(-1);
  return {tasks,status:unverified.has(id)?'unknown':selected?.status||'idle',label:selected?.label||'',active:active.length,selected};
 };
 api.markOpened=(id,key)=>{const item=cases.get(id)?.get(key);if(item)item.opened=true;};
 api.unconfirmed=id=>{if([...entries(id).values()].some(t=>t.status==='running'||t.status==='unknown')){unverified.add(id);changed();}};
 api.reset=()=>{epoch++;cases.clear();unverified.clear();changed();};
 return api;
}

/** A persistent UI surface, deliberately outside the case renderer. No inference on open. */
export function createV4Chat({basePath,getContext,onApplied,onQuestionDraft,onEnrichFull,request,pollInterval=850}={}) {
 if(typeof document==='undefined')throw Error('Chat requires a browser document.');
 const base=String(basePath||'').replace(/\/$/,'');
 const activity=createHermesActivity();
 const rawApi=request||(async(path,options={})=>{
  const response=await fetch(`${base}/api${path}`,{credentials:'same-origin',...options,headers:{...(options.body?{'content-type':'application/json'}:{}),...options.headers},...(options.body?{body:JSON.stringify(options.body)}:{})});
  const value=await response.json();if(!response.ok)throw Object.assign(Error(value.error?.message||'No se pudo completar la solicitud.'),{status:response.status,code:value.error?.code,...value});return value;
 });
 const api=async(path,options={})=>{
  const requestEpoch=activity.epoch,token=activity.begin(path,options,getContext?.().view),route=activityRoute(path,options);
  try{const result=await rawApi(path,options);activity.succeed(token,result);if(route)activity.observe(route.caseId,result,requestEpoch);return result;}
  catch(error){activity.fail(token,error);if(route&&!token&&requestEpoch===activity.epoch)activity.unconfirmed(route.caseId);throw error;}
 };
 const host=document.createElement('div');host.id='v4-chat';host.hidden=true;
 host.innerHTML=`<button type="button" class="v4-chat-launcher" data-chat-launcher aria-controls="v4-chat-panel" aria-expanded="false"><span aria-hidden="true">✦</span><span data-chat-launcher-label>Preguntar a Hermes</span></button><span class="screen-reader" data-hermes-live role="status" aria-live="polite"></span>
 <section id="v4-chat-panel" class="v4-chat-panel" data-chat-panel role="dialog" aria-labelledby="v4-chat-title" hidden>
 <header class="v4-chat-header"><div><span class="v4-chat-eyebrow">TU ASISTENTE DE TRABAJO</span><h2 id="v4-chat-title">Hermes</h2><small data-hermes-connection>Conexión pendiente de comprobar</small></div><button type="button" data-chat-close aria-label="Cerrar conversación">×</button></header>
 <div class="v4-chat-body" data-chat-body tabindex="0" aria-label="Contexto y conversación con Hermes"><div class="v4-chat-context"><strong data-chat-context>Selecciona un requerimiento</strong><small data-chat-coverage></small><small data-chat-revision></small></div><div class="v4-chat-question-focus" data-chat-question-focus hidden></div>
 <section data-hermes-activity class="v4-hermes-activity" hidden></section><div data-chat-messages class="v4-chat-messages" role="log" aria-label="Conversación con Hermes" aria-relevant="additions"></div><div data-chat-proposals></div></div>
 <div class="v4-chat-feedback"><p data-chat-status role="status" aria-live="polite"></p><p data-chat-error role="alert" hidden></p><div class="v4-chat-recovery"><button type="button" data-chat-retry hidden>Recuperar conversación</button><button type="button" data-chat-cancel hidden>Cancelar tarea</button><button type="button" data-chat-new hidden>Nueva conversación</button></div></div>
 <form data-chat-form class="v4-chat-form"><div class="v4-chat-suggestions"><button type="button" data-chat-question-reword data-chat-prompt="Aclara la redacción de esta pregunta conservando su intención. Presenta el cambio para revisarlo; no respondas ni cambies otras preguntas." data-chat-intent="propose" hidden>Proponer una redacción más clara</button><button type="button" data-chat-prompt="¿Qué falta en este requerimiento?">¿Qué falta?</button><button type="button" data-chat-prompt="Resume el contexto disponible de este requerimiento.">Resumir contexto</button><button type="button" data-chat-prompt="Completa la sección actual con una propuesta para revisar." data-chat-intent="propose">Completar sección</button><button type="button" data-chat-prompt="Enriquece el funcional con una propuesta para revisar." data-chat-intent="propose" data-chat-enrich-full>Enriquecer funcional</button><button type="button" data-chat-prompt="¿Qué conexiones relevantes existen dentro del proyecto y el conocimiento autorizado?">Ver conexiones</button></div>
 <label class="v4-chat-draft"><input type="checkbox" data-chat-include-draft> Incluir mis cambios sin guardar</label><label class="v4-chat-input"><span class="screen-reader">Mensaje para Hermes</span><textarea data-chat-composer maxlength="6000" rows="2" placeholder="Pregunta sobre este requerimiento…"></textarea></label><div class="v4-chat-send-row"><small>Las propuestas se guardan cuando tú lo indiques.</small><button type="submit" data-chat-send>Enviar <span aria-hidden="true">↑</span></button></div></form></section>`;
 document.body.append(host);
 const $=selector=>host.querySelector(selector),panel=$('[data-chat-panel]'),launcher=$('[data-chat-launcher]'),composer=$('[data-chat-composer]');
 const entries=new Map();let current=null,identity='',open=false,destroyed=false;
 const context=()=>getContext?.()||{};
 const isCurrent=entry=>current===entry&&!destroyed;
 const casePath=entry=>`/cases/${encodeURIComponent(entry.caseId)}/chat`;
 const sessionPath=entry=>`${casePath(entry)}/sessions/${encodeURIComponent(entry.sessionId)}`;
 const pendingRun=entry=>entry&&[...entry.runs.values()].find(run=>activeStates.has(run.status));
 const currentView=entry=>{const latest=context();return latest.view?.case.id===entry.caseId?latest.view:entry.view;};
 const error=(entry,err)=>{entry.error=err?.message||'No se pudo completar la solicitud.';if(err?.status===401||err?.status===403){entry.available=false;entry.messages=[];entry.proposals.clear();stopEntry(entry);}if(isCurrent(entry))render();};
 function stopEntry(entry){for(const watcher of entry.watchers.values()){clearTimeout(watcher.timer);watcher.stream?.close();}entry.watchers.clear();}
 function registerMessage(entry,message){if(message?.id&&!entry.messages.some(item=>item.id===message.id))entry.messages.push(copy(message));}
 function registerProposal(entry,proposal){if(!proposal?.id)return;const known=entry.proposals.has(proposal.id);entry.proposals.set(proposal.id,copy(proposal));if(!entry.selections.has(proposal.id))entry.selections.set(proposal.id,new Set(array(proposal.operations).map(op=>op.id)));if(!known){const pending=[...entry.proposals.values()].filter(p=>p.status==='pending-review');entry.activeProposal=pending.length===1?pending[0].id:null;}}
 let activityTimer=null;
 const activityStatus={running:'Trabajando…',completed:'Terminado · Ver resultado',failed:'No se completó',unknown:'Estado por confirmar',cancelled:'Cancelado',obsolete:'Contexto actualizado',interrupted:'Interrumpido'};
 function renderActivity(){
  if(destroyed)return;
  const snapshot=activity.snapshot(current?.caseId),selected=snapshot.selected;
  launcher.dataset.hermesState=snapshot.status;
  const launcherText=snapshot.status==='idle'?(current?.connection==='checking'?'Hermes · Conectando…':current?.connection==='unavailable'?'Hermes · No disponible':current?.connection==='unknown'?'Hermes · Conexión sin confirmar':'Preguntar a Hermes'):`Hermes · ${snapshot.status==='running'?(selected?.kind==='diagnosis'||selected?.kind==='graph'?'Analizando…':'Trabajando…'):activityStatus[snapshot.status]}`;
  $('[data-chat-launcher-label]').textContent=launcherText;
  $('[data-hermes-live]').textContent=snapshot.status==='idle'?'':launcherText+(snapshot.active>1?` · ${snapshot.active} tareas`:'');
  const connection=$('[data-hermes-connection]');connection.textContent=current?.connection==='checking'?'Comprobando conexión…':current?.connection==='available'?'Conexión verificada'+(current.connectionAt?' · '+new Date(current.connectionAt).toLocaleTimeString('es-MX',{hour:'2-digit',minute:'2-digit'}):''):current?.connection==='unavailable'?'Hermes no disponible':current?.connection==='unknown'?'Conexión sin confirmar':'Conexión pendiente de comprobar';
  const region=$('[data-hermes-activity]'),tasks=snapshot.tasks.slice(-5).reverse();
  region.hidden=!tasks.length;
  region.innerHTML=tasks.length?`<h3>Actividad de Hermes y contexto</h3><p class="v4-hermes-record-note">Registro de las operaciones de este requerimiento.</p>${tasks.map(task=>`<article class="v4-hermes-record" data-hermes-task="${escape(task.key)}"><strong>${escape(task.label)} · ${escape(activityStatus[task.status]||task.status)}</strong><p>${escape(task.summary)}</p>${task.questionId?`<small>Pregunta: ${escape(task.questionId)}</small>`:''}</article>`).join('')}`:'';
  clearTimeout(activityTimer);
  if(!current||host.hidden)return;
  const result=tasks.find(task=>task.status==='completed'&&!task.opened);
  if(result)activityTimer=setTimeout(()=>{
   if(destroyed||current?.caseId!==result.caseId)return;
   // Wait for the existing result/confirmation dialog rather than covering it.
   const focused=document.activeElement,editing=focused?.matches('textarea,input:not([type=checkbox]):not([type=radio]),[contenteditable=true]')&&!host.contains(focused);
   if(document.querySelector('dialog[open]')||editing){activityTimer=setTimeout(renderActivity,700);return;}
   for(const task of tasks)if(task.status==='completed')activity.markOpened(result.caseId,task.key);open=true;render();
   const body=$('[data-chat-body]');body.scrollTop=result.kind==='chat'?body.scrollHeight:region.offsetTop-body.offsetTop;
   if(!current.loaded)void load(current);
  },180);
 }
 activity.onChange=renderActivity;
 async function probe(entry){
  if(entry.checkingConnection)return;
  const connectionRequest=(entry.connectionRequest||0)+1;entry.connectionRequest=connectionRequest;
  entry.checkingConnection=true;entry.connection='checking';if(isCurrent(entry))renderActivity();
  try{const cap=await api(`${casePath(entry)}/capabilities`);if(entry.connectionRequest!==connectionRequest)return;entry.available=Boolean(cap.available??cap.enabled);entry.coverage=cap.coverage;entry.connection=entry.available?'available':'unavailable';entry.connectionAt=Date.now();}
  catch{if(entry.connectionRequest===connectionRequest)entry.connection='unknown';}
  finally{entry.checkingConnection=false;if(isCurrent(entry))render();}
 }

 // Mis áreas: la propuesta solo puede referir al propio interlocutor y se aplica en People
 // (person.areas.self) con la confirmación de la persona; el recibo queda en Personas.
 function teamAreasMarkup(entry,proposal){
  const t=proposal.teamAreas,name=id=>t.areaNames?.[id]||id;
  return `<div class="v4-chat-team-areas"><p><strong>Mis áreas</strong> · ${escape(t.areas.map(name).join(', '))} · Principal: ${escape(name(t.primaryAreaId))}</p><p class="v4-chat-team-areas-hint">Cambia únicamente tus propias áreas. Se guarda en Personas cuando tú lo apliques.</p>${proposal.status==='applied-self'?'<p class="v4-chat-team-areas-hint">Aplicado en tus áreas.</p>':proposal.status==='pending-review'?`<button type="button" data-chat-team-areas="${escape(proposal.id)}" ${entry.applying?'disabled':''}>Aplicar en mis áreas</button>`:''}</div>`;
 }
 async function applyTeamAreas(entry,proposal){
  if(entry.applying)return;entry.applying=true;render();
  try{
   const read=await fetch(SELF_URL,{credentials:'same-origin'});const self=await read.json();
   if(!read.ok)throw Error(self.error||'No se pudo consultar tus áreas.');
   if(!self.linked)throw Error('Tu usuario no está vinculado al directorio del equipo. Pide acceso al coordinator.');
   const t=proposal.teamAreas;
   const response=await fetch(SELF_URL,{method:'POST',credentials:'same-origin',headers:{'content-type':'application/json'},body:JSON.stringify({type:'person.areas.self',revision:self.revision,confirm:true,data:{areas:t.areas,primaryAreaId:t.primaryAreaId}})});
   const saved=await response.json();if(!response.ok)throw Error(saved.error||'No se pudo aplicar el cambio de áreas.');
   proposal.status='applied-self';entry.status=saved.projection?.status==='published'?'Tus áreas se actualizaron y ya se reflejan en V4.':'Tus áreas se guardaron en Personas; la publicación a V4 quedó pendiente.';
  }catch(err){error(entry,err);}
  finally{entry.applying=false;if(isCurrent(entry))render();}
 }
 function operationMarkup(entry,proposal,op){
  const selected=entry.selections.get(proposal.id)?.has(op.id),before=currentView(entry)?.case.functional?.[op.field];
  return `<div class="v4-chat-operation"><label><input type="checkbox" data-chat-operation data-proposal-id="${escape(proposal.id)}" data-operation-id="${escape(op.id)}" data-chat-field="${escape(op.field)}" ${selected?'checked':''} ${proposal.status!=='pending-review'?'disabled':''}><span><strong>${escape(labels[op.field]||op.field)} · ${op.op==='append'?'añadir':'sustituir'}</strong><span>${escape(describeValue(op.value))}</span></span></label>${op.explanation?`<p>${escape(op.explanation)}</p>`:''}<details><summary>Comparar con la ficha guardada</summary><div class="v4-chat-comparison"><small>ACTUAL</small><pre>${escape(describeValue(op.targetId?array(before).find(row=>row.id===op.targetId):before)||'Sin contenido')}</pre><small>PROPUESTA</small><pre>${escape(describeValue(op.value))}</pre></div></details></div>`;
 }
 function sourcesMarkup(sources){return array(sources).length?`<details class="v4-chat-sources"><summary>Fuentes del contexto · ${sources.length}</summary><ul>${sources.map(source=>`<li><strong>${escape(source.title||source.label||source.id||source.sourceId||source)}</strong><span>${escape(typeof source.locator==='object'?JSON.stringify(source.locator):source.locator||source.ref||'')} · versión ${escape(source.version||'capturada')}</span><span>${escape(source.scope==='common'?'Biblioteca común aprobada':source.projectId||source.kind||'Ficha actual')}${source.coverage==='not-read'?' · contenido sin procesar':source.coverage==='partial'?' · extracto parcial':' · contexto capturado'}</span></li>`).join('')}</ul></details>`:'';}
 function render(){
  if(destroyed)return;launcher.setAttribute('aria-expanded',String(open));panel.hidden=!open;
  const ctx=context(),entry=current,view=entry?currentView(entry):null;
  const mobile=matchMedia('(max-width: 720px)').matches;panel.setAttribute('aria-modal',String(mobile));const shell=document.querySelector('.app-shell');if(shell)shell.inert=Boolean(open&&mobile&&!host.hidden);
  $('[data-chat-context]').textContent=view?view.case.functional?.title||'Requerimiento':'Abre un requerimiento para conversar';
  $('[data-chat-coverage]').textContent=entry?scopeLabel(entry.coverage):'Hermes utilizará el contexto del expediente que elijas.';
  $('[data-chat-revision]').textContent=view?`${view.case.id.slice(0,8)} · ${labels[ctx.section]||ctx.section||'Contexto'} · revisión ${view.case.revision}${entry?.question?' · '+entry.question.id:entry?.includeDraft&&ctx.dirty?' · incluirá tu borrador':''}`:'';
  const focused=document.activeElement,scroll=$('[data-chat-body]'),nearBottom=scroll.scrollHeight-scroll.clientHeight-scroll.scrollTop<60;
  const messages=array(entry?.messages).filter(message=>entry?.question?message.questionId===entry.question.id:!message.questionId);
  const questionFocus=$('[data-chat-question-focus]');questionFocus.hidden=!entry?.question;questionFocus.innerHTML=entry?.question?`<strong>${escape(entry.question.id)} · ${escape(entry.question.text)}</strong><p>Hermes consulta esta pregunta y las fuentes de la ficha. Su respuesta será una propuesta para revisar.</p><button type="button" data-chat-question-back>Volver al requerimiento</button>`:'';
  $('[data-chat-messages]').innerHTML=messages.length?messages.map(message=>`<article class="v4-chat-message ${message.role==='user'?'v4-chat-user':'v4-chat-assistant'}" data-message-id="${escape(message.id)}"><small>${message.role==='user'?'Tú':'Hermes'}</small><p>${escape(message.text||'')}</p>${sourcesMarkup(message.sources||message.citations)}${message.role==='assistant'&&message.questionId&&message.canCopyToQuestion?`<button type="button" class="v4-chat-copy-question" data-chat-copy-question="${escape(message.id)}">Llevar a mi borrador</button>`:''}</article>`).join(''):`<div class="v4-chat-welcome"><span aria-hidden="true">✦</span><h3>${entry?.question?'Aclaremos esta pregunta.':'Del contexto a una propuesta clara.'}</h3><p>${entry?.question?'Pide alternativas, fundamento o ayuda para preparar una respuesta. Copiarla a tu borrador no la guarda ni confirma.':entry?'Pregunta por el requerimiento, identifica lo que falta o pide una propuesta para enriquecerlo.':'Selecciona un requerimiento del equipo para empezar.'}</p></div>`;
  $('[data-chat-proposals]').innerHTML=entry?[...entry.proposals.values()].filter(p=>entry.question?p.questionId===entry.question.id:!p.questionId).map(proposal=>`<article class="v4-chat-proposal" data-chat-proposal="${escape(proposal.id)}"><div class="v4-chat-proposal-title"><h3>${escape(proposal.summary||'Propuesta para revisar')}</h3><span>${escape(({applied:'Guardada','partially-applied':'Selección guardada','applied-self':'Aplicada en tus áreas',obsolete:'Obsoleta','pending-review':'Por revisar'})[proposal.status]||proposal.status)}</span></div>${proposal.questionId?'<p class="v4-chat-team-areas-hint">Se conserva la respuesta y su historial. Cambiar la pregunta requiere una nueva confirmación.</p>':''}${proposal.teamAreas?teamAreasMarkup(entry,proposal):`${proposal.status==='pending-review'?`<label class="v4-chat-choice"><input type="radio" name="v4-chat-active-proposal" data-chat-active-proposal="${escape(proposal.id)}" ${entry.activeProposal===proposal.id?'checked':''}>Usar esta propuesta al pedir «aplica estos cambios»</label>`:''}${array(proposal.operations).map(op=>operationMarkup(entry,proposal,op)).join('')}${sourcesMarkup(proposal.contextManifest?.sources||proposal.context?.sources||proposal.sources)}${proposal.status==='pending-review'?`<button type="button" data-chat-apply="${escape(proposal.id)}" ${entry.applying||!view?.permissions?.canEdit?'disabled':''}>Aplicar selección</button>`:''}`}</article>`).join(''):'';
  if(focused?.dataset.chatOperation){const replacement=[...host.querySelectorAll('[data-chat-operation]')].find(input=>input.dataset.operationId===focused.dataset.operationId&&input.dataset.proposalId===focused.dataset.proposalId);replacement?.focus({preventScroll:true});}
  if(nearBottom)scroll.scrollTop=scroll.scrollHeight;
  if(composer.value!==(entry?.composer||''))composer.value=entry?.composer||'';
  const run=pendingRun(entry),disabled=!entry||entry.loading||entry.sending||entry.applying||Boolean(run)||Boolean(entry.pendingMessage)||Boolean(entry.pendingApply)||entry.available===false;
  $('[data-chat-status]').textContent=entry?.status||(entry?.loading?'Recuperando conversación…':entry?.available===false?'Hermes no está disponible en este expediente.':run?states[run.status]:'');
  $('[data-chat-error]').hidden=!entry?.error;$('[data-chat-error]').textContent=entry?.error||'';
  $('[data-chat-send]').disabled=disabled;composer.disabled=!entry;
  for(const button of host.querySelectorAll('[data-chat-prompt]')){button.disabled=disabled||(button.dataset.chatIntent==='propose'&&!view?.permissions?.canEdit);button.hidden=button.hasAttribute('data-chat-question-reword')?!entry?.question:Boolean(entry?.question);}
  const draft=$('[data-chat-include-draft]');draft.checked=Boolean(entry?.includeDraft);draft.disabled=!entry||Boolean(entry.question)||!ctx.dirty;draft.closest('label').hidden=!entry||Boolean(entry.question)||!ctx.dirty&&!entry.includeDraft;
  $('[data-chat-cancel]').hidden=!run;$('[data-chat-cancel]').disabled=Boolean(entry?.cancelling);
  $('[data-chat-retry]').hidden=!entry?.error||entry?.sending||entry?.applying;$('[data-chat-retry]').textContent=entry?.pendingApply?'Recuperar aplicación':entry?.pendingMessage?'Recuperar envío':'Recuperar conversación';
  $('[data-chat-new]').hidden=!entry?.sessionId||Boolean(run)||entry?.sending||entry?.applying;
  renderActivity();
 }
 async function load(entry){
  if(entry.loading)return entry.loadPromise;
  // A foreground load supersedes any older background availability probe.
  const connectionRequest=(entry.connectionRequest||0)+1;entry.connectionRequest=connectionRequest;
  entry.loading=true;entry.error='';if(isCurrent(entry))render();
  entry.loadPromise=(async()=>{try{
   const [cap,sessions]=await Promise.all([api(`${casePath(entry)}/capabilities`),api(`${casePath(entry)}/sessions`)]);
   if(entry.connectionRequest===connectionRequest){entry.available=Boolean(cap.available??cap.enabled);entry.coverage=cap.coverage;entry.capabilities=cap.capabilities;entry.connection=entry.available?'available':'unavailable';entry.connectionAt=Date.now();}
   const availableSessions=array(sessions.items);if(entry.sessionId&&!availableSessions.some(item=>item.id===entry.sessionId)){stopEntry(entry);entry.sessionId=null;entry.messages=[];entry.runs.clear();entry.proposals.clear();entry.selections.clear();entry.activeProposal=null;}if(!entry.sessionId)entry.sessionId=availableSessions[0]?.id||null;
   if(entry.sessionId){const history=await api(`${sessionPath(entry)}/messages?limit=200`);entry.messages=[];for(const message of array(history.items))registerMessage(entry,message);for(const proposal of array(history.proposals))registerProposal(entry,proposal);for(const run of array(history.runs)){entry.runs.set(run.id,copy(run));if(activeStates.has(run.status))watch(entry,run);}}
   entry.loaded=true;
  }catch(err){error(entry,err);}finally{entry.loading=false;entry.loadPromise=null;if(isCurrent(entry))render();}})();return entry.loadPromise;
 }
 async function session(entry){if(entry.loading)await entry.loadPromise;if(entry.available===false)throw Error('Hermes no está disponible en este expediente.');if(!entry.sessionId){entry.creationRequest||=crypto.randomUUID();const result=await api(`${casePath(entry)}/sessions`,{method:'POST',body:{clientRequestId:entry.creationRequest}});entry.sessionId=result.session.id;}return entry.sessionId;}
 function watch(entry,run){
  if(entry.watchers.has(run.id)||!activeStates.has(run.status)||destroyed)return;
  const watcher={timer:null,stream:null,refreshing:false};entry.watchers.set(run.id,watcher);
  const refresh=async()=>{if(watcher.refreshing||destroyed)return;watcher.refreshing=true;try{
   const result=await api(`${sessionPath(entry)}/runs/${encodeURIComponent(run.id)}`),next=result.run;entry.runs.set(run.id,copy(next));if(next.status==='completed'){registerMessage(entry,result.message||next.message);registerProposal(entry,result.proposal||next.proposal);}
   if(isCurrent(entry)){entry.status=states[next.status]||next.status;if(next.error)entry.error=typeof next.error==='string'?next.error:next.error.message||'No se pudo completar la tarea.';render();}
   if(!activeStates.has(next.status)){clearTimeout(watcher.timer);watcher.stream?.close();entry.watchers.delete(run.id);return;}
  }catch(err){if(err.status===401||err.status===403){error(entry,err);return;}if(isCurrent(entry)){entry.status='Reconectando con la tarea existente…';render();}}
  finally{watcher.refreshing=false;}if(entry.watchers.has(run.id))watcher.timer=setTimeout(refresh,pollInterval);};
  if(typeof EventSource==='function'){
   watcher.stream=new EventSource(`${base}/api${sessionPath(entry)}/runs/${encodeURIComponent(run.id)}/events`,{withCredentials:true});
   for(const name of ['run.queued','context.ready','tool.started','tool.completed','proposal.ready','run.completed','run.failed','run.cancelled','run.obsolete','case.updated'])watcher.stream.addEventListener(name,()=>{clearTimeout(watcher.timer);void refresh();});
   watcher.stream.onerror=()=>{watcher.stream?.close();watcher.stream=null;};
  }
  watcher.timer=setTimeout(refresh,60);
 }
 async function submit(entry,text,intent){
  if(!entry||entry.sending||entry.applying||pendingRun(entry))return;
  if(!entry.question&&/^\s*aplica(?:r)?\b/i.test(text)){
   const explicit=/^\s*aplica(?:r)?\s+(?:estos cambios|los cambios seleccionados|la selecci[oó]n)\s*[.!]?\s*$/i.test(text),proposal=entry.proposals.get(entry.activeProposal);
   if(!explicit||!proposal||proposal.status!=='pending-review'){entry.error='Selecciona una propuesta y sus cambios, y pulsa «Aplicar selección» o escribe «aplica estos cambios».';render();return;}
   return apply(entry,proposal,text);
  }
  if(!text.trim())return;if(text.length>6000){error(entry,Error('El mensaje admite hasta 6000 caracteres.'));return;}
  const ctx=copy(context()),view=ctx.view,question=entry.question?copy(entry.question):null;if(!view||view.case.id!==entry.caseId)return;
  entry.sending=true;entry.error='';entry.status='Preparando solicitud…';render();
  try{
   await session(entry);
   const body={clientRequestId:crypto.randomUUID(),expectedRevision:view.case.revision,intent:question?(intent==='propose'?'propose':'ask'):intent||(/\b(completa|completar|enriquece|enriquecer|prop[oó]n|redacta)\b/i.test(text)?'propose':'ask'),text,section:question?'questions':ctx.section||'context'};
   if(question)body.questionId=question.id;
   if(!question&&entry.includeDraft&&ctx.dirty&&ctx.draft){const values=chatDraftValues(ctx.draft);body.draft={baseFunctionalVersion:view.case.functionalVersion,baseFunctionalHash:view.functionalHash,draftHash:await draftDigest(values),values};}
   entry.pendingMessage={path:`${sessionPath(entry)}/messages`,body};await sendPending(entry);
  }catch(err){if(err.status&&err.status<500)entry.pendingMessage=null;error(entry,err);}finally{entry.sending=false;if(isCurrent(entry))render();}
 }
 async function sendPending(entry){
  const pending=entry.pendingMessage;if(!pending)return;
  const result=await api(pending.path,{method:'POST',body:pending.body});entry.pendingMessage=null;
  registerMessage(entry,result.message||{id:pending.body.clientRequestId,role:'user',text:pending.body.text,runId:result.run.id,questionId:pending.body.questionId});entry.runs.set(result.run.id,copy(result.run));if(result.run.status==='completed'){registerMessage(entry,result.run.message);registerProposal(entry,result.run.proposal);}
  if((entry.question?.id||'general')===(pending.body.questionId||'general')&&entry.composer===pending.body.text)entry.composer='';entry.composers.set(pending.body.questionId||'general','');entry.status=states[result.run.status]||'Solicitud registrada';watch(entry,result.run);
 }
 async function apply(entry,proposal,userInstruction){
  if(entry.applying)return;const selection=[...(entry.selections.get(proposal.id)||[])];if(!selection.length){error(entry,Error('Selecciona al menos un cambio para guardar.'));return;}
  const view=copy(currentView(entry));entry.pendingApply={path:`${sessionPath(entry)}/proposals/${encodeURIComponent(proposal.id)}/apply`,body:{clientRequestId:crypto.randomUUID(),expectedRevision:view.case.revision,proposalHash:proposal.hash||proposal.proposalHash||proposal.outputHash,selection,userInstruction},baseView:view,proposalId:proposal.id};
  await applyPending(entry);
 }
 async function applyPending(entry){
  if(entry.applying)return;entry.applying=true;entry.error='';entry.status='Aplicando selección…';if(isCurrent(entry))render();
  try{
   const pending=entry.pendingApply,result=await api(pending.path,{method:'POST',body:pending.body});if(!result.receipt)throw Error('Falta confirmar el guardado. Recupera la aplicación antes de repetirla.');
   const proposal=entry.proposals.get(pending.proposalId);if(proposal)proposal.status=pending.body.selection.length===proposal.operations.length?'applied':'partially-applied';entry.pendingApply=null;entry.activeProposal=null;entry.status='Cambios guardados en la ficha.';
   if(entry.composer===pending.body.userInstruction)entry.composer='';
   if(result.view)await onApplied?.(result.view,{caseId:entry.caseId,baseView:pending.baseView,receipt:result.receipt});
  }catch(err){if(err.status&&err.status<500)entry.pendingApply=null;error(entry,err);}finally{entry.applying=false;if(isCurrent(entry))render();}
 }
 function show(){if(host.hidden)return;open=true;render();composer.focus();if(current&&!current.loaded)void load(current);}
 function setQuestion(question){if(!current)return;current.composers.set(current.question?.id||'general',current.composer);current.question=question?copy(question):null;current.composer=current.composers.get(question?.id||'general')||'';current.error='';current.status='';render();}
 function openQuestion(question,{reword=false}={}){update();if(!current||!currentView(current)?.case.functional?.questions?.some(q=>q.id===question?.id))return;setQuestion(question);if(reword){current.composer='Aclara la redacción de esta pregunta; presenta una propuesta y conserva su intención.';current.status='Pulsa «Proponer una redacción más clara» para generar un cambio revisable.';}show();}
 function guide({text,questionId}={}){update();if(!current)return;const question=questionId?currentView(current)?.case.functional?.questions?.find(q=>q.id===questionId):null;setQuestion(question?{id:question.id,text:question.text}:null);if(current.composer.trim()){current.status='Tu borrador se conserva. Pendiente sugerido: '+String(text||'');}else{current.composer=String(text||'').slice(0,6000);current.status='Revisa la pregunta sugerida y pulsa Enviar cuando quieras consultar a Hermes.';}show();}
 function close(){for(const task of activity.snapshot(current?.caseId).tasks)if(task.status==='completed')activity.markOpened(task.caseId,task.key);open=false;render();launcher.focus();}
 function update(){
  if(destroyed)return;const ctx=context(),actor=ctx.actor||ctx.view?.actor,authenticated=ctx.authenticated??Boolean(actor?.id);
  host.hidden=!authenticated;document.body.classList.toggle('v4-chat-enabled',Boolean(authenticated));
  const nextIdentity=authenticated?actor?.id||'authenticated':'';
  if(identity!==nextIdentity){for(const entry of entries.values())stopEntry(entry);entries.clear();current=null;activity.reset();identity=nextIdentity;}
  if(!authenticated){open=false;render();return;}
  const id=ctx.view?.case?.id,next=id?entries.get(id)||{caseId:id,view:ctx.view,composer:'',composers:new Map(),question:null,includeDraft:false,sessionId:null,messages:[],runs:new Map(),proposals:new Map(),selections:new Map(),watchers:new Map(),loaded:false,loading:false,error:'',status:'',available:undefined,activeProposal:null}:null;
  if(next){entries.set(id,next);next.view=ctx.view;for(const proposal of next.proposals.values())if(proposal.status==='pending-review'&&!proposal.teamAreas&&proposal.baseFunctionalHash&&proposal.baseFunctionalHash!==ctx.view.functionalHash)proposal.status='obsolete';}const changed=current!==next;current=next;if(current)activity.observe(current.caseId,ctx.view);render();if(open&&current&&(changed||!current.loaded))void load(current);else if(changed&&current)void probe(current);
 }
 launcher.addEventListener('click',()=>open?close():show());$('[data-chat-close]').addEventListener('click',close);
 composer.addEventListener('input',()=>{if(current)current.composer=composer.value;});
 $('[data-chat-form]').addEventListener('submit',event=>{event.preventDefault();void submit(current,composer.value);});
 $('[data-chat-include-draft]').addEventListener('change',event=>{if(current){current.includeDraft=event.target.checked;render();}});
 host.addEventListener('change',event=>{const input=event.target;if(!current)return;if(input.hasAttribute('data-chat-operation')){const selected=current.selections.get(input.dataset.proposalId);if(input.checked)selected?.add(input.dataset.operationId);else selected?.delete(input.dataset.operationId);}if(input.hasAttribute('data-chat-active-proposal'))current.activeProposal=input.dataset.chatActiveProposal;});
 host.addEventListener('click',event=>{const button=event.target.closest('button');if(!button||!current)return;
  if(button.hasAttribute('data-chat-question-back')){setQuestion(null);composer.focus();return;}
  if(button.hasAttribute('data-chat-copy-question')){const entry=current,message=entry.messages.find(m=>m.id===button.dataset.chatCopyQuestion);if(message?.role!=='assistant'||!message.questionId||!message.canCopyToQuestion)return;Promise.resolve().then(()=>onQuestionDraft?.({caseId:entry.caseId,questionId:message.questionId,messageId:message.id,text:message.text})).then(copied=>{entry.status=copied===false?'Tu borrador se conservó sin reemplazarlo.':'Propuesta llevada a tu borrador. Revisa el fundamento antes de confirmar.';if(isCurrent(entry))render();}).catch(err=>error(entry,err));return;}
  if(button.hasAttribute('data-chat-enrich-full')&&currentView(current)?.ecosystem?.canEnrich&&typeof onEnrichFull==='function'){close();onEnrichFull();return;}
  if(button.hasAttribute('data-chat-prompt')){current.composer=button.dataset.chatPrompt;composer.value=current.composer;void submit(current,current.composer,button.dataset.chatIntent);}
  if(button.hasAttribute('data-chat-apply')){const proposal=current.proposals.get(button.dataset.chatApply);if(proposal)void apply(current,proposal,'Aplicar selección');}
  if(button.hasAttribute('data-chat-team-areas')){const proposal=current.proposals.get(button.dataset.chatTeamAreas);if(proposal)void applyTeamAreas(current,proposal);}
  if(button.hasAttribute('data-chat-retry')){const entry=current;if(entry.pendingApply)void applyPending(entry);else if(entry.pendingMessage){entry.sending=true;entry.error='';render();void sendPending(entry).catch(err=>error(entry,err)).finally(()=>{entry.sending=false;if(isCurrent(entry))render();});}else void load(entry);}
  if(button.hasAttribute('data-chat-cancel')){const entry=current,run=pendingRun(entry);if(!run)return;entry.cancelling=true;render();void api(`${sessionPath(entry)}/runs/${encodeURIComponent(run.id)}/cancel`,{method:'POST',body:{clientRequestId:crypto.randomUUID()}}).then(result=>{const next=result.run||result;entry.runs.set(run.id,next);entry.status=states[next.status]||'Cancelación solicitada';}).catch(err=>error(entry,err)).finally(()=>{entry.cancelling=false;if(isCurrent(entry))render();});}
  if(button.hasAttribute('data-chat-new')){const entry=current;entry.sessionId=null;entry.creationRequest=null;entry.messages=[];entry.proposals.clear();entry.selections.clear();entry.activeProposal=null;entry.status='Nueva conversación. Envía un mensaje para empezar.';entry.error='';render();composer.focus();}
 });
 panel.addEventListener('keydown',event=>{if(event.key==='Escape'){event.preventDefault();event.stopPropagation();close();return;}if(event.key==='Tab'&&matchMedia('(max-width: 720px)').matches){const focusable=[...panel.querySelectorAll('button:not([disabled]),textarea:not([disabled]),input:not([disabled]),summary')].filter(el=>el.getClientRects().length&&!el.closest('[hidden]'));const first=focusable[0],last=focusable.at(-1);if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus();}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus();}}});
 const resize=()=>{if(open)render();};window.addEventListener('resize',resize);
 update();
 return {activity,update,open:show,openQuestion,guide,close,destroy(){destroyed=true;clearTimeout(activityTimer);for(const entry of entries.values())stopEntry(entry);window.removeEventListener('resize',resize);host.remove();document.body.classList.remove('v4-chat-enabled');const shell=document.querySelector('.app-shell');if(shell)shell.inert=false;}};
}
