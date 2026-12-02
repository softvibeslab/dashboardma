// Pestaña «Reporte» y PDF por audiencia (historia work/stories/2026-12-02-onboarding-v4-descubrimiento-antes-de-azure.md).
// CP2 REQ-006, REQ-007 · BR-09: solo datos del expediente; lo que falta se indica «Sin información».
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const array=value=>Array.isArray(value)?value:[];

export const AUDIENCES=[['executive','Ejecutivos'],['commercial','Comercial'],['technical','Técnico'],['full','Completo']];
const EMPTY='<p class="hint">Sin información</p>';
const list=items=>items.length?`<ul>${items.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:EMPTY;
const section=(id,audience,title,body)=>`<section class="panel report-section" data-report-section="${id}" data-audience="${audience}"><h2>${esc(title)}</h2>${body}</section>`;

function currentApproval(c){return array(c.functionalDecisions).findLast(d=>d.functionalVersion===c.functionalVersion&&d.actor===c.assignments?.functionalApproverId);}
function criterionState(c,criterion){const r=array(c.criterionReviews).findLast(x=>x.criterionId===criterion.id&&x.criterionVersion===criterion.criterionVersion);return r?.decision==='accept'?'Aceptado':r?.decision==='return'?'Devuelto':'Pendiente';}

/** Indicadores calculados del expediente (AC-03). */
export function reportMetrics(c){
 const f=c.functional||{},criteria=array(f.criteria);
 return {blocking:array(f.questions).filter(q=>q.blocking&&!String(q.answer||'').trim()).length,
  criteriaAccepted:criteria.filter(x=>criterionState(c,x)==='Aceptado').length,criteria:criteria.length,
  scenarios:array(f.scenarios).length,sources:array(c.sourceSnapshots).length};
}

export function renderReport(view,{personName=id=>id||'—',date=value=>value||'—',artifacts=null,audience='full',passToAzure='',now=new Date()}={}){
 const c=view.case,f=c.functional||{},m=reportMetrics(c),approval=currentApproval(c),accepted=c.workflowState==='accepted'&&approval?.decision==='accept';
 const approvalBody=accepted?`<p><strong>Aprobado por ${esc(personName(approval.actor))}</strong> · ${esc(date(approval.at))}</p>${approval.reason?`<blockquote>«${esc(approval.reason)}»</blockquote>`:''}`:`<p>Pendiente de aprobación${approval?.decision==='return'?` · devuelto: ${esc(approval.reason||'')}`:''}.</p>`;
 const blocking=array(f.questions).filter(q=>q.blocking&&!String(q.answer||'').trim()).map(q=>`${q.id} · ${q.text}`);
 const commercial=`${f.initiative?`<p><strong>Iniciativa:</strong> ${esc(f.initiative)}</p>`:''}<h3>Incluye</h3>${list(array(f.inScope))}<h3>Fuera de alcance</h3>${list(array(f.outOfScope))}<h3>Personas</h3>${list(array(f.actors))}<h3>Preguntas abiertas</h3>${list(array(f.questions).filter(q=>!String(q.answer||'').trim()).map(q=>q.text))}`;
 const criteria=array(f.criteria).length?`<ol>${array(f.criteria).map(x=>`<li><strong>${esc(x.id)}</strong> · ${esc(x.text)} <span class="hint">Esperado: ${esc(x.expectedOutcome)} · ${esc(criterionState(c,x))}</span></li>`).join('')}</ol>`:EMPTY;
 const scenarios=array(f.scenarios).length?`<ol>${array(f.scenarios).map(x=>`<li><strong>${esc(x.id)}</strong> (${esc(x.criterionId)}) · ${esc(x.expectedResult)}</li>`).join('')}</ol>`:EMPTY;
 const sources=list(array(c.sourceSnapshots).map(s=>s.kind==='azure'?`Azure #${s.snapshot?.root?.id} · versión ${s.version}${s.origin==='discovery-link'?' · vinculado desde Descubrimiento':''}`:`${s.kind} · ${s.id}`));
 const checkpoints=artifacts===null?'<p class="hint" role="status">Cargando artefactos…</p>':list(array(artifacts?.checkpoints).map(cp=>`${cp.title||cp.id||'Checkpoint'} · ${cp.status||'pendiente'}`));
 const metric=(id,label,value)=>`<div class="stat" data-report-metric="${id}"><div><small>${esc(label)}</small><b>${esc(value)}</b></div></div>`;
 return `<div class="report" data-report><div class="panel no-print report-toolbar"><label for="report-audience">Audiencia del PDF</label><select id="report-audience" data-report-audience>${AUDIENCES.map(([id,label])=>`<option value="${id}" ${id===audience?'selected':''}>${esc(label)}</option>`).join('')}</select><button type="button" class="button primary" data-action="report-print">⤓ PDF</button><span class="hint">Se abre la impresión del navegador; elige «Guardar como PDF».</span></div>${passToAzure}<div class="stats report-metrics">${metric('blocking','Preguntas bloqueantes abiertas',m.blocking)}${metric('criteria','Criterios aceptados',`${m.criteriaAccepted} de ${m.criteria}`)}${metric('scenarios','Escenarios',m.scenarios)}${metric('sources','Fuentes',m.sources)}</div>${section('approval','executive commercial technical','Estado y aprobación',`<p>${esc({draft:'En preparación','in-review':'En revisión',returned:'Con observaciones',accepted:'Aceptada'}[c.workflowState]||c.workflowState)} · Funcional v${esc(c.functionalVersion)}</p>${approvalBody}`)}${section('need','executive commercial technical','Necesidad',f.need?`<p>${esc(f.need)}</p>`:EMPTY)}${section('blocking','executive commercial','Preguntas bloqueantes abiertas',list(blocking))}${section('commercial','commercial','Alcance',commercial)}${section('criteria','technical','Criterios de aceptación',criteria)}${section('scenarios','technical','Escenarios',scenarios)}${section('sources','technical','Fuentes',sources)}${section('artifacts','technical','Artefactos de Ecosistema',checkpoints)}<p class="report-footer" data-report-footer>${esc(f.title||'Sin título')} · Funcional v${esc(c.functionalVersion)} · ${esc(date(now.toISOString()))}</p></div>`;
}

/** REQ-007: la audiencia se aplica con una clase en <body> durante la impresión. */
export function printReport(audience){
 const body=document.body,value=AUDIENCES.some(([id])=>id===audience)?audience:'full';
 body.dataset.printAudience=value;
 const clear=()=>{delete body.dataset.printAudience;window.removeEventListener('afterprint',clear);};
 window.addEventListener('afterprint',clear);
 window.print();
}
