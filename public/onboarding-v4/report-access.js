// Accesos a reportes publicados (feature 2026-12-04-v4-accesos-reportes, ADR-014).
// Página independiente: solo administradores V4 y coordinadores; el servidor valida cada operación.
const root=document.getElementById('ra-root');
const base=root.dataset.base;
const statusBox=document.getElementById('ra-status');
const listBox=document.getElementById('ra-list');
const detailBox=document.getElementById('ra-detail');
const search=document.getElementById('ra-search');
let reports=[],selected=null,detail=null,created=null,busy=false;

const h=(tag,props={},children=[])=>{
 const node=document.createElement(tag);
 for(const [key,value] of Object.entries(props)){
  if(value===undefined||value===null||value===false)continue;
  if(key==='text')node.textContent=value;
  else if(key==='class')node.className=value;
  else if(key==='data')for(const [k,v] of Object.entries(value))node.dataset[k]=v;
  else if(key.startsWith('on'))node.addEventListener(key.slice(2),value);
  else if(key in node)node[key]=value;
  else node.setAttribute(key,value===true?'':value);
 }
 for(const child of [children].flat())if(child!==null&&child!==undefined&&child!==false)node.append(child);
 return node;
};
const api=async(route,{method='GET',body}={})=>{
 let response;
 try{response=await fetch(base+'/api'+route,{method,credentials:'same-origin',headers:body?{'content-type':'application/json'}:{},...(body?{body:JSON.stringify(body)}:{})});}
 catch{throw Object.assign(Error('No se pudo conectar. Revisa la conexión y vuelve a intentar.'),{status:0});}
 const payload=await response.json().catch(()=>({}));
 if(!response.ok)throw Object.assign(Error(payload.error?.message||'No se pudo completar la operación.'),{status:response.status,code:payload.error?.code,payload});
 return payload;
};
const date=value=>{if(!value)return '—';try{return new Date(value).toLocaleDateString('es-MX',{day:'2-digit',month:'2-digit',year:'numeric'});}catch{return value;}};
const dateTime=value=>{if(!value)return '—';try{return new Date(value).toLocaleString('es-MX',{dateStyle:'short',timeStyle:'short'});}catch{return value;}};
const chip=policy=>policy.mode==='restricted'?`Solo autorizados (${policy.count??policy.actorIds?.length??0})`:'Toda la organización';
const modeText=p=>p.mode==='restricted'?`Solo autorizados (${p.actorIds.length})`:'Toda la organización';
const note=(text,error=false)=>{statusBox.hidden=!text;statusBox.className=error?'callout error':'loading';statusBox.textContent=text||'';};

function renderList(){
 const q=search.value.trim().toLowerCase();
 const rows=reports.filter(r=>!q||String(r.title).toLowerCase().includes(q)||String(r.azureId??'').includes(q));
 listBox.replaceChildren(...(rows.length?rows.map(r=>h('div',{class:'ra-row'+(r.caseId===selected?' selected':''),data:{reportRow:r.caseId}},[
  h('div',{},[h('strong',{text:r.title}),h('small',{text:`${r.azureId?'#'+r.azureId+' · ':''}versión ${r.version} · publicado ${date(r.publishedAt)}`})]),
  h('span',{class:'badge'+(r.policy.mode==='restricted'?' review':''),data:{accessChip:''},text:chip(r.policy)}),
  h('small',{text:r.activeShares===1?'1 link activo':`${r.activeShares} links activos`}),
  h('button',{type:'button',class:'button small',data:{openReport:''},text:'Gestionar','aria-label':'Gestionar acceso de '+r.title,onclick:()=>open(r.caseId)})
 ])):[h('div',{class:'empty'},[h('h2',{text:reports.length?'Sin resultados':'Aún no hay reportes publicados'}),h('p',{text:reports.length?'Prueba con otro texto o número.':'Cuando se publique un reporte de descubrimiento aparecerá aquí.'})])]));
}

async function loadList(){
 try{const data=await api('/report-access');reports=data.reports;note('');renderList();}
 catch(e){note(e.status===401?'Tu sesión terminó. Vuelve a entrar a Onboarding V4.':e.status===403?'Solo administradores y coordinadores de V4 pueden gestionar accesos a reportes.':e.message,true);
  if(e.status===0)statusBox.append(' ',h('button',{type:'button',class:'button small',text:'Reintentar',onclick:loadList}));}
}

async function open(caseId){
 selected=caseId;created=null;renderList();
 detailBox.hidden=false;detailBox.replaceChildren(h('p',{class:'loading',text:'Cargando acceso…'}));
 try{detail=await api('/report-access/'+caseId);renderDetail();}
 catch(e){detailBox.replaceChildren(h('p',{class:'callout error',text:e.message}),h('button',{type:'button',class:'button small',text:'Reintentar',onclick:()=>open(caseId)}));}
}

function renderDetail(message='',error=false,keep=null){
 const d=detail,people=new Map(d.people.map(p=>[p.id,p.name])),chosen=new Set(keep?keep.chosen:d.policy.actorIds);
 let mode=keep?keep.mode:d.policy.mode;
 const active=(d.shares?.shares||[]).filter(s=>s.status==='active');
 // D-08: restringir no revoca links externos activos; se avisa y se ofrece revocarlos (sin hacerlo solo).
 const warning=h('div',{class:'callout warning',data:{activeLinksWarning:''},hidden:!(mode==='restricted'&&active.length)},[
  h('p',{text:`Hay ${active.length} ${active.length===1?'link activo':'links activos'} para externos. Seguirán funcionando aunque restrinjas el reporte, hasta vencer o revocarse.`}),
  d.shares?.canShare?h('button',{type:'button',class:'button small danger',data:{revokeAll:''},text:active.length===1?'Revocar el link':`Revocar los ${active.length} links`,onclick:()=>revokeAll()}):null]);
 const revokeAll=async()=>{if(busy)return;busy=true;try{for(const s of active)await api(`/report-access/${d.caseId}/shares/${s.id}/revoke`,{method:'POST',body:{clientRequestId:crypto.randomUUID()}});d.shares=await api(`/report-access/${d.caseId}/shares`);created=null;await refreshRow();renderDetail('Links revocados.',false,{mode,chosen:[...chosen]});}catch(e){renderDetail(e.message,true,{mode,chosen:[...chosen]});}finally{busy=false;}};
 const peopleList=h('div',{class:'ra-people',id:'ra-people',hidden:mode!=='restricted'});
 const filter=h('input',{type:'search',placeholder:'Buscar persona',autocomplete:'off','aria-label':'Buscar persona',oninput:()=>renderPeople()});
 const renderPeople=()=>{const q=filter.value.trim().toLowerCase();peopleList.replaceChildren(...d.people.filter(p=>!q||p.name.toLowerCase().includes(q)||chosen.has(p.id)).map(p=>h('label',{},[h('input',{type:'checkbox',value:p.id,checked:chosen.has(p.id),onchange:e=>{if(e.target.checked)chosen.add(p.id);else chosen.delete(p.id);}}),p.name])));if(!peopleList.children.length)peopleList.append(h('p',{class:'hint',text:'Nadie coincide con la búsqueda.'}));};
 renderPeople();
 const peopleBlock=h('div',{hidden:mode!=='restricted'},[filter,peopleList]);
 const setMode=value=>{mode=value;peopleBlock.hidden=peopleList.hidden=value!=='restricted';warning.hidden=!(value==='restricted'&&active.length);};
 const radio=(value,label,hint)=>h('label',{},[h('input',{type:'radio',name:'mode',value,checked:mode===value,onchange:()=>setMode(value)}),h('span',{},[h('strong',{text:label}),h('br'),h('small',{class:'hint',text:hint})])]);
 const messageBox=h('p',{class:'ra-message'+(error?' error':''),id:'ra-message',role:'status',text:message});
 const save=async()=>{
  if(busy)return;busy=true;messageBox.className='ra-message';messageBox.textContent='Guardando…';
  try{
   const body={mode,actorIds:mode==='restricted'?[...chosen].filter(id=>people.has(id)).sort():[],expectedRevision:d.policy.revision};
   await api('/report-access/'+d.caseId,{method:'POST',body});
   detail=await api('/report-access/'+d.caseId);await refreshRow();renderDetail('Guardado.');
  }catch(e){messageBox.className='ra-message error';messageBox.textContent=e.code==='access-conflict'?'Otra persona cambió este acceso; recarga para ver la versión vigente.':e.message;
   if(e.code==='access-conflict')messageBox.append(' ',h('button',{type:'button',class:'button small',text:'Recargar',onclick:()=>open(d.caseId)}));}
  finally{busy=false;}
 };
 const unknown=d.policy.actorIds.filter(id=>!people.has(id));
 detailBox.replaceChildren(
  h('div',{class:'panel-title'},[h('h2',{id:'ra-detail-title',text:d.title}),h('button',{type:'button',class:'modal-close','aria-label':'Cerrar detalle',text:'×',onclick:()=>{selected=null;detailBox.hidden=true;renderList();}})]),
  d.url?h('a',{href:d.url,target:'_blank',rel:'noopener',text:'Abrir reporte ↗'}):null,
  h('section',{},[
   h('h3',{text:'¿Quién puede ver este reporte?'}),
   h('fieldset',{class:'ra-options'},[h('legend',{class:'screen-reader',text:'Acceso al reporte'}),
    radio('org','Toda la organización','Cualquier cuenta corporativa de la organización.'),
    radio('restricted','Solo personas autorizadas','Solo las personas elegidas, además de administradores y coordinadores.')]),
   peopleBlock,
   warning,
   unknown.length?h('p',{class:'hint',text:`${unknown.length} persona(s) de la lista ya no están dadas de alta en V4; se quitarán al guardar.`}):null,
   h('div',{class:'button-row'},[h('button',{type:'button',class:'button primary',id:'ra-save',text:'Guardar',onclick:save}),h('button',{type:'button',class:'button',text:'Cancelar',onclick:()=>renderDetail()})]),
   messageBox
  ]),
  renderShares(),
  h('section',{},[h('h3',{text:'Historial'}),d.history.length?h('ul',{class:'ra-history',id:'ra-history'},d.history.map(x=>h('li',{},[h('span',{text:`${dateTime(x.at)} · ${x.actor.name}`}),h('small',{text:`${modeText(x.before)} → ${modeText(x.after)}`})]))):h('p',{class:'hint',text:'Sin cambios todavía: el reporte está con el acceso por defecto.'})])
 );
}

function renderShares(){
 const d=detail,shares=d.shares?.shares||[];
 const statusText=s=>s.status==='active'?`Activo · vence ${date(s.expiresAt)}`:s.status==='revoked'?'Revocado':s.status==='expired'?'Vencido':'No disponible';
 const form=h('form',{class:'ra-share-form',data:{form:'ra-share'},onsubmit:async e=>{
  e.preventDefault();if(busy)return;busy=true;const button=form.querySelector('button');button.disabled=true;
  try{const days=Number(form.elements.days.value);const result=await api(`/report-access/${d.caseId}/shares`,{method:'POST',body:{clientRequestId:crypto.randomUUID(),days}});
   created=result.url?new URL(result.url,location.origin).href:null;d.shares=await api(`/report-access/${d.caseId}/shares`);await refreshRow();renderDetail();}
  catch(err){renderDetail(err.message,true);}finally{busy=false;}
 }},[h('label',{},['Vigencia (días)',h('input',{type:'number',name:'days',min:1,max:90,value:14,required:true})]),h('button',{type:'submit',class:'button',text:'Crear link'})]);
 const revoke=async id=>{if(busy)return;busy=true;try{await api(`/report-access/${d.caseId}/shares/${id}/revoke`,{method:'POST',body:{clientRequestId:crypto.randomUUID()}});d.shares=await api(`/report-access/${d.caseId}/shares`);created=null;await refreshRow();renderDetail();}catch(err){renderDetail(err.message,true);}finally{busy=false;}};
 return h('section',{},[
  h('h3',{text:'Compartir con personas externas'}),
  h('p',{class:'hint',text:'Link seguro: muestra la versión publicada para cliente, caduca y se puede revocar. No pide inicio de sesión.'}),
  d.shares?.canShare?form:h('p',{class:'hint',text:'No tienes permiso para crear links.'}),
  created?h('div',{class:'ra-created callout',data:{shareCreated:''}},[h('strong',{text:'Link creado. Solo se muestra ahora:'}),h('code',{text:created}),h('button',{type:'button',class:'button small',text:'Copiar',onclick:async e=>{try{await navigator.clipboard.writeText(created);e.target.textContent='Copiado';}catch{e.target.textContent='Copia el texto manualmente';}}})]):null,
  shares.length?h('ul',{class:'ra-shares'},shares.map(s=>h('li',{data:{share:s.id,status:s.status}},[h('span',{text:`${statusText(s)} · creado ${date(s.createdAt)} por ${s.createdByName}`}),s.status==='active'&&d.shares.canShare?h('button',{type:'button',class:'button small danger',data:{revokeShare:''},text:'Revocar',onclick:()=>revoke(s.id)}):null]))):h('p',{class:'hint',text:'Sin links creados.'})
 ]);
}

async function refreshRow(){try{const data=await api('/report-access');reports=data.reports;renderList();}catch{/* La lista se refresca en la siguiente carga. */}}

search.addEventListener('input',renderList);
loadList();
