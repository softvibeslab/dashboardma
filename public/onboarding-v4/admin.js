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
  ])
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
