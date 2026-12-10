const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const IMPORT_ORG_KEYS=new Set(['mobileappsamerica','mobilityappsinc']);
const orgKey=value=>{try{return new URL(value).pathname.split('/').filter(Boolean)[0].toLowerCase();}catch{return '';}};
const importOrg=connection=>IMPORT_ORG_KEYS.has(orgKey(connection?.organization));
export function targetOptions(connections=[]){return connections.filter(importOrg).flatMap(c=>(c.projects||[]).filter(p=>p.canRead).map(p=>({connectionId:c.id,organization:c.organization,project:p.project,label:`${c.label} · ${c.organization.split('/').at(-1)} / ${p.project}`})));}
export function targetSelection(value){try{const [connectionId,project]=JSON.parse(value);return typeof connectionId==='string'&&typeof project==='string'?{connectionId,project}:{};}catch{return {};}}
export function targetSelector(connections=[],selected={},attribute='data-azure-target'){
 return `<label>Organización / proyecto<select name="azureTarget" ${attribute}><option value="">Selecciona un destino o pega el enlace completo</option>${targetOptions(connections).map(t=>`<option value="${esc(JSON.stringify([t.connectionId,t.project]))}" ${t.connectionId===selected.connectionId&&t.project===selected.project?'selected':''}>${esc(t.label)}</option>`).join('')}</select></label>`;
}
/** Importar elige organización. El proyecto lo trae el ticket encontrado. */
export function organizationOptions(connections=[]){
 const seen=new Set();
 return connections.filter(importOrg).flatMap(c=>{
  if(seen.has(c.id)||!(c.projects||[]).some(p=>p.canRead))return [];
  seen.add(c.id);
  const url=String(c.organization||'').replace(/\/$/,'');
  return [{connectionId:c.id,organization:url,label:`${c.label} · ${url}/`}];
 });
}
export function organizationSelection(value){return typeof value==='string'&&value&&!value.startsWith('[')&&!value.startsWith('{')?{connectionId:value}:{};}
export function organizationSelector(connections=[],selected={},attribute='data-azure-target'){
 return `<label>Organización<select name="azureTarget" ${attribute}><option value="">Selecciona la organización</option>${organizationOptions(connections).map(t=>`<option value="${esc(t.connectionId)}" ${t.connectionId===selected.connectionId?'selected':''}>${esc(t.label)}</option>`).join('')}</select></label>`;
}
