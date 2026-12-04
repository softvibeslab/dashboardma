// Configuración del enriquecimiento automático (E2 · REQ-008/009).
// Página independiente: solo la allowlist del servidor puede leer o guardar.
const root=document.getElementById('admin-root');
const base=root.dataset.base;
const statusBox=document.getElementById('admin-status');
const app=document.getElementById('admin-app');
const STAGES=[
 ['functional-overview','Necesidad y resultado'],['scope','Alcance y recorrido'],['rules','Reglas y referencias'],
 ['acceptance','Criterios y escenarios'],['business-context','Contexto de negocio'],['quality-security','Calidad y seguridad'],
 ['implementation-handoff','Implementación y relevo'],['questions','Preguntas por área']
];
let model=null;

const el=(tag,props={},children=[])=>{
 const node=document.createElement(tag);
 for(const [key,value] of Object.entries(props)){
  if(key==='text')node.textContent=value;
  else if(key==='class')node.className=value;
  else if(key.startsWith('on'))node.addEventListener(key.slice(2),value);
  else node[key]=value;
 }
 for(const child of children)node.append(child);
 return node;
};
const api=async(route,options={})=>{
 const response=await fetch(base+'/api'+route,{headers:{'content-type':'application/json'},...options});
 const body=await response.json().catch(()=>({}));
 return {status:response.status,body};
};
const note=(text,error=false)=>{statusBox.hidden=false;statusBox.className='callout'+(error?' error':'');statusBox.textContent=text;};

function presetRow(preset,index){
 const stageBoxes=STAGES.map(([id,label])=>el('label',{class:'checkbox-label'},[
  el('input',{type:'checkbox',checked:preset.stages.includes(id),onchange:e=>{
   preset.stages=STAGES.map(([sid])=>sid).filter(sid=>sid===id?e.target.checked:preset.stages.includes(sid));
  }}),
  el('span',{text:label})
 ]));
 return el('div',{class:'criterion'},[
  el('div',{class:'criterion-top'},[
   el('span',{class:'criterion-id',text:preset.id}),
   el('label',{class:'checkbox-label'},[
    el('input',{type:'radio',name:'active-preset',checked:preset.active,onchange:()=>{model.presets.forEach((p,i)=>p.active=i===index);render();}}),
    el('span',{text:'Preset activo'})
   ]),
   el('button',{class:'button small danger',text:'Quitar',onclick:()=>{model.presets.splice(index,1);if(model.presets.length&&!model.presets.some(p=>p.active))model.presets[0].active=true;render();}})
  ]),
  el('div',{class:'field'},[el('label',{text:'Nombre'},[el('input',{value:preset.name,oninput:e=>preset.name=e.target.value})])]),
  el('div',{class:'field'},[el('label',{text:'Modo'},[el('select',{onchange:e=>preset.mode=e.target.value},[
   el('option',{value:'full',text:'Enriquecimiento completo (etapas seleccionadas)',selected:preset.mode==='full'}),
   el('option',{value:'diagnose-only',text:'Solo diagnóstico contextual',selected:preset.mode==='diagnose-only'})
  ])])]),
  el('fieldset',{},[el('legend',{text:'Etapas del Ecosistema 360'}),...stageBoxes])
 ]);
}

function render(){
 app.hidden=false;statusBox.hidden=true;app.replaceChildren();
 const flag=el('label',{class:'checkbox-label'},[
  el('input',{type:'checkbox',checked:model.flag.enabled,onchange:e=>model.flag.enabled=e.target.checked}),
  el('span',{text:'Disparar el enriquecimiento inicial automáticamente al importar de Azure'})
 ]);
 const capPerImport=el('input',{type:'number',min:'1',max:'50',value:String(model.caps.perImportRuns),oninput:e=>model.caps.perImportRuns=Number(e.target.value)});
 const capDaily=el('input',{type:'number',min:'1',max:'1000',value:String(model.caps.dailyRuns),oninput:e=>model.caps.dailyRuns=Number(e.target.value)});
 const history=(model.history||[]).slice(-10).reverse().map(entry=>el('div',{class:'timeline-item'},[
  el('p',{text:`Revisión ${entry.revision} · ${entry.actor}`}),
  el('small',{text:entry.at})
 ]));
 app.append(
  el('div',{class:'panel'},[
   el('div',{class:'panel-title'},[el('h2',{text:'Disparo automático'}),el('span',{class:'badge'+(model.flag.enabled?' accepted':''),text:model.flag.enabled?'Encendido':'Apagado'})]),
   el('div',{class:'field'},[flag]),
   el('div',{class:'form-grid'},[
    el('div',{class:'field'},[el('label',{text:'Tope de corridas por importación'},[capPerImport])]),
    el('div',{class:'field'},[el('label',{text:'Tope de corridas por día'},[capDaily])])
   ])
  ]),
  el('div',{class:'panel'},[
   el('div',{class:'panel-title'},[el('h2',{text:'Presets de etapas'}),
    el('button',{class:'button small',text:'Agregar preset',onclick:()=>{model.presets.push({id:'preset-'+(model.presets.length+1),name:'Nuevo preset',stages:STAGES.map(([id])=>id),mode:'full',active:!model.presets.length});render();}})]),
   el('p',{class:'hint',text:'Solo un preset está activo; sus etapas y modo definen qué corre tras cada import.'}),
   ...model.presets.map((preset,index)=>presetRow(preset,index))
  ]),
  el('div',{class:'panel'},[
   el('div',{class:'panel-title'},[el('h2',{text:'Historial de cambios'}),el('span',{class:'badge',text:`Revisión ${model.revision}`})]),
   history.length?el('div',{class:'timeline'},history):el('p',{class:'hint',text:'Sin cambios registrados todavía.'})
  ]),
  el('div',{class:'button-row'},[
   el('button',{class:'button primary',text:'Guardar configuración',onclick:save}),
   el('a',{class:'button quiet',href:base+'/',text:'Volver al espacio del equipo'})
  ]),
  el('div',{class:'panel',id:'usage-panel'},[
   el('div',{class:'panel-title'},[el('h2',{text:'Indicadores de consumo'}),
    el('button',{class:'button small',text:'Actualizar',onclick:()=>loadUsage()})]),
   el('div',{id:'usage-body'},[el('p',{class:'hint',text:'Cargando indicadores…'})])
  ])
 );
 loadUsage();
}

function usageRow(row){
 const detail=el('details',{},[
  el('summary',{text:`${row.title} · ${(row.tokensIn+row.tokensOut).toLocaleString('es-MX')} tokens`}),
  el('small',{text:`Importado: ${row.importedAt||'—'} · Caso ${row.caseId}`}),
  el('ul',{},row.runs.map(run=>el('li',{text:`${run.stage||run.intent||'corrida'} · ${run.origin} · ${run.tokensIn}+${run.tokensOut} tokens${run.estimated?' (estimado)':''} · ${run.durationMs} ms · ${run.result}`}))),
  ...(row.autoRuns.length?[el('p',{class:'hint',text:'Corridas automáticas: '+row.autoRuns.map(r=>`${r.status}${r.reason?` (${r.reason})`:''}${r.errorCode?` (${r.errorCode})`:''}`).join(' · ')})]:[]),
  ...(Object.keys(row.notRead||{}).length?[el('p',{class:'hint',text:'No leídos: '+Object.entries(row.notRead).map(([reason,count])=>`${reason}: ${count}`).join(' · ')})]:[])
 ]);
 return el('div',{class:'source'},[detail]);
}

async function loadUsage(offset=0){
 const body=document.getElementById('usage-body');
 if(!body)return;
 const result=await api(`/admin/usage?limit=200&offset=${offset}`);
 if(result.status!==200){body.replaceChildren(el('p',{class:'hint',text:result.body?.error?.message||'No se pudieron leer los indicadores.'}));return;}
 const agg=result.body.aggregates;
 body.replaceChildren(
  ...agg.alerts.map(alert=>el('div',{class:'callout warning',text:alert})),
  el('div',{class:'stats'},[
   el('div',{class:'stat'},[el('div',{},[el('small',{text:'Tokens totales (entrada + salida)'}),el('b',{text:(agg.totalTokensIn+agg.totalTokensOut).toLocaleString('es-MX')})])]),
   el('div',{class:'stat'},[el('div',{},[el('small',{text:'Promedio por importación'}),el('b',{text:agg.avgTokensPerCase.toLocaleString('es-MX')})])]),
   el('div',{class:'stat'},[el('div',{},[el('small',{text:'Corridas hoy vs tope'}),el('b',{text:`${agg.runsToday} / ${agg.dailyCap??'—'}`})])])
  ]),
  ...(Object.keys(agg.failuresByStage).length?[el('p',{class:'hint',text:'Fallos por etapa: '+Object.entries(agg.failuresByStage).map(([stage,count])=>`${stage}: ${count}`).join(' · ')})]:[]),
  ...(Object.keys(agg.notReadByReason).length?[el('p',{class:'hint',text:'Fuentes no leídas: '+Object.entries(agg.notReadByReason).map(([reason,count])=>`${reason}: ${count}`).join(' · ')})]:[]),
  ...(result.body.items.length?result.body.items.map(usageRow):[el('p',{class:'hint',text:'Todavía no hay importaciones con consumo registrado.'})]),
  ...(result.body.hasMore?[el('button',{class:'button small',text:'Ver siguientes 200',onclick:()=>loadUsage(offset+200)})]:[])
 );
}

async function save(){
 const payload={expectedRevision:model.revision,flag:{enabled:model.flag.enabled},caps:{...model.caps},
  presets:model.presets.map(p=>({id:p.id,name:p.name,stages:[...p.stages],mode:p.mode,active:p.active}))};
 const result=await api('/admin/enrich-config',{method:'PUT',body:JSON.stringify(payload)});
 if(result.status===200){model=result.body.config;render();note('Configuración guardada. Revisión '+model.revision+'.');}
 else note(result.body?.error?.message||'No se pudo guardar la configuración.',true);
}

async function load(){
 const access=await api('/access');
 if(access.status===401){note('Sesión requerida. Inicia sesión y vuelve a abrir esta página.',true);if(access.body?.loginUrl)location.href=access.body.loginUrl;return;}
 if(!access.body?.permissions?.admin){note('Esta sección es solo para el personal autorizado en la allowlist del servidor.',true);return;}
 const result=await api('/admin/enrich-config');
 if(result.status!==200){note(result.body?.error?.message||'No se pudo leer la configuración.',true);return;}
 model=result.body.config;render();
}
load();
