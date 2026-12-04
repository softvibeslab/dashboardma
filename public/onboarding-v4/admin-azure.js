// Feature 2026-12-04-v4-formulario-tokens-azure (ADR-015): links de carga de tokens Azure. Solo la allowlist de admins.
const section=document.getElementById('azure-admin'),body=document.getElementById('azure-admin-body'),base=section.dataset.base;
const el=(tag,props={},children=[])=>{const n=document.createElement(tag);for(const [k,v] of Object.entries(props)){if(k==='text')n.textContent=v;else if(k==='class')n.className=v;else if(k==='dataset')Object.assign(n.dataset,v);else if(k.startsWith('on'))n.addEventListener(k.slice(2),v);else n[k]=v;}for(const c of children)n.append(c);return n;};
const api=async(route,options={})=>{const r=await fetch(base+'/api/admin/azure-credentials'+route,{headers:{'content-type':'application/json'},cache:'no-store',...options});return {status:r.status,body:await r.json().catch(()=>({}))};};
const when=iso=>new Date(iso).toLocaleString('es-MX',{dateStyle:'medium',timeStyle:'short'});
const STATUS={active:'Vigente',used:'Usado',revoked:'Revocado',expired:'Vencido',blocked:'Bloqueado por intentos fallidos'};
let created=null,message='',messageError=false;
const plural=(n,one,many)=>`${n} ${n===1?one:many}`;
function orgState(o){
 if(o.state==='connected')return `Conectada: ${plural(o.projects.length,'proyecto','proyectos')} (${o.projects.join(', ')}) · validada ${when(o.validatedAt)}`;
 if(o.state==='legacy')return `Token actual del servidor, solo ${o.projects.join(', ')}`;
 if(o.state==='unreadable')return 'No se puede leer el token guardado (cambió la llave). Crea un link nuevo.';
 return 'Sin token';
}
async function create(form){
 const organizations=[...form.querySelectorAll('input[name=org]:checked')].map(i=>i.value),hours=Number(form.querySelector('select[name=hours]').value);
 if(!organizations.length){message='Elige al menos una organización.';messageError=true;return load();}
 const r=await api('/links',{method:'POST',body:JSON.stringify({organizations,hours,clientRequestId:crypto.randomUUID()})});
 if(r.status===201){created=r.body.url;message='';messageError=false;}else{created=null;message=r.body?.error?.message||'No se pudo crear el link.';messageError=true;}
 await load();
}
async function revoke(id){const r=await api(`/links/${id}/revoke`,{method:'POST',body:JSON.stringify({clientRequestId:crypto.randomUUID()})});if(r.status!==200){message=r.body?.error?.message||'No se pudo revocar.';messageError=true;}await load();}
function render(status){
 if(!status.enabled){body.replaceChildren(el('div',{class:'callout warning',text:'La carga de tokens no está disponible: falta configurar la llave privada V4_SECRETS_KEY en el servidor.'}));return;}
 const form=el('form',{class:'azure-link-form',onsubmit:e=>{e.preventDefault();create(form);}},[
  el('fieldset',{},[el('legend',{text:'Organizaciones del link'}),...status.organizations.map(o=>el('label',{class:'checkbox-label'},[el('input',{type:'checkbox',name:'org',value:o.id,checked:true}),el('span',{text:o.label})]))]),
  el('label',{},['Vigencia',el('select',{name:'hours'},[[24,'24 horas'],[48,'48 horas'],[72,'72 horas'],[168,'7 días']].map(([v,t])=>el('option',{value:String(v),text:t,selected:v===48})))]),
  el('button',{type:'submit',class:'button primary',id:'azure-link-create',text:'Crear link para cargar tokens'})
 ]);
 const createdBox=created?el('div',{class:'callout',dataset:{tokenLinkCreated:''}},[
  el('strong',{text:'Link creado. Cópialo ahora: no se volverá a mostrar.'}),el('code',{class:'azure-link-url',text:created}),
  el('div',{class:'button-row'},[el('button',{type:'button',class:'button small',text:'Copiar',onclick:async e=>{try{await navigator.clipboard.writeText(created);e.target.textContent='Copiado';}catch{e.target.textContent='Copia manualmente';}}})]),
  el('p',{class:'hint',text:'Envíalo por un canal privado a quien administra Azure DevOps. Sirve una sola vez.'})
 ]):'';
 body.replaceChildren(
  el('ul',{class:'azure-orgs'},status.organizations.map(o=>el('li',{dataset:{azureOrg:o.id,state:o.state}},[el('strong',{text:o.label}),el('span',{text:orgState(o)})]))),
  form,
  ...(message?[el('p',{class:'callout'+(messageError?' error':''),text:message})]:[]),
  createdBox,
  el('h3',{text:'Links'}),
  status.links.length?el('ul',{class:'azure-links'},status.links.map(l=>el('li',{dataset:{tokenLink:l.id,status:l.status}},[
   el('span',{text:`${STATUS[l.status]||l.status} · ${l.organizations.join(', ')} · creado por ${l.createdByName} el ${when(l.createdAt)}`}),
   el('small',{text:l.status==='active'?`Vigente hasta ${when(l.expiresAt)}`:l.usedAt?`Usado el ${when(l.usedAt)}`:`Vencía ${when(l.expiresAt)}`}),
   ...(l.failedAttempts?[el('small',{text:`Intentos fallidos: ${l.failedAttempts} de 5`})]:[]),
   ...(l.status==='active'?[el('button',{type:'button',class:'button small danger',dataset:{revokeTokenLink:l.id},text:'Revocar',onclick:()=>revoke(l.id)})]:[])
  ]))):el('p',{class:'hint',text:'Todavía no hay links.'})
 );
}
async function load(){const r=await api('');if(r.status!==200){section.hidden=true;return;}section.hidden=false;render(r.body);}
load().catch(()=>{section.hidden=true;});
