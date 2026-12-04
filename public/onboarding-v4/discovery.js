import {targetSelector} from './azure-target-ui.js';
// Descubrimiento antes de Azure (historia work/stories/2026-12-02-onboarding-v4-descubrimiento-antes-de-azure.md).
// CP2 REQ-001, REQ-005, REQ-008 · ADR-010. V4 no escribe en Azure: «Crear en Azure» solo abre el
// formulario precargado (BR-03) y «Vincular ID» usa la ruta /azure-link del mismo expediente.
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

export const AZURE_CREATE_BASE='https://dev.azure.com/MobileappsAmerica/agileNestCorp/_workitems/create/';
export const AZURE_TYPES=['Epic','Feature','User Story'];
export const AZURE_TAG='Descubrimiento V4';
export const MAX_AZURE_URL=2000;

export function discoveryBadge(flag){return flag?'<span class="badge discovery" data-discovery-badge>Descubrimiento · sin Azure</span>':'';}

/** BR-02: solo un editor, con la aceptación vigente y sin ticket todavía. */
export function canPassToAzure(view){return Boolean(view?.discovery&&view.case?.workflowState==='accepted'&&view.permissions?.canEdit&&view.permissions?.canHandoff);}

/** REQ-005: URL del formulario de Azure DevOps; recorta solo la necesidad para no exceder MAX_AZURE_URL. */
export function azureCreateUrl({title,need,caseLink,type='Epic',target}){
 if(target===null)return '';
 const prefix=target?`${target.organization}/${encodeURIComponent(target.project)}/_workitems/create/`:AZURE_CREATE_BASE;
 const kind=AZURE_TYPES.includes(type)?type:'Epic';
 const build=text=>{
  const description=`${text?`<p>${esc(text)}</p>`:''}<p>Expediente V4: <a href="${esc(caseLink)}">${esc(caseLink)}</a></p>`;
  const fields=[['[System.Title]',String(title||'')],['[System.Description]',description],['[System.Tags]',AZURE_TAG]];
  return prefix+encodeURIComponent(kind)+'?'+fields.map(([k,v])=>`${k}=${encodeURIComponent(v)}`).join('&');
 };
 let text=String(need||'').trim(),url=build(text);
 while(url.length>MAX_AZURE_URL&&text){text=text.slice(0,Math.max(0,text.length-Math.max(40,Math.ceil((url.length-MAX_AZURE_URL)/3))-1)).trimEnd();url=build(text?text+'…':'');}
 return url;
}

export function caseLink(origin,base,id){return `${origin}${base}/#case/${encodeURIComponent(id)}`;}

/** W-5: panel de dos pasos. */
export function renderPassToAzure(view,{origin,base,type='Epic',connections,target}={}){
 if(!canPassToAzure(view))return '';
 const c=view.case,link=caseLink(origin,base,c.id);
 const href=azureCreateUrl({title:c.functional?.title,need:c.functional?.need,caseLink:link,type,target});
 return `<section class="panel discovery-panel no-print" data-discovery-panel aria-labelledby="discovery-title-${esc(c.id)}"><h3 id="discovery-title-${esc(c.id)}">Pasar a Azure</h3><p class="hint">El análisis está aprobado. Crea el ticket en Azure y vincúlalo a este mismo expediente.</p>${connections?targetSelector(connections,target||{}):''}<ol class="discovery-steps"><li><label for="discovery-type-${esc(c.id)}">Tipo de ticket</label><select id="discovery-type-${esc(c.id)}" data-discovery-type>${AZURE_TYPES.map(t=>`<option value="${esc(t)}" ${t===type?'selected':''}>${esc(t)}</option>`).join('')}</select><a class="button primary" data-discovery-create ${href?'':'hidden'} href="${esc(href)}" target="_blank" rel="noopener noreferrer">Crear en Azure ↗</a><p class="hint">Guarda el ticket en Azure y copia su ID. V4 no crea nada en Azure.</p></li><li><form data-form="discovery-lookup" class="discovery-lookup"><label for="discovery-input-${esc(c.id)}">ID o link del ticket</label><input id="discovery-input-${esc(c.id)}" data-discovery-input name="input" required maxlength="120" autocomplete="off" placeholder="Ej. 12345 o el link de Azure"><button class="button">Buscar</button></form><div data-discovery-result aria-live="polite"></div></li></ol></section>`;
}

/** Tarjeta de confirmación (REQ-008) o motivo por el que no se puede vincular. */
export function renderTicketResult(result,currentCaseId){
 const items=Array.isArray(result?.items)?result.items:[];
 if(result?.kind==='title')return '<p class="hint" role="status">Escribe el número del ticket o pega su link de Azure.</p>';
 if(!items.length)return '<p class="hint" role="status">No se encontró ese ticket en el proyecto configurado.</p>';
 const item=items[0];
 if(item.existingCaseId&&item.existingCaseId!==currentCaseId)return `<div class="discovery-ticket warning" role="status"><strong>${esc(item.title)} · #${esc(item.id)} · ${esc(item.project)} · ${esc(item.target?.organization||'')}</strong><p class="hint">Ese ticket ya está en otro requerimiento; no se puede vincular aquí.</p><button type="button" class="button small" data-open="${esc(item.existingCaseId)}">Abrir ese requerimiento</button></div>`;
 return `<div class="discovery-ticket" data-discovery-ticket><strong>${esc(item.title)} · #${esc(item.id)} · ${esc(item.project)} · ${esc(item.target?.organization||'')}</strong><p class="hint">Este expediente quedará vinculado al ticket #${esc(item.id)}. No se crea otro expediente.</p><button type="button" class="button primary" data-action="discovery-link" data-id="${esc(item.id)}" data-target="${esc(JSON.stringify([item.target?.connectionId,item.target?.project]))}" data-discovery-confirm>Vincular a este expediente</button></div>`;
}
