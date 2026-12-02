// Mis áreas: onboarding de primera sesión, edición desde el menú de identidad y cierre de
// sesión. Historia: work/stories/2026-12-01-onboarding-v4-mis-areas.md.
// Escritor canónico: People (acción person.areas.self, autorizada por binding de sesión).
// Plan a (decisión del PO): solo se confirman o quitan áreas asignadas por coordinación.
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const SELF_URL='/dashboard/equipo/api/self';
const DEFER_KEY='v4-my-areas-deferred';

export function shouldShowOnboarding(self,{deferredThisSession=false}={}){
 if(!self)return 'none';
 if(!self.linked)return 'unlinked';
 if(self.enabled===false)return 'none';
 if(!self.membership?.areas?.length)return 'unassigned';
 if(self.onboarding?.status==='completado')return 'none';
 if(self.onboarding?.status==='pospuesto'&&deferredThisSession)return 'none';
 return 'wizard';
}
export function validateSelection(areas,primary){
 if(!areas.length)return 'Elige al menos un área o usa "Ahora no".';
 if(areas.length>1&&(!primary||!areas.includes(primary)))return 'Elige tu área principal entre las áreas seleccionadas.';
 return null;
}
export function selfPayload(revision,areas,primary){
 return {type:'person.areas.self',revision,confirm:true,data:{areas:[...areas],primaryAreaId:areas.length===1?areas[0]:primary}};
}
export function deferPayload(revision){
 return {type:'person.areas.self',revision,confirm:true,data:{defer:true}};
}

export function createMyAreas({base='',selfUrl=SELF_URL,notice=()=>{},getActor=()=>({}),getModeLabel=()=>''}={}){
 const dialog=()=>document.getElementById('modal');
 let current=null;
 const request=async body=>{
  const response=await fetch(selfUrl,{credentials:'same-origin',...(body?{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)}:{})});
  let data;try{data=await response.json();}catch{data={};}
  if(!response.ok){const err=new Error(data.error||`No se pudo completar la operación (${response.status}).`);err.status=response.status;throw err;}
  return data;
 };
 const areaRows=(self,selected,primary)=>`<div class="areas" data-myareas-list>${self.areas.map(a=>`<label class="area-option ${selected.includes(a.id)?'sel':''}"><input type="checkbox" name="areas" value="${esc(a.id)}" ${selected.includes(a.id)?'checked':''}> ${esc(a.name)}</label>`).join('')||'<p class="hint">No tienes áreas asignadas. Pide a coordinación que te las asigne.</p>'}</div><div class="primary-pick" data-myareas-primary ${selected.length>1?'':'hidden'}><strong>Área principal</strong><div>${self.areas.filter(a=>selected.includes(a.id)).map(a=>`<label class="checkbox-label"><input type="radio" name="primary" value="${esc(a.id)}" ${primary===a.id?'checked':''}> ${esc(a.name)}</label>`).join('')}</div></div><p class="callout error" data-myareas-error hidden role="alert"></p>`;
 const open=(title,body)=>{const d=dialog();d.innerHTML=`<button class="modal-close" type="button" data-myareas="close" aria-label="Cerrar">×</button><h2 id="modal-title">${esc(title)}</h2>${body}`;if(!d.open)d.showModal();setTimeout(()=>(d.querySelector('input[name="areas"]')||d.querySelector('button:not(.modal-close)')||d.querySelector('button'))?.focus(),0);};
 const selection=()=>{const d=dialog();return {areas:[...d.querySelectorAll('input[name="areas"]:checked')].map(i=>i.value),primary:d.querySelector('input[name="primary"]:checked')?.value||null};};
 const refreshPrimary=()=>{const d=dialog(),{areas,primary}=selection();const block=d.querySelector('[data-myareas-primary]');if(!block)return;block.hidden=areas.length<2;block.querySelector('div').innerHTML=current.self.areas.filter(a=>areas.includes(a.id)).map(a=>`<label class="checkbox-label"><input type="radio" name="primary" value="${esc(a.id)}" ${primary===a.id?'checked':''}> ${esc(a.name)}</label>`).join('');d.querySelectorAll('.area-option').forEach(l=>l.classList.toggle('sel',l.querySelector('input').checked));};
 const showError=message=>{const el=dialog().querySelector('[data-myareas-error]');if(el){el.textContent=message;el.hidden=false;}};
 const openWizard=(self,{editor=false}={})=>{
  current={self,editor};
  const selected=self.membership?.areas||[],primary=self.membership?.primaryAreaId||null;
  const name=getActor().displayName||getActor().name||'';
  open(editor?'Mis áreas':`Bienvenido${name?', '+name.split(' ')[0]:''}`,
   `<p class="hint">${editor?'Estas son las áreas que coordinación te asignó. Puedes quitar las que no correspondan y elegir tu principal; para agregar un área nueva, pide a coordinación.':'Coordinación te asignó estas áreas. Confírmalas, quita las que no correspondan y elige tu principal para ver primero las preguntas y el trabajo que te tocan.'}</p><form data-myareas-form>${areaRows(self,selected,primary)}<div class="button-row">${editor?'<button type="button" class="button" data-myareas="close">Cerrar</button>':'<button type="button" class="button" data-myareas="defer">Ahora no</button>'}<button class="button primary" data-myareas-save>Guardar</button></div></form>`);
 };
 const openUnassigned=()=>open('Bienvenido al equipo','<p class="callout warning">Aún no tienes áreas asignadas. Pide a coordinación que te asigne las áreas en las que trabajas; después podrás confirmarlas y elegir tu principal desde tu nombre → Mis áreas.</p><div class="button-row"><button class="button primary" data-myareas="close">Entendido</button></div>');
 const openDisabled=()=>open('Mis áreas','<p class="callout warning">Tu participación en el equipo está deshabilitada. Habla con coordinación.</p><div class="button-row"><button class="button primary" data-myareas="close">Entendido</button></div>');
 const openUnlinked=()=>open('Bienvenido al equipo','<p class="callout warning">Tu usuario aún no está vinculado al directorio del equipo. Pide acceso al coordinator para elegir tus áreas.</p><div class="button-row"><button class="button primary" data-myareas="close">Entendido</button></div>');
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
  try{await request(deferPayload(current.self.revision));}catch{/* posponer nunca bloquea la entrada */}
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
  else if(mode==='unlinked'||mode==='unassigned'){const key='v4-my-areas-'+mode;let seen=false;try{seen=sessionStorage.getItem(key)==='1';sessionStorage.setItem(key,'1');}catch{}if(!seen)(mode==='unlinked'?openUnlinked:openUnassigned)();}
 };
 const openEditor=async()=>{
  toggleMenu(false);
  let self;try{self=await request();}catch(err){notice(err.message,true);return;}
  if(!self.linked)return openUnlinked();
  if(self.enabled===false)return openDisabled();
  if(!self.areas.length)return openUnassigned();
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
  });
  document.addEventListener('keydown',event=>{
   const menu=document.querySelector('[data-myareas-menu]');if(!menu||menu.hidden)return;
   if(event.key==='Escape'){event.preventDefault();event.stopPropagation();toggleMenu(false,{restoreFocus:true});return;}
   if(event.key==='ArrowDown'||event.key==='ArrowUp'){event.preventDefault();const items=menuItems(),index=items.indexOf(document.activeElement),step=event.key==='ArrowDown'?1:-1;items[(index+step+items.length)%items.length]?.focus();}
  });
  document.addEventListener('change',event=>{if(event.target.closest('[data-myareas-list]'))refreshPrimary();});
  document.addEventListener('submit',event=>{if(event.target.matches('[data-myareas-form]')){event.preventDefault();save();}});
 }
 return {renderIdentity,maybeOnboard,openEditor};
}
