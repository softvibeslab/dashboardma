import {refLabel} from './context-ui-utils.js';
import {boundWorkItemUrl,attachmentPresentation} from './attachment-viewer.js';
// Read-only presentation inherited from V3. Never write this projection to source snapshots.
const e=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const array=value=>Array.isArray(value)?value:[];
const date=value=>value&&!Number.isNaN(Date.parse(value))?new Intl.DateTimeFormat('es-MX',{dateStyle:'medium',timeStyle:'short'}).format(new Date(value)):'Sin fecha';

export function azureText(value){
 if(typeof value!=='string')return '';
 let text=value;
 const entities={amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' ',ndash:'–',mdash:'—',bull:'•',hellip:'…'};
 for(let i=0;i<3;i++)text=text.replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi,(all,key)=>{
  if(key[0]!=='#')return entities[key.toLowerCase()]??all;
  const code=key[1]?.toLowerCase()==='x'?parseInt(key.slice(2),16):Number(key.slice(1));
  return code>0&&code<=0x10ffff&&!(code>=0xd800&&code<=0xdfff)?String.fromCodePoint(code):'';
 });
 return text.replace(/<!--[\s\S]*?(?:-->|$)/g,'').replace(/<(script|style|iframe|object|template)\b[^>]*>[\s\S]*?(?:<\/\1\s*>|$)/gi,'')
  .replace(/<li\b[^>]*>/gi,'\n• ').replace(/<\/?(?:p|div|ul|ol|h[1-6]|br|tr|blockquote)\b[^>]*>/gi,'\n').replace(/<[^>]*>/g,'')
  .replace(/[\t \r\f]+/g,' ').replace(/ *\n */g,'\n').replace(/\n{3,}/g,'\n\n').trim();
}

export function canonicalSourceUrl(snapshot,item=snapshot?.root){return boundWorkItemUrl(snapshot,item);}

export function documentaryContext(c){
 const source=array(c.sourceSnapshots).filter(s=>s.kind==='azure'||s.snapshot?.root).at(-1);
 const summary=array(c.proposals).filter(p=>p.purpose==='summary'&&(source?p.sourceHash===source.sourceHash:p.schema==='onboarding.v4.profile-documentary.v1'&&!p.sourceHash)).at(-1);
 const seed=array(c.seedVersions).filter(s=>s.sourceHash===source?.sourceHash).at(-1);
 const reviewed=Boolean(summary&&array(c.summaryReviews).some(r=>r.proposalId===summary.id&&r.version===(summary.version||summary.revision)&&r.outputHash===summary.outputHash&&r.sourceHash===summary.sourceHash));
 return {source,summary,seed,reviewed};
}

// This explains known obsolescence using saved metadata. The server remains the
// authority for binding/integrity checks when reviewing or incorporating.
export function proposalAvailability(p,c){
 const selected=documentaryContext(c),seed=selected.seed,captured=p.derivatives?.seed;
 if(p.caseId!==c.id||p.sourceHash!==selected.source?.sourceHash||p.functionalVersion!==c.functionalVersion)return {current:false,reason:'La fuente o la versión funcional cambió. Genera una nueva propuesta para incorporar.'};
 if(p.status!=='generated-pending-review'||!captured)return {current:false,reason:'No hay una vinculación verificable de la guía utilizada. Genera una nueva propuesta.'};
 if(captured.version!==(seed?.version||0)||captured.text!==(seed?.text||'')||(seed?.hash&&captured.hash!==seed.hash))return {current:false,reason:'La guía guardada cambió. Genera una nueva propuesta con las indicaciones actuales.'};
 const included=p.derivatives.reviewedSummary;
 if(p.includeSummary&&(!selected.reviewed||!included||included.version!==(selected.summary?.version||selected.summary?.revision)||included.outputHash!==selected.summary?.outputHash))return {current:false,reason:'El resumen incluido cambió o está pendiente de revisión. Genera una nueva propuesta con el contexto actual.'};
 return {current:true,reason:''};
}

function sourceText(label,value){
 const text=azureText(value)||'No registrado en la fuente',short=text.length>550;
 return `<section class="context-text"><h3>${e(label)}</h3><p class="read-text">${e(short?text.slice(0,550)+'…':text)}</p>${short?`<details><summary>Leer contenido completo</summary><p class="read-text">${e(text)}</p></details>`:''}</section>`;
}
function attachmentStatus(a){return a.status==='extracted'?'Texto extraído · revisar límites':a.status==='metadata-only'?'Contenido no leído · solo metadatos':a.status==='partial'?'Lectura parcial · revisar límites':'Contenido no leído · extracción fallida o no compatible';}
function comments(item){const c=item.comments||{},items=array(c.items);return `<details class="context-resource"><summary>Comentarios de Azure · ${items.length} leídos${c.status==='partial'?' · lectura parcial':''}</summary>${items.map(comment=>`<article class="source"><small>Comentario #${e(comment.id)}${comment.version?' · v'+e(comment.version):''}</small><p class="read-text">${e(azureText(comment.text))}</p></article>`).join('')||'<p class="hint">No hay comentarios leídos en este snapshot.</p>'}${c.status&&c.status!=='complete'?`<p class="hint">Estado informado: ${e(c.status==='partial'?'Lectura parcial':c.status)}</p>`:''}</details>`;}
function attachments(item,source){return array(item.attachments).map((a,index)=>{
 const info=attachmentPresentation(source.snapshot,item,a),attrs=`data-source-id="${e(source.id)}" data-item-id="${e(item.id)}" data-attachment-index="${index}" data-focus-key="azure:${e(source.id)}:${e(item.id)}:${index}"`;
 return `<article class="attachment-card"><strong>${e(info.name)}</strong><small>${e(info.format)} · Origen #${e(item.id)}</small><small>Lectura IA: ${e(attachmentStatus(a))}</small>${a.warning?`<p class="hint">${e(a.warning)}</p>`:''}${!info.preview?'<p class="hint">Sin vista previa en V4. Puedes descargar el original.</p>':''}${!info.available?'<p class="hint">Original no disponible en este snapshot.</p>':''}<div class="button-row attachment-actions">${info.available&&info.preview?`<button type="button" class="button small" data-attachment-action="preview" ${attrs}>Ver archivo</button>`:''}${info.available?`<button type="button" class="button small" data-attachment-action="download" ${attrs}>Descargar original</button>`:''}${info.origin?`<a class="button small" href="${e(info.origin)}" target="_blank" rel="noopener noreferrer">Abrir origen en Azure ↗</a>`:''}${a.status==='extracted'&&typeof a.text==='string'?`<button type="button" class="button small" data-attachment-action="extracted" ${attrs}>Ver texto extraído</button>`:''}</div>${a.status==='extracted'&&typeof a.text==='string'?`<details><summary>Revisar texto extraído del snapshot</summary><pre class="attachment-extracted-text">${e(a.text)}</pre></details>`:''}</article>`;
 }).join('');}

export function renderAzureAttachments(c){
 const {source}=documentaryContext(c),snapshot=source?.snapshot;
 const items=snapshot?[snapshot.root,...array(snapshot.children).filter(item=>item.fields)].filter(Boolean):[];
 const rows=items.flatMap(item=>array(item.attachments).map((attachment,index)=>{
  const info=attachmentPresentation(snapshot,item,attachment),extracted=attachment.status==='extracted'&&typeof attachment.text==='string',action=info.available?(info.preview?'preview':'download'):extracted?'extracted':null;
  const attrs=`data-source-id="${e(source.id)}" data-item-id="${e(item.id)}" data-attachment-index="${index}" data-focus-key="azure:${e(source.id)}:${e(item.id)}:${index}"`;
  return `<li class="context-azure-row" data-azure-attachment><span><strong>${e(info.name)}</strong><small>${e(info.format)} · #${e(item.id)}</small></span><button type="button" class="button small" ${action?`data-attachment-action="${action}" ${attrs}`:'disabled'} aria-label="Abrir ${e(info.name)}${action==='download'?' · descargar original':''}">Abrir</button></li>`;
 }));
 return `<section class="context-azure-section"><h3>Adjuntos de Azure · ${rows.length}</h3>${rows.length?`<ul class="context-azure-list" data-azure-attachments tabindex="0" aria-label="Adjuntos de Azure; lista desplazable">${rows.join('')}</ul>`:'<p class="hint">No hay adjuntos de Azure en este requerimiento.</p>'}</section>`;
}
export function renderSourceContext(c,{includeAttachments=true,includeWorkspace=false}={}){
 const {source}=documentaryContext(c),workspace=includeWorkspace?'<div data-context-workspace></div>':'';
 if(!source)return `<section class="panel"><p class="eyebrow">PUNTO DE PARTIDA</p><h2>Una idea que el equipo puede definir</h2><p>Este requerimiento se creó manualmente. Empieza con la necesidad, el alcance y las condiciones que permiten comprobar el resultado.</p><div class="callout">No hay una fuente importada de Azure. Revisa los archivos y enlaces del requerimiento en Preparar contexto.</div></section>${workspace}`;
 const s=source.snapshot,r=s.root||{},f=r.fields||{},children=array(s.children),read=children.filter(x=>x.fields),items=[r,...read],link=canonicalSourceUrl(s),assigned=f['System.AssignedTo'];
 const totalAttachments=items.reduce((n,x)=>n+array(x.attachments).length,0),totalComments=items.reduce((n,x)=>n+array(x.comments?.items).length,0);
 return `<section class="panel context-source"><div class="panel-title"><div><p class="eyebrow">EL CONTEXTO, ANTES DEL ACUERDO</p><h2>Qué recibimos de Azure</h2></div><span class="badge">Solo lectura</span></div><h3 class="context-source-title">${e(f['System.Title']||`Requerimiento #${r.id}`)}</h3><p class="hint">#${e(r.id)} · ${e(f['System.WorkItemType']||'Tipo no informado')} · ${e(f['System.State']||'Estado no informado')} · revisión ${e(r.rev||source.version||'—')}</p>${link?`<a class="source-link" href="${e(link)}" target="_blank" rel="noopener noreferrer">Abrir requerimiento en Azure ↗</a>`:'<p class="hint">Enlace humano no disponible en la fuente validada.</p>'}${sourceText('Descripción original',f['System.Description'])}${sourceText('Criterios originales',f['Microsoft.VSTS.Common.AcceptanceCriteria'])}<div class="context-facts"><div><small>LECTURA REGISTRADA</small><span>${e(date(source.retrievedAt||s.fetchedAt))}</span></div>${assigned?`<div><small>ASIGNADO EN AZURE</small><span>${e(typeof assigned==='string'?assigned:assigned.displayName||'Sin nombre')}</span></div>`:''}<div><small>RECURSOS DEL SNAPSHOT</small><span>${read.length}/${children.length} hijos leídos · ${totalComments} comentarios · ${totalAttachments} adjuntos</span></div></div><p class="hint">Vista de la fuente conservada, sin análisis IA. Leer o navegar no modifica Azure ni acepta el alcance.</p></section>${workspace}
 <section class="panel"><div class="panel-title"><h2>Recursos y límites de lectura</h2></div>${comments(r)}<details class="context-resource"><summary>Requerimientos hijos · ${read.length} de ${children.length} leídos</summary>${children.map(child=>`<article class="source"><strong>#${e(child.id)} · ${e(child.fields?.['System.Title']||'Lectura no disponible')}</strong>${child.fields?`${sourceText('Descripción',child.fields['System.Description'])}${sourceText('Criterios',child.fields['Microsoft.VSTS.Common.AcceptanceCriteria'])}${comments(child)}`:'<p class="hint">Lectura fallida o no disponible. No se presume contenido.</p>'}</article>`).join('')||'<p class="hint">No hay hijos inventariados.</p>'}</details>${includeAttachments?`<h3>Adjuntos · ${totalAttachments}</h3><div class="attachment-grid">${items.map(item=>attachments(item,source)).join('')||'<p class="hint">No hay adjuntos inventariados.</p>'}</div>`: ''}${array(s.warnings).length?`<div class="callout warning"><strong>Límites informados</strong><ul>${s.warnings.map(w=>`<li>${e(typeof w==='string'?w:w.message||w.code||'Límite registrado')}</li>`).join('')}</ul></div>`:''}<p class="hint">Ver un archivo no cambia su estado de lectura por Hermes. Solo el texto extraído está disponible como contexto; el original se consulta al abrirlo o descargarlo.</p><details class="context-resource"><summary>Evidencia original del snapshot</summary><pre>${e(JSON.stringify(s,null,2))}</pre></details></section>`;
}

function cited(value){const item=typeof value==='string'?{text:value}:value||{};return `<p class="read-text">${e(item.text||'Sin contenido')}<small class="citation">${array(item.sourceRefs).length?'Fuentes: '+e(item.sourceRefs.map(refLabel).join(' · ')):'Sin referencia adicional'}</small></p>`;}
function group(label,items){return `<section class="summary-group"><h3>${e(label)}</h3>${array(items).length?items.map(cited).join(''):'<p class="hint">No registrado en la propuesta. Confirma con la fuente y el equipo.</p>'}</section>`;}

export function renderProposalSummary(proposal,c){
 const out=proposal.output||{},source=array(c.sourceSnapshots).find(s=>s.sourceHash===proposal.sourceHash),snapshot=source?.snapshot;
 let result=proposal.purpose==='summary'?group('Qué necesita el negocio',out.businessNeed?[out.businessNeed]:[])+group('Alcance propuesto',out.scope):group('Contexto propuesto',out.context?[out.context]:[])+group('Restricciones',out.constraints?[out.constraints]:[]);
 result+=group('Criterios propuestos',out.criteria)+group('Ambigüedades',out.ambiguities)+group('Preguntas pendientes',out.questions);
 if(out.limitations)result+=group('Límites de la propuesta',array(out.limitations).length?out.limitations:[out.limitations]);
 if(snapshot){const items=[snapshot.root,...array(snapshot.children).filter(x=>x.fields)].filter(Boolean),cards=items.flatMap(item=>array(item.attachments).map((a,i)=>{
  const ref=`AZ-${item.id}-r${item.rev}:attachment-${i}`,analysis=a.status==='extracted'?array(out.attachments).find(x=>x.sourceRef===ref):null;
  return `<article class="attachment-card"><strong>${e(a.name||'Adjunto')}</strong><small>${e(attachmentStatus(a))}</small>${analysis?`<p><strong>Aporte propuesto:</strong> ${e(analysis.contribution)}</p><p><strong>Uso sugerido:</strong> ${e(analysis.usage)}</p><p><strong>Limitaciones:</strong> ${e(analysis.limitations)}</p><small class="citation">Fuente: ${e(ref)}</small>`:'<p class="hint">Aporte no verificado. Revisión humana antes de usar como evidencia.</p>'}</article>`;
 }));if(cards.length)result+=`<details class="context-resource"><summary>Aporte de adjuntos y sus límites</summary><div class="attachment-grid">${cards.join('')}</div></details>`;}
 return `<div class="summary-groups">${result}</div><p class="hint">Las citas indican procedencia. La propuesta requiere revisión humana y no constituye aceptación funcional.</p>`;
}

export function renderDocumentaryHistory(c){
 const selected=documentaryContext(c),seeds=array(c.seedVersions),summaries=array(c.proposals).filter(p=>p.purpose==='summary');
 return `<details class="context-resource"><summary>Versiones de resúmenes y guía · ${seeds.length+summaries.length}</summary>${summaries.slice().reverse().map(s=>`<article class="source"><strong>Resumen v${e(s.version||s.revision||'—')}</strong><small>${e(date(s.at||s.createdAt))} · ${s.id===selected.summary?.id?'Último de la fuente actual':'Histórico'}</small><p class="read-text">${e(s.output?.businessNeed?.text||'Sin necesidad registrada')}</p></article>`).join('')}${seeds.slice().reverse().map(s=>`<article class="source"><strong>Guía v${e(s.version)}</strong><small>${e(date(s.at))} · ${s.sourceHash===selected.source?.sourceHash?'Fuente actual':'Otra versión de fuente'} · ${e(s.actor||'Autor no informado')}</small><p class="read-text">${e(s.text)}</p></article>`).join('')||'<p class="hint">No hay guías guardadas.</p>'}</details>`;
}

// Delivery is a read-only projection of the saved functional. Template examples,
// unincorporated proposals and uncaptured technical fields never become case data.
const deliveryText=value=>typeof value==='string'?value.trim():'';
const deliveryPending=text=>`<p class="delivery-pending">${e(text||'Pendiente de definir')}</p>`;
function deliveryPerson(view,id){
 if(!id)return 'No registrado';
 const person=array(view.identities).find(item=>item.id===id);
 return deliveryText(person?.name)||`Identidad: ${id}`;
}
function deliveryLink(value){
 try{
  const url=new URL(value);
  if(['https:','http:'].includes(url.protocol))return `<a href="${e(url.href)}" target="_blank" rel="noopener noreferrer">${e(value)}</a>`;
 }catch{}
 return e(value);
}
function deliveryList(c,key,{links=false}={}){
 const values=array(c.functional?.[key]).filter(value=>deliveryText(value));
 if(values.length)return `<ul>${values.map(value=>`<li class="read-text">${links?deliveryLink(value):e(value)}</li>`).join('')}</ul>`;
 const declaration=c.sectionDeclarations?.[key];
 return declaration?.status==='not-applicable'?deliveryPending(`No aplica: ${declaration.rationale||'Sin fundamento registrado'}`):deliveryPending();
}
function deliveryTable(label,headers,rows,className=''){
 return `<div class="delivery-table-wrap" role="region" aria-label="${e(label)}" tabindex="0"><table class="delivery-table ${className}"><thead><tr>${headers.map(header=>`<th scope="col">${e(header)}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`;
}
const deliveryRow=cells=>`<tr>${cells.map(cell=>`<td>${cell}</td>`).join('')}</tr>`;
function deliveryAcceptance(view){
 const c=view.case,decisions=array(c.functionalDecisions),hash=deliveryText(view.functionalHash),approver=c.assignments?.functionalApproverId;
 const decision=decisions.findLast(item=>hash&&approver&&item.functionalVersion===c.functionalVersion&&item.functionalHash===hash&&item.actor===approver);
 const accepted=c.workflowState==='accepted'&&decision?.decision==='accept'&&Array.isArray(view.blockers)&&view.blockers.length===0&&Array.isArray(view.reviewBlockers)&&view.reviewBlockers.length===0;
 return {accepted,decision,previous:decisions.findLast(item=>item.decision==='accept')};
}
function deliveryVersions(view){
 const c=view.case,versions=new Set([c.functionalVersion]),audit=array(c.audit);
 for(const item of [...array(c.history),...audit])if(Number.isSafeInteger(item.functionalVersion))versions.add(item.functionalVersion);
 const descriptions={create:'Creación del requerimiento',functional:'Actualización de la ficha funcional',assignments:'Actualización de asignaciones',answer:'Actualización de respuesta',
  'source-import':'Actualización de fuentes','functional-decision':'Decisión funcional registrada','criterion-decision':'Revisión de criterio registrada'};
 const rows=[...versions].filter(Number.isSafeInteger).sort((a,b)=>b-a).map(version=>{
  // A historical snapshot's actor/at archived that version when the next one
  // was created. Only an event tied to this version supplies its date/actor.
  const events=audit.filter(item=>item.functionalVersion===version).slice().sort((a,b)=>(a.revision??Infinity)-(b.revision??Infinity));
  const event=events[0]||(version===0&&c.createdAt?{type:'create',actor:c.createdBy,at:c.createdAt}:null);
  const description=event?(descriptions[event.type]||`Evento registrado: ${event.type||'Sin tipo'}`):'Versión conservada; cambio sin registro';
  return deliveryRow([`${e(version)}${version===c.functionalVersion?' · Actual':''}`,e(event?.at?date(event.at):'Sin registro'),e(event?.actor?deliveryPerson(view,event.actor):'Sin registro'),e(description)]);
 });
 return deliveryTable('Control de versiones',['Versión','Fecha','Realizado por','Resumen del cambio registrado'],rows,'delivery-version-table');
}
function deliveryScenarios(c){
 const scenarios=array(c.functional?.scenarios);
 if(!scenarios.length)return deliveryPending('No hay escenarios registrados.');
 return scenarios.map(scenario=>`<article class="delivery-scenario"><h4>${e(scenario.id)} · Criterio ${e(scenario.criterionId)}</h4><p class="hint">${scenario.status==='planned'?'Planificado · ejecución no registrada':e(scenario.status||'Estado no registrado')}</p><p class="read-text"><strong>Precondiciones:</strong> ${e(scenario.preconditions||'Pendiente de definir')}</p><ol>${array(scenario.steps).map(step=>`<li class="read-text">${e(step)}</li>`).join('')}</ol><p class="read-text"><strong>Resultado esperado:</strong> ${e(scenario.expectedResult||'Pendiente de definir')}</p><p class="read-text"><strong>Datos de prueba:</strong> ${e(scenario.testData||'Pendiente de definir')}</p></article>`).join('');
}
function deliveryQuestions(view){
 const questions=array(view.case.functional?.questions);
 if(!questions.length)return deliveryPending('No hay preguntas registradas.');
 return questions.map(question=>`<article class="delivery-question"><h4>${e(question.id)} · ${e(question.text)}</h4><p class="hint">${question.blocking?'Bloqueante':'No bloqueante'} · Responsable: ${e(deliveryPerson(view,question.ownerId))}</p><p class="read-text"><strong>Respuesta guardada:</strong> ${e(question.answer||'Pendiente de responder')}</p><p class="read-text"><strong>Fundamento:</strong> ${e(question.rationale||'Pendiente de definir')}</p></article>`).join('');
}
function deliverySources(c){
 const sources=array(c.sourceSnapshots);
 if(!sources.length)return deliveryPending('No hay fuentes importadas registradas.');
 return `<ul>${sources.map(source=>{
  const snapshot=source.snapshot,root=snapshot?.root,link=snapshot?canonicalSourceUrl(snapshot):'',title=source.title||root?.fields?.['System.Title']||'Fuente guardada';
  return `<li class="read-text"><strong>${e(source.id)}</strong> · ${e(title)}<br><small>Versión ${e(source.version??'Sin registro')} · ${e(source.status||'Snapshot de origen')}${root?.id?` · Azure #${e(root.id)}`:''}${source.retrievedAt?` · Lectura: ${e(date(source.retrievedAt))}`:''}</small>${link?`<br>${deliveryLink(link)}`:''}</li>`;
 }).join('')}</ul>`;
}

export function renderDeliveryDocument(view){
 const c=view.case,f=c.functional||{},source=documentaryContext(c).source,snapshot=source?.snapshot,root=snapshot?.root;
 const projectName=deliveryText(root?.fields?.['System.TeamProject']),projectReference=deliveryText(snapshot?.project);
 const project=projectName?`Proyecto de origen: ${projectName}`:projectReference?`Referencia de proyecto: ${projectReference}`:'Proyecto de origen: No registrado en V4';
 const acceptance=deliveryAcceptance(view),assignments=c.assignments||{},criteria=array(f.criteria),steps=array(f.processSteps).filter(value=>deliveryText(value));
 const identity=deliveryTable('Identificación del requerimiento',['ID','Rol (dentro de la aplicación)','Épica / iniciativa','Nombre'],[deliveryRow([
  `${root?.id?`<strong>Azure #${e(root.id)}</strong><br>`:''}<span>Caso V4: ${e(c.id)}</span>`,deliveryList(c,'actors'),
  `<span class="read-text">${e(f.initiative||'No registrada')}</span>${deliveryText(f.initiative)?'<small class="hint">Iniciativa registrada; no confirma una épica de Azure.</small>':''}`,e(f.title||'Sin título')
 ]),`<tr><th colspan="4">Historia</th></tr><tr><td colspan="4" class="read-text">${e(f.need||'Pendiente de definir')}</td></tr>`],'delivery-identity-table');
 const criterionRows=criteria.map(criterion=>deliveryRow([e(criterion.id),`<p class="read-text">${e(criterion.text||'Pendiente de definir')}</p><p class="read-text"><strong>Resultado esperado:</strong> ${e(criterion.expectedOutcome||'Pendiente de definir')}</p>${array(criterion.sourceRefs).length?`<small>Referencias: ${e(criterion.sourceRefs.join(' · '))}</small>`:''}`]));
 const decisionEvidence=acceptance.accepted?`Aceptación registrada en V4 · ${date(acceptance.decision.at)}`:'Aceptación vigente pendiente';
 const raci=deliveryTable('Responsables y evidencia de aceptación',['Nombre','RACI','Fecha y firma'],[
  deliveryRow([e(deliveryPerson(view,assignments.functionalOwnerId)),'Responsable','Firma no registrada']),
  deliveryRow([e(deliveryPerson(view,assignments.functionalApproverId)),'Aprobador',`${e(decisionEvidence)}<br>Firma no registrada`]),
  deliveryRow(['No registrado','Consultado','Firma no registrada']),deliveryRow(['No registrado','Informado','Firma no registrada'])
 ],'delivery-raci-table');
 const previous=acceptance.previous&&!acceptance.accepted?`<p class="delivery-pending">Aceptación anterior — no vigente para esta versión. Versión ${e(acceptance.previous.functionalVersion)} · ${e(date(acceptance.previous.at))} · ${e(deliveryPerson(view,acceptance.previous.actor))}.</p>`:'';
 return `<article class="delivery-document print-document">
  <header class="delivery-document-header"><p class="eyebrow delivery-status">${acceptance.accepted?'VERSIÓN FUNCIONAL ACEPTADA':'BORRADOR — PENDIENTE DE ACEPTACIÓN'}</p><p class="delivery-meta">Cliente: No registrado en V4<br>${e(project)}</p><h2>${e(f.title||'Documento de requerimientos')}</h2><p class="hint">Documento de requerimientos · Versión funcional ${e(c.functionalVersion)}</p></header>
  <section class="delivery-section"><h3 class="delivery-section-title">I. Especificación funcional</h3>${identity}<h4>Criterios de aceptación</h4>${criterionRows.length?deliveryTable('Criterios de aceptación',['ID','Criterios de aceptación y resultado esperado'],criterionRows,'delivery-criteria-table'):deliveryPending('No hay criterios registrados.')}
   <h4>A. Diagrama de proceso de negocio</h4>${steps.length?`<p class="hint">Secuencia registrada del proceso.</p><ol class="delivery-process">${steps.map(step=>`<li class="read-text">${e(step)}</li>`).join('')}</ol>`:deliveryPending()}
   <h4>B. Dependencias y precondiciones</h4><h5>Dependencias</h5>${deliveryList(c,'dependencies')}<h5>Precondiciones</h5>${deliveryList(c,'preconditions')}
   <h4>C. Reglas de negocio</h4>${deliveryList(c,'businessRules')}<h4>D. Maquetas y prototipos</h4>${deliveryList(c,'wireframes',{links:true})}</section>
  <section class="delivery-section"><h3 class="delivery-section-title">II. Especificación técnica</h3><h4>A. Consideraciones de diseño de solución</h4>${deliveryPending('Pendiente de análisis técnico. V4 no captura todavía el diseño de solución.')}<h4>B. Descripción de la estructura de datos</h4>${deliveryTable('Estructura de datos',['Campo','Tipo','Obligatorio','Descripción','Tamaño','Observaciones'],['<tr><td colspan="6"><p class="delivery-pending">Pendiente de análisis técnico. No hay estructura de datos registrada en V4.</p></td></tr>'],'delivery-data-table')}</section>
  <section class="delivery-section"><h3 class="delivery-section-title">III. Control documental</h3><h4>A. Firmas de aceptación de diseño de requerimiento</h4><p class="hint">La evidencia corresponde a la aceptación funcional registrada en V4; el diseño técnico está pendiente.</p>${raci}${previous}<div class="delivery-history"><h4>B. Control de versiones</h4>${deliveryVersions(view)}</div></section>
  <section class="delivery-section delivery-annex"><h3 class="delivery-section-title">Anexos del requerimiento</h3><h4>Alcance incluido</h4>${deliveryList(c,'inScope')}<h4>Fuera de alcance</h4>${deliveryList(c,'outOfScope')}<h4>Escenarios de prueba</h4>${deliveryScenarios(c)}<h4>Preguntas y respuestas</h4>${deliveryQuestions(view)}<h4>Referencias guardadas</h4>${deliverySources(c)}</section>
 </article>`;
}
