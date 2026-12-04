const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function targetOptions(connections=[]){return connections.flatMap(c=>(c.projects||[]).filter(p=>p.canRead).map(p=>({connectionId:c.id,organization:c.organization,project:p.project,label:`${c.label} · ${c.organization.split('/').at(-1)} / ${p.project}`})));}
export function targetSelection(value){try{const [connectionId,project]=JSON.parse(value);return typeof connectionId==='string'&&typeof project==='string'?{connectionId,project}:{};}catch{return {};}}
export function targetSelector(connections=[],selected={},attribute='data-azure-target'){
 return `<label>Organización / proyecto<select name="azureTarget" ${attribute}><option value="">Selecciona un destino o pega el enlace completo</option>${targetOptions(connections).map(t=>`<option value="${esc(JSON.stringify([t.connectionId,t.project]))}" ${t.connectionId===selected.connectionId&&t.project===selected.project?'selected':''}>${esc(t.label)}</option>`).join('')}</select></label>`;
}
