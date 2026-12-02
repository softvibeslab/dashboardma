// Mis áreas: onboarding de primera sesión, edición desde el menú de identidad y cierre de
// sesión. Historia: work/stories/2026-12-01-onboarding-v4-mis-areas.md (v4).
// Escritor canónico: People (acción person.areas.self, autorizada por binding de sesión).
// v4 (decisión del PO): cada persona configura SUS áreas entre todas las áreas activas desde
// «Configurar áreas»; sin áreas al iniciar sesión se abre directamente esa selección.
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const SELF_URL='/dashboard/equipo/api/self';
const DEFER_KEY='v4-my-areas-deferred';

export function shouldShowOnboarding(self,{deferredThisSession=false}={}){
 if(!self)return 'none';
 if(!self.linked)return 'unlinked';
 if(self.enabled===false)return 'none';
 if(!self.membership?.areas?.length)return deferredThisSession?'none':'select';
 if(self.onboarding?.status==='completado')return 'none';
 if(self.onboarding?.status==='pospuesto'&&deferredThisSession)return 'none';
 return 'wizard';
}
export function validateSelection(areas,primary){
 if(!areas.length)return 'Elige al menos un área o usa "Ahora no".';
 if(areas.length>1&&(!primary||!areas.includes(primary)))return 'Elige tu área principal entre las áreas seleccionadas.';
 return null;
}
/** Aplica lo elegido en «Configurar áreas»: orden del catálogo, principal conservada si sigue elegida. */
export function applyConfiguration(catalog,chosen,primary){
 const areas=catalog.map(a=>a.id).filter(id=>chosen.includes(id));
 return {areas,primary:areas.length===1?areas[0]:areas.includes(primary)?primary:null};
}
export function selfPayload(revision,areas,primary){
 return {type:'person.areas.self',revision,confirm:true,data:{areas:[...areas],primaryAreaId:areas.length===1?areas[0]:primary}};
}
export function deferPayload(revision){
 return {type:'person.areas.self',revision,confirm:true,data:{defer:true}};
}

export function createMyAreas({base='',selfUrl=SELF_URL,notice=()=>{},getActor=()=>({}),getModeLabel=()=>''}={}){
 const dialog=()=>document.getElementById('modal');
 const configDialog=()=>{let d=document.getElementById('myareas-config');if(!d){d=document.createElement('dialog');d.id='myareas-config';d.className='myareas-config';d.setAttribute('aria-labelledby','myareas-config-title');document.body.append(d);}return d;};
 let current=null;
 const request=async body=>{
  const response=await fetch(selfUrl,{credentials:'same-origin',...(body?{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)}:{})});
  let data;try{data=await response.json();}catch{data={};}
  if(!response.ok){const err=new Error(data.error||`No se pudo completar la operación (${response.status}).`);err.status=response.status;throw err;}
  return data;
 };
 const nameOf=id=>current.self.areas.find(a=>a.id===id)?.name||id;
 const focusFirst=d=>setTimeout(()=>(d.querySelector('input[name="areas"],input[name="config-area"]')||d.querySelector('button:not(.modal-close)')||d.querySelector('button'))?.focus(),0);
 const primaryOptions=(areas,primary)=>areas.map(id=>`<label class="checkbox-label"><input type="radio" name="primary" value="${esc(id)}" ${primary===id?'checked':''}> ${esc(nameOf(id))}</label>`).join('');
 const mainBody=()=>{
  const {areas,primary}=current;
  const list=areas.length
   ?areas.map(id=>`<label class="area-option sel"><input type="checkbox" name="areas" value="${esc(id)}" checked> ${esc(nameOf(id))}</label>`).join('')
   :'<p class="hint" data-myareas-empty>Aún no has elegido áreas. Usa «Configurar áreas» para seleccionarlas.</p>';
  const intro=current.editor?'Tus áreas ordenan las preguntas y el trabajo que ves primero. Usa «Configurar áreas» para agregar o quitar.':'Confirma tus áreas, quita las que no correspondan o usa «Configurar áreas» para agregar otras, y elige tu principal.';
  return `<p class="hint">${intro}</p><form data-myareas-form><div class="areas" data-myareas-list>${list}</div><button type="button" class="button small" data-myareas="configure">⚙ Configurar áreas</button><div class="primary-pick" data-myareas-primary ${areas.length>1?'':'hidden'}><strong>Área principal</strong><div>${primaryOptions(areas,primary)}</div></div><p class="callout error" data-myareas-error hidden role="alert"></p><div class="button-row">${current.editor?'<button type="button" class="button" data-myareas="close">Cerrar</button>':'<button type="button" class="button" data-myareas="defer">Ahora no</button>'}<button class="button primary" data-myareas-save>Guardar</button></div></form>`;
 };
 const open=(title,body)=>{const d=dialog();d.innerHTML=`<button class="modal-close" type="button" data-myareas="close" aria-label="Cerrar">×</button><h2 id="modal-title">${esc(title)}</h2>${body}`;if(!d.open)d.showModal();focusFirst(d);};
 const renderMain=()=>{const name=getActor().displayName||getActor().name||'';open(current.editor?'Mis áreas':`Bienvenido${name?', '+name.split(' ')[0]:''}`,mainBody());};
 const showError=message=>{const el=dialog().querySelector('[data-myareas-error]');if(el){el.textContent=message;el.hidden=false;}};
 // Lee la selección visible del modal principal (casillas desmarcadas quedan fuera al guardar).
 const selection=()=>{const d=dialog();return {areas:[...d.querySelectorAll('input[name="areas"]:checked')].map(i=>i.value),primary:d.querySelector('input[name="primary"]:checked')?.value||null};};
 const refreshPrimary=()=>{
  const d=dialog(),{areas,primary}=selection();const block=d.querySelector('[data-myareas-primary]');if(!block)return;
  block.hidden=areas.length<2;block.querySelector('div').innerHTML=primaryOptions(areas,primary);
  d.querySelectorAll('[data-myareas-list] .area-option').forEach(l=>l.classList.toggle('sel',l.querySelector('input').checked));
 };
 const openWizard=(self,{editor=false}={})=>{
  const applied=applyConfiguration(self.areas,self.membership?.areas||[],self.membership?.primaryAreaId||null);
  current={self,editor,areas:applied.areas,primary:applied.primary};
  renderMain();
 };
 const openConfigure=()=>{
  if(dialog().querySelector('[data-myareas-form]')){const visible=selection();current.areas=visible.areas;current.primary=visible.primary||current.primary;}
  const d=configDialog();
  d.innerHTML=`<button class="modal-close" type="button" data-myareas="config-cancel" aria-label="Cerrar">×</button><h2 id="myareas-config-title">Configurar áreas</h2><p class="hint">Marca las áreas en las que trabajas y quita las que no correspondan. Solo cambias tus propias áreas.</p><label class="field">Buscar área<input type="search" data-myareas-search autocomplete="off" placeholder="Nombre del área"></label><div class="areas" data-myareas-config-list>${current.self.areas.map(a=>`<label class="area-option ${current.areas.includes(a.id)?'sel':''}" data-area-name="${esc(a.name.toLowerCase())}"><input type="checkbox" name="config-area" value="${esc(a.id)}" ${current.areas.includes(a.id)?'checked':''}> ${esc(a.name)}</label>`).join('')||'<p class="hint">No hay áreas activas configuradas. Avisa a coordinación.</p>'}</div><p class="hint" data-myareas-config-empty hidden>Ninguna área coincide con la búsqueda.</p><div class="button-row"><button type="button" class="button" data-myareas="config-cancel">Cancelar</button><button type="button" class="button primary" data-myareas="config-apply">Aplicar</button></div>`;
  if(!d.open)d.showModal();focusFirst(d);
 };
 const closeConfigure=()=>{configDialog().close();dialog().querySelector('[data-myareas="configure"]')?.focus();};
 const applyConfigure=()=>{
  const chosen=[...configDialog().querySelectorAll('input[name="config-area"]:checked')].map(i=>i.value);
  const applied=applyConfiguration(current.self.areas,chosen,current.primary);
  current.areas=applied.areas;current.primary=applied.primary;
  configDialog().close();renderMain();
 };
 const openUnlinked=()=>open('Bienvenido al equipo','<p class="callout warning">Tu usuario aún no está vinculado al directorio del equipo. Pide acceso al coordinator para elegir tus áreas.</p><div class="button-row"><button class="button primary" data-myareas="close">Entendido</button></div>');
 const openDisabled=()=>open('Mis áreas','<p class="callout warning">Tu participación en el equipo está deshabilitada. Habla con coordinación.</p><div class="button-row"><button class="button primary" data-myareas="close">Entendido</button></div>');
 const save=async()=>{
  const {areas,primary}=selection();
  const problem=validateSelection(areas,primary);
  if(problem)return showError(problem);
  try{
   const saved=await request(selfPayload(current.self.revision,areas,primary));
   dialog().close();
   notice(saved.projection?.status==='published'?'Tus áreas se guardaron y ya se reflejan en V4.':'Tus áreas se guardaron en Personas; la publicación a V4 quedó pendiente y se reintentará.');
  }catch(err){
   if(err.status===409){try{current.self=await request();}catch{}showError('La información cambió en otro lugar. Tu selección sigue aquí: revisa y vuelve a guardar.');}
   else showError(err.message);
  }
 };
 const defer=async()=>{
  // Sin áreas guardadas no se escribe en Personas: se pospone solo en esta sesión del navegador.
  if(current?.self?.membership)try{await request(deferPayload(current.self.revision));}catch{/* posponer nunca bloquea la entrada */}
  try{sessionStorage.setItem(DEFER_KEY,'1');}catch{}
  dialog().close();
 };
 const logout=async()=>{
  const response=await fetch(`${base}/api/logout`,{method:'POST',credentials:'same-origin'});
  let data;try{data=await response.json();}catch{data={};}
  if(data.logoutUrl)location.href=data.logoutUrl;else location.reload();
 };
 const renderIdentity=()=>{
  const actor=getActor(),label=actor.displayName||actor.name||actor.email||actor.id||'Integrante del equipo';
  const initials=String(label).split(/\s+/).slice(0,2).map(w=>w[0]).join('').toUpperCase();
  const host=document.getElementById('identity');if(!host)return;
  host.innerHTML=`<button type="button" class="identity-toggle" data-myareas="toggle" aria-haspopup="menu" aria-expanded="false"><span class="avatar" aria-hidden="true">${esc(initials)}</span><span>${esc(label)}<small>${esc(getModeLabel())}</small></span></button><div class="identity-menu" data-myareas-menu hidden role="menu"><div class="identity-menu-head"><strong>${esc(label)}</strong><small>${esc(actor.email||'')}</small></div><button type="button" role="menuitem" data-myareas="edit">Mis áreas</button><button type="button" role="menuitem" class="quiet" data-myareas="logout">Cerrar sesión</button></div>`;
 };
 const menuItems=()=>[...document.querySelectorAll('[data-myareas-menu] [role="menuitem"]')];
 const toggleMenu=(force,{restoreFocus=false}={})=>{const menu=document.querySelector('[data-myareas-menu]'),button=document.querySelector('.identity-toggle');if(!menu)return;const show=force??menu.hidden;const wasOpen=!menu.hidden;menu.hidden=!show;button?.setAttribute('aria-expanded',String(show));if(show&&!wasOpen)menuItems()[0]?.focus();if(!show&&wasOpen&&restoreFocus)button?.focus();};
 const maybeOnboard=async()=>{
  let self;try{self=await request();}catch{return;}
  let deferred=false;try{deferred=sessionStorage.getItem(DEFER_KEY)==='1';}catch{}
  const mode=shouldShowOnboarding(self,{deferredThisSession:deferred});
  if(mode==='wizard')openWizard(self);
  else if(mode==='select'){openWizard(self);openConfigure();}
  else if(mode==='unlinked'){let seen=false;try{seen=sessionStorage.getItem('v4-my-areas-unlinked')==='1';sessionStorage.setItem('v4-my-areas-unlinked','1');}catch{}if(!seen)openUnlinked();}
 };
 const openEditor=async()=>{
  toggleMenu(false);
  let self;try{self=await request();}catch(err){notice(err.message,true);return;}
  if(!self.linked)return openUnlinked();
  if(self.enabled===false)return openDisabled();
  openWizard(self,{editor:true});
 };
 if(typeof document!=='undefined'){
  document.addEventListener('click',event=>{
   const el=event.target.closest('[data-myareas]');
   if(!el){if(!event.target.closest('[data-myareas-menu]'))toggleMenu(false);return;}
   const action=el.dataset.myareas;
   if(action==='toggle')toggleMenu();
   else if(action==='close')dialog().close();
   else if(action==='edit')openEditor();
   else if(action==='logout')logout().catch(err=>notice(err.message,true));
   else if(action==='defer')defer();
   else if(action==='configure')openConfigure();
   else if(action==='config-apply')applyConfigure();
   else if(action==='config-cancel')closeConfigure();
  });
  // Captura: Escape en «Configurar áreas» cierra solo esa ventana, no el modal de debajo.
  document.addEventListener('keydown',event=>{
   const config=document.getElementById('myareas-config');
   if(event.key==='Escape'&&config?.open){event.stopPropagation();event.preventDefault();closeConfigure();return;}
   const menu=document.querySelector('[data-myareas-menu]');if(!menu||menu.hidden)return;
   if(event.key==='Escape'){event.preventDefault();event.stopPropagation();toggleMenu(false,{restoreFocus:true});return;}
   if(event.key==='ArrowDown'||event.key==='ArrowUp'){event.preventDefault();const items=menuItems(),index=items.indexOf(document.activeElement),step=event.key==='ArrowDown'?1:-1;items[(index+step+items.length)%items.length]?.focus();}
  },true);
  document.addEventListener('input',event=>{
   if(!event.target.matches('[data-myareas-search]'))return;
   const query=event.target.value.trim().toLowerCase();let shown=0;
   for(const row of configDialog().querySelectorAll('[data-area-name]')){const match=!query||row.dataset.areaName.includes(query);row.hidden=!match;if(match)shown++;}
   const empty=configDialog().querySelector('[data-myareas-config-empty]');if(empty)empty.hidden=shown>0;
  });
  document.addEventListener('change',event=>{
   if(event.target.matches('input[name="config-area"]'))event.target.closest('.area-option')?.classList.toggle('sel',event.target.checked);
   else if(event.target.closest('[data-myareas-list]'))refreshPrimary();
  });
  document.addEventListener('submit',event=>{if(event.target.matches('[data-myareas-form]')){event.preventDefault();save();}});
 }
 return {renderIdentity,maybeOnboard,openEditor};
}
