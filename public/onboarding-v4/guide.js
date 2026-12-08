import {targetSelector,targetSelection} from './azure-target-ui.js';
// Guía «Tu siguiente paso» (historia work/stories/2026-12-02-onboarding-v4-guia-inicio.md).
// Reglas deterministas del servidor (/api/guide/*); el modelo de IA no decide ni ejecuta.
// Importar usa el endpoint existente /api/cases/import-azure con confirmación explícita.
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const HIDDEN_KEY='v4-guide-hidden';
const ICONS={areas:'◎',question:'!',criterion:'✓',decision:'⚖',owned:'◇',proposal:'✦'};

/** BR-04: solo confirmaciones explícitas y completas (mismo criterio que el servidor). */
export function isImportCommand(text){
 if(typeof text!=='string')return false;
 const value=text.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[.!¡]+/g,'').trim();
 return ['importar','importa','si'].includes(value);
}

export function createGuide({request,openCase,openAreas,createCase,getActor=()=>({})}){
 let state=null,expanded=false,results=[],busy=false;const log=[];let connections=[],selected={};
 const panel=()=>{let el=document.getElementById('guide-panel');if(!el){el=document.createElement('aside');el.id='guide-panel';el.className='guide-panel';el.hidden=true;el.setAttribute('role','complementary');el.setAttribute('aria-label','Tu siguiente paso');document.body.append(el);}return el;};
 const mountButton=()=>{
  const bar=document.querySelector('.topbar');if(!bar||bar.querySelector('[data-guide-open]'))return;
  const button=document.createElement('button');button.type='button';button.className='guide-button';button.dataset.guideOpen='';
  button.innerHTML='Mi siguiente paso <span class="guide-count" data-guide-count hidden></span>';bar.append(button);
 };
 const setCount=()=>{const el=document.querySelector('[data-guide-count]');if(!el)return;const total=state?.counts?.total||0;el.textContent=String(total);el.hidden=!total;};
 const say=(role,html)=>{log.push({role,html});if(log.length>30)log.shift();};
 const firstName=()=>String(state?.actor?.name||getActor().displayName||getActor().name||'').split(' ')[0];
 const suggestionCard=s=>`<div class="guide-suggestion ${s.type==='question'?'block':''}" data-guide-suggestion="${esc(s.type)}"><span class="guide-icon" aria-hidden="true">${ICONS[s.type]||'•'}</span><span class="guide-text"><b>${esc(s.text)}</b>${s.caseId?`<small>${esc(s.caseTitle)}</small>`:''}</span><button type="button" class="button small ${s.type==='question'?'primary':''}" data-guide-go data-case="${esc(s.caseId||'')}" data-guide-tab="${esc(s.tab||'')}" data-type="${esc(s.type)}">Ir</button></div>`;
 const ticketCard=item=>`<div class="guide-ticket" data-guide-ticket="${esc(item.id)}"><b>${esc(item.title)}</b><small>#${esc(item.id)} · ${esc(item.project)} · ${esc(item.target?.organization||'')}${item.existingCaseId?' · ya está en V4':''}</small><div class="button-row">${item.existingCaseId?`<button type="button" class="button small primary" data-guide-open-case="${esc(item.existingCaseId)}">Ya lo tienes: abrir</button>`:item.importAllowed?`<button type="button" class="button small primary" data-guide-import="${esc(item.id)}">${results.length>1?'Importar este':'Importar este requerimiento'}</button>`:'<span class="hint">Este ticket no está permitido para importar.</span>'}${results.length===1?'<button type="button" class="button small" data-guide="again">Buscar otro</button>':''}</div></div>`;
 const render=()=>{
  const el=panel();if(!state){el.innerHTML='<p class="hint" role="status">Preparando tu siguiente paso…</p>';return;}
  const visible=state.suggestions.slice(0,expanded?5:3),more=state.counts.total>3&&!expanded;
  const canAzure=state.canImport;
  el.innerHTML=`<div class="guide-head"><h2>Hola${firstName()?', '+esc(firstName()):''}</h2><button type="button" class="modal-close" data-guide="close" aria-label="Cerrar">×</button></div>
   <p class="hint">${state.idle?'No tienes pendientes. ¿Empezamos algo nuevo?':'Esto es lo que te toca ahora, en orden de prioridad.'}</p>
   <div class="guide-suggestions">${visible.map(suggestionCard).join('')}</div>
   ${more?`<button type="button" class="link-button" data-guide="more">Ver todos (${state.counts.total})</button>`:''}
   <div class="button-row guide-actions">${canAzure?'<button type="button" class="button small" data-guide="azure">Traer de Azure</button><button type="button" class="button small" data-guide="create">Crear requerimiento</button>':''}<button type="button" class="button small quiet" data-guide="hide">Ocultar por ahora</button></div>
   ${!canAzure&&state.idle?'<p class="callout warning">Para importar desde Azure necesitas permiso de edición. Pide apoyo a coordinación.</p>':''}
   ${canAzure&&(log.length||state.idle)?`<div class="guide-log" data-guide-log aria-live="polite">${log.map(m=>`<div class="guide-msg ${m.role}">${m.html}</div>`).join('')}${results.length?`<div class="guide-results">${results.map(ticketCard).join('')}</div>`:''}</div>
   <form class="guide-form" data-guide-form>${targetSelector(connections,selected,'data-guide-target')}<label class="screen-reader" for="guide-input">Número o link del ticket</label><input id="guide-input" data-guide-input autocomplete="off" placeholder="Número o link del ticket, o «importar»" ${busy?'disabled':''}><button class="button small primary" ${busy?'disabled':''}>Enviar</button></form>`:''}`;
 };
 const startAzure=()=>{if(!log.length)say('bot','¿Traemos un requerimiento de Azure? Escribe el <b>número del ticket</b> o pega su <b>link</b>.');render();panel().querySelector('[data-guide-input]')?.focus();};
 const load=async()=>{try{state=await request('/guide/state');}catch(err){state={suggestions:[],counts:{total:0},idle:true,canImport:false,error:err.message};}setCount();if(state.idle&&state.canImport&&!log.length)say('bot','¿Traemos un requerimiento de Azure? Escribe el <b>número del ticket</b> o pega su <b>link</b>.');render();};
 const open=async()=>{panel().hidden=false;try{connections=(await request('/azure/connections')).connections||[];}catch{}await load();};
 const close=()=>{panel().hidden=true;};
 const lookup=async text=>{
  selected=targetSelection(panel().querySelector('[data-guide-target]')?.value);say('me',esc(text));results=[];busy=true;render();
  try{
   const found=await request('/guide/azure/lookup',{method:'POST',body:{input:text,...selected}});
   results=found.items||[];
   if(!results.length)say('bot','No encontré ese ticket en el proyecto permitido. Revisa el número.');
   else if(results.length===1)say('bot',results[0].existingCaseId?'Ese requerimiento ya está en V4:':'Encontré este requerimiento. Pulsa «Importar» o escribe <b>importar</b>.');
   else say('bot',`Encontré ${results.length} requerimientos. Elige cuál importar.`);
  }catch(err){say('bot',esc(err.message)+(err.status===503?' <button type="button" class="button small" data-guide="create">Crear requerimiento</button>':''));}
  finally{busy=false;render();panel().querySelector('[data-guide-input]')?.focus();}
 };
 const importTicket=async id=>{
  const item=results.find(r=>String(r.id)===String(id));if(!item)return;
  busy=true;say('bot',`Importando #${esc(item.id)}…`);render();
  try{
   const view=await request('/cases/import-azure',{method:'POST',body:{clientRequestId:crypto.randomUUID(),workItemId:Number(item.id),...(item.target?{connectionId:item.target.connectionId,project:item.target.project}:{})}});
   results=[];
   const next=view.nextActions?.[0]||'Revisa el Contexto y completa la ficha funcional.';
   say('bot',`Listo: importé <b>#${esc(item.id)} · ${esc(item.title)}</b> y abrí su expediente.`);
   say('bot',`<b>Siguiente paso:</b> ${esc(next)}`);
   busy=false;render();
   await openCase(view.case.id,'context');
  }catch(err){busy=false;say('bot',esc(err.message));render();}
 };
 const submit=async text=>{
  const value=String(text||'').trim();if(!value||busy)return;
  if(isImportCommand(value)){
   say('me',esc(value));
   const importable=results.filter(r=>!r.existingCaseId&&r.importAllowed);
   if(results.length===1&&importable.length===1)return importTicket(importable[0].id);
   say('bot',results.length>1?'¿Cuál? Elige uno de la lista.':results.length===1?'Ese requerimiento ya está en V4 o no se puede importar.':'Primero dime el número o el link del ticket.');render();return;
  }
  await lookup(value);
 };
 document.addEventListener('click',event=>{
  const el=event.target.closest('[data-guide-open],[data-guide],[data-guide-go],[data-guide-import],[data-guide-open-case]');if(!el)return;
  if(el.hasAttribute('data-guide-open')){void open();return;}
  if(el.hasAttribute('data-guide-go')){const type=el.dataset.type;if(type==='areas'){openAreas?.();return;}void openCase(el.dataset.case,el.dataset.guideTab||'context');return;}
  if(el.hasAttribute('data-guide-import')){void importTicket(el.dataset.guideImport);return;}
  if(el.hasAttribute('data-guide-open-case')){void openCase(el.dataset.guideOpenCase,'context');return;}
  const action=el.dataset.guide;
  if(action==='close')close();
  else if(action==='hide'){try{sessionStorage.setItem(HIDDEN_KEY,'1');}catch{}close();}
  else if(action==='more'){expanded=true;render();}
  else if(action==='azure')startAzure();
  else if(action==='again'){results=[];say('bot','Escribe otro número o link.');render();panel().querySelector('[data-guide-input]')?.focus();}
  else if(action==='create'){createCase?.();}
 });
 document.addEventListener('submit',event=>{if(!event.target.matches('[data-guide-form]'))return;event.preventDefault();const input=event.target.querySelector('[data-guide-input]');const text=input.value;input.value='';void submit(text);});
 document.addEventListener('keydown',event=>{if(event.key==='Escape'&&!panel().hidden&&panel().contains(document.activeElement)&&!document.querySelector('dialog[open]')){close();document.querySelector('[data-guide-open]')?.focus();}});
 /** Se abre al iniciar sesión salvo que la persona la haya ocultado en esta sesión del navegador. */
 const start=async({autoOpen=true}={})=>{
  mountButton();
  let hidden=false;try{hidden=sessionStorage.getItem(HIDDEN_KEY)==='1';}catch{}
  if(hidden||!autoOpen){try{state=await request('/guide/state');setCount();}catch{}return;}
  await open();
 };
 return {start,open,close,refresh:load};
}
