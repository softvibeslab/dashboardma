import {organizationSelector,organizationSelection} from './azure-target-ui.js';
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
   <form class="guide-form" data-guide-form>${organizationSelector(connections,selected,'data-guide-target')}<label class="screen-reader" for="guide-input">Número o link del ticket</label><input id="guide-input" data-guide-input autocomplete="off" placeholder="Número o link del ticket, o «importar»" ${busy?'disabled':''}><button class="button small primary" ${busy?'disabled':''}>Enviar</button></form>`:''}`;
 };
 const startAzure=()=>{if(!log.length)say('bot','¿Traemos un requerimiento de Azure? Escribe el <b>número del ticket</b> o pega su <b>link</b>.');render();panel().querySelector('[data-guide-input]')?.focus();};
 const load=async()=>{try{state=await request('/guide/state');}catch(err){state={suggestions:[],counts:{total:0},idle:true,canImport:false,error:err.message};}setCount();if(state.idle&&state.canImport&&!log.length)say('bot','¿Traemos un requerimiento de Azure? Escribe el <b>número del ticket</b> o pega su <b>link</b>.');render();};
 const open=async()=>{panel().hidden=false;try{connections=(await request('/azure/connections')).connections||[];}catch{}await load();};
 const close=()=>{panel().hidden=true;};
 const lookup=async text=>{
  selected=organizationSelection(panel().querySelector('[data-guide-target]')?.value);say('me',esc(text));results=[];busy=true;render();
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

/**
 * Presentation of the current case, not an alternative business workflow.
 * The host supplies guarded navigation/read callbacks. This controller has no
 * request client and never invokes an application's mutation control.
 */
export function createLiveDemoTour({getContext=()=>({}),onNavigate=async()=>false,onAction=async()=>false,onBeforeOpen=()=>{},notice=()=>{}}={}){
 const scenes=[
  {id:'context',tab:'context',label:'Contexto',title:'Conoce este expediente',detail:'Revisa el origen, las fuentes y las personas del requerimiento que tienes abierto.',say:'Todo el recorrido sigue en este caso. Sus fuentes permiten contrastar lo que sabemos y lo que falta aclarar.'},
  {id:'report',tab:'report',label:'Reporte',title:'Consulta el reporte y sus versiones',detail:'Muestra el contenido disponible y el historial de publicación. La pantalla conserva el estado real de cada versión.',say:'Un reporte publicado informa. Su publicación no incorpora propuestas ni aprueba el funcional.'},
  {id:'functional',tab:'functional',label:'Funcional',title:'Contrasta lo propuesto y lo incorporado',detail:'Recorre la necesidad, el alcance, los criterios y los escenarios que ya están en la ficha.',say:'El informe puede proponer contenido. La ficha muestra lo que el equipo decidió incorporar.'},
  {id:'questions',tab:'questions',label:'Preguntas',title:'Haz visibles las decisiones pendientes',detail:'Consulta las preguntas del equipo, sus responsables y los bloqueos que la aplicación presenta.',say:'Cada pregunta conserva su respuesta y fundamento. Recorrer esta pantalla no responde ni confirma nada.'},
  {id:'review',tab:'review',label:'Revisión',title:'La aceptación sigue siendo humana',detail:'Revisa criterios, acuerdos y permisos disponibles en esta versión del expediente.',say:'Los controles de aceptar o devolver siguen perteneciendo a las personas autorizadas.'},
  {id:'delivery',tab:'delivery',label:'Entrega',title:'Consulta las condiciones de entrega',detail:'Muestra el documento de requerimientos y las condiciones existentes para preparar el relevo técnico.',say:'Ver la entrega no la prepara. La aceptación vigente y los permisos siguen siendo necesarios.'},
  {id:'handoff',action:'handoff',label:'Guía del reporte',title:'Retoma la guía del reporte',detail:'Abre la guía existente. Ella comprueba la versión, la vigencia y el acceso antes de orientar acciones.',say:'Si el reporte está obsoleto, aún no existe o falta acceso, la aplicación muestra esa situación.'},
  {id:'hermes',action:'hermes',label:'Hermes',title:'Conversa con el contexto a mano',detail:'Abre Hermes en este expediente. El borrador se conserva y tú decides cuándo enviar una consulta.',say:'La orientación acompaña a la persona. Abrir el chat no envía mensajes ni aplica propuestas.'}
 ];
 const workflow={draft:'En preparación','in-review':'En revisión',returned:'Con observaciones',accepted:'Aceptada'};
 const host=document.createElement('aside');host.id='live-demo-panel';host.className='live-demo-panel';host.hidden=true;host.setAttribute('role','complementary');host.setAttribute('aria-label','Demo guiada');document.body.append(host);
 const make=(tag,className,value)=>{const el=document.createElement(tag);if(className)el.className=className;if(value!==undefined)el.textContent=String(value??'');return el;};
 const add=(parent,...children)=>{for(const child of children)if(child)parent.append(child);return parent;};
 const control=(label,action,className='live-demo-button')=>{const el=make('button',className,label);el.type='button';el.dataset.liveDemoAction=action;return el;};
 const context=()=>getContext()||{};
 const identity=ctx=>ctx.actor?.id&&ctx.view?.case?.id?String(ctx.actor.id)+'\0'+String(ctx.view.case.id):'';
 const compact=()=>typeof matchMedia==='function'&&matchMedia('(max-width: 1100px)').matches;
 let active=false,minimized=false,destroyed=false,busy=false,scope='',epoch=0,step=0,lastTab='',message='',returnFocus=null;
 const visited=new Set();
 const isOpen=()=>active&&!destroyed;
 function syncScope(){
  const ctx=context(),next=identity(ctx);
  if(destroyed)return ctx;
  if(next!==scope){scope=next;epoch++;active=false;busy=false;minimized=false;step=0;lastTab=ctx.tab||'';message='';visited.clear();host.hidden=true;host.replaceChildren();document.body.classList.remove('live-demo-docked','live-demo-active');}
  return ctx;
 }
 const same=token=>!destroyed&&active&&epoch===token.epoch&&scope===token.scope&&identity(context())===token.scope;
 const problem=ctx=>ctx.dirty?'Guarda o descarta tu edición desde sus controles antes de continuar. Tu borrador se conserva.':ctx.blocked?'Termina la operación o cierra el diálogo actual antes de continuar.':ctx.surfaceOpen?'Cierra la guía o Hermes para retomar este recorrido.':'';
 function notifyProblem(ctx){message=problem(ctx);if(message)notice(message);return Boolean(message);}
 function restoreFocus(){const target=document.querySelector('[data-live-demo-open]')||(returnFocus?.isConnected?returnFocus:null);target?.focus?.({preventScroll:true});}
 function close({restore=true}={}){
  active=false;busy=false;epoch++;host.hidden=true;document.body.classList.remove('live-demo-docked','live-demo-active');if(restore)restoreFocus();
 }
 function render(){
  if(destroyed)return;
  const ctx=context(),hidden=!active||Boolean(ctx.surfaceOpen),focused=document.activeElement,hadFocus=host.contains(focused),focusAction=hadFocus?focused.dataset?.liveDemoAction:null,focusStep=hadFocus?focused.dataset?.liveDemoStep:null,focusId=hadFocus?focused.id:null,scroll=host.querySelector('.live-demo-body')?.scrollTop||0;
  host.hidden=hidden;host.dataset.minimized=String(minimized);host.dataset.step=scenes[step].id;host.setAttribute('aria-busy',String(busy));document.body.classList.toggle('live-demo-docked',active&&!hidden&&!minimized&&!compact());document.body.classList.toggle('live-demo-active',active&&!hidden);
  if(hidden)return;
  const scene=scenes[step],blocked=Boolean(ctx.dirty||ctx.blocked),body=make('div','live-demo-body');
  if(minimized){
   const copy=make('div','live-demo-compact-copy'),row=make('div','live-demo-compact'),expand=control('Expandir','expand','live-demo-button live-demo-small'),next=control('→','next','live-demo-icon'),exit=control('×','close','live-demo-icon');
   add(copy,make('small','','DEMO · '+(step+1)+' DE '+scenes.length),make('strong','',scene.label));next.setAttribute('aria-label','Mostrar siguiente escena');next.disabled=busy||blocked||step===scenes.length-1;exit.setAttribute('aria-label','Cerrar demo');add(row,copy,expand,next,exit);host.replaceChildren(row);
  }else{
   const heading=make('header','live-demo-header'),headcopy=make('div'),headcontrols=make('div','live-demo-head-controls'),title=make('h2','',scene.title),minimizeButton=control('−','minimize','live-demo-icon'),exit=control('×','close','live-demo-icon');
   title.id='live-demo-title';title.tabIndex=-1;add(headcopy,make('p','live-demo-eyebrow','DEMO GUIADA · APLICACIÓN REAL'),make('span','live-demo-mode',ctx.mode==='local-review'?'Revisión local · datos de prueba':ctx.mode==='sso'?'Sesión corporativa':'Sesión actual'));
   minimizeButton.setAttribute('aria-label','Minimizar demo');exit.setAttribute('aria-label','Cerrar demo');add(headcontrols,minimizeButton,exit);add(heading,headcopy,headcontrols);
   const caseBox=make('div','live-demo-case'),version=ctx.view.case.functionalVersion,status=ctx.view.case.workflowState;
   add(caseBox,make('strong','',ctx.view.case.functional?.title||'Requerimiento sin título'),make('small','',(version==null?'Versión no informada':'Funcional v'+version)+' · '+(workflow[status]||status||'Estado no informado')));
   const progress=make('div','live-demo-progress');add(progress,make('span','','Escena '+(step+1)+' de '+scenes.length),make('span','',visited.size+' pantallas visitadas'));
   const nav=make('nav','live-demo-steps');nav.setAttribute('aria-label','Escenas de la demo');
   for(const [index,item]of scenes.entries()){
    const itemButton=make('button','live-demo-step');itemButton.type='button';itemButton.dataset.liveDemoStep=item.id;itemButton.dataset.visited=String(visited.has(item.id));itemButton.setAttribute('aria-current',index===step?'step':'false');itemButton.disabled=busy||blocked;
    const number=make('span','live-demo-step-number',String(index+1)),copy=make('span');number.setAttribute('aria-hidden','true');add(copy,make('strong','',item.label),make('small','',visited.has(item.id)?'Visitado':'Por mostrar'));add(itemButton,number,copy);nav.append(itemButton);
   }
   const notes=make('div','live-demo-notes');add(notes,make('small','live-demo-eyebrow','QUÉ CONTAR'),make('p','',scene.say));
   const warning=message||problem(ctx);if(warning){const warningBox=make('p','live-demo-warning',warning);warningBox.setAttribute('role','status');body.append(warningBox);}
   const show=control(scene.action==='handoff'?'Abrir guía del reporte':scene.action==='hermes'?'Abrir Hermes':'Ver esta pantalla','show','live-demo-button live-demo-primary');show.disabled=busy||blocked;
   const footer=make('div','live-demo-navigation'),previous=control('← Anterior','previous'),next=control('Siguiente →','next','live-demo-button live-demo-primary');previous.disabled=busy||blocked||step===0;next.disabled=busy||blocked||step===scenes.length-1;add(footer,previous,next);
   add(body,caseBox,progress,nav,title,make('p','live-demo-detail',scene.detail),notes,show,footer,make('p','live-demo-footnote','Visitar una pantalla no guarda cambios ni aprueba el expediente. Las acciones reales siguen en sus controles.'));
   host.replaceChildren(heading,body);
  }
  if(hadFocus){
   const replacement=focusStep?[...host.querySelectorAll('[data-live-demo-step]')].find(el=>el.dataset.liveDemoStep===focusStep):focusAction?[...host.querySelectorAll('[data-live-demo-action]')].find(el=>el.dataset.liveDemoAction===focusAction):focusId?[...host.querySelectorAll('[id]')].find(el=>el.id===focusId):null;
   (replacement&&!replacement.disabled?replacement:host.querySelector('#live-demo-title')||host.querySelector('[data-live-demo-action=expand]'))?.focus({preventScroll:true});
  }
  const scroller=host.querySelector('.live-demo-body');if(scroller)scroller.scrollTop=scroll;
 }
 function open(){
  if(destroyed)return false;const ctx=syncScope();
  if(!scope){notice('Abre un expediente con tu sesión para iniciar la demo guiada.');return false;}
  if(ctx.dirty||ctx.blocked){notifyProblem(ctx);render();return false;}
  const before=scope;onBeforeOpen();const next=context();
  if(identity(next)!==before){syncScope();return false;}
  if(next.dirty||next.blocked||next.surfaceOpen){notifyProblem(next);render();return false;}
  const reopening=active;returnFocus=document.activeElement;epoch++;busy=false;message='';active=true;minimized=!reopening&&compact();
  const visible=scenes.findIndex(item=>item.tab===next.tab);
  if(visible>=0){if(!visited.size||lastTab!==next.tab)step=visible;visited.add(scenes[visible].id);}
  lastTab=next.tab||'';render();(host.querySelector('#live-demo-title')||host.querySelector('[data-live-demo-action=expand]'))?.focus({preventScroll:true});return true;
 }
 function minimize(){if(!active||destroyed)return false;minimized=true;render();return true;}
 function update(){
  const ctx=syncScope();if(!active||destroyed)return false;
  if(ctx.surfaceOpen){minimized=true;render();return true;}
  if(ctx.blocked&&!busy)minimized=true;
  if(!busy&&!ctx.dirty&&!ctx.blocked){
   const visible=scenes.findIndex(item=>item.tab===ctx.tab);
   if(visible>=0){if(lastTab!==ctx.tab)step=visible;visited.add(scenes[visible].id);}
   lastTab=ctx.tab||'';
  }
  render();return true;
 }
 async function showStep(index){
  const ctx=syncScope();if(!active||destroyed||busy||index<0||index>=scenes.length)return false;
  if(notifyProblem(ctx)){if(ctx.surfaceOpen)minimized=true;render();return false;}
  const scene=scenes[index],token={scope,epoch:++epoch},binding={caseId:ctx.view.case.id,actorId:ctx.actor.id,isCurrent:()=>same(token)};step=index;busy=true;message='';if(scene.action)minimized=true;render();
  try{
   const result=await (scene.action?onAction(scene.action,binding):onNavigate(scene.tab,binding));
   if(!same(token)){syncScope();return false;}
   const next=context(),shown=result===true&&(!scene.tab||next.tab===scene.tab);
   if(shown){visited.add(scene.id);lastTab=next.tab||'';}
   else{message='La pantalla no se pudo mostrar. Revisa el estado del expediente y vuelve a intentar.';if(scene.action&&!next.surfaceOpen&&!next.blocked)minimized=false;notice(message);}
   return shown;
  }catch(error){
   if(!same(token)){syncScope();return false;}
   message=error?.message||'No pudimos abrir esta pantalla. Tu trabajo se conserva.';notice(message,true);if(!context().surfaceOpen&&!context().blocked)minimized=false;return false;
  }finally{if(same(token)){busy=false;render();}}
 }
 function click(event){
  const el=event.target.closest('[data-live-demo-action],[data-live-demo-step]');if(!el||!host.contains(el)||el.disabled)return;
  if(el.dataset.liveDemoStep){void showStep(scenes.findIndex(item=>item.id===el.dataset.liveDemoStep));return;}
  const action=el.dataset.liveDemoAction;
  if(action==='close')close();else if(action==='minimize')minimize();else if(action==='expand'){if(notifyProblem(context()))return;minimized=false;render();host.querySelector('#live-demo-title')?.focus({preventScroll:true});}
  else if(action==='show')void showStep(step);else if(action==='previous')void showStep(step-1);else if(action==='next')void showStep(step+1);
 }
 function keydown(event){if(event.key==='Escape'&&active&&!host.hidden&&host.contains(document.activeElement)&&!document.querySelector('dialog[open]')){event.preventDefault();event.stopPropagation();close();}}
 const resize=()=>render();host.addEventListener('click',click);document.addEventListener('keydown',keydown);window.addEventListener('resize',resize);
 function destroy(){if(destroyed)return;destroyed=true;active=false;epoch++;host.removeEventListener('click',click);document.removeEventListener('keydown',keydown);window.removeEventListener('resize',resize);document.body.classList.remove('live-demo-docked','live-demo-active');host.remove();}
 return {open,close,update,isOpen,minimize,destroy};
}
