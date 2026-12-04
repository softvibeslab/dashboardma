/** Página de invitado (feature 2026-12-04-guest-access-external-people). El token viaja en el
 * fragmento (#) — nunca llega al servidor en la URL — y se canjea una vez por una cookie HttpOnly. */
const base=document.body.dataset.base||'/dashboard/onboarding-v4';
const $=id=>document.getElementById(id);
const escapeHtml=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const statusLabels={pendiente:'Pendiente','borrador-enviado':'Borrador enviado',confirmada:'Confirmada por el equipo'};
let view=null,busy=false;
const status=(message,error=false)=>{$('guestStatus').textContent=message;$('guestStatus').classList.toggle('error',error);};
async function api(route,body){
 let response;
 try{response=await fetch(base+'/api/guest'+route,{credentials:'same-origin',signal:AbortSignal.timeout(15000),...(body?{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)}:{})});}
 catch{throw Object.assign(Error('No se pudo conectar. Revisa tu conexión e inténtalo de nuevo.'),{network:true});}
 let payload={};try{payload=await response.json();}catch{}
 if(!response.ok)throw Object.assign(Error(payload.error?.message||'No se pudo completar la operación.'),{status:response.status});
 return payload;
}
function invalid(){$('guestInvalid').hidden=false;$('guestWorkspace').hidden=true;$('guestIdentity').textContent='';status('');}
function render(){
 $('guestIdentity').textContent=`Invitado · ${view.actor.name} · acceso vence ${new Intl.DateTimeFormat('es',{dateStyle:'medium'}).format(new Date(view.actor.expiresAt))}`;
 $('guestCases').innerHTML=view.cases.map(c=>`<section class="panel guest-case"><h2>${escapeHtml(c.title)}</h2>${c.initiative?`<p class="hint">${escapeHtml(c.initiative)}</p>`:''}${c.questions.map(q=>`<article class="question" data-guest-question="${escapeHtml(q.id)}"><div class="question-meta"><span class="badge">${escapeHtml(q.areaName||'Sin área')}</span><span class="badge">${escapeHtml(statusLabels[q.status]||q.status)}</span>${q.blocking?'<span class="badge blocked">Bloqueante</span>':''}</div><h3>${escapeHtml(q.text)}</h3>${q.reason?`<p class="hint">${escapeHtml(q.reason)}</p>`:''}${q.status==='confirmada'?'<p class="hint">El equipo ya confirmó esta respuesta. Gracias por tu aporte.</p>':`<form data-guest-form="${escapeHtml(q.id)}" data-case="${escapeHtml(c.id)}"><label class="field">Tu respuesta<textarea name="answer" rows="3" maxlength="20000" required placeholder="Escribe tu respuesta…">${escapeHtml(q.myDraft?.answer||'')}</textarea></label><label class="field">Fundamento (opcional)<textarea name="rationale" rows="2" maxlength="20000" placeholder="Fuente o contexto de tu respuesta">${escapeHtml(q.myDraft?.rationale||'')}</textarea></label><div class="button-row"><button class="button primary small" ${busy?'disabled':''}>Guardar borrador</button></div><p class="hint">Tu respuesta queda como borrador atribuido a tu nombre; el equipo interno la confirma.</p></form>`}</article>`).join('')}</section>`).join('')||'<section class="panel"><p class="hint">No tienes preguntas asignadas por ahora. Avisa a tu contacto del equipo.</p></section>';
 $('guestWorkspace').hidden=false;$('guestInvalid').hidden=true;
}
async function load(){view=await api('/view');render();status('');}
async function init(){
 const token=location.hash.slice(1);
 if(token){
  history.replaceState(null,'',location.pathname+location.search);
  try{await api('/session',{token});}catch(e){return e.network?status(e.message,true):invalid();}
 }
 try{await load();}catch(e){return e.network?status(e.message,true):invalid();}
}
document.addEventListener('submit',async event=>{
 const form=event.target.closest('[data-guest-form]');if(!form)return;event.preventDefault();
 if(busy)return;busy=true;status('Guardando borrador…');
 try{
  await api('/questions/draft',{caseId:form.dataset.case,questionId:form.dataset.guestForm,answer:form.elements.answer.value,rationale:form.elements.rationale.value,clientRequestId:crypto.randomUUID()});
  await load();
  status('Borrador guardado. El equipo interno lo revisará y confirmará.');
 }catch(e){
  if(e.status===401){invalid();}else status(e.message,true);
 }finally{
  busy=false;
  // load() re-renderiza con busy aún en true; re-habilitar aquí evita dejar los botones
  // muertos sin re-render completo (que borraría texto no guardado si el guardado falló).
  for(const button of document.querySelectorAll('[data-guest-form] button'))button.disabled=false;
 }
});
init();
